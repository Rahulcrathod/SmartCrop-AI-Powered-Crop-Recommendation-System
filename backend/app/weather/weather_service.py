"""
Backend Weather Service for SmartCrop.
- Reads Admin-configured Weather API provider and encrypted API key from SQLite (or env fallback).
- Fetches real-time weather by farm location OR GPS coordinates (lat, lon) using httpx.
- NEVER exposes the API key in responses and NEVER fabricates weather data.
- Logs every fetch into weather_records and every error into api_error_logs.
"""

import re
from typing import Optional
import httpx

from app.auth.security import decrypt_secret, encrypt_secret, mask_secret
from app.config import DEFAULT_WEATHER_API_KEY, DEFAULT_WEATHER_PROVIDER
from app.database.db import get_connection, log_api_error, utc_now

COORD_PATTERN = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")


class WeatherServiceError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


def _normalize_condition_key(raw_text: str) -> str:
    txt = (raw_text or "").lower()
    if any(k in txt for k in ["thunder", "storm"]):
        return "thunderstorm"
    if any(k in txt for k in ["drizzle"]):
        return "drizzle"
    if any(k in txt for k in ["rain", "shower"]):
        return "rain"
    if any(k in txt for k in ["mist", "fog", "haze", "smoke"]):
        return "mist"
    if any(k in txt for k in ["overcast", "cloud"]):
        return "clouds"
    if any(k in txt for k in ["clear", "sunny"]):
        return "clear"
    return "other"


def _parse_coords(location: str, lat: Optional[float], lon: Optional[float]) -> tuple[Optional[float], Optional[float]]:
    if lat is not None and lon is not None:
        return float(lat), float(lon)
    m = COORD_PATTERN.match(location or "")
    if m:
        la, lo = float(m.group(1)), float(m.group(2))
        if -90 <= la <= 90 and -180 <= lo <= 180:
            return la, lo
    return None, None


def _get_setting(conn, key: str, default: str = "") -> str:
    row = conn.execute("SELECT value FROM application_settings WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def _upsert_setting(conn, key: str, value: str, is_secret: int = 0, admin_id: Optional[int] = None) -> None:
    conn.execute(
        """
        INSERT INTO application_settings (key, value, is_secret, updated_by_admin_id, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
            value = excluded.value,
            is_secret = excluded.is_secret,
            updated_by_admin_id = excluded.updated_by_admin_id,
            updated_at = excluded.updated_at
        """,
        (key, value, is_secret, admin_id, utc_now()),
    )


def get_weather_config_status(masked_only: bool = True) -> dict:
    conn = get_connection()
    provider = _get_setting(conn, "weather_provider", DEFAULT_WEATHER_PROVIDER or "openweathermap")
    enc_key = _get_setting(conn, "weather_api_key_enc", "")
    enabled = _get_setting(conn, "weather_api_enabled", "true") == "true"
    units = _get_setting(conn, "weather_units", "metric")
    timeout_s = int(_get_setting(conn, "weather_timeout_seconds", "8") or "8")
    last_status = _get_setting(conn, "weather_last_status", "not_configured")
    last_error = _get_setting(conn, "weather_last_error", "")
    last_checked = _get_setting(conn, "weather_last_checked_at", "")
    conn.close()

    plain_key = ""
    key_source = "none"
    if enc_key:
        try:
            plain_key = decrypt_secret(enc_key)
            if plain_key:
                key_source = "admin_settings"
        except Exception:
            plain_key = ""
    elif DEFAULT_WEATHER_API_KEY:
        plain_key = DEFAULT_WEATHER_API_KEY
        key_source = "environment"

    result = {
        "provider": provider,
        "enabled": enabled,
        "units": units,
        "timeout_seconds": timeout_s,
        "is_configured": bool(plain_key),
        "key_source": key_source,
        "masked_api_key": mask_secret(plain_key) if plain_key else "Not configured",
        "last_status": last_status if plain_key else "not_configured",
        "last_error": last_error,
        "last_checked_at": last_checked,
    }
    if not masked_only:
        result["_plain_api_key"] = plain_key
    return result


def update_weather_config(
    provider: str,
    api_key: Optional[str],
    enabled: bool,
    units: str,
    timeout_seconds: int,
    admin_id: int,
) -> dict:
    conn = get_connection()
    _upsert_setting(conn, "weather_provider", provider, 0, admin_id)
    _upsert_setting(conn, "weather_api_enabled", "true" if enabled else "false", 0, admin_id)
    _upsert_setting(conn, "weather_units", units, 0, admin_id)
    _upsert_setting(conn, "weather_timeout_seconds", str(timeout_seconds), 0, admin_id)
    if api_key is not None and api_key.strip():
        _upsert_setting(conn, "weather_api_key_enc", encrypt_secret(api_key.strip()), 1, admin_id)
        _upsert_setting(conn, "weather_last_status", "configured_untested", 0, admin_id)
        _upsert_setting(conn, "weather_last_error", "", 0, admin_id)
    conn.commit()
    conn.close()
    return get_weather_config_status(masked_only=True)


def _record_status(status_val: str, error_msg: str = "") -> None:
    conn = get_connection()
    _upsert_setting(conn, "weather_last_status", status_val, 0, None)
    _upsert_setting(conn, "weather_last_error", error_msg, 0, None)
    _upsert_setting(conn, "weather_last_checked_at", utc_now(), 0, None)
    conn.commit()
    conn.close()


async def _fetch_openweathermap(
    location: str, api_key: str, timeout_s: int, lat: Optional[float] = None, lon: Optional[float] = None
) -> dict:
    if lat is not None and lon is not None:
        base_params = {"lat": lat, "lon": lon, "appid": api_key, "units": "metric"}
    else:
        base_params = {"q": location, "appid": api_key, "units": "metric"}

    async with httpx.AsyncClient(timeout=float(timeout_s)) as client:
        current_resp = await client.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params=base_params,
        )
        if current_resp.status_code == 401:
            raise WeatherServiceError(502, "WEATHER_API_AUTH_FAILED", "OpenWeatherMap rejected the configured API key (401 Unauthorized).")
        if current_resp.status_code == 404:
            raise WeatherServiceError(404, "LOCATION_NOT_FOUND", f"Location '{location}' could not be resolved by OpenWeatherMap. Try 'City, CountryCode' (e.g. 'Bengaluru, IN').")
        if current_resp.status_code == 429:
            raise WeatherServiceError(503, "WEATHER_API_RATE_LIMIT", "OpenWeatherMap rate limit exceeded. Please wait and retry.")
        if current_resp.status_code != 200:
            raise WeatherServiceError(502, "WEATHER_PROVIDER_ERROR", f"OpenWeatherMap returned HTTP {current_resp.status_code}.")

        cur = current_resp.json()
        main = cur.get("main", {})
        wind = cur.get("wind", {})
        rain = cur.get("rain", {})
        weather_arr = cur.get("weather", [])
        sys_info = cur.get("sys", {})

        temp_c = round(float(main["temp"]), 2)
        humidity_pct = round(float(main["humidity"]), 2)
        wind_ms = float(wind.get("speed", 0.0))
        wind_kmh = round(wind_ms * 3.6, 2)
        condition = weather_arr[0].get("description", "Clear").title() if weather_arr else "Clear"

        rainfall_mm = float(rain.get("1h", rain.get("3h", 0.0)) or 0.0)
        rainfall_source = "observed"

        try:
            fc_params = {**base_params, "cnt": 8}
            fc_resp = await client.get(
                "https://api.openweathermap.org/data/2.5/forecast",
                params=fc_params,
            )
            if fc_resp.status_code == 200:
                fc_data = fc_resp.json()
                fc_rain_24h = sum(
                    float(item.get("rain", {}).get("3h", 0.0) or 0.0)
                    for item in fc_data.get("list", [])
                )
                if rainfall_mm == 0.0 and fc_rain_24h > 0.0:
                    rainfall_mm = round(fc_rain_24h, 2)
                    rainfall_source = "forecast_24h"
        except Exception:
            pass

        resolved = f"{cur.get('name', location)}, {sys_info.get('country', '')}".strip(", ")
        return {
            "provider": "openweathermap",
            "location_query": location,
            "resolved_location": resolved,
            "coordinates": cur.get("coord", {}),
            "temperature_c": temp_c,
            "humidity_pct": humidity_pct,
            "rainfall_mm": round(rainfall_mm, 2),
            "rainfall_source": rainfall_source,
            "rainfall_note": "24h forecast accumulated precipitation" if rainfall_source == "forecast_24h" else "Current 1h/3h observed precipitation",
            "wind_speed_kmh": wind_kmh,
            "weather_condition": condition,
            "weather_condition_key": _normalize_condition_key(condition),
            "last_updated": utc_now(),
        }


async def _fetch_weatherapi(
    location: str, api_key: str, timeout_s: int, lat: Optional[float] = None, lon: Optional[float] = None
) -> dict:
    q_val = f"{lat},{lon}" if (lat is not None and lon is not None) else location
    async with httpx.AsyncClient(timeout=float(timeout_s)) as client:
        resp = await client.get(
            "https://api.weatherapi.com/v1/forecast.json",
            params={"key": api_key, "q": q_val, "days": 1, "aqi": "no", "alerts": "no"},
        )
        if resp.status_code in (401, 403):
            raise WeatherServiceError(502, "WEATHER_API_AUTH_FAILED", "WeatherAPI.com rejected the configured API key.")
        if resp.status_code == 400:
            raise WeatherServiceError(404, "LOCATION_NOT_FOUND", f"Location '{location}' could not be found by WeatherAPI.com.")
        if resp.status_code != 200:
            raise WeatherServiceError(502, "WEATHER_PROVIDER_ERROR", f"WeatherAPI.com returned HTTP {resp.status_code}.")

        data = resp.json()
        loc = data.get("location", {})
        cur = data.get("current", {})
        day_fc = (data.get("forecast", {}).get("forecastday") or [{}])[0].get("day", {})

        precip_mm = float(cur.get("precip_mm", 0.0) or 0.0)
        rainfall_source = "observed"
        if precip_mm == 0.0 and day_fc.get("totalprecip_mm"):
            precip_mm = float(day_fc["totalprecip_mm"])
            rainfall_source = "forecast_24h"

        cond_text = cur.get("condition", {}).get("text", "Clear")
        return {
            "provider": "weatherapi",
            "location_query": location or q_val,
            "resolved_location": f"{loc.get('name', location)}, {loc.get('region', '')}, {loc.get('country', '')}".strip(", "),
            "coordinates": {"lat": loc.get("lat"), "lon": loc.get("lon")},
            "temperature_c": round(float(cur["temp_c"]), 2),
            "humidity_pct": round(float(cur["humidity"]), 2),
            "rainfall_mm": round(precip_mm, 2),
            "rainfall_source": rainfall_source,
            "rainfall_note": "Today's forecast total precipitation" if rainfall_source == "forecast_24h" else "Current observed precipitation",
            "wind_speed_kmh": round(float(cur.get("wind_kph", 0.0)), 2),
            "weather_condition": cond_text,
            "weather_condition_key": _normalize_condition_key(cond_text),
            "last_updated": utc_now(),
        }


async def fetch_live_weather(
    location: str = "",
    farmer_id: Optional[int] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> dict:
    clean_location = (location or "").strip()
    parsed_lat, parsed_lon = _parse_coords(clean_location, lat, lon)
    if not clean_location and parsed_lat is not None and parsed_lon is not None:
        clean_location = f"{parsed_lat:.4f},{parsed_lon:.4f}"

    if not clean_location and parsed_lat is None:
        raise WeatherServiceError(400, "INVALID_LOCATION", "Farm location or GPS coordinates are required to fetch weather.")

    cfg = get_weather_config_status(masked_only=False)
    provider = cfg["provider"]
    api_key = cfg.get("_plain_api_key", "")
    enabled = cfg["enabled"]
    timeout_s = cfg["timeout_seconds"]

    if not enabled:
        msg = "Weather API integration is currently disabled by the system administrator."
        log_api_error("weather", provider, msg, clean_location, 503)
        raise WeatherServiceError(503, "WEATHER_API_DISABLED", msg)

    if not api_key:
        msg = "Weather API key is not configured. Ask the administrator to configure a Weather API key in Admin Weather Settings."
        log_api_error("weather", provider, msg, clean_location, 503)
        _record_status("not_configured", msg)
        raise WeatherServiceError(503, "WEATHER_API_NOT_CONFIGURED", msg)

    try:
        if provider == "weatherapi":
            weather_data = await _fetch_weatherapi(clean_location, api_key, timeout_s, parsed_lat, parsed_lon)
        else:
            weather_data = await _fetch_openweathermap(clean_location, api_key, timeout_s, parsed_lat, parsed_lon)
    except WeatherServiceError as exc:
        log_api_error("weather", provider, exc.message, clean_location, exc.status_code)
        _record_status("error", exc.message)
        conn = get_connection()
        conn.execute(
            """
            INSERT INTO weather_records (
                farmer_id, location_query, provider, status, error_message, fetched_at
            ) VALUES (?, ?, ?, 'error', ?, ?)
            """,
            (farmer_id, clean_location, provider, exc.message, utc_now()),
        )
        conn.commit()
        conn.close()
        raise
    except httpx.TimeoutException:
        msg = f"Weather API request to {provider} timed out after {timeout_s}s. Please retry."
        log_api_error("weather", provider, msg, clean_location, 504)
        _record_status("error", msg)
        raise WeatherServiceError(504, "WEATHER_TIMEOUT", msg)
    except httpx.RequestError as exc:
        msg = f"Network error reaching {provider}: {exc}"
        log_api_error("weather", provider, msg, clean_location, 503)
        _record_status("error", msg)
        raise WeatherServiceError(503, "WEATHER_NETWORK_ERROR", msg)

    _record_status("connected", "")

    conn = get_connection()
    cur = conn.execute(
        """
        INSERT INTO weather_records (
            farmer_id, location_query, resolved_location, provider,
            temperature_c, humidity_pct, rainfall_mm, wind_speed_kmh,
            weather_condition, status, fetched_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'success', ?)
        """,
        (
            farmer_id,
            clean_location,
            weather_data["resolved_location"],
            weather_data["provider"],
            weather_data["temperature_c"],
            weather_data["humidity_pct"],
            weather_data["rainfall_mm"],
            weather_data["wind_speed_kmh"],
            weather_data["weather_condition"],
            weather_data["last_updated"],
        ),
    )
    weather_record_id = cur.lastrowid
    conn.commit()
    conn.close()

    weather_data["weather_record_id"] = weather_record_id
    return weather_data


async def test_weather_connection(test_location: str = "Bengaluru,IN") -> dict:
    import time
    start = time.perf_counter()
    try:
        data = await fetch_live_weather(test_location, farmer_id=None)
        latency_ms = round((time.perf_counter() - start) * 1000, 1)
        return {
            "connected": True,
            "status": "connected",
            "latency_ms": latency_ms,
            "provider": data["provider"],
            "sample_location": data["resolved_location"],
            "sample_temperature_c": data["temperature_c"],
            "checked_at": data["last_updated"],
        }
    except WeatherServiceError as exc:
        latency_ms = round((time.perf_counter() - start) * 1000, 1)
        return {
            "connected": False,
            "status": "error",
            "code": exc.code,
            "error": exc.message,
            "latency_ms": latency_ms,
            "checked_at": utc_now(),
        }
