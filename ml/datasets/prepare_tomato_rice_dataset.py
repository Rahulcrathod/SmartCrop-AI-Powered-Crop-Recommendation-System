"""
Curates the Tomato & Rice Leaf Disease Dataset in ml/datasets/plant_disease/
and archives unsupported crops in ml/datasets/unsupported_crops/ for OOD/gate testing.

Supported classes (Tomato & Rice ONLY):
  - Tomato___Healthy       (PlantVillage Tomato___healthy + PlantDoc Tomato leaf)
  - Tomato___Early_blight  (PlantVillage + PlantDoc)
  - Tomato___Late_blight   (PlantVillage + PlantDoc)
  - Rice___Healthy         (bvsteja117/Rice-Disease-Detection- Healthy Rice Leaf)
  - Rice___Leaf_blast      (aldrin233/RiceDiseases-DataSet + bvsteja117 Leaf Blast)
  - Rice___Brown_spot      (aldrin233/RiceDiseases-DataSet + bvsteja117 Brown Spot)
"""

import io
import json
import shutil
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import httpx
from PIL import Image

DATASETS_DIR = Path(__file__).resolve().parent
PLANT_DIR = DATASETS_DIR / "plant_disease"
UNSUPPORTED_DIR = DATASETS_DIR / "unsupported_crops"

PV_REPO = "spMohanty/PlantVillage-Dataset"
RICE_REPO_1 = "aldrin233/RiceDiseases-DataSet"
RICE_REPO_2 = "bvsteja117/Rice-Disease-Detection-"

TARGET_PER_CLASS = 180


def download_and_save(url: str, dest_path: Path) -> bool:
    try:
        r = httpx.get(url, timeout=25.0, follow_redirects=True)
        if r.status_code != 200:
            return False
        with Image.open(io.BytesIO(r.content)) as im:
            im.verify()
        dest_path.write_bytes(r.content)
        return True
    except Exception:
        return False


def get_pv_items(folder: str, limit: int) -> list[tuple[str, str]]:
    r = httpx.get(f"https://api.github.com/repos/{PV_REPO}/contents/raw/color/{folder}", timeout=30.0)
    r.raise_for_status()
    items = []
    for entry in r.json():
        if entry.get("type") == "file" and entry["name"].lower().endswith((".jpg", ".jpeg", ".png")):
            items.append((entry["download_url"], entry["name"]))
            if len(items) >= limit:
                break
    return items


def fetch_batch(items: list[tuple[str, str]], dest_dir: Path, prefix: str = "") -> int:
    dest_dir.mkdir(parents=True, exist_ok=True)
    jobs = []
    for idx, (url, fname) in enumerate(items):
        p = Path(fname)
        safe_stem = p.stem.replace(" ", "_").replace("(", "").replace(")", "")[:60]
        dest = dest_dir / f"{prefix}{idx:03d}_{safe_stem}{p.suffix}"
        if not dest.exists():
            jobs.append((url, dest))
    ok = 0
    if jobs:
        with ThreadPoolExecutor(max_workers=12) as pool:
            futs = [pool.submit(download_and_save, u, d) for u, d in jobs]
            for fut in as_completed(futs):
                if fut.result():
                    ok += 1
    return ok


def _win_long(p: Path) -> str:
    s = str(p.resolve())
    if len(s) > 240 and not s.startswith("\\\\?\\"):
        return "\\\\?\\" + s
    return s


def _safe_move(src: Path, dst_dir: Path, idx: int) -> None:
    dst_dir.mkdir(parents=True, exist_ok=True)
    stem = src.stem[:70]
    dst = dst_dir / f"{stem}{src.suffix}"
    if dst.exists():
        dst = dst_dir / f"{stem}_{idx}{src.suffix}"
    shutil.move(_win_long(src), _win_long(dst))


def reorganize_existing() -> None:
    UNSUPPORTED_DIR.mkdir(parents=True, exist_ok=True)
    # Move non-Tomato/non-Rice folders out of plant_disease
    for folder in ["Potato___Late_blight", "Corn_(maize)___Common_rust_", "Apple___Apple_scab", "Powdery_Mildew"]:
        src = PLANT_DIR / folder
        dst = UNSUPPORTED_DIR / folder
        if src.exists():
            dst.mkdir(parents=True, exist_ok=True)
            for idx, f in enumerate(list(src.iterdir())):
                if f.is_file():
                    _safe_move(f, dst, idx)
            shutil.rmtree(src, ignore_errors=True)

    # Split mixed Healthy folder: pd_Tomato_leaf_* -> Tomato___Healthy, others -> unsupported archive
    old_healthy = PLANT_DIR / "Healthy"
    tomato_healthy = PLANT_DIR / "Tomato___Healthy"
    tomato_healthy.mkdir(parents=True, exist_ok=True)
    if old_healthy.exists():
        archive = UNSUPPORTED_DIR / "Mixed_Healthy_Archive"
        archive.mkdir(parents=True, exist_ok=True)
        for idx, f in enumerate(list(old_healthy.iterdir())):
            if not f.is_file():
                continue
            if f.name.startswith("pd_Tomato_leaf"):
                _safe_move(f, tomato_healthy, idx)
            elif f.name.startswith("pd_Apple_leaf"):
                _safe_move(f, UNSUPPORTED_DIR / "Apple___healthy", idx)
            else:
                _safe_move(f, archive, idx)
        shutil.rmtree(old_healthy, ignore_errors=True)


def main() -> None:
    print("Step 1: Reorganizing existing folders to Tomato & Rice only...", flush=True)
    reorganize_existing()

    print("Step 2: Fetching PlantVillage Tomato___healthy + Potato___healthy (for gate validation)...", flush=True)
    pv_tomato_h = get_pv_items("Tomato___healthy", 140)
    fetch_batch(pv_tomato_h, PLANT_DIR / "Tomato___Healthy", prefix="pv_")

    pv_potato_h = get_pv_items("Potato___healthy", 100)
    fetch_batch(pv_potato_h, UNSUPPORTED_DIR / "Potato___healthy", prefix="pv_")

    print("Step 3: Fetching Rice datasets (Healthy, Leaf_blast, Brown_spot)...", flush=True)
    r1 = httpx.get(f"https://api.github.com/repos/{RICE_REPO_1}/git/trees/master?recursive=1", timeout=30.0)
    r1.raise_for_status()
    r1_blobs = [x["path"] for x in r1.json().get("tree", []) if x.get("type") == "blob" and x["path"].lower().endswith((".jpg", ".jpeg", ".png"))]

    brown_orig = [
        (f"https://raw.githubusercontent.com/{RICE_REPO_1}/master/{p.replace(' ', '%20')}", Path(p).name)
        for p in r1_blobs if p.startswith("brownspot/orig/")
    ]
    fetch_batch(brown_orig[:100], PLANT_DIR / "Rice___Brown_spot", prefix="r1_")

    r2 = httpx.get(f"https://api.github.com/repos/{RICE_REPO_2}/git/trees/main?recursive=1", timeout=30.0)
    r2.raise_for_status()
    r2_blobs = [x["path"] for x in r2.json().get("tree", []) if x.get("type") == "blob" and x["path"].lower().endswith((".jpg", ".jpeg", ".png"))]

    def r2_items(sub: str, limit: int) -> list[tuple[str, str]]:
        # Filter out numbered augmentations like _1.jpg .. _9.jpg to keep distinct originals
        cands = [
            p for p in r2_blobs
            if f"/{sub}/" in p and not any(p.rsplit(".", 1)[0].endswith(f"_{k}") for k in range(1, 10))
        ]
        # Prefer JPG camera originals evenly spaced
        step = max(1, len(cands) // limit)
        picked = cands[::step][:limit]
        return [
            (f"https://raw.githubusercontent.com/{RICE_REPO_2}/main/{p.replace(' ', '%20')}", Path(p).name)
            for p in picked
        ]

    fetch_batch(r2_items("Healthy Rice Leaf", 180), PLANT_DIR / "Rice___Healthy", prefix="r2_")
    fetch_batch(r2_items("Leaf Blast", 80), PLANT_DIR / "Rice___Leaf_blast", prefix="r2_")
    fetch_batch(r2_items("Brown Spot", 80), PLANT_DIR / "Rice___Brown_spot", prefix="r2_")

    counts = {}
    for d in sorted(PLANT_DIR.iterdir()):
        if d.is_dir():
            counts[d.name] = len([f for f in d.iterdir() if f.is_file() and f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}])

    manifest = {
        "supported_crops": ["Tomato", "Rice"],
        "class_counts": counts,
        "total_images": sum(counts.values()),
    }
    (PLANT_DIR / "dataset_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("Dataset curation complete:", json.dumps(manifest, indent=2), flush=True)


if __name__ == "__main__":
    main()
