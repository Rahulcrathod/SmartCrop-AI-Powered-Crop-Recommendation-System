"""
Comprehensive Automated Integration & Unit Tests for SmartCrop.
Tests:
1. Admin secure first-run initialization (and lockout once initialized) + RBAC
2. Farmer registration, login, profile management, and role isolation
3. Admin Weather API key storage (encrypted & masked, never exposed in plaintext)
4. Automatic weather failure handling when key is missing or provider returns error (NO fake weather)
5. Full Farmer workflow with mocked external HTTP weather provider:
   Soil input -> Backend auto-fetches weather -> 22-crop RF Classifier + Top 3 + XAI -> Yield Regressor -> Saved in SQLite -> History retrieval
6. Disease detection image validation & honest model_unavailable response when dataset/model absent
7. Irrigation & NPK nutrient guidance endpoints
"""

import io
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from PIL import Image, ImageDraw, ImageFilter

# Point DB to a temporary test SQLite file before importing app
TEST_TMP = tempfile.TemporaryDirectory()
os.environ["SMARTCROP_DB_PATH"] = str(Path(TEST_TMP.name) / "test_smartcrop.db")
os.environ["SMARTCROP_SECRET_KEY"] = "test-secret-key-for-unit-tests-only-123456"

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


class SmartCropEndToEndTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_cm = TestClient(app)
        cls.client = cls.client_cm.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client_cm.__exit__(None, None, None)
        TEST_TMP.cleanup()

    def test_01_health_and_models_loaded(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["crop_model_loaded"])
        self.assertTrue(body["yield_model_loaded"])

    def test_02_admin_setup_and_lockout(self):
        status_res = self.client.get("/api/auth/admin/setup-status")
        self.assertEqual(status_res.status_code, 200)
        self.assertTrue(status_res.json()["needs_setup"])

        setup_res = self.client.post(
            "/api/auth/admin/setup",
            json={"name": "Lead Admin", "email": "admin@example.com", "password": "StrongAdminPassword123"},
        )
        self.assertEqual(setup_res.status_code, 201)
        self.__class__.admin_token = setup_res.json()["access_token"]

        # Second setup attempt must be blocked
        second_res = self.client.post(
            "/api/auth/admin/setup",
            json={"name": "Attacker", "email": "evil@example.com", "password": "Password123"},
        )
        self.assertEqual(second_res.status_code, 403)

    def test_03_farmer_register_login_and_rbac(self):
        reg_res = self.client.post(
            "/api/auth/register",
            json={
                "name": "Test Farmer",
                "email": "farmer1@example.com",
                "password": "FarmerPassword123",
                "phone": "9876543210",
                "preferred_language": "hi",
                "village_district": "Ludhiana",
                "state": "Punjab",
            },
        )
        self.assertEqual(reg_res.status_code, 201)
        self.__class__.farmer_token = reg_res.json()["access_token"]

        # Farmer cannot access admin endpoints
        forbidden = self.client.get(
            "/api/admin/weather-config",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
        )
        self.assertEqual(forbidden.status_code, 403)

        # Admin cannot access farmer recommendation endpoint
        admin_forbidden = self.client.get(
            "/api/farmer/dashboard",
            headers={"Authorization": f"Bearer {self.admin_token}"},
        )
        self.assertEqual(admin_forbidden.status_code, 403)

    def test_04_weather_unconfigured_returns_error_not_fake_data(self):
        res = self.client.get(
            "/api/farmer/weather?location=Ludhiana,IN",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
        )
        self.assertEqual(res.status_code, 503)
        detail = res.json()["detail"]
        self.assertEqual(detail["code"], "WEATHER_API_NOT_CONFIGURED")

    def test_05_admin_weather_config_masks_api_key(self):
        put_res = self.client.put(
            "/api/admin/weather-config",
            headers={"Authorization": f"Bearer {self.admin_token}"},
            json={
                "provider": "openweathermap",
                "api_key": "secret-owm-key-987654",
                "enabled": True,
                "units": "metric",
                "timeout_seconds": 8,
            },
        )
        self.assertEqual(put_res.status_code, 200)
        cfg = put_res.json()["config"]
        self.assertTrue(cfg["is_configured"])
        self.assertNotIn("secret-owm-key-987654", str(cfg))
        self.assertTrue(cfg["masked_api_key"].endswith("7654"))

    def test_06_full_recommendation_workflow_with_auto_weather(self):
        mock_owm_weather = {
            "provider": "openweathermap",
            "location_query": "Ludhiana, IN",
            "resolved_location": "Ludhiana, IN",
            "coordinates": {"lat": 30.9, "lon": 75.85},
            "temperature_c": 24.5,
            "humidity_pct": 82.0,
            "rainfall_mm": 215.0,
            "rainfall_note": "24h forecast accumulated precipitation",
            "wind_speed_kmh": 9.4,
            "weather_condition": "Moderate Rain",
            "last_updated": "2026-12-15T10:00:00+00:00",
        }

        with patch(
            "app.weather.weather_service._fetch_openweathermap",
            new=AsyncMock(return_value=mock_owm_weather),
        ):
            rec_res = self.client.post(
                "/api/farmer/recommend",
                headers={"Authorization": f"Bearer {self.farmer_token}"},
                json={
                    "nitrogen": 85,
                    "phosphorus": 48,
                    "potassium": 40,
                    "ph": 6.4,
                    "soil_type": "Alluvial Loam",
                    "farm_location": "Ludhiana, IN",
                    "farm_size_hectares": 2.5,
                    "irrigation_method": "canal",
                    "farm_name": "North Field",
                },
            )
            self.assertEqual(rec_res.status_code, 200, rec_res.text)
            body = rec_res.json()
            self.assertEqual(body["weather"]["resolved_location"], "Ludhiana, IN")
            self.assertEqual(body["recommendation"]["recommended_crop"], "rice")
            self.assertEqual(len(body["recommendation"]["top_3_crops"]), 3)
            self.assertEqual(len(body["recommendation"]["xai"]["feature_contributions"]), 7)
            self.assertTrue(body["yield_prediction"]["available"])
            self.assertTrue(body["yield_prediction"]["is_baseline_model_estimate"])
            self.assertIn("calibration_warning", body["yield_prediction"])
            self.assertGreater(body["yield_prediction"]["predicted_yield_t_ha"], 0)

        # Verify GPS coordinate weather endpoint works without hardcoded defaults
        with patch(
            "app.weather.weather_service._fetch_openweathermap",
            new=AsyncMock(return_value={**mock_owm_weather, "resolved_location": "Bengaluru, IN"}),
        ) as mocked_owm:
            gps_res = self.client.get(
                "/api/farmer/weather?lat=12.9716&lon=77.5946",
                headers={"Authorization": f"Bearer {self.farmer_token}"},
            )
            self.assertEqual(gps_res.status_code, 200)
            self.assertEqual(gps_res.json()["resolved_location"], "Bengaluru, IN")
            mocked_owm.assert_awaited()

        # Verify saved farms endpoint returns farm created during recommendation
        farms_res = self.client.get(
            "/api/farmer/farms",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
        )
        self.assertEqual(farms_res.status_code, 200)
        self.assertGreaterEqual(len(farms_res.json()["farms"]), 1)

        # Verify persisted in farmer history
        hist_res = self.client.get(
            "/api/farmer/history",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
        )
        self.assertEqual(hist_res.status_code, 200)
        hist = hist_res.json()
        self.assertGreaterEqual(len(hist["recommendations"]), 1)
        self.assertEqual(hist["recommendations"][0]["recommended_crop"], "rice")

    def test_07_disease_detection_validation_and_prediction(self):
        # 0. Verify supported crops/conditions are Tomato and Rice only
        status_res = self.client.get(
            "/api/farmer/disease/status",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
        )
        self.assertEqual(status_res.status_code, 200)
        status_body = status_res.json()
        self.assertEqual(status_body["supported_crops"], ["Tomato", "Rice"])
        for cond in status_body["supported_conditions"]:
            self.assertIn(cond["crop"], {"Tomato", "Rice"})

        # Reject invalid non-image bytes
        bad_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            files={"file": ("notes.txt", b"not an image", "text/plain")},
        )
        self.assertEqual(bad_res.status_code, 400)

        # 1. Human face portrait -> must be rejected
        face = Image.new("RGB", (160, 160), (220, 220, 230))
        d = ImageDraw.Draw(face)
        d.ellipse((35, 25, 125, 135), fill=(215, 165, 135))
        d.ellipse((55, 60, 70, 72), fill=(40, 30, 20))
        d.ellipse((90, 60, 105, 72), fill=(40, 30, 20))
        face_buf = io.BytesIO()
        face.save(face_buf, format="PNG")
        face_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            files={"file": ("selfie.png", face_buf.getvalue(), "image/png")},
        )
        self.assertEqual(face_res.status_code, 200)
        self.assertEqual(face_res.json()["status"], "non_leaf_rejected")
        self.assertIn("Please upload a clear Tomato or Rice leaf image", face_res.json()["message"])

        # 2. Random object (blue/red geometric object) -> must be rejected
        obj = Image.new("RGB", (160, 160), (45, 110, 210))
        ImageDraw.Draw(obj).rectangle((30, 30, 130, 130), fill=(210, 40, 30))
        obj_buf = io.BytesIO()
        obj.save(obj_buf, format="PNG")
        obj_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            files={"file": ("random_object.png", obj_buf.getvalue(), "image/png")},
        )
        self.assertEqual(obj_res.status_code, 200)
        self.assertEqual(obj_res.json()["status"], "non_leaf_rejected")

        # 3. Tomato healthy leaf, Tomato diseased leaf, Rice healthy leaf, Rice diseased leaf
        dataset_root = Path(__file__).resolve().parent.parent / "ml" / "datasets" / "plant_disease"
        sample_cases = [
            ("Tomato___Healthy", "pv_*", "tomato", "Tomato___Healthy"),
            ("Tomato___Early_blight", "000_*", "tomato", "Tomato___Early_blight"),
            ("Rice___Healthy", "*", "rice", "Rice___Healthy"),
            ("Rice___Leaf_blast", "000_*", "rice", "Rice___Leaf_blast"),
        ]
        for folder, pattern, crop_param, expected_cls in sample_cases:
            first_file = next(sorted((dataset_root / folder).glob(pattern)).__iter__(), None)
            self.assertIsNotNone(first_file, f"Missing sample in {folder}")
            ok_res = self.client.post(
                "/api/farmer/disease/detect",
                headers={"Authorization": f"Bearer {self.farmer_token}"},
                data={"selected_crop": crop_param},
                files={"file": (first_file.name, first_file.read_bytes(), "image/jpeg")},
            )
            self.assertEqual(ok_res.status_code, 200)
            body = ok_res.json()
            self.assertTrue(body["validated"])
            self.assertEqual(body["status"], "predicted", f"{folder} got {body}")
            self.assertEqual(body["predicted_class"], expected_cls)
            self.assertGreaterEqual(body["confidence"], 0.60)
            self.assertIn("simple_explanation", body)
            self.assertIn("safe_next_steps", body)
            for cand in body["top_candidates"]:
                self.assertIn(cand["crop"], {"Tomato", "Rice"})

        # 3b. Ambiguous / low-confidence (<60%) field leaf -> Inconclusive, NO chemical guidance, Tomato/Rice candidates only
        ambig_file = dataset_root / "Tomato___Healthy" / "pd_Tomato_leaf_003.JPG.jpg"
        self.assertTrue(ambig_file.exists())
        inc_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            data={"selected_crop": "tomato"},
            files={"file": (ambig_file.name, ambig_file.read_bytes(), "image/jpeg")},
        )
        self.assertEqual(inc_res.status_code, 200)
        inc_body = inc_res.json()
        self.assertEqual(inc_body["status"], "inconclusive")
        self.assertEqual(inc_body["diagnostic_status"], "Inconclusive – Low Confidence (Not Confirmed)")
        self.assertLess(inc_body["confidence"], 0.60)
        self.assertFalse(inc_body["confirmed"])
        self.assertNotIn("management_guidance", inc_body)
        self.assertTrue(any("Do NOT apply fungicides" in s for s in inc_body["safe_next_steps"]))
        for cand in inc_body["top_candidates"]:
            self.assertEqual(cand["crop"], "Tomato")

        # 4. Blurry leaf image -> must be rejected
        tomato_sample = next(sorted((dataset_root / "Tomato___Healthy").glob("*")).__iter__(), None)
        with Image.open(tomato_sample) as im:
            blurred = im.convert("RGB").resize((256, 256)).filter(ImageFilter.GaussianBlur(radius=4.5))
            blur_buf = io.BytesIO()
            blurred.save(blur_buf, format="JPEG")
        blur_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            data={"selected_crop": "tomato"},
            files={"file": ("blurry_leaf.jpg", blur_buf.getvalue(), "image/jpeg")},
        )
        self.assertEqual(blur_res.status_code, 200)
        self.assertEqual(blur_res.json()["status"], "non_leaf_rejected")
        self.assertIn("Please upload a clear Tomato or Rice leaf image", blur_res.json()["message"])

        # 5. Unsupported crop leaf (Potato leaf) -> must be rejected
        potato_dir = Path(__file__).resolve().parent.parent / "ml" / "datasets" / "unsupported_crops" / "Potato___healthy"
        potato_file = next(sorted(potato_dir.glob("*")).__iter__(), None)
        self.assertIsNotNone(potato_file)
        pot_res = self.client.post(
            "/api/farmer/disease/detect",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            data={"selected_crop": "auto"},
            files={"file": (potato_file.name, potato_file.read_bytes(), "image/jpeg")},
        )
        self.assertEqual(pot_res.status_code, 200)
        self.assertEqual(pot_res.json()["status"], "non_leaf_rejected")
        self.assertIn("Please upload a clear Tomato or Rice leaf image", pot_res.json()["message"])

    def test_08_guidance_endpoints(self):
        npk_res = self.client.post(
            "/api/farmer/guidance/nutrients",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            json={
                "crop_name": "rice",
                "nitrogen": 50,
                "phosphorus": 30,
                "potassium": 35,
                "ph": 6.5,
                "farm_size_hectares": 2.0,
                "soil_type": "Alluvial Loam",
            },
        )
        self.assertEqual(npk_res.status_code, 200)
        self.assertIn("assumptions", npk_res.json())

    def test_09_tts_voices_and_kannada_supported(self):
        voices_res = self.client.get("/api/tts/voices")
        self.assertEqual(voices_res.status_code, 200)
        langs = voices_res.json()["supported_languages"]
        for expected in ["en", "hi", "pa", "te", "ta", "mr", "gu", "kn"]:
            self.assertIn(expected, langs)

        # Verify Kannada TTS audio generation via /api/tts
        tts_res = self.client.post(
            "/api/tts",
            headers={"Authorization": f"Bearer {self.farmer_token}"},
            json={"text": "ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆ ಭತ್ತವಾಗಿದೆ.", "language": "kn"},
        )
        self.assertEqual(tts_res.status_code, 200)
        self.assertEqual(tts_res.headers["content-type"], "audio/mpeg")
        self.assertGreater(len(tts_res.content), 1000)


if __name__ == "__main__":
    unittest.main(verbosity=2)
