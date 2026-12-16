"""
Plant Leaf Disease Detection Training Pipeline (Tomato & Rice Leaves Only).
Trains:
1. 6-class RandomForestClassifier (Tomato___Healthy, Tomato___Early_blight, Tomato___Late_blight,
   Rice___Healthy, Rice___Leaf_blast, Rice___Brown_spot)
2. Crop-specific Tomato & Rice RandomForestClassifiers (used when farmer selects Tomato or Rice)
3. Tomato vs Rice crop-identification RandomForestClassifier
4. Supported-Crop Gate RandomForestClassifier (Tomato/Rice vs Unsupported crops: Potato, Maize, Apple, Squash)
5. Per-class OOD centroid distance bounds strictly over Tomato & Rice classes.
"""

import json
import sys
from pathlib import Path
import joblib
import numpy as np
from PIL import Image
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.preprocessing import StandardScaler

ML_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = ML_DIR.parent
sys.path.insert(0, str(ML_DIR / "preprocessing"))
sys.path.insert(0, str(PROJECT_ROOT / "backend"))

from inspect_and_clean import DISEASE_CLASSES, EVAL_DIR, inspect_disease_dataset  # noqa: E402
from app.disease_detection.detector import CROP_GATE_THRESHOLD, extract_leaf_features  # noqa: E402

SAVED_MODELS_DIR = ML_DIR / "saved_models"
SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
EVAL_DIR.mkdir(parents=True, exist_ok=True)

UNSUPPORTED_DIR = ML_DIR / "datasets" / "unsupported_crops"
VALID_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def _load_image_fast(path: Path) -> Image.Image:
    with Image.open(path) as im:
        if im.format == "JPEG":
            im.draft("RGB", (256, 256))
        rgb = im.convert("RGB")
        rgb.thumbnail((256, 256))
        return rgb


def train_disease_model() -> dict:
    inspect_report = inspect_disease_dataset()
    if inspect_report["status"] != "ready":
        eval_report = {
            "status": "dataset_missing",
            "message": (
                "Cannot train Tomato & Rice leaf disease classifier: required Tomato and Rice "
                "leaf image folders were not found in ml/datasets/plant_disease/."
            ),
            "dataset_inspection": inspect_report,
        }
        with open(EVAL_DIR / "disease_evaluation.json", "w", encoding="utf-8") as f:
            json.dump(eval_report, f, indent=2)
        return eval_report

    disease_dir = Path(inspect_report["dataset_dir"])
    X_list, y_list = [], []
    for cls_name in DISEASE_CLASSES:
        cls_dir = disease_dir / cls_name
        for img_path in sorted(cls_dir.iterdir()):
            if img_path.is_file() and img_path.suffix.lower() in VALID_EXTS:
                X_list.append(extract_leaf_features(_load_image_fast(img_path)))
                y_list.append(cls_name)

    X = np.vstack(X_list)
    y = np.array(y_list)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=500,
        class_weight="balanced",
        random_state=42,
        n_jobs=1,
    )
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    acc = float(accuracy_score(y_test, y_pred))
    f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(clf, X, y, cv=cv, scoring="accuracy", n_jobs=1)
    per_class = classification_report(y_test, y_pred, output_dict=True, zero_division=0)

    # Dedicated Tomato-only and Rice-only classifiers
    t_tr = np.array([c.startswith("Tomato") for c in y_train])
    t_te = np.array([c.startswith("Tomato") for c in y_test])
    tomato_clf = RandomForestClassifier(n_estimators=400, class_weight="balanced", random_state=42, n_jobs=1)
    tomato_clf.fit(X_train[t_tr], y_train[t_tr])
    tomato_acc = float(accuracy_score(y_test[t_te], tomato_clf.predict(X_test[t_te])))

    r_tr = np.array([c.startswith("Rice") for c in y_train])
    r_te = np.array([c.startswith("Rice") for c in y_test])
    rice_clf = RandomForestClassifier(n_estimators=400, class_weight="balanced", random_state=42, n_jobs=1)
    rice_clf.fit(X_train[r_tr], y_train[r_tr])
    rice_acc = float(accuracy_score(y_test[r_te], rice_clf.predict(X_test[r_te])))

    # Tomato vs Rice crop identifier
    yc_tr = np.array(["Tomato" if c.startswith("Tomato") else "Rice" for c in y_train])
    yc_te = np.array(["Tomato" if c.startswith("Tomato") else "Rice" for c in y_test])
    crop_id_clf = RandomForestClassifier(n_estimators=300, class_weight="balanced", random_state=42, n_jobs=1)
    crop_id_clf.fit(X_train, yc_tr)
    crop_id_acc = float(accuracy_score(yc_te, crop_id_clf.predict(X_test)))

    # Supported-crop Gate (Tomato/Rice vs Unsupported crops such as Potato, Maize, Apple)
    crop_gate_clf = None
    gate_metrics = {}
    if UNSUPPORTED_DIR.exists():
        Xu_list, yu_list = [], []
        for sub_dir in sorted(UNSUPPORTED_DIR.iterdir()):
            if not sub_dir.is_dir() or sub_dir.name == "Mixed_Healthy_Archive":
                continue
            for img_path in sorted(sub_dir.iterdir()):
                if img_path.is_file() and img_path.suffix.lower() in VALID_EXTS:
                    Xu_list.append(extract_leaf_features(_load_image_fast(img_path)))
                    yu_list.append(sub_dir.name)
        if Xu_list:
            Xu = np.vstack(Xu_list)
            yu = np.array(yu_list)
            Xu_tr, Xu_te, yu_tr, yu_te = train_test_split(
                Xu, yu, test_size=0.2, random_state=42, stratify=yu
            )
            Xg_tr = np.vstack([X_train, Xu_tr])
            yg_tr = np.array([1] * len(X_train) + [0] * len(Xu_tr))
            Xg_te = np.vstack([X_test, Xu_te])
            yg_te = np.array([1] * len(X_test) + [0] * len(Xu_te))
            crop_gate_clf = RandomForestClassifier(
                n_estimators=400, class_weight="balanced", random_state=42, n_jobs=1
            )
            crop_gate_clf.fit(Xg_tr, yg_tr)
            gate_probs = crop_gate_clf.predict_proba(Xg_te)[:, 1]
            gate_preds = (gate_probs >= CROP_GATE_THRESHOLD).astype(int)
            gate_metrics = {
                "gate_accuracy": round(float(accuracy_score(yg_te, gate_preds)), 4),
                "supported_pass_rate": round(float(np.mean(crop_gate_clf.predict_proba(X_test)[:, 1] >= CROP_GATE_THRESHOLD)), 4),
                "unsupported_reject_rate": round(float(np.mean(crop_gate_clf.predict_proba(Xu_te)[:, 1] < CROP_GATE_THRESHOLD)), 4),
                "unsupported_samples": int(len(Xu)),
            }

    # Fit Out-of-Distribution (OOD) per-class leaf centroid distance bounds (Tomato & Rice ONLY)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X_train)
    centroid_list = []
    class_thresholds = []
    for cls_name in clf.classes_:
        mask = y_train == cls_name
        cls_vecs = X_scaled[mask]
        centroid = cls_vecs.mean(axis=0).astype(np.float32)
        cls_dists = np.linalg.norm(cls_vecs - centroid[None, :], axis=1)
        centroid_list.append(centroid)
        class_thresholds.append(float(np.percentile(cls_dists, 98)) * 1.10)

    centroid_matrix = np.vstack(centroid_list)
    thresholds_arr = np.array(class_thresholds, dtype=np.float32)

    model_path = SAVED_MODELS_DIR / "disease_model.joblib"
    metrics = {
        "test_accuracy": round(acc, 4),
        "f1_macro": round(f1, 4),
        "cv_accuracy_mean": round(float(cv_scores.mean()), 4),
        "cv_accuracy_std": round(float(cv_scores.std()), 4),
        "tomato_only_accuracy": round(tomato_acc, 4),
        "rice_only_accuracy": round(rice_acc, 4),
        "crop_id_accuracy": round(crop_id_acc, 4),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "total_samples": int(len(X)),
        **gate_metrics,
    }
    bundle = {
        "model": clf,
        "tomato_model": tomato_clf,
        "rice_model": rice_clf,
        "crop_id_model": crop_id_clf,
        "crop_gate_model": crop_gate_clf,
        "crop_gate_threshold": CROP_GATE_THRESHOLD,
        "ood_scaler": scaler,
        "ood_centroids": centroid_matrix,
        "ood_class_thresholds": thresholds_arr,
        "supported_crops": ["Tomato", "Rice"],
        "classes": clf.classes_.tolist(),
        "metrics": metrics,
        "dataset_sources": [
            "spMohanty/PlantVillage-Dataset (Tomato healthy, Early blight, Late blight)",
            "pratikkayal/PlantDoc-Dataset (Tomato field leaf photos)",
            "aldrin233/RiceDiseases-DataSet (Rice Leaf blast, Brown spot)",
            "bvsteja117/Rice-Disease-Detection- (Healthy Rice Leaf, Leaf Blast, Brown Spot)",
        ],
    }
    joblib.dump(bundle, model_path)

    eval_report = {
        "status": "trained",
        "supported_crops": ["Tomato", "Rice"],
        "model_path": str(model_path),
        "classes": bundle["classes"],
        "class_image_counts": inspect_report["class_image_counts"],
        "metrics": metrics,
        "ood_class_thresholds": [round(float(v), 3) for v in thresholds_arr],
        "per_class_metrics": {
            k: {m: round(float(v), 4) for m, v in vals.items()}
            for k, vals in per_class.items()
            if isinstance(vals, dict)
        },
    }
    with open(EVAL_DIR / "disease_evaluation.json", "w", encoding="utf-8") as f:
        json.dump(eval_report, f, indent=2)
    return eval_report


if __name__ == "__main__":
    res = train_disease_model()
    print(json.dumps(res, indent=2))
