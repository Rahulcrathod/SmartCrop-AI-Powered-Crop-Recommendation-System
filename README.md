# SmartCrop – AI-Powered Crop Recommendation System

SmartCrop is a full-stack agricultural decision support web application built with **React 18 + Vite + Tailwind CSS**, **FastAPI + Uvicorn**, **Scikit-learn (Random Forest)**, and **SQLite 3**.

## Core Workflow

1. **Administrator configures the Weather API**: Admin logs in securely, selects a weather provider (`OpenWeatherMap` or `WeatherAPI.com`), stores the API key encrypted on the backend, tests live connectivity, and monitors API errors and farmer activity.
2. **Farmer enters soil & farm details ONLY**: Farmers enter Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH, Soil Type, Farm Location, Farm Size (hectares), and Irrigation Method. Farmers **never** manually enter temperature, humidity, rainfall, or wind speed.
3. **Backend fetches live weather automatically**: The FastAPI weather service queries the Admin-configured Weather API for the farmer's location. If the API is unconfigured or unavailable, a clear error with a Retry option is returned (never fake fallback weather).
4. **ML Recommendation + XAI + Yield Forecast**: The backend combines soil inputs with fetched weather, runs the 22-class `RandomForestClassifier`, computes exact Random Forest tree-path XAI feature contributions, runs the `RandomForestRegressor` yield model, and saves all records in SQLite 3.

---

## Project Structure

```text
SmartCrop/
├── frontend/
│   ├── src/
│   │   ├── components/         # ProtectedRoute, VoiceControls
│   │   ├── context/            # AuthContext, LanguageContext, NotificationContext
│   │   ├── hooks/              # useVoiceAssistant (Web Speech API STT & TTS)
│   │   ├── layouts/            # MainLayout (mobile-responsive navbar & 8-lang selector)
│   │   ├── localization/       # en, hi, pa, te, ta, mr, gu, kn JSON + crop/XAI formatters
│   │   ├── pages/              # 13 pages (Landing, Auth, Farmer & Admin dashboards)
│   │   ├── services/           # api.js (Bearer token REST client)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── auth/               # PBKDF2 password hashing, JWT, RBAC, init_admin CLI
│   │   ├── database/           # SQLite 3 schema (12 tables with PK/FK/timestamps)
│   │   ├── disease_detection/  # Image validation, blur/non-leaf/OOD gate, Tomato & Rice classifier
│   │   ├── irrigation/         # FAO-56 irrigation & ICAR NPK nutrient guidance
│   │   ├── recommendation/     # Joblib crop classifier inference
│   │   ├── routes/             # auth_routes, farmer_routes, admin_routes
│   │   ├── schemas/            # Pydantic v2 validation schemas
│   │   ├── weather/            # Admin-managed OpenWeatherMap / WeatherAPI client
│   │   ├── xai/                # Random Forest decision-path feature contributions
│   │   ├── yield_prediction/   # Joblib yield regressor inference
│   │   ├── config.py
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
├── ml/
│   ├── datasets/               # crop_recommendation.csv, crop_yield.csv, plant_disease/
│   ├── preprocessing/          # inspect_and_clean.py
│   ├── training/               # train_crop_model.py, train_yield_model.py, train_disease_model.py
│   ├── evaluation/             # JSON inspection & evaluation reports
│   └── saved_models/           # crop_model.joblib, yield_model.joblib, disease_model.joblib
└── tests/
    └── test_smartcrop.py
```

---

## Setup & Installation

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Start the FastAPI backend:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive Swagger API documentation is available at: `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (Vite proxies `/api/*` requests to `http://127.0.0.1:8000`).

---

## Secure Administrator Initialization & Weather API Configuration

SmartCrop does **not** hardcode public admin credentials. Initialize the first administrator using one of these three methods:

1. **First-run Web Setup**: Visit `http://localhost:5173/admin/login`. When no admin exists in SQLite, the page displays **Initialize First Administrator**. Once created, first-run setup locks permanently.
2. **CLI Script**:
   ```powershell
   cd backend
   python -m app.auth.init_admin
   ```
3. **Environment Variables** (in `backend/.env` before first startup):
   `ADMIN_INIT_NAME`, `ADMIN_INIT_EMAIL`, `ADMIN_INIT_PASSWORD`.

### Obtaining & Configuring a Real Weather API Key

1. **OpenWeatherMap (Recommended)**:
   - Sign up at https://openweathermap.org/ and create a free API key under **My API Keys**.
   - Note: Newly created OpenWeatherMap keys can take 10–30 minutes to activate.
2. **WeatherAPI.com (Alternative)**:
   - Sign up at https://www.weatherapi.com/ and copy your API key from the dashboard.
3. Log in as Admin → open **Weather API** (`/admin/weather-settings`), select your provider, paste your API key, save, and click **Check Connection**.
   - Alternatively, set `WEATHER_API_PROVIDER` and `WEATHER_API_KEY` in `backend/.env`.
   - API keys are encrypted on the backend and masked (`****1234`) in all responses—never exposed in frontend code.

---

## Datasets, Training & Measured Model Results

### 1. Crop Recommendation Classifier (22 Crops)
- **Dataset**: `ml/datasets/crop_recommendation.csv` (1,320 rows, 8 columns: `N, P, K, temperature, humidity, ph, rainfall, label`, 0 missing, 0 duplicates, 22 crop classes; sourced from workspace dataset in `smartcrop-ai`).
- **Training**:
  ```powershell
  python ml/preprocessing/inspect_and_clean.py
  python ml/training/train_crop_model.py
  ```
- **Measured Evaluation (`ml/evaluation/crop_evaluation.json`)**:
  - **Test Accuracy (80/20 stratified split)**: `97.73%`
  - **5-Fold Cross-Validation Accuracy**: `97.95%` (±0.19%)
  - **Macro F1 Score**: `0.9775`

### 2. Crop Yield Regressor
- **Dataset**: `ml/datasets/crop_yield.csv` (1,320 rows, columns: `crop_id, area_acres, N, P, K, rainfall, temperature, irrigation_factor, yield_tonnes_ha`; sourced from workspace baseline agronomic yield curves in `smartcrop-ai`).
- **For empirical regional calibration**: Replace `ml/datasets/crop_yield.csv` with local empirical ICAR/state yield records having those same columns and re-run:
  ```powershell
  python ml/training/train_yield_model.py
  ```
- **Measured Evaluation (`ml/evaluation/yield_evaluation.json`)**:
  - **Test R² Score**: `0.9707`
  - **5-Fold Shuffled CV R²**: `0.9606` (±0.0077)
  - **MAE / RMSE**: `0.9349` / `1.6168` tonnes/ha

### 3. Plant Leaf Disease Detection (Tomato & Rice Leaves Only)
- **Dataset**: 1,094 verified RGB leaf images across 6 Tomato and Rice classes curated via `ml/datasets/prepare_tomato_rice_dataset.py` (`Tomato___Healthy`: 192, `Tomato___Early_blight`: 169, `Tomato___Late_blight`: 193, `Rice___Healthy`: 180, `Rice___Leaf_blast`: 180, `Rice___Brown_spot`: 180) from PlantVillage, PlantDoc, `aldrin233/RiceDiseases-DataSet`, and `bvsteja117/Rice-Disease-Detection-`. Raw image folders are excluded from git; re-download anytime with:
  ```powershell
  python ml/datasets/prepare_tomato_rice_dataset.py
  ```
- **Training**:
  ```powershell
  python ml/training/train_disease_model.py
  ```
- **Measured Evaluation (`ml/evaluation/disease_evaluation.json`)**:
  - **6-Class Test Accuracy (80/20 stratified split, 1,094 images)**: `77.63%` (Macro F1: `0.7756`)
  - **5-Fold Cross-Validation Accuracy**: `81.08%` (±3.03%)
  - **Per-Crop Accuracy**: Tomato-only `74.77%`, Rice-only `91.67%`, Tomato vs Rice ID `94.98%`
  - **Supported-Crop Gate & Validation**: `83.9%` gate accuracy against 951 unsupported crop images (Potato, Maize, Apple, Squash), plus blur, skin/face, and OOD rejection and `< 60%` inconclusive confidence gating.

---

## Running Automated Tests

```powershell
python -m unittest tests/test_smartcrop.py -v
```
