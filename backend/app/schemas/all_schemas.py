"""Pydantic schemas for request validation and API responses."""

from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class FarmerRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=20)
    preferred_language: str = Field(default="en")
    village_district: Optional[str] = Field(default="", max_length=120)
    state: Optional[str] = Field(default="", max_length=80)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        val = v.strip().lower()
        if "@" not in val or "." not in val.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return val


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class AdminSetupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)


class FarmerProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    village_district: Optional[str] = Field(default="", max_length=120)
    state: Optional[str] = Field(default="", max_length=80)
    experience_years: int = Field(default=0, ge=0, le=80)
    preferred_language: str = Field(default="en")


class WeatherConfigUpdateRequest(BaseModel):
    provider: str = Field(default="openweathermap")
    api_key: Optional[str] = Field(default=None, max_length=256)
    enabled: bool = Field(default=True)
    units: str = Field(default="metric")
    timeout_seconds: int = Field(default=8, ge=2, le=30)

    @field_validator("provider")
    @classmethod
    def validate_provider(cls, v: str) -> str:
        val = v.strip().lower()
        if val not in {"openweathermap", "weatherapi"}:
            raise ValueError("Supported weather providers are 'openweathermap' and 'weatherapi'.")
        return val


class AppSettingsUpdateRequest(BaseModel):
    default_language: str = Field(default="en")
    maintenance_mode: bool = Field(default=False)
    app_name: str = Field(default="SmartCrop AI", min_length=2, max_length=60)


class SoilAndRecommendRequest(BaseModel):
    """
    Farmer soil & farm inputs ONLY.
    Weather fields (temperature, humidity, rainfall, wind_speed) are intentionally excluded
    and automatically fetched by the backend using the Admin-configured Weather API.
    """
    nitrogen: float = Field(..., ge=0, le=300, description="Soil Nitrogen (kg/ha)")
    phosphorus: float = Field(..., ge=0, le=300, description="Soil Phosphorus (kg/ha)")
    potassium: float = Field(..., ge=0, le=400, description="Soil Potassium (kg/ha)")
    ph: float = Field(..., ge=0.0, le=14.0, description="Soil pH (0-14)")
    soil_type: str = Field(..., min_length=2, max_length=80)
    farm_location: str = Field(..., min_length=2, max_length=120)
    farm_size_hectares: float = Field(..., gt=0, le=10000)
    irrigation_method: str = Field(..., min_length=2, max_length=40)
    farm_name: Optional[str] = Field(default="Primary Farm", max_length=100)


class YieldPredictRequest(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=60)
    farm_size_hectares: float = Field(..., gt=0, le=10000)
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    irrigation_method: str = Field(..., min_length=2, max_length=40)
    farm_location: str = Field(..., min_length=2, max_length=120)


class IrrigationGuidanceRequest(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=60)
    growth_stage: str = Field(default="vegetative")
    irrigation_method: str = Field(default="drip")
    farm_size_hectares: float = Field(default=1.0, gt=0, le=10000)
    farm_location: Optional[str] = Field(default=None, max_length=120)


class NutrientGuidanceRequest(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=60)
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    ph: float = Field(..., ge=0.0, le=14.0)
    farm_size_hectares: float = Field(default=1.0, gt=0, le=10000)
    soil_type: str = Field(default="Alluvial Loam")


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2500)
    language: str = Field(default="en", min_length=2, max_length=10)
