"""Farmer Dashboard, Soil/Weather/ML Recommendation Workflow, Yield, Disease, Guidance & History Routes."""

import json
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile

from app.auth.security import require_farmer
from app.database.db import get_connection, log_activity, utc_now
from app.disease_detection.detector import get_disease_module_status, validate_and_detect_disease
from app.irrigation.guidance import compute_irrigation_guidance, compute_nutrient_guidance
from app.recommendation.recommender import get_crop_model_metrics, recommend_crops
from app.schemas.all_schemas import (
    FarmerProfileUpdateRequest,
    IrrigationGuidanceRequest,
    NutrientGuidanceRequest,
    SoilAndRecommendRequest,
    YieldPredictRequest,
)
from app.weather.weather_service import WeatherServiceError, fetch_live_weather
from app.yield_prediction.predictor import get_yield_model_status, predict_yield

router = APIRouter(prefix="/api/farmer", tags=["Farmer"])


@router.get("/profile")
def get_farmer_profile(farmer: dict = Depends(require_farmer)):
    conn = get_connection()
    prof = conn.execute(
        """
        SELECT fp.*, fu.email, fu.preferred_language, fu.created_at
        FROM farmer_users fu
        LEFT JOIN farmer_profiles fp ON fp.farmer_id = fu.id
        WHERE fu.id = ?
        """,
        (farmer["id"],),
    ).fetchone()
    farms = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM farm_details WHERE farmer_id = ? ORDER BY updated_at DESC",
            (farmer["id"],),
        ).fetchall()
    ]
    conn.close()
    return {"profile": dict(prof) if prof else farmer, "farms": farms}


@router.put("/profile")
def update_farmer_profile(req: FarmerProfileUpdateRequest, farmer: dict = Depends(require_farmer)):
    now = utc_now()
    conn = get_connection()
    conn.execute(
        "UPDATE farmer_users SET name = ?, phone = ?, preferred_language = ? WHERE id = ?",
        (req.full_name.strip(), (req.phone or "").strip() or None, req.preferred_language, farmer["id"]),
    )
    conn.execute(
        """
        INSERT INTO farmer_profiles (farmer_id, full_name, phone, village_district, state, experience_years, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(farmer_id) DO UPDATE SET
            full_name = excluded.full_name,
            phone = excluded.phone,
            village_district = excluded.village_district,
            state = excluded.state,
            experience_years = excluded.experience_years,
            updated_at = excluded.updated_at
        """,
        (
            farmer["id"],
            req.full_name.strip(),
            (req.phone or "").strip() or None,
            (req.village_district or "").strip(),
            (req.state or "").strip(),
            req.experience_years,
            now,
        ),
    )
    conn.commit()
    conn.close()
    log_activity("farmer", farmer["id"], "PROFILE_UPDATED", "Updated farmer profile")
    return get_farmer_profile(farmer)


@router.get("/dashboard")
def get_farmer_dashboard(farmer: dict = Depends(require_farmer)):
    conn = get_connection()
    fid = farmer["id"]

    profile = conn.execute(
        "SELECT * FROM farmer_profiles WHERE farmer_id = ?", (fid,)
    ).fetchone()
    latest_farm = conn.execute(
        "SELECT * FROM farm_details WHERE farmer_id = ? ORDER BY updated_at DESC LIMIT 1", (fid,)
    ).fetchone()
    latest_soil = conn.execute(
        "SELECT * FROM soil_records WHERE farmer_id = ? ORDER BY id DESC LIMIT 1", (fid,)
    ).fetchone()
    latest_weather = conn.execute(
        "SELECT * FROM weather_records WHERE farmer_id = ? AND status = 'success' ORDER BY id DESC LIMIT 1",
        (fid,),
    ).fetchone()

    rec_count = conn.execute(
        "SELECT COUNT(*) FROM crop_recommendation_history WHERE farmer_id = ?", (fid,)
    ).fetchone()[0]
    yield_count = conn.execute(
        "SELECT COUNT(*) FROM yield_prediction_history WHERE farmer_id = ?", (fid,)
    ).fetchone()[0]
    disease_count = conn.execute(
        "SELECT COUNT(*) FROM disease_detection_history WHERE farmer_id = ?", (fid,)
    ).fetchone()[0]

    recent_recs = conn.execute(
        """
        SELECT crh.id, crh.recommended_crop, crh.confidence, crh.top_3_json, crh.xai_explanation_json, crh.created_at,
               sr.farm_location, sr.soil_type, sr.farm_size_hectares, sr.irrigation_method,
               sr.nitrogen, sr.phosphorus, sr.potassium, sr.ph,
               wr.temperature_c, wr.humidity_pct, wr.rainfall_mm, wr.wind_speed_kmh, wr.weather_condition,
               yph.predicted_yield_t_ha, yph.total_farm_yield_tonnes
        FROM crop_recommendation_history crh
        JOIN soil_records sr ON crh.soil_record_id = sr.id
        JOIN weather_records wr ON crh.weather_record_id = wr.id
        LEFT JOIN yield_prediction_history yph ON crh.yield_prediction_id = yph.id
        WHERE crh.farmer_id = ?
        ORDER BY crh.id DESC LIMIT 5
        """,
        (fid,),
    ).fetchall()
    conn.close()

    parsed_recs = []
    for r in recent_recs:
        d = dict(r)
        d["top_3_crops"] = json.loads(d.pop("top_3_json"))
        d["xai"] = json.loads(d.pop("xai_explanation_json"))
        parsed_recs.append(d)

    return {
        "farmer": farmer,
        "profile": dict(profile) if profile else None,
        "latest_farm": dict(latest_farm) if latest_farm else None,
        "latest_soil": dict(latest_soil) if latest_soil else None,
        "latest_weather": dict(latest_weather) if latest_weather else None,
        "stats": {
            "total_recommendations": rec_count,
            "total_yield_predictions": yield_count,
            "total_disease_scans": disease_count,
        },
        "recent_recommendations": parsed_recs,
    }


@router.get("/farms")
def get_farmer_farms(farmer: dict = Depends(require_farmer)):
    conn = get_connection()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM farm_details WHERE farmer_id = ? ORDER BY updated_at DESC",
            (farmer["id"],),
        ).fetchall()
    ]
    conn.close()
    return {"farms": rows}


@router.get("/weather")
async def get_weather_for_location(
    location: str = Query(default="", max_length=120),
    lat: float | None = Query(default=None, ge=-90, le=90),
    lon: float | None = Query(default=None, ge=-180, le=180),
    farmer: dict = Depends(require_farmer),
):
    try:
        return await fetch_live_weather(location=location, farmer_id=farmer["id"], lat=lat, lon=lon)
    except WeatherServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        )


@router.post("/recommend")
async def create_crop_recommendation(
    req: SoilAndRecommendRequest,
    farmer: dict = Depends(require_farmer),
):
    """
    Exact workflow:
    1. Farmer submits farm location, soil NPK+pH, soil type, farm size, irrigation method.
    2. Backend fetches weather automatically via Admin-configured Weather API.
    3. Combines soil + weather and runs RandomForestClassifier + XAI.
    4. Runs RandomForestRegressor yield prediction for top crop (if trained model exists).
    5. Persists farm, soil, weather, yield, and recommendation records in SQLite.
    """
    fid = farmer["id"]

    # Step 1: Fetch real weather from Admin-configured API (no manual input or fake fallback)
    try:
        weather = await fetch_live_weather(location=req.farm_location, farmer_id=fid)
    except WeatherServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        )

    # Step 2: Run Crop Classifier + XAI
    rec = recommend_crops(
        nitrogen=req.nitrogen,
        phosphorus=req.phosphorus,
        potassium=req.potassium,
        temperature_c=weather["temperature_c"],
        humidity_pct=weather["humidity_pct"],
        ph=req.ph,
        rainfall_mm=weather["rainfall_mm"],
        top_k=3,
    )

    # Step 3: Run Yield Regressor for recommended crop
    yield_res = predict_yield(
        crop_name=rec["recommended_crop"],
        farm_size_hectares=req.farm_size_hectares,
        nitrogen=req.nitrogen,
        phosphorus=req.phosphorus,
        potassium=req.potassium,
        rainfall_mm=weather["rainfall_mm"],
        temperature_c=weather["temperature_c"],
        irrigation_method=req.irrigation_method,
    )

    # Step 4: Save to SQLite
    now = utc_now()
    conn = get_connection()
    farm_cur = conn.execute(
        """
        INSERT INTO farm_details (farmer_id, farm_name, location, farm_size_hectares, soil_type, irrigation_method, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            fid,
            (req.farm_name or "Primary Farm").strip(),
            weather["resolved_location"],
            req.farm_size_hectares,
            req.soil_type.strip(),
            req.irrigation_method.strip(),
            now,
            now,
        ),
    )
    farm_id = farm_cur.lastrowid

    soil_cur = conn.execute(
        """
        INSERT INTO soil_records (farmer_id, farm_id, nitrogen, phosphorus, potassium, ph, soil_type, farm_location, farm_size_hectares, irrigation_method, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            fid,
            farm_id,
            req.nitrogen,
            req.phosphorus,
            req.potassium,
            req.ph,
            req.soil_type.strip(),
            weather["resolved_location"],
            req.farm_size_hectares,
            req.irrigation_method.strip(),
            now,
        ),
    )
    soil_id = soil_cur.lastrowid

    yield_id = None
    if yield_res.get("available"):
        y_cur = conn.execute(
            """
            INSERT INTO yield_prediction_history (
                farmer_id, crop_name, farm_size_hectares, irrigation_method,
                nitrogen, phosphorus, potassium, temperature_c, rainfall_mm,
                predicted_yield_t_ha, total_farm_yield_tonnes, explanation_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                fid,
                yield_res["crop_name"],
                req.farm_size_hectares,
                req.irrigation_method,
                req.nitrogen,
                req.phosphorus,
                req.potassium,
                weather["temperature_c"],
                weather["rainfall_mm"],
                yield_res["predicted_yield_t_ha"],
                yield_res["total_farm_yield_tonnes"],
                json.dumps(yield_res),
                now,
            ),
        )
        yield_id = y_cur.lastrowid

    rec_cur = conn.execute(
        """
        INSERT INTO crop_recommendation_history (
            farmer_id, soil_record_id, weather_record_id,
            recommended_crop, confidence, top_3_json, xai_explanation_json, yield_prediction_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            fid,
            soil_id,
            weather["weather_record_id"],
            rec["recommended_crop"],
            rec["confidence"],
            json.dumps(rec["top_3_crops"]),
            json.dumps(rec["xai"]),
            yield_id,
            now,
        ),
    )
    recommendation_id = rec_cur.lastrowid
    conn.commit()
    conn.close()

    log_activity(
        "farmer",
        fid,
        "CROP_RECOMMENDED",
        f"Recommended {rec['recommended_crop']} ({rec['confidence_percent']}%) for {weather['resolved_location']}",
    )

    return {
        "recommendation_id": recommendation_id,
        "created_at": now,
        "soil_input": {
            "nitrogen": req.nitrogen,
            "phosphorus": req.phosphorus,
            "potassium": req.potassium,
            "ph": req.ph,
            "soil_type": req.soil_type,
            "farm_location": req.farm_location,
            "farm_size_hectares": req.farm_size_hectares,
            "irrigation_method": req.irrigation_method,
        },
        "weather": weather,
        "recommendation": rec,
        "yield_prediction": yield_res,
    }


@router.post("/yield")
async def predict_farm_yield(req: YieldPredictRequest, farmer: dict = Depends(require_farmer)):
    fid = farmer["id"]
    try:
        weather = await fetch_live_weather(location=req.farm_location, farmer_id=fid)
    except WeatherServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        )

    result = predict_yield(
        crop_name=req.crop_name,
        farm_size_hectares=req.farm_size_hectares,
        nitrogen=req.nitrogen,
        phosphorus=req.phosphorus,
        potassium=req.potassium,
        rainfall_mm=weather["rainfall_mm"],
        temperature_c=weather["temperature_c"],
        irrigation_method=req.irrigation_method,
    )
    if not result.get("available"):
        raise HTTPException(status_code=503, detail=result.get("message", "Yield model unavailable"))

    now = utc_now()
    conn = get_connection()
    cur = conn.execute(
        """
        INSERT INTO yield_prediction_history (
            farmer_id, crop_name, farm_size_hectares, irrigation_method,
            nitrogen, phosphorus, potassium, temperature_c, rainfall_mm,
            predicted_yield_t_ha, total_farm_yield_tonnes, explanation_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            fid,
            result["crop_name"],
            req.farm_size_hectares,
            req.irrigation_method,
            req.nitrogen,
            req.phosphorus,
            req.potassium,
            weather["temperature_c"],
            weather["rainfall_mm"],
            result["predicted_yield_t_ha"],
            result["total_farm_yield_tonnes"],
            json.dumps(result),
            now,
        ),
    )
    yield_id = cur.lastrowid
    conn.commit()
    conn.close()

    log_activity("farmer", fid, "YIELD_PREDICTED", f"Predicted {result['predicted_yield_t_ha']} t/ha for {result['crop_name']}")
    return {"yield_prediction_id": yield_id, "weather": weather, **result}


@router.get("/history")
def get_farmer_history(farmer: dict = Depends(require_farmer)):
    fid = farmer["id"]
    conn = get_connection()
    recs = conn.execute(
        """
        SELECT crh.id, crh.recommended_crop, crh.confidence, crh.top_3_json, crh.xai_explanation_json, crh.created_at,
               sr.nitrogen, sr.phosphorus, sr.potassium, sr.ph, sr.soil_type, sr.farm_location, sr.farm_size_hectares, sr.irrigation_method,
               wr.resolved_location, wr.temperature_c, wr.humidity_pct, wr.rainfall_mm, wr.wind_speed_kmh, wr.weather_condition,
               yph.predicted_yield_t_ha, yph.total_farm_yield_tonnes
        FROM crop_recommendation_history crh
        JOIN soil_records sr ON crh.soil_record_id = sr.id
        JOIN weather_records wr ON crh.weather_record_id = wr.id
        LEFT JOIN yield_prediction_history yph ON crh.yield_prediction_id = yph.id
        WHERE crh.farmer_id = ?
        ORDER BY crh.id DESC
        """,
        (fid,),
    ).fetchall()

    yields = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM yield_prediction_history WHERE farmer_id = ? ORDER BY id DESC",
            (fid,),
        ).fetchall()
    ]
    diseases = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM disease_detection_history WHERE farmer_id = ? ORDER BY id DESC",
            (fid,),
        ).fetchall()
    ]
    conn.close()

    parsed_recs = []
    for r in recs:
        d = dict(r)
        d["top_3_crops"] = json.loads(d.pop("top_3_json"))
        d["xai"] = json.loads(d.pop("xai_explanation_json"))
        parsed_recs.append(d)

    return {
        "recommendations": parsed_recs,
        "yield_predictions": yields,
        "disease_scans": diseases,
    }


@router.post("/guidance/irrigation")
async def get_irrigation_guidance(req: IrrigationGuidanceRequest, farmer: dict = Depends(require_farmer)):
    temp_c = None
    rain_mm = None
    weather_info = None
    if req.farm_location and req.farm_location.strip():
        try:
            weather_info = await fetch_live_weather(location=req.farm_location.strip(), farmer_id=farmer["id"])
            temp_c = weather_info["temperature_c"]
            rain_mm = weather_info["rainfall_mm"]
        except WeatherServiceError as exc:
            raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message})

    guidance = compute_irrigation_guidance(
        crop_name=req.crop_name,
        growth_stage=req.growth_stage,
        irrigation_method=req.irrigation_method,
        farm_size_hectares=req.farm_size_hectares,
        temperature_c=temp_c,
        rainfall_mm=rain_mm,
    )
    return {"weather": weather_info, "guidance": guidance}


@router.post("/guidance/nutrients")
def get_nutrient_guidance(req: NutrientGuidanceRequest, farmer: dict = Depends(require_farmer)):
    return compute_nutrient_guidance(
        crop_name=req.crop_name,
        nitrogen=req.nitrogen,
        phosphorus=req.phosphorus,
        potassium=req.potassium,
        ph=req.ph,
        farm_size_hectares=req.farm_size_hectares,
        soil_type=req.soil_type,
    )


@router.get("/disease/status")
def disease_module_status(farmer: dict = Depends(require_farmer)):
    return get_disease_module_status()


@router.post("/disease/detect")
async def detect_leaf_disease(
    file: UploadFile = File(...),
    selected_crop: str = Form("auto"),
    farmer: dict = Depends(require_farmer),
):
    content = await file.read()
    filename = file.filename or "upload.jpg"
    try:
        result = validate_and_detect_disease(content, filename, selected_crop=selected_crop)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    conn = get_connection()
    conn.execute(
        """
        INSERT INTO disease_detection_history (
            farmer_id, image_filename, file_size_bytes, image_format,
            status, predicted_condition, confidence, treatment_json, error_detail, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            farmer["id"],
            filename,
            len(content),
            result["image_metadata"]["format"],
            result["status"],
            result.get("condition_name"),
            result.get("confidence"),
            json.dumps(result) if result["status"] == "predicted" else None,
            result.get("message") if result["status"] != "predicted" else None,
            utc_now(),
        ),
    )
    conn.commit()
    conn.close()
    log_activity("farmer", farmer["id"], "DISEASE_SCAN", f"Leaf scan '{filename}' -> {result['status']}")
    return result


@router.get("/crops")
def get_supported_crops():
    crop_eval = get_crop_model_metrics()
    yield_eval = get_yield_model_status()
    return {
        "supported_crops": crop_eval.get("classes", []),
        "crop_model": crop_eval.get("metrics", {}),
        "yield_model": yield_eval.get("metrics", {}),
    }
