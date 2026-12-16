"""
Irrigation and NPK Nutrient Guidance Service.
Uses FAO-56 reference crop coefficients (Kc) and ICAR soil nutrient reference benchmarks.
Explicitly states agronomic assumptions and avoids inventing commercial brand dosages.
"""

from typing import Optional

# Reference parameters for supported crops (FAO-56 Paper No. 56 & ICAR Handbook ranges)
CROP_AGRONOMY_REF = {
    "rice": {"kc_init": 1.05, "kc_mid": 1.20, "kc_late": 0.90, "seasonal_water_mm": "900 - 1400", "n_ref": 100, "p_ref": 50, "k_ref": 50},
    "maize": {"kc_init": 0.30, "kc_mid": 1.20, "kc_late": 0.60, "seasonal_water_mm": "500 - 800", "n_ref": 120, "p_ref": 60, "k_ref": 40},
    "chickpea": {"kc_init": 0.40, "kc_mid": 1.00, "kc_late": 0.35, "seasonal_water_mm": "300 - 450", "n_ref": 25, "p_ref": 50, "k_ref": 25},
    "kidneybeans": {"kc_init": 0.40, "kc_mid": 1.15, "kc_late": 0.35, "seasonal_water_mm": "350 - 500", "n_ref": 30, "p_ref": 60, "k_ref": 30},
    "pigeonpeas": {"kc_init": 0.40, "kc_mid": 1.05, "kc_late": 0.45, "seasonal_water_mm": "400 - 600", "n_ref": 25, "p_ref": 50, "k_ref": 25},
    "mothbeans": {"kc_init": 0.35, "kc_mid": 0.95, "kc_late": 0.35, "seasonal_water_mm": "250 - 400", "n_ref": 20, "p_ref": 40, "k_ref": 20},
    "mungbean": {"kc_init": 0.40, "kc_mid": 1.05, "kc_late": 0.35, "seasonal_water_mm": "300 - 450", "n_ref": 20, "p_ref": 45, "k_ref": 25},
    "blackgram": {"kc_init": 0.40, "kc_mid": 1.05, "kc_late": 0.35, "seasonal_water_mm": "300 - 450", "n_ref": 25, "p_ref": 50, "k_ref": 25},
    "lentil": {"kc_init": 0.40, "kc_mid": 1.10, "kc_late": 0.30, "seasonal_water_mm": "280 - 400", "n_ref": 20, "p_ref": 45, "k_ref": 20},
    "pomegranate": {"kc_init": 0.50, "kc_mid": 0.85, "kc_late": 0.65, "seasonal_water_mm": "600 - 900", "n_ref": 60, "p_ref": 30, "k_ref": 50},
    "banana": {"kc_init": 0.50, "kc_mid": 1.15, "kc_late": 1.00, "seasonal_water_mm": "1200 - 2000", "n_ref": 150, "p_ref": 60, "k_ref": 200},
    "mango": {"kc_init": 0.60, "kc_mid": 0.90, "kc_late": 0.75, "seasonal_water_mm": "700 - 1100", "n_ref": 50, "p_ref": 35, "k_ref": 50},
    "grapes": {"kc_init": 0.30, "kc_mid": 0.85, "kc_late": 0.45, "seasonal_water_mm": "500 - 900", "n_ref": 60, "p_ref": 60, "k_ref": 120},
    "watermelon": {"kc_init": 0.40, "kc_mid": 1.00, "kc_late": 0.75, "seasonal_water_mm": "400 - 600", "n_ref": 90, "p_ref": 50, "k_ref": 60},
    "muskmelon": {"kc_init": 0.50, "kc_mid": 1.05, "kc_late": 0.75, "seasonal_water_mm": "350 - 550", "n_ref": 80, "p_ref": 50, "k_ref": 60},
    "apple": {"kc_init": 0.50, "kc_mid": 1.15, "kc_late": 0.75, "seasonal_water_mm": "700 - 1000", "n_ref": 60, "p_ref": 40, "k_ref": 80},
    "orange": {"kc_init": 0.65, "kc_mid": 0.75, "kc_late": 0.70, "seasonal_water_mm": "900 - 1200", "n_ref": 70, "p_ref": 40, "k_ref": 60},
    "papaya": {"kc_init": 0.60, "kc_mid": 1.10, "kc_late": 0.90, "seasonal_water_mm": "1000 - 1500", "n_ref": 100, "p_ref": 60, "k_ref": 100},
    "coconut": {"kc_init": 0.80, "kc_mid": 0.95, "kc_late": 0.90, "seasonal_water_mm": "1200 - 1800", "n_ref": 60, "p_ref": 35, "k_ref": 120},
    "cotton": {"kc_init": 0.35, "kc_mid": 1.15, "kc_late": 0.70, "seasonal_water_mm": "700 - 1100", "n_ref": 100, "p_ref": 50, "k_ref": 50},
    "jute": {"kc_init": 0.50, "kc_mid": 1.10, "kc_late": 0.80, "seasonal_water_mm": "700 - 1000", "n_ref": 60, "p_ref": 30, "k_ref": 40},
    "coffee": {"kc_init": 0.90, "kc_mid": 1.05, "kc_late": 0.95, "seasonal_water_mm": "1000 - 1500", "n_ref": 90, "p_ref": 40, "k_ref": 80},
}

IRRIGATION_EFFICIENCY = {
    "drip": {"efficiency": 0.90, "note": "Drip irrigation achieves ~90% application efficiency with targeted root-zone delivery."},
    "sprinkler": {"efficiency": 0.75, "note": "Sprinkler irrigation achieves ~75% efficiency; avoid operation during high wind (>15 km/h)."},
    "canal": {"efficiency": 0.60, "note": "Surface/canal irrigation typically achieves ~55-65% efficiency; alternate furrow watering reduces seepage."},
    "flood": {"efficiency": 0.55, "note": "Flood irrigation has higher evaporation/percolation losses (~55% efficiency)."},
    "rainfed": {"efficiency": 1.00, "note": "Rainfed plots depend on rainfall; focus on mulching and contour bunding to conserve soil moisture."},
}


def compute_irrigation_guidance(
    crop_name: str,
    growth_stage: str,
    irrigation_method: str,
    farm_size_hectares: float,
    temperature_c: Optional[float] = None,
    rainfall_mm: Optional[float] = None,
) -> dict:
    crop_key = crop_name.strip().lower()
    ref = CROP_AGRONOMY_REF.get(crop_key, CROP_AGRONOMY_REF["rice"])
    stage = growth_stage.strip().lower()

    if stage in ("germination", "initial", "seedling"):
        kc = ref["kc_init"]
        stage_label = "Initial / Germination"
    elif stage in ("maturity", "late", "harvest"):
        kc = ref["kc_late"]
        stage_label = "Late / Maturity"
    else:
        kc = ref["kc_mid"]
        stage_label = "Vegetative / Mid-Season"

    # Reference ET0 estimate scaled transparently from temperature if fetched from Weather API
    temp_used = temperature_c if temperature_c is not None else 27.0
    et0_mm_day = round(max(2.5, min(7.5, 0.16 * temp_used + 0.4)), 2)
    etc_mm_day = round(et0_mm_day * kc, 2)

    rain_used = rainfall_mm if rainfall_mm is not None else 0.0
    effective_rain_day = round(min(rain_used * 0.7, etc_mm_day), 2)
    net_irrigation_mm_day = round(max(0.0, etc_mm_day - effective_rain_day), 2)

    irr_key = irrigation_method.strip().lower()
    irr_info = IRRIGATION_EFFICIENCY.get(irr_key, IRRIGATION_EFFICIENCY["canal"])
    gross_mm_day = round(net_irrigation_mm_day / irr_info["efficiency"], 2) if irr_key != "rainfed" else 0.0

    # 1 mm over 1 hectare = 10,000 liters
    daily_liters_total = round(gross_mm_day * 10000.0 * farm_size_hectares, 0)

    recommendations = [irr_info["note"]]
    if rain_used >= 10.0:
        recommendations.append(
            f"Recent/forecast precipitation ({rain_used} mm) reduces immediate irrigation demand; verify topsoil moisture before watering."
        )
    if irr_key != "rainfed" and net_irrigation_mm_day > 0:
        recommendations.append(
            f"Irrigate early morning or late evening to minimize evaporative losses at {temp_used}°C."
        )

    return {
        "crop_name": crop_key,
        "growth_stage": stage_label,
        "irrigation_method": irrigation_method,
        "farm_size_hectares": round(farm_size_hectares, 2),
        "seasonal_water_requirement_mm": ref["seasonal_water_mm"],
        "crop_coefficient_kc": kc,
        "estimated_et0_mm_day": et0_mm_day,
        "estimated_etc_mm_day": etc_mm_day,
        "net_water_requirement_mm_day": net_irrigation_mm_day,
        "gross_water_requirement_mm_day": gross_mm_day,
        "estimated_daily_volume_liters": daily_liters_total,
        "recommendations": recommendations,
        "assumptions": [
            "Crop coefficients (Kc) and seasonal water ranges are sourced from FAO Irrigation and Drainage Paper No. 56.",
            f"Reference evapotranspiration (ET0 = {et0_mm_day} mm/day) is approximated from temperature ({temp_used}°C) because solar radiation and wind-profile sensor readings are not directly measured on-farm.",
            "Confirm soil moisture manually (feel/tensiometer check) before scheduling irrigation.",
        ],
        "weather_context_used": temperature_c is not None,
    }


def compute_nutrient_guidance(
    crop_name: str,
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    ph: float,
    farm_size_hectares: float,
    soil_type: str,
) -> dict:
    crop_key = crop_name.strip().lower()
    ref = CROP_AGRONOMY_REF.get(crop_key, CROP_AGRONOMY_REF["rice"])

    def classify_nutrient(val: float, target: float) -> tuple[str, float]:
        if val < target * 0.75:
            return "Below Reference", round(target - val, 1)
        elif val <= target * 1.25:
            return "Adequate / Balanced", 0.0
        else:
            return "Above Reference", 0.0

    n_status, n_gap = classify_nutrient(nitrogen, ref["n_ref"])
    p_status, p_gap = classify_nutrient(phosphorus, ref["p_ref"])
    k_status, k_gap = classify_nutrient(potassium, ref["k_ref"])

    if ph < 5.5:
        ph_status = "Acidic"
        ph_guidance = "Soil pH is acidic (<5.5), which can limit phosphorus availability. Consider soil-lab-verified agricultural liming."
    elif ph <= 7.5:
        ph_status = "Neutral / Favorable"
        ph_guidance = "Soil pH is in the generally favorable range (5.5 - 7.5) for macronutrient uptake."
    else:
        ph_status = "Alkaline"
        ph_guidance = "Soil pH is alkaline (>7.5), which can reduce micronutrient (Zn, Fe) availability. Organic matter and gypsum amendments may help after lab verification."

    suggestions = []
    if n_gap > 0:
        suggestions.append(
            f"Nitrogen ({nitrogen} kg/ha) is below the reference target (~{ref['n_ref']} kg/ha for {crop_key.title()}). Split nitrogen applications across basal and vegetative stages rather than single broadcasting."
        )
    else:
        suggestions.append(f"Nitrogen ({nitrogen} kg/ha) meets or exceeds the general reference level (~{ref['n_ref']} kg/ha); avoid over-application.")

    if p_gap > 0:
        suggestions.append(
            f"Phosphorus ({phosphorus} kg/ha) is below reference (~{ref['p_ref']} kg/ha). Incorporate phosphate nutrients in the root zone at sowing and consider PSB biofertilizer."
        )
    else:
        suggestions.append(f"Phosphorus ({phosphorus} kg/ha) is adequate relative to reference (~{ref['p_ref']} kg/ha).")

    if k_gap > 0:
        suggestions.append(
            f"Potassium ({potassium} kg/ha) is below reference (~{ref['k_ref']} kg/ha). Potash supplementation supports water stress tolerance and grain/fruit quality."
        )
    else:
        suggestions.append(f"Potassium ({potassium} kg/ha) is adequate relative to reference (~{ref['k_ref']} kg/ha).")

    suggestions.append(ph_guidance)
    suggestions.append("Incorporate well-decomposed Farmyard Manure (FYM) or compost to improve organic carbon and nutrient retention in " + soil_type + ".")

    return {
        "crop_name": crop_key,
        "soil_type": soil_type,
        "farm_size_hectares": round(farm_size_hectares, 2),
        "ph": ph,
        "ph_status": ph_status,
        "nutrient_assessment": {
            "nitrogen": {"input_kg_ha": nitrogen, "reference_kg_ha": ref["n_ref"], "status": n_status, "estimated_gap_kg_ha": n_gap},
            "phosphorus": {"input_kg_ha": phosphorus, "reference_kg_ha": ref["p_ref"], "status": p_status, "estimated_gap_kg_ha": p_gap},
            "potassium": {"input_kg_ha": potassium, "reference_kg_ha": ref["k_ref"], "status": k_status, "estimated_gap_kg_ha": k_gap},
        },
        "suggestions": suggestions,
        "assumptions": [
            "Reference NPK levels are general ICAR/agronomic crop benchmarks and not exact commercial fertilizer prescriptions.",
            "Exact fertilizer product dosage depends on lab-verified Soil Health Card extraction methods (e.g., Olsen-P vs Bray-P), crop cultivar, and local state university recommendations.",
            "Consult your nearest Krishi Vigyan Kendra (KVK) or agronomist before purchasing commercial fertilizer inputs.",
        ],
    }
