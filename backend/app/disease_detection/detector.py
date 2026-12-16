"""
Plant Leaf Disease Detection Service (Tomato & Rice Leaves Only).
- Strictly supports Tomato and Rice leaf conditions (6 classes total).
- Validates image format, file size, dimensions, sharpness (blur rejection),
  foliar presence (rejects human faces, animals, objects, and unrelated photos),
  and supported-crop domain gate + OOD bounds (rejects unsupported crops such as Potato, Maize, Apple).
- Enforces minimum 60% confidence threshold: predictions < 60% are flagged as
  'Inconclusive – Low Confidence (Not Confirmed)' with safe non-chemical next steps only.
"""

import io
import json
from functools import lru_cache
from typing import Any

import joblib
import numpy as np
from PIL import Image, UnidentifiedImageError
from scipy.ndimage import gaussian_filter, label, laplace, sobel

from app.config import ML_DATASETS_DIR, ML_EVAL_DIR, ML_MODELS_DIR

DISEASE_MODEL_PATH = ML_MODELS_DIR / "disease_model.joblib"
DISEASE_EVAL_PATH = ML_EVAL_DIR / "disease_evaluation.json"
DISEASE_DATASET_DIR = ML_DATASETS_DIR / "plant_disease"

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MIN_IMAGE_DIM = 64
ALLOWED_FORMATS = {"JPEG", "JPG", "PNG", "WEBP", "BMP"}

CONFIDENCE_THRESHOLD = 0.60
MIN_GREEN_FRAC = 0.065
MIN_LEAF_HUE_FRAC = 0.035
BLUR_LAP_THRESHOLD = 0.000085
BLUR_SOFT_LAP_THRESHOLD = 0.00014
BLUR_TENENGRAD_THRESHOLD = 0.0028
CROP_GATE_THRESHOLD = 0.40

NON_SUITABLE_MESSAGE = (
    "This image is not suitable for disease detection. "
    "Please upload a clear Tomato or Rice leaf image."
)

INCONCLUSIVE_TITLE = "Inconclusive – Low Confidence (Not Confirmed)"

SUPPORTED_CONDITIONS = [
    {
        "class_id": "Tomato___Healthy",
        "crop": "Tomato",
        "condition_name": "Healthy Tomato Leaf",
        "pathogen_type": "None (Healthy)",
        "symptoms": "Uniform green chlorophyll pigmentation across the leaflet without necrotic spots, yellow halos, or water-soaked lesions.",
        "management_guidance": "No disease treatment required. Continue routine scouting, balanced NPK nutrition, and avoid evening overhead irrigation.",
        "safe_next_steps": [
            "No spray or chemical treatment is needed.",
            "Continue weekly scouting of lower and middle leaves.",
            "Maintain consistent soil moisture and balanced nutrition.",
        ],
        "reference_source": "ICAR-IIVR Good Agronomic Scouting Practice",
    },
    {
        "class_id": "Tomato___Early_blight",
        "crop": "Tomato",
        "condition_name": "Tomato Early Blight (Alternaria solani)",
        "pathogen_type": "Fungal",
        "symptoms": "Dark brown concentric target-spot rings with yellow chlorotic halos, typically starting on older lower leaves.",
        "management_guidance": "Prune heavily affected lower leaves, avoid overhead watering, maintain plant spacing for airflow, and consult local KVK for approved management.",
        "safe_next_steps": [
            "Inspect lower older leaves for dark concentric target-ring spots with yellow halos.",
            "Carefully remove and dispose of severely infected lower leaves away from the field.",
            "Switch from overhead watering to root-zone/drip irrigation in the morning.",
            "Consult your local Krishi Vigyan Kendra (KVK) before applying any crop protection product.",
        ],
        "reference_source": "ICAR-IIVR / Extension Plant Pathology Guidelines",
    },
    {
        "class_id": "Tomato___Late_blight",
        "crop": "Tomato",
        "condition_name": "Tomato Late Blight (Phytophthora infestans)",
        "pathogen_type": "Oomycete",
        "symptoms": "Irregular water-soaked dark green to brownish-black leaf lesions, often spreading from margins with pale growth underneath in humid weather.",
        "management_guidance": "Isolate or remove severely blighted foliage promptly, improve canopy ventilation, stop evening sprinkler irrigation, and seek urgent agronomy advice.",
        "safe_next_steps": [
            "Check leaf margins and undersides for water-soaked dark blotches or pale whitish growth.",
            "Remove heavily infected leaves immediately and avoid working in wet foliage to reduce spread.",
            "Stop evening sprinkler irrigation and improve airflow between rows.",
            "Seek prompt verification from a local agronomist or KVK, as late blight spreads rapidly in cool humid weather.",
        ],
        "reference_source": "ICAR / FAO Solanaceous Crop Protection Manual",
    },
    {
        "class_id": "Rice___Healthy",
        "crop": "Rice",
        "condition_name": "Healthy Rice Leaf",
        "pathogen_type": "None (Healthy)",
        "symptoms": "Uniform green leaf blade with intact parallel venation and no spindle lesions, brown spots, or marginal blighting.",
        "management_guidance": "No disease intervention needed. Maintain recommended field water depth, split nitrogen timing, and periodic pest scouting.",
        "safe_next_steps": [
            "No treatment or spray is required.",
            "Maintain recommended water depth and split nitrogen application rather than excess single doses.",
            "Continue periodic field scouting at tillering and panicle initiation stages.",
        ],
        "reference_source": "ICAR-NRRI Rice Crop Health Advisory",
    },
    {
        "class_id": "Rice___Leaf_blast",
        "crop": "Rice",
        "condition_name": "Rice Leaf Blast (Magnaporthe oryzae)",
        "pathogen_type": "Fungal",
        "symptoms": "Spindle- or diamond-shaped leaf lesions with grayish-white centers and reddish-brown margins.",
        "management_guidance": "Avoid excessive split urea top-dressing, keep steady shallow standing water rather than drought stress, and consult local KVK for blast management.",
        "safe_next_steps": [
            "Look closely for diamond/spindle-shaped spots with pale gray centers and reddish-brown borders.",
            "Pause excess nitrogen (urea) top-dressing until symptoms are reviewed.",
            "Maintain steady field water levels and clear bund weeds that harbor inoculum.",
            "Contact your local KVK or agriculture extension officer for confirmed blast advisory.",
        ],
        "reference_source": "ICAR-NRRI (National Rice Research Institute)",
    },
    {
        "class_id": "Rice___Brown_spot",
        "crop": "Rice",
        "condition_name": "Rice Brown Spot (Bipolaris oryzae)",
        "pathogen_type": "Fungal",
        "symptoms": "Circular to oval dark-brown lesions scattered across the leaf blade, often surrounded by a faint yellow halo on stressed or nutrient-deficient plants.",
        "management_guidance": "Check soil potassium/nitrogen balance and water stress, remove heavily blighted debris after harvest, and verify management options with local extension staff.",
        "safe_next_steps": [
            "Check leaves for scattered oval brown spots (distinct from diamond-shaped gray-centered blast lesions).",
            "Review soil fertility (especially potassium and nitrogen balance) and avoid prolonged moisture stress.",
            "Use certified healthy seed for future sowing and consult local KVK for field-level advice.",
        ],
        "reference_source": "ICAR-NRRI / IRRI Rice Knowledge Bank",
    },
]

_CONDITION_MAP = {c["class_id"]: c for c in SUPPORTED_CONDITIONS}

INCONCLUSIVE_SAFE_NEXT_STEPS = [
    "Do NOT apply fungicides or chemical sprays based on an unconfirmed scan.",
    "Retake a sharp, close-up photo of a single Tomato or Rice leaf in natural daylight against a plain background.",
    "Inspect both upper and lower leaf surfaces visually for clear spots, rings, or mold.",
    "Consult a local Krishi Vigyan Kendra (KVK) or agronomist for laboratory or field confirmation.",
]


@lru_cache(maxsize=2)
def _load_bundle(mtime: float) -> dict[str, Any]:
    return joblib.load(DISEASE_MODEL_PATH)


def compute_foliar_metrics(image: Image.Image) -> dict[str, float]:
    """Compute sharpness, foliar coverage, skin-tone, and lesion color metrics."""
    rgb256 = image.convert("RGB").resize((256, 256))
    gray256 = np.asarray(rgb256.convert("L"), dtype=np.float32) / 255.0
    lap256 = laplace(gray256)
    lap_var = float(np.var(lap256))

    gx256 = sobel(gray256, axis=1)
    gy256 = sobel(gray256, axis=0)
    tenengrad = float(np.mean(gx256 ** 2 + gy256 ** 2))

    rgb = rgb256.resize((128, 128))
    arr = np.asarray(rgb, dtype=np.float32) / 255.0
    hsv = np.asarray(rgb.convert("HSV"), dtype=np.float32) / 255.0
    ycbcr = np.asarray(rgb.convert("YCbCr"), dtype=np.float32)

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    fg_mask = (hsv[:, :, 1] > 0.12) & (hsv[:, :, 2] > 0.06) & (hsv[:, :, 2] < 0.94)
    if float(np.mean(fg_mask)) >= 0.08:
        # Map 128 mask to 256 for foreground sharpness
        fg256 = np.repeat(np.repeat(fg_mask, 2, axis=0), 2, axis=1)
        fg_lap_var = float(np.var(lap256[fg256]))
    else:
        fg_lap_var = lap_var

    exg = 2.0 * g - r - b
    green_frac = float(np.mean((exg > 0.03) & (g > 0.14)))
    leaf_hue_frac = float(np.mean((hsv[:, :, 0] >= 0.11) & (hsv[:, :, 0] <= 0.48) & (hsv[:, :, 1] > 0.12)))

    # Human skin detector (warm YCbCr + RGB dominance, avoids gray studio backgrounds)
    cb, cr = ycbcr[:, :, 1], ycbcr[:, :, 2]
    skin_mask = (
        (r > 0.38) & (g > 0.16) & (b > 0.08)
        & (r > g * 1.12) & (r > b * 1.20)
        & ((r - np.minimum(g, b)) > 0.12)
        & (cb >= 77.0) & (cb <= 125.0)
        & (cr >= 137.0) & (cr <= 173.0)
    )
    skin_frac = float(np.mean(skin_mask))
    center_skin_frac = float(np.mean(skin_mask[24:104, 24:104]))

    red_fruit_frac = float(np.mean((r > 0.42) & (r > g * 1.45) & (r > b * 1.60)))
    blue_nonleaf_frac = float(np.mean((b > r * 1.15) & (b > g * 1.08) & (b > 0.25)))
    yellow_frac = float(np.mean((r > 0.42) & (g > 0.38) & (b < 0.32)))
    brown_frac = float(np.mean((r > 0.22) & (r > g * 1.06) & (b < 0.28)))
    rgb_std_mean = float(arr.reshape(-1, 3).std(axis=0).mean())

    c_gray = 0.299 * r[32:96, 32:96] + 0.587 * g[32:96, 32:96] + 0.114 * b[32:96, 32:96]
    gx_raw = float(np.abs(np.diff(c_gray, axis=1)).mean())
    gy_raw = float(np.abs(np.diff(c_gray, axis=0)).mean())

    return {
        "lap_var": round(lap_var, 6),
        "fg_lap_var": round(fg_lap_var, 6),
        "tenengrad": round(tenengrad, 6),
        "green_frac": round(green_frac, 4),
        "leaf_hue_frac": round(leaf_hue_frac, 4),
        "skin_frac": round(skin_frac, 4),
        "center_skin_frac": round(center_skin_frac, 4),
        "red_fruit_frac": round(red_fruit_frac, 4),
        "blue_nonleaf_frac": round(blue_nonleaf_frac, 4),
        "yellow_frac": round(yellow_frac, 4),
        "brown_frac": round(brown_frac, 4),
        "rgb_std_mean": round(rgb_std_mean, 4),
        "gx_raw": round(gx_raw, 4),
        "gy_raw": round(gy_raw, 4),
    }


def extract_leaf_features(image: Image.Image) -> np.ndarray:
    """
    Extract 120-dim foreground-masked color, chromaticity, HSV histogram,
    DoG/gradient orientation, and spot-morphology features (shared with training).
    """
    rgb = image.convert("RGB").resize((128, 128))
    arr = np.asarray(rgb, dtype=np.float32) / 255.0
    hsv = np.asarray(rgb.convert("HSV"), dtype=np.float32) / 255.0

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    fg_mask = (
        (hsv[:, :, 1] > 0.12)
        & (hsv[:, :, 2] > 0.06)
        & (hsv[:, :, 2] < 0.94)
        & (~((b > r * 1.15) & (b > g * 1.08)))
    )
    if float(np.mean(fg_mask)) < 0.08:
        fg_mask = np.ones((128, 128), dtype=bool)

    fg_rgb = arr[fg_mask]
    fg_hsv = hsv[fg_mask]

    s_rgb = arr.sum(axis=2, keepdims=True) + 1e-4
    chrom = arr / s_rgb
    fg_chrom = chrom[fg_mask]

    h_hist, _ = np.histogram(fg_hsv[:, 0], bins=16, range=(0.0, 1.0), density=True)
    s_hist, _ = np.histogram(fg_hsv[:, 1], bins=8, range=(0.0, 1.0), density=True)
    v_hist, _ = np.histogram(fg_hsv[:, 2], bins=8, range=(0.0, 1.0), density=True)

    fr, fg, fb = fg_rgb[:, 0], fg_rgb[:, 1], fg_rgb[:, 2]
    fg_exg = 2.0 * fg - fr - fb
    fg_green = float(np.mean((fg_exg > 0.05) & (fg > 0.20)))
    fg_yellow = float(np.mean((fr > 0.42) & (fg > 0.38) & (fb < 0.32)))
    fg_brown = float(np.mean((fr > 0.22) & (fr > fg * 1.06) & (fb < 0.28)))
    fg_dark_lesion = float(np.mean((fr < 0.28) & (fg < 0.28) & (fb < 0.25)))
    fg_gray_center = float(np.mean((np.abs(fr - fg) < 0.08) & (fr > 0.45) & (fg > 0.45) & (fb > 0.40)))
    exg_q = np.percentile(fg_exg, np.linspace(10, 90, 9))

    rg = fr - fg
    by = 0.5 * (fr + fg) - fb
    opp_stats = np.array([rg.mean(), rg.std(), by.mean(), by.std()], dtype=np.float32)

    ys, xs = np.where(fg_mask)
    h_span = (ys.max() - ys.min() + 1) / 128.0
    w_span = (xs.max() - xs.min() + 1) / 128.0
    aspect = min(h_span, w_span) / max(h_span, w_span, 1e-3)
    fill = float(np.mean(fg_mask))

    gray = 0.299 * r + 0.587 * g + 0.114 * b
    gx = sobel(gray, axis=1)
    gy = sobel(gray, axis=0)
    mag = np.hypot(gx, gy)
    ang = (np.arctan2(gy, gx) + np.pi) / (2.0 * np.pi)
    ori_hist, _ = np.histogram(
        ang[fg_mask], bins=8, range=(0.0, 1.0), weights=mag[fg_mask] + 1e-6, density=True
    )
    lap_energy = float(np.var(laplace(gray)))
    edge_density = float(np.mean(mag[fg_mask] > 0.35))
    dog1 = np.abs(gaussian_filter(gray, 1.0) - gaussian_filter(gray, 2.5))
    dog2 = np.abs(gaussian_filter(gray, 2.0) - gaussian_filter(gray, 5.0))

    d1 = float(np.abs(gray[:, 1:] - gray[:, :-1]).mean())
    d2 = float(np.abs(gray[1:, :] - gray[:-1, :]).mean())
    d4x = float(np.abs(gray[:, 4:] - gray[:, :-4]).mean())
    d4y = float(np.abs(gray[4:, :] - gray[:-4, :]).mean())

    center_mask = np.zeros((128, 128), dtype=bool)
    center_mask[24:104, 24:104] = True
    c_fg = fg_mask & center_mask
    o_fg = fg_mask & (~center_mask)
    c_brown = float(np.mean((r > g * 1.06) & (b < 0.28) & c_fg))
    o_brown = float(np.mean((r > g * 1.06) & (b < 0.28) & o_fg))

    spot_mask = fg_mask & (r > g * 1.05) & (b < 0.30)
    _, n_spots = label(spot_mask)
    spot_frac = float(np.mean(spot_mask))

    return np.concatenate([
        fg_rgb.mean(axis=0),
        fg_rgb.std(axis=0),
        fg_chrom.mean(axis=0),
        fg_chrom.std(axis=0),
        np.percentile(fg_chrom, [15, 50, 85], axis=0).flatten().astype(np.float32),
        h_hist.astype(np.float32),
        s_hist.astype(np.float32),
        v_hist.astype(np.float32),
        np.array([
            fg_green,
            fg_yellow,
            fg_brown,
            fg_dark_lesion,
            fg_gray_center,
            aspect,
            fill,
            lap_energy,
            edge_density,
            float(dog1[fg_mask].mean()),
            float(dog1[fg_mask].std()),
            float(dog2[fg_mask].mean()),
            d1,
            d2,
            d4x,
            d4y,
            c_brown,
            o_brown,
            n_spots / 100.0,
            spot_frac,
        ], dtype=np.float32),
        exg_q.astype(np.float32),
        opp_stats,
        ori_hist.astype(np.float32),
    ])


def get_disease_module_status() -> dict[str, Any]:
    model_exists = DISEASE_MODEL_PATH.exists()
    eval_info = {}
    if DISEASE_EVAL_PATH.exists():
        eval_info = json.loads(DISEASE_EVAL_PATH.read_text(encoding="utf-8"))

    return {
        "model_ready": model_exists,
        "model_path": str(DISEASE_MODEL_PATH),
        "dataset_dir": str(DISEASE_DATASET_DIR),
        "supported_crops": ["Tomato", "Rice"],
        "supported_conditions_count": len(SUPPORTED_CONDITIONS),
        "supported_conditions": SUPPORTED_CONDITIONS,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "max_image_size_mb": 5,
        "allowed_formats": sorted(ALLOWED_FORMATS),
        "evaluation": eval_info,
        "missing_resources_guidance": None if model_exists else {
            "reason": "No trained Tomato & Rice leaf disease classification model is present.",
            "required_dataset": "Labeled Tomato & Rice leaf images in ml/datasets/plant_disease/.",
            "expected_folder_structure": [str(DISEASE_DATASET_DIR / c["class_id"]) for c in SUPPORTED_CONDITIONS],
            "training_command": "python ml/training/train_disease_model.py",
        },
    }


def _build_visual_explanation(condition_info: dict[str, Any], foliar: dict[str, float], confidence_pct: float) -> str:
    crop = condition_info["crop"]
    cond = condition_info["condition_name"]
    cues = [f"{round(foliar['green_frac'] * 100, 1)}% green foliage"]
    if foliar["yellow_frac"] >= 0.05:
        cues.append(f"{round(foliar['yellow_frac'] * 100, 1)}% yellowing/chlorosis")
    if foliar["brown_frac"] >= 0.04:
        cues.append(f"{round(foliar['brown_frac'] * 100, 1)}% brown lesion area")
    cue_text = ", ".join(cues)
    return (
        f"The Random Forest leaf classifier matched {cond} for {crop} with {confidence_pct}% confidence "
        f"based on measured foliar texture and color cues ({cue_text}). "
        "This indicates visual pattern similarity to training examples; confirm symptoms visually before acting."
    )


def validate_and_detect_disease(
    image_bytes: bytes,
    filename: str,
    selected_crop: str = "auto",
) -> dict[str, Any]:
    crop_choice = (selected_crop or "auto").strip().lower()
    if crop_choice not in {"auto", "tomato", "rice"}:
        raise ValueError("Selected crop must be 'auto', 'tomato', or 'rice'.")

    if not image_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise ValueError(f"Image exceeds maximum allowed size of 5 MB ({len(image_bytes)} bytes received).")

    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(image_bytes)) as img:
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_FORMATS:
                raise ValueError(f"Unsupported image format '{fmt}'. Allowed formats: JPEG, PNG, WEBP, BMP.")
            width, height = img.size
            if width < MIN_IMAGE_DIM or height < MIN_IMAGE_DIM:
                raise ValueError(f"Image resolution ({width}x{height}) is too small. Minimum required is {MIN_IMAGE_DIM}x{MIN_IMAGE_DIM}.")
            loaded_img = img.convert("RGB")
    except UnidentifiedImageError:
        raise ValueError("Uploaded file is not a valid image.")

    image_meta = {
        "filename": filename,
        "format": fmt,
        "size_bytes": len(image_bytes),
        "dimensions": f"{width}x{height}",
    }

    if not DISEASE_MODEL_PATH.exists():
        return {
            "status": "model_unavailable",
            "validated": True,
            "selected_crop": crop_choice.title() if crop_choice != "auto" else "Auto (Tomato / Rice)",
            "image_metadata": image_meta,
            "message": (
                "Image validated successfully, but disease prediction cannot run because a trained "
                "Tomato & Rice plant leaf disease model is not yet installed."
            ),
            "required_resources": get_disease_module_status()["missing_resources_guidance"],
        }

    bundle = _load_bundle(DISEASE_MODEL_PATH.stat().st_mtime)
    foliar = compute_foliar_metrics(loaded_img)
    features = extract_leaf_features(loaded_img).reshape(1, -1)

    # Gate 1: Quality, Blur, Non-Leaf (Faces/Animals/Objects), Unsupported Crops & OOD
    rejection_reasons: list[str] = []
    rejection_code: str | None = None

    # 1a. Blank/flat image
    if foliar["rgb_std_mean"] < 0.03:
        rejection_reasons.append("image appears blank or uniform without visible leaf detail")
        rejection_code = rejection_code or "unclear_image"

    # 1b. Blurry / out-of-focus check (hard floor or joint low-Laplacian + low-Tenengrad)
    if foliar["lap_var"] < BLUR_LAP_THRESHOLD or (
        foliar["lap_var"] < BLUR_SOFT_LAP_THRESHOLD and foliar["tenengrad"] < BLUR_TENENGRAD_THRESHOLD
    ):
        rejection_reasons.append("image is blurry or lacks sharp foliar vein/lesion detail")
        rejection_code = rejection_code or "blurry_image"

    # 1c. Human face / skin dominance
    if (foliar["skin_frac"] > 0.35 and foliar["green_frac"] < 0.22) or (
        foliar["center_skin_frac"] > 0.28 and foliar["green_frac"] < 0.20
    ):
        rejection_reasons.append("human skin or portrait region dominates the frame instead of a leaf")
        rejection_code = rejection_code or "non_leaf_human"

    # 1d. Red fruit / blue sky or unrelated object dominance
    if foliar["red_fruit_frac"] > 0.14:
        rejection_reasons.append("frame focuses on red fruit or a non-foliar object rather than a leaf")
        rejection_code = rejection_code or "non_leaf_object"
    if foliar["blue_nonleaf_frac"] > 0.25 and foliar["green_frac"] < 0.30:
        rejection_reasons.append("dominant blue background or non-plant object detected")
        rejection_code = rejection_code or "non_leaf_object"

    # 1e. Artificial noise / screenshot check
    if foliar["gx_raw"] > 0.18 or foliar["gy_raw"] > 0.18:
        rejection_reasons.append("high-frequency artificial or graphic texture inconsistent with a real leaf")
        rejection_code = rejection_code or "non_leaf_artificial"

    # 1f. Insufficient plant foliage color
    if foliar["green_frac"] < MIN_GREEN_FRAC or foliar["leaf_hue_frac"] < MIN_LEAF_HUE_FRAC:
        rejection_reasons.append("insufficient Tomato or Rice leaf foliage color/chlorophyll content")
        rejection_code = rejection_code or "non_leaf_insufficient_foliage"

    # 1g. Supported-crop domain gate (Tomato/Rice vs Unsupported crops such as Potato, Maize, Apple)
    crop_gate = bundle.get("crop_gate_model")
    if crop_gate is not None and not rejection_reasons:
        gate_prob = float(crop_gate.predict_proba(features)[0][1])
        gate_thresh = CROP_GATE_THRESHOLD
        if gate_prob < gate_thresh:
            rejection_reasons.append(
                "foliar morphology matches an unsupported crop leaf (e.g., Potato, Maize, or Orchard leaf) rather than Tomato or Rice"
            )
            rejection_code = rejection_code or "unsupported_crop"

    # 1h. Per-class OOD distance bounds strictly over Tomato & Rice classes
    ood_scaler = bundle.get("ood_scaler")
    ood_centroids = bundle.get("ood_centroids")
    ood_thresholds = bundle.get("ood_class_thresholds")
    if ood_scaler is not None and ood_centroids is not None and ood_thresholds is not None and not rejection_reasons:
        feat_scaled = ood_scaler.transform(features)[0]
        dists = np.linalg.norm(ood_centroids - feat_scaled[None, :], axis=1)
        if not bool(np.any(dists <= ood_thresholds)):
            rejection_reasons.append("image feature profile lies outside all trained Tomato and Rice leaf classes")
            rejection_code = rejection_code or "out_of_distribution"

    # 1i. Explicit Tomato vs Rice crop mismatch check when farmer selected a specific crop
    crop_id_model = bundle.get("crop_id_model")
    detected_crop_label = None
    if crop_id_model is not None and not rejection_reasons:
        c_probs = crop_id_model.predict_proba(features)[0]
        c_classes = list(crop_id_model.classes_)
        c_map = {str(c): float(p) for c, p in zip(c_classes, c_probs)}
        detected_crop_label = "Tomato" if c_map.get("Tomato", 0.0) >= c_map.get("Rice", 0.0) else "Rice"
        if crop_choice == "tomato" and c_map.get("Rice", 0.0) >= 0.78:
            rejection_reasons.append("selected crop is Tomato, but the uploaded leaf strongly matches Rice")
            rejection_code = rejection_code or "crop_mismatch"
        elif crop_choice == "rice" and c_map.get("Tomato", 0.0) >= 0.78:
            rejection_reasons.append("selected crop is Rice, but the uploaded leaf strongly matches Tomato")
            rejection_code = rejection_code or "crop_mismatch"

    if rejection_reasons:
        return {
            "status": "non_leaf_rejected",
            "validated": True,
            "selected_crop": crop_choice.title() if crop_choice != "auto" else "Auto (Tomato / Rice)",
            "rejection_code": rejection_code,
            "rejection_reasons": rejection_reasons,
            "image_metadata": image_meta,
            "foliar_metrics": foliar,
            "message": NON_SUITABLE_MESSAGE,
        }

    # Gate 2: Supported Tomato & Rice Classification + 60% Confidence Gate
    if crop_choice == "tomato" and bundle.get("tomato_model") is not None:
        clf = bundle["tomato_model"]
        active_crop_display = "Tomato"
    elif crop_choice == "rice" and bundle.get("rice_model") is not None:
        clf = bundle["rice_model"]
        active_crop_display = "Rice"
    else:
        clf = bundle["model"]
        active_crop_display = detected_crop_label or "Tomato / Rice"

    probas = clf.predict_proba(features)[0]
    classes = clf.classes_
    ranked = np.argsort(probas)[::-1]
    top_idx = int(ranked[0])
    pred_class = str(classes[top_idx])
    confidence = round(float(probas[top_idx]), 4)
    confidence_pct = round(confidence * 100, 1)

    top_candidates = [
        {
            "class_id": str(classes[int(i)]),
            "crop": _CONDITION_MAP[str(classes[int(i)])]["crop"],
            "condition_name": _CONDITION_MAP[str(classes[int(i)])]["condition_name"],
            "confidence": round(float(probas[int(i)]), 4),
            "confidence_percent": round(float(probas[int(i)]) * 100, 1),
        }
        for i in ranked[:3]
        if str(classes[int(i)]) in _CONDITION_MAP
    ]

    pred_crop_name = _CONDITION_MAP[pred_class]["crop"]
    display_crop = "Tomato" if crop_choice == "tomato" else ("Rice" if crop_choice == "rice" else pred_crop_name)

    if confidence < CONFIDENCE_THRESHOLD:
        return {
            "status": "inconclusive",
            "validated": True,
            "confirmed": False,
            "diagnostic_status": INCONCLUSIVE_TITLE,
            "selected_crop": crop_choice.title() if crop_choice != "auto" else f"Auto-detected ({display_crop})",
            "crop": display_crop,
            "image_metadata": image_meta,
            "foliar_metrics": foliar,
            "predicted_class": pred_class,
            "condition_name": _CONDITION_MAP[pred_class]["condition_name"],
            "confidence": confidence,
            "confidence_percent": confidence_pct,
            "confidence_threshold_percent": round(CONFIDENCE_THRESHOLD * 100, 1),
            "top_candidates": top_candidates,
            "simple_explanation": (
                f"The highest match was {_CONDITION_MAP[pred_class]['condition_name']} at {confidence_pct}%, "
                f"which is below the {int(CONFIDENCE_THRESHOLD * 100)}% threshold needed for a confirmed diagnosis."
            ),
            "safe_next_steps": INCONCLUSIVE_SAFE_NEXT_STEPS,
            "message": (
                f"{INCONCLUSIVE_TITLE}: {confidence_pct}% confidence is below {int(CONFIDENCE_THRESHOLD * 100)}%. "
                "No chemical treatment is recommended for an uncertain result."
            ),
        }

    condition_info = _CONDITION_MAP[pred_class]
    return {
        "status": "predicted",
        "validated": True,
        "confirmed": True,
        "diagnostic_status": "Confirmed Diagnosis",
        "selected_crop": crop_choice.title() if crop_choice != "auto" else f"Auto-detected ({condition_info['crop']})",
        "image_metadata": image_meta,
        "foliar_metrics": foliar,
        "predicted_class": pred_class,
        "condition_name": condition_info["condition_name"],
        "crop": condition_info["crop"],
        "pathogen_type": condition_info["pathogen_type"],
        "confidence": confidence,
        "confidence_percent": confidence_pct,
        "confidence_level": "high" if confidence >= 0.75 else "moderate",
        "top_candidates": top_candidates,
        "symptoms": condition_info["symptoms"],
        "management_guidance": condition_info["management_guidance"],
        "simple_explanation": _build_visual_explanation(condition_info, foliar, confidence_pct),
        "safe_next_steps": condition_info["safe_next_steps"],
        "reference_source": condition_info["reference_source"],
        "model_metrics": bundle.get("metrics", {}),
    }
