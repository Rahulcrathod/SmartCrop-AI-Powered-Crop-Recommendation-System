"""
Dataset inspection and preprocessing pipeline for SmartCrop.
Inspects available datasets, checks missing values, duplicates, and invalid bounds,
writes cleaned datasets and an inspection summary report.
"""

import json
import os
from pathlib import Path
import pandas as pd

ML_DIR = Path(__file__).resolve().parent.parent
DATASETS_DIR = ML_DIR / "datasets"
EVAL_DIR = ML_DIR / "evaluation"
EVAL_DIR.mkdir(parents=True, exist_ok=True)

CROP_FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
CROP_TARGET = "label"

YIELD_FEATURES = ["crop_id", "area_acres", "N", "P", "K", "rainfall", "temperature", "irrigation_factor"]
YIELD_TARGET = "yield_tonnes_ha"

DISEASE_CLASSES = [
    "Tomato___Healthy",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Rice___Healthy",
    "Rice___Leaf_blast",
    "Rice___Brown_spot",
]


def inspect_and_clean_crop_dataset() -> dict:
    raw_path = DATASETS_DIR / "crop_recommendation.csv"
    clean_path = DATASETS_DIR / "crop_recommendation_clean.csv"
    if not raw_path.exists():
        return {"status": "missing", "path": str(raw_path)}

    df = pd.read_csv(raw_path)
    initial_rows = len(df)
    missing_counts = {col: int(cnt) for col, cnt in df.isna().sum().items()}
    duplicate_count = int(df.duplicated().sum())

    # Validate required columns
    required = CROP_FEATURES + [CROP_TARGET]
    missing_cols = [c for c in required if c not in df.columns]
    if missing_cols:
        return {"status": "invalid_schema", "missing_columns": missing_cols}

    df = df.dropna(subset=[CROP_TARGET]).copy()
    df[CROP_TARGET] = df[CROP_TARGET].astype(str).str.strip().str.lower()

    # Coerce numeric columns and handle missing numeric values via column median
    for col in CROP_FEATURES:
        df[col] = pd.to_numeric(df[col], errors="coerce")
        if df[col].isna().any():
            df[col] = df[col].fillna(df[col].median())

    # Remove duplicates
    df = df.drop_duplicates()

    # Remove physiologically invalid records
    valid_mask = (
        (df["N"] >= 0) & (df["P"] >= 0) & (df["K"] >= 0)
        & (df["temperature"] >= -10) & (df["temperature"] <= 60)
        & (df["humidity"] >= 0) & (df["humidity"] <= 100)
        & (df["ph"] >= 0) & (df["ph"] <= 14)
        & (df["rainfall"] >= 0)
    )
    invalid_removed = int((~valid_mask).sum())
    df = df[valid_mask].reset_index(drop=True)

    df.to_csv(clean_path, index=False)

    return {
        "status": "ready",
        "source_path": str(raw_path),
        "clean_path": str(clean_path),
        "initial_rows": initial_rows,
        "cleaned_rows": len(df),
        "columns": list(df.columns),
        "input_columns": CROP_FEATURES,
        "target_column": CROP_TARGET,
        "missing_values_found": missing_counts,
        "duplicates_removed": duplicate_count,
        "invalid_rows_removed": invalid_removed,
        "num_classes": int(df[CROP_TARGET].nunique()),
        "classes": sorted(df[CROP_TARGET].unique().tolist()),
        "dataset_note": (
            "Loaded from existing workspace dataset (smartcrop-ai/backend/data/crop_recommendation.csv). "
            "Records represent 22 crop agronomic nutrient and climate profiles (60 samples per crop)."
        ),
    }


def inspect_and_clean_yield_dataset() -> dict:
    raw_path = DATASETS_DIR / "crop_yield.csv"
    clean_path = DATASETS_DIR / "crop_yield_clean.csv"
    if not raw_path.exists():
        return {
            "status": "missing",
            "path": str(raw_path),
            "required_columns": YIELD_FEATURES + [YIELD_TARGET],
        }

    df = pd.read_csv(raw_path)
    initial_rows = len(df)
    missing_counts = {col: int(cnt) for col, cnt in df.isna().sum().items()}
    duplicate_count = int(df.duplicated().sum())

    required = YIELD_FEATURES + [YIELD_TARGET]
    missing_cols = [c for c in required if c not in df.columns]
    if missing_cols:
        return {"status": "invalid_schema", "missing_columns": missing_cols}

    for col in required:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=[YIELD_TARGET]).copy()
    for col in YIELD_FEATURES:
        if df[col].isna().any():
            df[col] = df[col].fillna(df[col].median())

    df = df.drop_duplicates()

    valid_mask = (
        (df["crop_id"] >= 0)
        & (df["area_acres"] > 0)
        & (df["N"] >= 0) & (df["P"] >= 0) & (df["K"] >= 0)
        & (df["rainfall"] >= 0)
        & (df["irrigation_factor"] > 0)
        & (df["yield_tonnes_ha"] > 0)
    )
    invalid_removed = int((~valid_mask).sum())
    df = df[valid_mask].reset_index(drop=True)

    df.to_csv(clean_path, index=False)

    return {
        "status": "ready",
        "source_path": str(raw_path),
        "clean_path": str(clean_path),
        "initial_rows": initial_rows,
        "cleaned_rows": len(df),
        "columns": list(df.columns),
        "input_columns": YIELD_FEATURES,
        "target_column": YIELD_TARGET,
        "missing_values_found": missing_counts,
        "duplicates_removed": duplicate_count,
        "invalid_rows_removed": invalid_removed,
        "dataset_note": (
            "Loaded from existing workspace dataset (smartcrop-ai/backend/data/crop_yield.csv). "
            "Note: This workspace CSV was generated from crop base-yield profiles; replace with empirical "
            "ICAR/state agricultural yield survey data (with matching columns) for field-calibrated predictions."
        ),
    }


def inspect_disease_dataset() -> dict:
    disease_dir = DATASETS_DIR / "plant_disease"
    valid_exts = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
    class_counts = {}
    if disease_dir.exists():
        for cls_name in DISEASE_CLASSES:
            cls_path = disease_dir / cls_name
            if cls_path.is_dir():
                count = sum(1 for f in cls_path.iterdir() if f.is_file() and f.suffix.lower() in valid_exts)
                class_counts[cls_name] = count
            else:
                class_counts[cls_name] = 0
    else:
        for cls_name in DISEASE_CLASSES:
            class_counts[cls_name] = 0

    total_images = sum(class_counts.values())
    ready_classes = sum(1 for c in class_counts.values() if c >= 5)

    return {
        "status": "ready" if ready_classes == len(DISEASE_CLASSES) else "missing",
        "dataset_dir": str(disease_dir),
        "expected_classes": DISEASE_CLASSES,
        "class_image_counts": class_counts,
        "total_images": total_images,
        "ready_classes": ready_classes,
        "required_classes": len(DISEASE_CLASSES),
        "requirements_note": (
            "Place labeled RGB Tomato and Rice leaf images (>= 5 per class, recommended 150+ per class) "
            "into ml/datasets/plant_disease/<condition_folder>/ and run ml/training/train_disease_model.py."
        ),
    }


def run_inspection() -> dict:
    report = {
        "crop_recommendation": inspect_and_clean_crop_dataset(),
        "crop_yield": inspect_and_clean_yield_dataset(),
        "plant_disease": inspect_disease_dataset(),
    }
    report_path = EVAL_DIR / "dataset_inspection.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    return report


if __name__ == "__main__":
    summary = run_inspection()
    print(json.dumps(summary, indent=2))
