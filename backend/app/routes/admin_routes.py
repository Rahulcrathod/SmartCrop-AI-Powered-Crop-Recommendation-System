"""Admin Dashboard, Weather API Configuration, Farmer Management & Monitoring Routes."""

from fastapi import APIRouter, Depends, HTTPException

from app.auth.security import require_admin
from app.database.db import get_connection, log_activity, utc_now
from app.disease_detection.detector import get_disease_module_status
from app.recommendation.recommender import get_crop_model_metrics
from app.schemas.all_schemas import AppSettingsUpdateRequest, WeatherConfigUpdateRequest
from app.weather.weather_service import (
    get_weather_config_status,
    test_weather_connection,
    update_weather_config,
)
from app.yield_prediction.predictor import get_yield_model_status

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/overview")
def get_admin_overview(admin: dict = Depends(require_admin)):
    conn = get_connection()
    farmers_count = conn.execute("SELECT COUNT(*) FROM farmer_users").fetchone()[0]
    recs_count = conn.execute("SELECT COUNT(*) FROM crop_recommendation_history").fetchone()[0]
    yields_count = conn.execute("SELECT COUNT(*) FROM yield_prediction_history").fetchone()[0]
    disease_count = conn.execute("SELECT COUNT(*) FROM disease_detection_history").fetchone()[0]
    weather_ok = conn.execute("SELECT COUNT(*) FROM weather_records WHERE status = 'success'").fetchone()[0]
    weather_err = conn.execute("SELECT COUNT(*) FROM api_error_logs WHERE service = 'weather'").fetchone()[0]
    conn.close()

    return {
        "admin": admin,
        "kpis": {
            "registered_farmers": farmers_count,
            "total_recommendations": recs_count,
            "total_yield_predictions": yields_count,
            "total_disease_scans": disease_count,
            "weather_fetches_ok": weather_ok,
            "weather_api_errors": weather_err,
        },
        "weather_status": get_weather_config_status(masked_only=True),
        "models": {
            "crop_classifier": get_crop_model_metrics(),
            "yield_regressor": get_yield_model_status(),
            "disease_detector": get_disease_module_status(),
        },
    }


@router.get("/weather-config")
def get_weather_config(admin: dict = Depends(require_admin)):
    config = get_weather_config_status(masked_only=True)
    conn = get_connection()
    errors = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM api_error_logs WHERE service = 'weather' ORDER BY id DESC LIMIT 20"
        ).fetchall()
    ]
    conn.close()
    return {"config": config, "recent_errors": errors}


@router.put("/weather-config")
def save_weather_config(req: WeatherConfigUpdateRequest, admin: dict = Depends(require_admin)):
    updated = update_weather_config(
        provider=req.provider,
        api_key=req.api_key,
        enabled=req.enabled,
        units=req.units,
        timeout_seconds=req.timeout_seconds,
        admin_id=admin["id"],
    )
    log_activity(
        "admin",
        admin["id"],
        "WEATHER_CONFIG_UPDATED",
        f"Updated Weather API provider={req.provider}, enabled={req.enabled}, key_updated={bool(req.api_key and req.api_key.strip())}",
    )
    return {"status": "updated", "config": updated}


@router.post("/weather-config/test")
async def test_weather_api(location: str = "Bengaluru,IN", admin: dict = Depends(require_admin)):
    result = await test_weather_connection(test_location=location)
    log_activity(
        "admin",
        admin["id"],
        "WEATHER_CONNECTION_TEST",
        f"Tested location={location}, connected={result['connected']}",
    )
    return result


@router.get("/weather-errors")
def get_weather_errors(admin: dict = Depends(require_admin)):
    conn = get_connection()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM api_error_logs WHERE service = 'weather' ORDER BY id DESC LIMIT 50"
        ).fetchall()
    ]
    conn.close()
    return {"errors": rows}


@router.get("/farmers")
def list_farmers(admin: dict = Depends(require_admin)):
    conn = get_connection()
    rows = [
        dict(r)
        for r in conn.execute(
            """
            SELECT fu.id, fu.name, fu.email, fu.phone, fu.preferred_language, fu.is_active,
                   fu.created_at, fu.last_login_at,
                   fp.village_district, fp.state, fp.experience_years,
                   (SELECT COUNT(*) FROM crop_recommendation_history crh WHERE crh.farmer_id = fu.id) AS recommendation_count
            FROM farmer_users fu
            LEFT JOIN farmer_profiles fp ON fp.farmer_id = fu.id
            ORDER BY fu.id DESC
            """
        ).fetchall()
    ]
    conn.close()
    return {"farmers": rows}


@router.patch("/farmers/{farmer_id}/toggle-active")
def toggle_farmer_active(farmer_id: int, admin: dict = Depends(require_admin)):
    conn = get_connection()
    row = conn.execute("SELECT id, is_active, email FROM farmer_users WHERE id = ?", (farmer_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Farmer not found.")
    new_val = 0 if row["is_active"] else 1
    conn.execute("UPDATE farmer_users SET is_active = ? WHERE id = ?", (new_val, farmer_id))
    conn.commit()
    conn.close()
    log_activity("admin", admin["id"], "FARMER_STATUS_CHANGED", f"Farmer {row['email']} active={bool(new_val)}")
    return {"farmer_id": farmer_id, "is_active": bool(new_val)}


@router.get("/activity")
def get_application_activity(admin: dict = Depends(require_admin)):
    conn = get_connection()
    activities = [
        dict(r)
        for r in conn.execute("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 50").fetchall()
    ]
    weather_logs = [
        dict(r)
        for r in conn.execute("SELECT * FROM weather_records ORDER BY id DESC LIMIT 20").fetchall()
    ]
    conn.close()
    return {"activities": activities, "recent_weather_fetches": weather_logs}


@router.get("/settings")
def get_app_settings(admin: dict = Depends(require_admin)):
    conn = get_connection()
    rows = conn.execute(
        "SELECT key, value, updated_at FROM application_settings WHERE is_secret = 0"
    ).fetchall()
    conn.close()
    return {"settings": {r["key"]: r["value"] for r in rows}}


@router.put("/settings")
def update_app_settings(req: AppSettingsUpdateRequest, admin: dict = Depends(require_admin)):
    now = utc_now()
    conn = get_connection()
    updates = [
        ("default_language", req.default_language),
        ("maintenance_mode", "true" if req.maintenance_mode else "false"),
        ("app_name", req.app_name.strip()),
    ]
    for k, v in updates:
        conn.execute(
            """
            INSERT INTO application_settings (key, value, is_secret, updated_by_admin_id, updated_at)
            VALUES (?, ?, 0, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by_admin_id = excluded.updated_by_admin_id, updated_at = excluded.updated_at
            """,
            (k, v, admin["id"], now),
        )
    conn.commit()
    conn.close()
    log_activity("admin", admin["id"], "APP_SETTINGS_UPDATED", f"default_language={req.default_language}, maintenance_mode={req.maintenance_mode}")
    return get_app_settings(admin)
