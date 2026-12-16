"""
Downloads a balanced subset of real labeled plant leaf images for the 8 supported
SmartCrop conditions from public open-source repositories:
- spMohanty/PlantVillage-Dataset (Tomato Early/Late Blight, Potato Late Blight,
  Corn Common Rust, Apple Scab, Squash Powdery Mildew, Healthy leaves)
- aldrin233/RiceDiseases-DataSet (Rice Leaf Blast)
"""

import io
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import httpx
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent / "plant_disease"
SAMPLES_PER_CLASS = 100


def get_folder_items(repo: str, folder_path: str, limit: int) -> list[tuple[str, str]]:
    url = f"https://api.github.com/repos/{repo}/contents/{folder_path}"
    r = httpx.get(url, timeout=30.0)
    r.raise_for_status()
    items = []
    for entry in r.json():
        if entry.get("type") == "file" and entry["name"].lower().endswith((".jpg", ".jpeg", ".png")):
            items.append((entry["download_url"], entry["name"]))
            if len(items) >= limit:
                break
    return items


def get_tree_paths(repo: str, branch: str = "master") -> list[str]:
    url = f"https://api.github.com/repos/{repo}/git/trees/{branch}?recursive=1"
    r = httpx.get(url, timeout=30.0)
    r.raise_for_status()
    return [item["path"] for item in r.json().get("tree", []) if item.get("type") == "blob"]


def download_and_save(url: str, dest_path: Path) -> bool:
    try:
        r = httpx.get(url, timeout=20.0, follow_redirects=True)
        if r.status_code != 200:
            return False
        with Image.open(io.BytesIO(r.content)) as im:
            im.verify()
        dest_path.write_bytes(r.content)
        return True
    except Exception:
        return False


def main() -> None:
    pv_repo = "spMohanty/PlantVillage-Dataset"
    rice_repo = "aldrin233/RiceDiseases-DataSet"
    BASE_DIR.mkdir(parents=True, exist_ok=True)

    targets = [
        ("Tomato___Early_blight", lambda: get_folder_items(pv_repo, "raw/color/Tomato___Early_blight", SAMPLES_PER_CLASS)),
        ("Tomato___Late_blight", lambda: get_folder_items(pv_repo, "raw/color/Tomato___Late_blight", SAMPLES_PER_CLASS)),
        ("Potato___Late_blight", lambda: get_folder_items(pv_repo, "raw/color/Potato___Late_blight", SAMPLES_PER_CLASS)),
        ("Corn_(maize)___Common_rust_", lambda: get_folder_items(pv_repo, "raw/color/Corn_(maize)___Common_rust_", SAMPLES_PER_CLASS)),
        ("Apple___Apple_scab", lambda: get_folder_items(pv_repo, "raw/color/Apple___Apple_scab", SAMPLES_PER_CLASS)),
        ("Powdery_Mildew", lambda: get_folder_items(pv_repo, "raw/color/Squash___Powdery_mildew", SAMPLES_PER_CLASS)),
        ("Rice___Leaf_blast", lambda: [
            (f"https://raw.githubusercontent.com/{rice_repo}/master/{p}", Path(p).name)
            for p in get_tree_paths(rice_repo, "master")
            if p.startswith("blast/Orig/") and p.lower().endswith((".jpg", ".jpeg", ".png"))
        ][:SAMPLES_PER_CLASS]),
        ("Healthy", lambda: (
            get_folder_items(pv_repo, "raw/color/Tomato___healthy", 25)
            + get_folder_items(pv_repo, "raw/color/Potato___healthy", 25)
            + get_folder_items(pv_repo, "raw/color/Corn_(maize)___healthy", 25)
            + get_folder_items(pv_repo, "raw/color/Apple___healthy", 25)
        )),
    ]

    summary = {}
    for cls_name, fetcher in targets:
        cls_dir = BASE_DIR / cls_name
        cls_dir.mkdir(parents=True, exist_ok=True)
        existing = [f for f in cls_dir.iterdir() if f.is_file() and f.suffix.lower() in {".jpg", ".jpeg", ".png"}]
        if len(existing) >= SAMPLES_PER_CLASS:
            summary[cls_name] = len(existing)
            print(f"[SKIP] {cls_name}: {len(existing)} images already present", flush=True)
            continue

        items = fetcher()
        saved = len(existing)
        with ThreadPoolExecutor(max_workers=12) as pool:
            futures = {}
            for idx, (url, orig_name) in enumerate(items):
                dest = cls_dir / f"{idx:03d}_{orig_name}"
                if not dest.exists():
                    futures[pool.submit(download_and_save, url, dest)] = dest
            for fut in as_completed(futures):
                if fut.result():
                    saved += 1
        final_count = len([f for f in cls_dir.iterdir() if f.is_file() and f.suffix.lower() in {".jpg", ".jpeg", ".png"}])
        summary[cls_name] = final_count
        print(f"[DONE] {cls_name}: {final_count} verified images", flush=True)

    manifest = {
        "sources": [
            "https://github.com/spMohanty/PlantVillage-Dataset",
            "https://github.com/aldrin233/RiceDiseases-DataSet",
        ],
        "class_counts": summary,
        "total_images": sum(summary.values()),
    }
    (BASE_DIR / "dataset_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2), flush=True)


if __name__ == "__main__":
    main()
