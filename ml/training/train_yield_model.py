"""
Trains and evaluates the RandomForestRegressor for crop yield prediction (tonnes/hectare).
Uses OneHotEncoder for crop_id inside a Scikit-learn Pipeline and shuffled K-fold CV.
"""

import json
from pathlib import Path
import sys
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ML_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ML_DIR / "preprocessing"))
from inspect_and_clean import DATASETS_DIR, EVAL_DIR, YIELD_FEATURES, YIELD_TARGET, inspect_and_clean_yield_dataset

SAVED_MODELS_DIR = ML_DIR / "saved_models"
SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
EVAL_DIR.mkdir(parents=True, exist_ok=True)

CROP_INDEX_MAP = {
    "rice": 0,
    "maize": 1,
    "chickpea": 2,
    "kidneybeans": 3,
    "pigeonpeas": 4,
    "mothbeans": 5,
    "mungbean": 6,
    "blackgram": 7,
    "lentil": 8,
    "pomegranate": 9,
    "banana": 10,
    "mango": 11,
    "grapes": 12,
    "watermelon": 13,
    "muskmelon": 14,
    "apple": 15,
    "orange": 16,
    "papaya": 17,
    "coconut": 18,
    "cotton": 19,
    "jute": 20,
    "coffee": 21,
}

IRRIGATION_FACTOR_MAP = {
    "rainfed": 0.80,
    "canal": 1.00,
    "flood": 1.00,
    "furrow": 1.00,
    "sprinkler": 1.15,
    "drip": 1.25,
}


def train_yield_model() -> dict:
    clean_path = DATASETS_DIR / "crop_yield_clean.csv"
    if not clean_path.exists():
        inspect_report = inspect_and_clean_yield_dataset()
        if inspect_report.get("status") != "ready":
            eval_data = {
                "status": "dataset_missing",
                "required_columns": YIELD_FEATURES + [YIELD_TARGET],
                "details": inspect_report,
            }
            with open(EVAL_DIR / "yield_evaluation.json", "w", encoding="utf-8") as f:
                json.dump(eval_data, f, indent=2)
            return eval_data

    df = pd.read_csv(clean_path)
    X = df[YIELD_FEATURES]
    y = df[YIELD_TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=df["crop_id"]
    )

    numeric_features = [f for f in YIELD_FEATURES if f != "crop_id"]
    preprocessor = ColumnTransformer(
        transformers=[
            ("crop", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["crop_id"]),
            ("num", "passthrough", numeric_features),
        ]
    )

    pipeline = Pipeline(
        steps=[
            ("preprocess", preprocessor),
            ("regressor", RandomForestRegressor(n_estimators=150, max_depth=18, random_state=42, n_jobs=1)),
        ]
    )
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    r2 = float(r2_score(y_test, y_pred))
    mae = float(mean_absolute_error(y_test, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))

    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    cv_r2 = cross_val_score(pipeline, X, y, cv=cv, scoring="r2", n_jobs=1)

    reg = pipeline.named_steps["regressor"]
    ohe = pipeline.named_steps["preprocess"].named_transformers_["crop"]
    n_crop_cols = len(ohe.get_feature_names_out(["crop_id"]))
    crop_imp = float(reg.feature_importances_[:n_crop_cols].sum())
    num_imps = reg.feature_importances_[n_crop_cols:]
    feature_importance = {"crop_id": round(crop_imp, 4)}
    for feat, imp in zip(numeric_features, num_imps):
        feature_importance[feat] = round(float(imp), 4)

    crop_id_to_name = {v: k for k, v in CROP_INDEX_MAP.items()}
    crop_benchmarks = {}
    for cid, grp in df.groupby("crop_id"):
        cname = crop_id_to_name.get(int(cid), f"crop_{cid}")
        crop_benchmarks[cname] = {
            "mean_yield_t_ha": round(float(grp[YIELD_TARGET].mean()), 2),
            "min_yield_t_ha": round(float(grp[YIELD_TARGET].min()), 2),
            "max_yield_t_ha": round(float(grp[YIELD_TARGET].max()), 2),
        }

    bundle = {
        "model": pipeline,
        "feature_names": YIELD_FEATURES,
        "crop_index_map": CROP_INDEX_MAP,
        "irrigation_factor_map": IRRIGATION_FACTOR_MAP,
        "crop_benchmarks": crop_benchmarks,
        "feature_importance": feature_importance,
        "metrics": {
            "r2_score": round(r2, 4),
            "mae_t_ha": round(mae, 4),
            "rmse_t_ha": round(rmse, 4),
            "cv_r2_mean": round(float(cv_r2.mean()), 4),
            "cv_r2_std": round(float(cv_r2.std()), 4),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "total_samples": int(len(df)),
        },
        "dataset_note": (
            "Trained on workspace crop_yield.csv (1,320 rows, 22 crop_ids). "
            "Because this CSV originates from baseline agronomic yield curves, replace "
            "ml/datasets/crop_yield.csv with local empirical yield records for production calibration."
        ),
    }

    model_path = SAVED_MODELS_DIR / "yield_model.joblib"
    joblib.dump(bundle, model_path)

    evaluation = {
        "status": "trained",
        "model_path": str(model_path),
        "feature_names": YIELD_FEATURES,
        "target_column": YIELD_TARGET,
        "metrics": bundle["metrics"],
        "feature_importance": feature_importance,
        "dataset_note": bundle["dataset_note"],
    }
    with open(EVAL_DIR / "yield_evaluation.json", "w", encoding="utf-8") as f:
        json.dump(evaluation, f, indent=2)

    return evaluation


if __name__ == "__main__":
    result = train_yield_model()
    print("Yield Regressor Trained & Evaluated:")
    print(json.dumps(result.get("metrics", result), indent=2))
