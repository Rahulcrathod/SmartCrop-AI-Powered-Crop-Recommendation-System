"""
Security utilities for SmartCrop:
- PBKDF2-HMAC-SHA256 salted password hashing
- Authenticated symmetric encryption for server-side API keys
- HMAC-SHA256 signed JWT-style bearer tokens
- Role-based access control FastAPI dependencies
"""

import base64
import datetime
import hashlib
import hmac
import json
import secrets
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import SECRET_KEY
from app.database.db import get_connection

PBKDF2_ITERATIONS = 200_000
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def _keystream(key: bytes, nonce: bytes, length: int) -> bytes:
    out = bytearray()
    counter = 0
    while len(out) < length:
        block = hashlib.sha256(key + nonce + counter.to_bytes(4, "big")).digest()
        out.extend(block)
        counter += 1
    return bytes(out[:length])


def encrypt_secret(plaintext: str) -> str:
    if not plaintext:
        return ""
    enc_key = hashlib.sha256(("enc:" + SECRET_KEY).encode("utf-8")).digest()
    mac_key = hashlib.sha256(("mac:" + SECRET_KEY).encode("utf-8")).digest()
    nonce = secrets.token_bytes(16)
    pt_bytes = plaintext.encode("utf-8")
    stream = _keystream(enc_key, nonce, len(pt_bytes))
    ct = bytes(a ^ b for a, b in zip(pt_bytes, stream))
    tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
    payload = base64.urlsafe_b64encode(nonce + tag + ct).decode("ascii")
    return f"v1:{payload}"


def decrypt_secret(ciphertext: str) -> str:
    if not ciphertext:
        return ""
    if not ciphertext.startswith("v1:"):
        return ciphertext
    raw = base64.urlsafe_b64decode(ciphertext[3:].encode("ascii"))
    if len(raw) < 48:
        raise ValueError("Corrupted secret payload")
    nonce = raw[:16]
    tag = raw[16:48]
    ct = raw[48:]
    enc_key = hashlib.sha256(("enc:" + SECRET_KEY).encode("utf-8")).digest()
    mac_key = hashlib.sha256(("mac:" + SECRET_KEY).encode("utf-8")).digest()
    expected_tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
    if not hmac.compare_digest(tag, expected_tag):
        raise ValueError("Secret integrity verification failed")
    stream = _keystream(enc_key, nonce, len(ct))
    pt = bytes(a ^ b for a, b in zip(ct, stream))
    return pt.decode("utf-8")


def mask_secret(secret: str) -> str:
    if not secret:
        return ""
    if len(secret) <= 4:
        return "****"
    return f"{'*' * min(12, len(secret) - 4)}{secret[-4:]}"


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    pad = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + pad).encode("ascii"))


def create_access_token(user_id: int, role: str, email: str, expires_hours: int = 24) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    now = datetime.datetime.now(datetime.timezone.utc)
    exp = now + datetime.timedelta(hours=expires_hours)
    payload = {
        "sub": str(user_id),
        "role": role,
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    h_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    p_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{h_b64}.{p_b64}".encode("ascii")
    sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{h_b64}.{p_b64}.{_b64url_encode(sig)}"


def decode_access_token(token: str) -> dict:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token")
        h_b64, p_b64, s_b64 = parts
        signing_input = f"{h_b64}.{p_b64}".encode("ascii")
        expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
        actual_sig = _b64url_decode(s_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("Invalid token signature")
        payload = json.loads(_b64url_decode(p_b64).decode("utf-8"))
        now_ts = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
        if int(payload.get("exp", 0)) < now_ts:
            raise ValueError("Token expired")
        return payload
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired authentication token: {exc}",
        )


def get_current_principal(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials required.",
        )
    payload = decode_access_token(credentials.credentials)
    role = payload.get("role")
    user_id = int(payload.get("sub", 0))

    conn = get_connection()
    if role == "admin":
        row = conn.execute(
            "SELECT id, name, email FROM admin_users WHERE id = ?", (user_id,)
        ).fetchone()
    elif role == "farmer":
        row = conn.execute(
            "SELECT id, name, email, phone, preferred_language, is_active FROM farmer_users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if row and not row["is_active"]:
            conn.close()
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Farmer account is inactive.")
    else:
        conn.close()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid role in token.")
    conn.close()

    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account no longer exists.")

    principal = dict(row)
    principal["role"] = role
    return principal


def require_farmer(principal: dict = Depends(get_current_principal)) -> dict:
    if principal.get("role") != "farmer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Farmer access required for this endpoint.",
        )
    return principal


def require_admin(principal: dict = Depends(get_current_principal)) -> dict:
    if principal.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required for this endpoint.",
        )
    return principal
