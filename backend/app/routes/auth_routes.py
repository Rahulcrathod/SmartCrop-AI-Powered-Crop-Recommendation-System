"""Authentication & Bootstrap Routes for Farmers and Administrators."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.security import (
    create_access_token,
    get_current_principal,
    hash_password,
    verify_password,
)
from app.database.db import get_connection, log_activity, utc_now
from app.schemas.all_schemas import (
    AdminSetupRequest,
    FarmerRegisterRequest,
    LoginRequest,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_farmer(req: FarmerRegisterRequest):
    conn = get_connection()
    existing = conn.execute(
        "SELECT id FROM farmer_users WHERE email = ?", (req.email,)
    ).fetchone()
    if existing:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = utc_now()
    pwd_hash = hash_password(req.password)
    cur = conn.execute(
        """
        INSERT INTO farmer_users (name, email, phone, password_hash, preferred_language, is_active, created_at, last_login_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
        """,
        (req.name.strip(), req.email, (req.phone or "").strip() or None, pwd_hash, req.preferred_language, now, now),
    )
    farmer_id = cur.lastrowid
    conn.execute(
        """
        INSERT INTO farmer_profiles (farmer_id, full_name, phone, village_district, state, experience_years, updated_at)
        VALUES (?, ?, ?, ?, ?, 0, ?)
        """,
        (farmer_id, req.name.strip(), (req.phone or "").strip() or None, (req.village_district or "").strip(), (req.state or "").strip(), now),
    )
    conn.commit()
    conn.close()

    log_activity("farmer", farmer_id, "FARMER_REGISTERED", f"Farmer {req.email} registered")
    token = create_access_token(farmer_id, "farmer", req.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": farmer_id,
            "name": req.name.strip(),
            "email": req.email,
            "role": "farmer",
            "preferred_language": req.preferred_language,
        },
    }


@router.post("/login")
def login_farmer(req: LoginRequest):
    email = req.email.strip().lower()
    conn = get_connection()
    row = conn.execute(
        "SELECT id, name, email, password_hash, preferred_language, is_active FROM farmer_users WHERE email = ?",
        (email,),
    ).fetchone()
    if not row or not verify_password(req.password, row["password_hash"]):
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid farmer email or password.",
        )
    if not row["is_active"]:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Farmer account is disabled. Contact administrator.",
        )
    conn.execute("UPDATE farmer_users SET last_login_at = ? WHERE id = ?", (utc_now(), row["id"]))
    conn.commit()
    conn.close()

    log_activity("farmer", row["id"], "FARMER_LOGIN", f"Farmer {email} logged in")
    token = create_access_token(row["id"], "farmer", row["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "role": "farmer",
            "preferred_language": row["preferred_language"],
        },
    }


@router.get("/admin/setup-status")
def admin_setup_status():
    conn = get_connection()
    count = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
    conn.close()
    return {"needs_setup": count == 0}


@router.post("/admin/setup", status_code=status.HTTP_201_CREATED)
def setup_first_admin(req: AdminSetupRequest):
    email = req.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Valid admin email is required.")

    conn = get_connection()
    count = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
    if count > 0:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator already initialized. First-run setup is permanently locked.",
        )

    now = utc_now()
    pwd_hash = hash_password(req.password)
    cur = conn.execute(
        "INSERT INTO admin_users (name, email, password_hash, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)",
        (req.name.strip(), email, pwd_hash, now, now),
    )
    admin_id = cur.lastrowid
    conn.commit()
    conn.close()

    log_activity("admin", admin_id, "ADMIN_FIRST_SETUP", f"First admin {email} initialized")
    token = create_access_token(admin_id, "admin", email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": admin_id,
            "name": req.name.strip(),
            "email": email,
            "role": "admin",
        },
    }


@router.post("/admin/login")
def login_admin(req: LoginRequest):
    email = req.email.strip().lower()
    conn = get_connection()
    row = conn.execute(
        "SELECT id, name, email, password_hash FROM admin_users WHERE email = ?",
        (email,),
    ).fetchone()
    if not row or not verify_password(req.password, row["password_hash"]):
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator email or password.",
        )
    conn.execute("UPDATE admin_users SET last_login_at = ? WHERE id = ?", (utc_now(), row["id"]))
    conn.commit()
    conn.close()

    log_activity("admin", row["id"], "ADMIN_LOGIN", f"Admin {email} logged in")
    token = create_access_token(row["id"], "admin", row["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "role": "admin",
        },
    }


@router.post("/logout")
def logout(principal: dict = Depends(get_current_principal)):
    log_activity(principal["role"], principal["id"], "USER_LOGOUT", f"{principal['email']} logged out")
    return {"status": "logged_out"}


@router.get("/me")
def get_me(principal: dict = Depends(get_current_principal)):
    return {"user": principal}
