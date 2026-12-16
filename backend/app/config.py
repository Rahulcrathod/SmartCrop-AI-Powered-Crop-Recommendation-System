"""
Application configuration for SmartCrop backend.
Loads optional .env file and manages paths, secrets, and environment defaults.
"""

import os
import secrets
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent


def _load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


_load_dotenv(BACKEND_DIR / ".env")


def _resolve_secret_key() -> str:
    env_secret = os.environ.get("SMARTCROP_SECRET_KEY", "").strip()
    if env_secret and env_secret != "change-this-to-a-long-random-secret-key":
        return env_secret
    secret_file = BACKEND_DIR / ".secret_key"
    if secret_file.exists():
        stored = secret_file.read_text(encoding="utf-8").strip()
        if stored:
            return stored
    generated = secrets.token_hex(32)
    secret_file.write_text(generated, encoding="utf-8")
    return generated


SECRET_KEY: str = _resolve_secret_key()

DB_PATH: Path = Path(
    os.environ.get("SMARTCROP_DB_PATH") or str(BACKEND_DIR / "app" / "database" / "smartcrop.db")
)
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

ML_DIR: Path = PROJECT_ROOT / "ml"
ML_MODELS_DIR: Path = ML_DIR / "saved_models"
ML_EVAL_DIR: Path = ML_DIR / "evaluation"
ML_DATASETS_DIR: Path = ML_DIR / "datasets"

CORS_ORIGINS: list[str] = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

DEFAULT_WEATHER_PROVIDER: str = os.environ.get("WEATHER_API_PROVIDER", "openweathermap").strip().lower()
DEFAULT_WEATHER_API_KEY: str = os.environ.get("WEATHER_API_KEY", "").strip()

ADMIN_INIT_NAME: str = os.environ.get("ADMIN_INIT_NAME", "").strip()
ADMIN_INIT_EMAIL: str = os.environ.get("ADMIN_INIT_EMAIL", "").strip()
ADMIN_INIT_PASSWORD: str = os.environ.get("ADMIN_INIT_PASSWORD", "").strip()
