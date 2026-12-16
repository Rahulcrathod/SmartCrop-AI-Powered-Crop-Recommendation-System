"""
Crop Yield Prediction Service.
Loads the Joblib-saved RandomForestRegressor pipeline and predicts tonnes/hectare
and total farm harvest based on crop, farm size, soil NPK, irrigation method, and weather.
Clearly marks predictions as baseline model estimates rather than locally verified field yields.
"""

import json
from typing import Any, Optional
import joblib
import pandas as pd

from app.config import ML_EVAL_DIR, ML_MODELS_DIR

YIELD_MODEL_PATH = ML_MODELS_DIR / "yield_model.joblib"
YIELD_EVAL_PATH = ML_EVAL_DIR / "yield_evaluation.json"

_YIELD_BUNDLE: Optional[dict] = None


def load_yield_model() -> Optional[dict]:
    global _YIELD_BUNDLE
    if _YIELD_BUNDLE is None and YIELD_MODEL_PATH.exists():
        _YIELD_BUNDLE = joblib.load(YIELD_MODEL_PATH)
    return _YIELD_BUNDLE


def get_yield_model_status() -> dict:
    if YIELD_EVAL_PATH.exists():
        return json.loads(YIELD_EVAL_PATH.read_text(encoding="utf-8"))
    bundle = load_yield_model()
    if bundle:
        return {"status": "trained", "metrics": bundle.get("metrics", {})}
    return {
        "status": "dataset_missing",
        "required_columns": [
            "crop_id", "area_acres", "N", "P", "K",
            "rainfall", "temperature", "irrigation_factor", "yield_tonnes_ha"
        ],
    }


def predict_yield(
    crop_name: str,
    farm_size_hectares: float,
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    rainfall_mm: float,
    temperature_c: float,
    irrigation_method: str,
) -> dict[str, Any]:
    bundle = load_yield_model()
    if not bundle:
        return {
            "available": False,
            "message": (
                "Yield prediction model is unavailable because no trained yield model was found. "
                "Provide ml/datasets/crop_yield.csv and run ml/training/train_yield_model.py."
            ),
        }

    crop_key = crop_name.strip().lower()
    crop_index_map = bundle["crop_index_map"]
    if crop_key not in crop_index_map:
        return {
            "available": False,
            "message": f"Crop '{crop_name}' is not among the 22 trained yield model crops.",
        }

    crop_id = crop_index_map[crop_key]
    irr_key = irrigation_method.strip().lower()
    irr_map = bundle.get("irrigation_factor_map", {})
    irr_factor = float(irr_map.get(irr_key, 1.0))

    area_acres = round(farm_size_hectares * 2.47105, 2)
    feature_names = bundle["feature_names"]
    x_df = pd.DataFrame(
        [[crop_id, area_acres, nitrogen, phosphorus, potassium, rainfall_mm, temperature_c, irr_factor]],
        columns=feature_names,
    )

    model = bundle["model"]
    pred_t_ha = max(0.1, round(float(model.predict(x_df)[0]), 2))
    total_tonnes = round(pred_t_ha * farm_size_hectares, 2)

    bench = bundle.get("crop_benchmarks", {}).get(crop_key, {})
    mean_bench = bench.get("mean_yield_t_ha")
    diff_pct = round(((pred_t_ha - mean_bench) / mean_bench) * 100, 1) if mean_bench else None

    factors = [
        f"Crop variety ({crop_key.title()}) baseline yield range in training data: {bench.get('min_yield_t_ha', '?')} - {bench.get('max_yield_t_ha', '?')} t/ha.",
        f"Irrigation method '{irrigation_method}' maps to efficiency factor {irr_factor:.2f} in the trained regressor.",
        f"Weather inputs used from live API: {temperature_c}°C temperature and {rainfall_mm} mm precipitation.",
    ]

    calibration_warning = (
        "Baseline Model Estimate Only: This output comes from a Random Forest Regressor trained on "
        "baseline agronomic yield curves (crop_yield.csv), NOT locally calibrated district field-trial data. "
        "Actual local farm yield depends on cultivar, sowing date, pest pressure, and management."
    )

    explanation = (
        f"The Random Forest Regressor estimates {pred_t_ha} tonnes/hectare for {crop_key.title()} "
        f"({total_tonnes} tonnes across {farm_size_hectares} ha / {area_acres} acres) based on baseline agronomic yield curves."
    )

    return {
        "available": True,
        "is_baseline_model_estimate": True,
        "model_source_type": "baseline_agronomic_curves",
        "calibration_warning": calibration_warning,
        "crop_name": crop_key,
        "farm_size_hectares": round(farm_size_hectares, 2),
        "farm_size_acres": area_acres,
        "irrigation_method": irrigation_method,
        "irrigation_factor": irr_factor,
        "temperature_c": temperature_c,
        "rainfall_mm": rainfall_mm,
        "predicted_yield_t_ha": pred_t_ha,
        "total_farm_yield_tonnes": total_tonnes,
        "dataset_mean_t_ha": mean_bench,
        "dataset_min_t_ha": bench.get("min_yield_t_ha"),
        "dataset_max_t_ha": bench.get("max_yield_t_ha"),
        "variance_vs_dataset_mean_pct": diff_pct,
        "explanation": explanation,
        "factors": factors,
        "model_metrics": bundle.get("metrics", {}),
        "dataset_note": bundle.get("dataset_note", ""),
    }
