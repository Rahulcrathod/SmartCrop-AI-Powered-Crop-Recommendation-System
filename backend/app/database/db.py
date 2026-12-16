"""
SQLite 3 Database Layer for SmartCrop.
Manages schema creation with primary keys, foreign keys, timestamps,
and helper utilities for safe queries and logging.
"""

import datetime
import sqlite3
from typing import Optional
from app.config import DB_PATH


def utc_now() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def get_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path or str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: Optional[str] = None) -> None:
    conn = get_connection(db_path)
    c = conn.cursor()

    c.execute("""
    CREATE TABLE IF NOT EXISTS admin_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_login_at TEXT
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS farmer_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        password_hash TEXT NOT NULL,
        preferred_language TEXT NOT NULL DEFAULT 'en',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        last_login_at TEXT
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS farmer_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        phone TEXT,
        village_district TEXT,
        state TEXT,
        experience_years INTEGER DEFAULT 0,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS farm_details (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL,
        farm_name TEXT NOT NULL,
        location TEXT NOT NULL,
        farm_size_hectares REAL NOT NULL,
        soil_type TEXT NOT NULL,
        irrigation_method TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS soil_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL,
        farm_id INTEGER,
        nitrogen REAL NOT NULL,
        phosphorus REAL NOT NULL,
        potassium REAL NOT NULL,
        ph REAL NOT NULL,
        soil_type TEXT NOT NULL,
        farm_location TEXT NOT NULL,
        farm_size_hectares REAL NOT NULL,
        irrigation_method TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE,
        FOREIGN KEY (farm_id) REFERENCES farm_details(id) ON DELETE SET NULL
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS weather_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER,
        location_query TEXT NOT NULL,
        resolved_location TEXT,
        provider TEXT NOT NULL,
        temperature_c REAL,
        humidity_pct REAL,
        rainfall_mm REAL,
        wind_speed_kmh REAL,
        weather_condition TEXT,
        raw_summary_json TEXT,
        status TEXT NOT NULL,
        error_message TEXT,
        fetched_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE SET NULL
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS yield_prediction_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL,
        crop_name TEXT NOT NULL,
        farm_size_hectares REAL NOT NULL,
        irrigation_method TEXT NOT NULL,
        nitrogen REAL NOT NULL,
        phosphorus REAL NOT NULL,
        potassium REAL NOT NULL,
        temperature_c REAL NOT NULL,
        rainfall_mm REAL NOT NULL,
        predicted_yield_t_ha REAL NOT NULL,
        total_farm_yield_tonnes REAL NOT NULL,
        explanation_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS crop_recommendation_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL,
        soil_record_id INTEGER NOT NULL,
        weather_record_id INTEGER NOT NULL,
        recommended_crop TEXT NOT NULL,
        confidence REAL NOT NULL,
        top_3_json TEXT NOT NULL,
        xai_explanation_json TEXT NOT NULL,
        yield_prediction_id INTEGER,
        created_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE,
        FOREIGN KEY (soil_record_id) REFERENCES soil_records(id) ON DELETE CASCADE,
        FOREIGN KEY (weather_record_id) REFERENCES weather_records(id) ON DELETE CASCADE,
        FOREIGN KEY (yield_prediction_id) REFERENCES yield_prediction_history(id) ON DELETE SET NULL
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS disease_detection_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id INTEGER NOT NULL,
        image_filename TEXT NOT NULL,
        file_size_bytes INTEGER NOT NULL,
        image_format TEXT NOT NULL,
        status TEXT NOT NULL,
        predicted_condition TEXT,
        confidence REAL,
        treatment_json TEXT,
        error_detail TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (farmer_id) REFERENCES farmer_users(id) ON DELETE CASCADE
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS application_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        is_secret INTEGER NOT NULL DEFAULT 0,
        updated_by_admin_id INTEGER,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (updated_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS api_error_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        location_query TEXT,
        status_code INTEGER,
        error_message TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_role TEXT NOT NULL,
        actor_id INTEGER,
        action TEXT NOT NULL,
        details TEXT,
        created_at TEXT NOT NULL
    )
    """)

    # Seed non-secret default application settings if missing
    now = utc_now()
    defaults = [
        ("default_language", "en", 0),
        ("supported_languages", "en,hi,pa,te,ta,mr,gu,kn", 0),
        ("weather_provider", "openweathermap", 0),
        ("weather_api_enabled", "true", 0),
        ("weather_units", "metric", 0),
        ("weather_timeout_seconds", "8", 0),
        ("weather_last_status", "not_configured", 0),
        ("weather_last_error", "", 0),
        ("weather_last_checked_at", "", 0),
        ("app_name", "SmartCrop AI", 0),
        ("maintenance_mode", "false", 0),
    ]
    for k, v, is_sec in defaults:
        c.execute(
            """
            INSERT OR IGNORE INTO application_settings (key, value, is_secret, updated_at)
            VALUES (?, ?, ?, ?)
            """,
            (k, v, is_sec, now),
        )

    conn.commit()
    conn.close()


def log_activity(
    actor_role: str,
    actor_id: Optional[int],
    action: str,
    details: str = "",
    db_path: Optional[str] = None,
) -> None:
    conn = get_connection(db_path)
    conn.execute(
        "INSERT INTO activity_logs (actor_role, actor_id, action, details, created_at) VALUES (?, ?, ?, ?, ?)",
        (actor_role, actor_id, action, details, utc_now()),
    )
    conn.commit()
    conn.close()


def log_api_error(
    service: str,
    endpoint: str,
    error_message: str,
    location_query: Optional[str] = None,
    status_code: Optional[int] = None,
    db_path: Optional[str] = None,
) -> None:
    conn = get_connection(db_path)
    conn.execute(
        """
        INSERT INTO api_error_logs (service, endpoint, location_query, status_code, error_message, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (service, endpoint, location_query, status_code, error_message, utc_now()),
    )
    conn.commit()
    conn.close()
