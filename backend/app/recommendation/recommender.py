"""
Crop Recommendation Inference Service.
Loads the Joblib-saved RandomForestClassifier and connects predictions to the XAI explainer.
"""

import json
from typing import Any, Optional
import joblib
import numpy as np
import pandas as pd

from app.config import ML_EVAL_DIR, ML_MODELS_DIR
from app.xai.explainer import build_xai_explanation

CROP_MODEL_PATH = ML_MODELS_DIR / "crop_model.joblib"
CROP_EVAL_PATH = ML_EVAL_DIR / "crop_evaluation.json"

_CROP_BUNDLE: Optional[dict] = None


def load_crop_model() -> dict:
    global _CROP_BUNDLE
    if _CROP_BUNDLE is None:
        if not CROP_MODEL_PATH.exists():
            raise RuntimeError(
                f"Trained crop model not found at {CROP_MODEL_PATH}. Run ml/training/train_crop_model.py first."
            )
        _CROP_BUNDLE = joblib.load(CROP_MODEL_PATH)
    return _CROP_BUNDLE


def get_crop_model_metrics() -> dict:
    if CROP_EVAL_PATH.exists():
        return json.loads(CROP_EVAL_PATH.read_text(encoding="utf-8"))
    bundle = load_crop_model()
    return {
        "metrics": bundle.get("metrics", {}),
        "classes": bundle.get("classes", []),
        "feature_importance": bundle.get("feature_importance", {}),
    }


def recommend_crops(
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    temperature_c: float,
    humidity_pct: float,
    ph: float,
    rainfall_mm: float,
    top_k: int = 3,
) -> dict[str, Any]:
    bundle = load_crop_model()
    clf = bundle["model"]
    feature_names = bundle["feature_names"]

    x_df = pd.DataFrame(
        [[nitrogen, phosphorus, potassium, temperature_c, humidity_pct, ph, rainfall_mm]],
        columns=feature_names,
    )

    probas = clf.predict_proba(x_df)[0]
    classes = clf.classes_
    ranked_indices = np.argsort(probas)[::-1]

    top_idx = int(ranked_indices[0])
    top_crop = str(classes[top_idx])
    top_confidence = round(float(probas[top_idx]), 4)

    top_k_list = []
    for idx in ranked_indices[:top_k]:
        prob = float(probas[int(idx)])
        top_k_list.append({
            "crop": str(classes[int(idx)]),
            "probability": round(prob, 4),
            "confidence_percent": round(prob * 100, 1),
        })

    xai = build_xai_explanation(
        clf=clf,
        x_df=x_df,
        feature_names=feature_names,
        top_crop=top_crop,
        top_class_idx=top_idx,
        top_confidence=top_confidence,
        top_3=top_k_list,
        crop_stats=bundle.get("crop_feature_stats", {}),
        global_importance=bundle.get("feature_importance", {}),
    )

    return {
        "recommended_crop": top_crop,
        "confidence": top_confidence,
        "confidence_percent": round(top_confidence * 100, 1),
        "top_3_crops": top_k_list,
        "model_metrics": bundle.get("metrics", {}),
        "xai": xai,
        "combined_features": {
            "N": nitrogen,
            "P": phosphorus,
            "K": potassium,
            "temperature": temperature_c,
            "humidity": humidity_pct,
            "ph": ph,
            "rainfall": rainfall_mm,
        },
    }
