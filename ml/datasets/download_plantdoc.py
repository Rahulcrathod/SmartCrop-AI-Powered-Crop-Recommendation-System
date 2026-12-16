"""
Downloads real-world in-the-wild plant leaf images from pratikkayal/PlantDoc-Dataset
for the 7 non-rice classes so all 8 disease classes include real outdoor/field photos
(eliminating the PlantVillage gray-studio vs Rice outdoor-field background shortcut).
Also saves PlantDoc/test/ to ml/datasets/plantdoc_test/ for unseen real-world evaluation.
"""

import io
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import httpx
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent / "plant_disease"
TEST_DIR = Path(__file__).resolve().parent / "plantdoc_test"

REPO = "pratikkayal/PlantDoc-Dataset"

PLANTDOC_MAP = {
    "Apple Scab Leaf": "Apple___Apple_scab",
    "Corn rust leaf": "Corn_(maize)___Common_rust_",
    "Potato leaf late blight": "Potato___Late_blight",
    "Squash Powdery mildew leaf": "Powdery_Mildew",
    "Tomato Early blight leaf": "Tomato___Early_blight",
    "Tomato leaf late blight": "Tomato___Late_blight",
    "Tomato leaf": "Healthy",
    "Apple leaf": "Healthy",
}


def download_and_save(url: str, dest: Path) -> bool:
    try:
        r = httpx.get(url, timeout=20.0, follow_redirects=True)
        if r.status_code != 200:
            return False
        with Image.open(io.BytesIO(r.content)) as im:
            im.verify()
        dest.write_bytes(r.content)
        return True
    except Exception:
        return False


def main() -> None:
    print("Fetching PlantDoc tree...", flush=True)
    r = httpx.get(f"https://api.github.com/repos/{REPO}/git/trees/master?recursive=1", timeout=30.0)
    r.raise_for_status()
    blobs = [
        item["path"]
        for item in r.json().get("tree", [])
        if item.get("type") == "blob" and item["path"].lower().endswith((".jpg", ".jpeg", ".png"))
    ]

    jobs = []
    for path in blobs:
        parts = path.split("/")
        if len(parts) < 3:
            continue
        split_name, folder_name, fname = parts[0], parts[1], parts[-1]
        target_cls = PLANTDOC_MAP.get(folder_name)
        if not target_cls:
            continue
        url = f"https://raw.githubusercontent.com/{REPO}/master/{path.replace(' ', '%20')}"
        if split_name == "train":
            dest_dir = BASE_DIR / target_cls
            dest_dir.mkdir(parents=True, exist_ok=True)
            dest = dest_dir / f"pd_{folder_name.replace(' ', '_')}_{fname}"
            if not dest.exists():
                jobs.append((url, dest))
        elif split_name == "test":
            dest_dir = TEST_DIR / target_cls
            dest_dir.mkdir(parents=True, exist_ok=True)
            dest = dest_dir / f"pdtest_{folder_name.replace(' ', '_')}_{fname}"
            if not dest.exists():
                jobs.append((url, dest))

    print(f"Downloading {len(jobs)} PlantDoc field images...", flush=True)
    ok = 0
    with ThreadPoolExecutor(max_workers=14) as pool:
        futs = [pool.submit(download_and_save, u, d) for u, d in jobs]
        for fut in as_completed(futs):
            if fut.result():
                ok += 1
    print(f"Downloaded {ok}/{len(jobs)} verified PlantDoc images.", flush=True)


if __name__ == "__main__":
    main()
