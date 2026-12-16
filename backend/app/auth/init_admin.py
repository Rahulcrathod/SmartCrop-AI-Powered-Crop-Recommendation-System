"""
Secure CLI tool to initialize the first SmartCrop administrator account.
Usage: python -m app.auth.init_admin
"""

import getpass
import sys
from app.auth.security import hash_password
from app.database.db import get_connection, init_db, log_activity, utc_now


def create_first_admin(name: str, email: str, password: str) -> int:
    init_db()
    email_norm = email.strip().lower()
    if len(password) < 8:
        raise ValueError("Administrator password must be at least 8 characters long.")

    conn = get_connection()
    existing = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
    if existing > 0:
        conn.close()
        raise RuntimeError("An administrator account already exists. Use the Admin Dashboard or login directly.")

    pwd_hash = hash_password(password)
    cur = conn.execute(
        "INSERT INTO admin_users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
        (name.strip(), email_norm, pwd_hash, utc_now()),
    )
    admin_id = cur.lastrowid
    conn.commit()
    conn.close()
    log_activity("admin", admin_id, "ADMIN_INITIALIZED", f"Initial admin created via CLI ({email_norm})")
    return admin_id


def main() -> None:
    print("=== SmartCrop Secure Administrator Initialization ===")
    name = input("Admin Full Name: ").strip()
    email = input("Admin Email: ").strip()
    password = getpass.getpass("Admin Password (min 8 chars): ")
    confirm = getpass.getpass("Confirm Password: ")
    if password != confirm:
        print("Error: Passwords do not match.", file=sys.stderr)
        sys.exit(1)
    try:
        admin_id = create_first_admin(name, email, password)
        print(f"Success: Administrator account #{admin_id} ({email}) initialized.")
    except Exception as exc:
        print(f"Initialization failed: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
