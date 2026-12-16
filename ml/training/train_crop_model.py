"""
Trains and evaluates the 22-class RandomForestClassifier for SmartCrop crop recommendation.
Saves the trained model artifact and empirical per-crop feature bounds via Joblib.
"""

import json
from pathlib import Path
import sys
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, f1_score, precision_score, recall_score
from sklearn.model_selection import cross_val_score, train_test_split

ML_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ML_DIR / "preprocessing"))
from inspect_and_clean import CROP_FEATURES, CROP_TARGET, DATASETS_DIR, EVAL_DIR, inspect_and_clean_crop_dataset

SAVED_MODELS_DIR = ML_DIR / "saved_models"
SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
EVAL_DIR.mkdir(parents=True, exist_ok=True)


def compute_crop_feature_stats(df: pd.DataFrame) -> dict:
    """Compute empirical min, p10, median, p90, max per crop from training data."""
    stats = {}
    for crop, group in df.groupby(CROP_TARGET):
        crop_stats = {}
        for col in CROP_FEATURES:
            vals = group[col].astype(float)
            crop_stats[col] = {
                "min": round(float(vals.min()), 2),
                "p10": round(float(np.percentile(vals, 10)), 2),
                "median": round(float(vals.median()), 2),
                "p90": round(float(np.percentile(vals, 90)), 2),
                "max": round(float(vals.max()), 2),
                "mean": round(float(vals.mean()), 2),
                "std": round(float(vals.std(ddof=0)), 2),
            }
        stats[str(crop)] = crop_stats
    return stats


def train_crop_model() -> dict:
    clean_path = DATASETS_DIR / "crop_recommendation_clean.csv"
    if not clean_path.exists():
        inspect_report = inspect_and_clean_crop_dataset()
        if inspect_report.get("status") != "ready":
            raise RuntimeError(f"Crop dataset unavailable: {inspect_report}")

    df = pd.read_csv(clean_path)
    X = df[CROP_FEATURES]
    y = df[CROP_TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=150,
        max_depth=18,
        min_samples_split=2,
        random_state=42,
        n_jobs=1,
    )
    clf.fit(X_train, y_train)

    y_train_pred = clf.predict(X_train)
    y_test_pred = clf.predict(X_test)

    train_acc = float(accuracy_score(y_train, y_train_pred))
    test_acc = float(accuracy_score(y_test, y_test_pred))
    precision_macro = float(precision_score(y_test, y_test_pred, average="macro", zero_division=0))
    recall_macro = float(recall_score(y_test, y_test_pred, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_test, y_test_pred, average="macro", zero_division=0))

    cv_scores = cross_val_score(clf, X, y, cv=5, scoring="accuracy", n_jobs=1)

    feature_importance = {
        feat: round(float(imp), 4)
        for feat, imp in zip(CROP_FEATURES, clf.feature_importances_)
    }

    train_df = X_train.copy()
    train_df[CROP_TARGET] = y_train.values
    crop_stats = compute_crop_feature_stats(train_df)

    bundle = {
        "model": clf,
        "feature_names": CROP_FEATURES,
        "classes": sorted(clf.classes_.tolist()),
        "crop_feature_stats": crop_stats,
        "feature_importance": feature_importance,
        "metrics": {
            "train_accuracy": round(train_acc, 4),
            "test_accuracy": round(test_acc, 4),
            "precision_macro": round(precision_macro, 4),
            "recall_macro": round(recall_macro, 4),
            "f1_macro": round(f1_macro, 4),
            "cv_accuracy_mean": round(float(cv_scores.mean()), 4),
            "cv_accuracy_std": round(float(cv_scores.std()), 4),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "total_samples": int(len(df)),
        },
        "model_info": {
            "algorithm": "RandomForestClassifier",
            "n_estimators": 150,
            "max_depth": 18,
            "random_state": 42,
        },
    }

    model_path = SAVED_MODELS_DIR / "crop_model.joblib"
    joblib.dump(bundle, model_path)

    per_class = classification_report(y_test, y_test_pred, output_dict=True, zero_division=0)
    evaluation = {
        "model_path": str(model_path),
        "feature_names": CROP_FEATURES,
        "classes": bundle["classes"],
        "num_classes": len(bundle["classes"]),
        "metrics": bundle["metrics"],
        "feature_importance": feature_importance,
        "per_class_metrics": {
            k: {m: round(float(v), 4) for m, v in vals.items()}
            for k, vals in per_class.items()
            if isinstance(vals, dict)
        },
    }
    eval_path = EVAL_DIR / "crop_evaluation.json"
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(evaluation, f, indent=2)

    return evaluation


if __name__ == "__main__":
    result = train_crop_model()
    print("Crop Classifier Trained & Evaluated:")
    print(json.dumps(result["metrics"], indent=2))
    print("Feature importance:", result["feature_importance"])
