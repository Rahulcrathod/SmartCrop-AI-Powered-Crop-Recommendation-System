"""
SmartCrop FastAPI Application Entrypoint.
Initializes SQLite schema, optionally bootstraps initial admin if env vars are provided,
loads ML models, and registers all Auth, Farmer, and Admin routes.
"""

from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.auth.security import get_current_principal, hash_password
from app.config import ADMIN_INIT_EMAIL, ADMIN_INIT_NAME, ADMIN_INIT_PASSWORD, CORS_ORIGINS, PROJECT_ROOT
from app.database.db import get_connection, init_db, utc_now
from app.recommendation.recommender import load_crop_model
from app.routes import admin_routes, auth_routes, farmer_routes
from app.schemas.all_schemas import TtsRequest
from app.services.tts_service import SUPPORTED_TTS_LANGUAGES, synthesize_speech_mp3
from app.yield_prediction.predictor import load_yield_model


def _bootstrap_admin_from_env() -> None:
    if not (ADMIN_INIT_EMAIL and ADMIN_INIT_PASSWORD):
        return
    conn = get_connection()
    count = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
    if count == 0:
        conn.execute(
            "INSERT INTO admin_users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (
                ADMIN_INIT_NAME or "SmartCrop Administrator",
                ADMIN_INIT_EMAIL.lower(),
                hash_password(ADMIN_INIT_PASSWORD),
                utc_now(),
            ),
        )
        conn.commit()
    conn.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    _bootstrap_admin_from_env()
    load_crop_model()
    load_yield_model()
    yield


app = FastAPI(
    title="SmartCrop – AI-Powered Crop Recommendation System API",
    description=(
        "Full-stack agricultural decision support REST API with Admin-managed Weather API, "
        "22-crop Random Forest Classifier, Explainable AI (XAI), Yield Regressor, "
        "Leaf Disease Detection module, and FAO/ICAR Irrigation & NPK guidance."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(farmer_routes.router)
app.include_router(admin_routes.router)


@app.get("/api/health", tags=["System"])
def health_check():
    crop_bundle = load_crop_model()
    yield_bundle = load_yield_model()
    return {
        "status": "ok",
        "service": "SmartCrop Backend",
        "crop_model_loaded": crop_bundle is not None,
        "yield_model_loaded": yield_bundle is not None,
    }


@app.get("/api/public/settings", tags=["System"])
def get_public_settings():
    conn = get_connection()
    rows = conn.execute(
        "SELECT key, value FROM application_settings WHERE key IN ('app_name', 'default_language', 'supported_languages', 'maintenance_mode')"
    ).fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}


@app.post("/api/tts", tags=["Voice"])
async def text_to_speech(req: TtsRequest, _principal: dict = Depends(get_current_principal)):
    try:
        audio_bytes, voice_id = await synthesize_speech_mp3(req.text, req.language)
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"X-SmartCrop-Voice": voice_id},
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Speech synthesis unavailable: {exc}")


@app.get("/api/tts/voices", tags=["Voice"])
def list_tts_languages():
    return {"supported_languages": SUPPORTED_TTS_LANGUAGES}


FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
if FRONTEND_DIST_DIR.is_dir():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    images_dir = FRONTEND_DIST_DIR / "images"
    if images_dir.is_dir():
        app.mount("/images", StaticFiles(directory=str(images_dir)), name="frontend-images")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        dist_root = FRONTEND_DIST_DIR.resolve()
        candidate = (dist_root / full_path).resolve()
        if full_path and candidate.is_relative_to(dist_root) and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(dist_root / "index.html"))
