from datetime import datetime
import math

MODEL_VERSION = "heuristic-v1.1"


def _number(hour, key):
    value = hour.get(key)

    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"Missing or invalid {key}")

    if not math.isfinite(value):
        raise ValueError(f"Non-finite {key}")

    return value


def calculate_frost_risk(night_weather):

    if not isinstance(night_weather, list) or not night_weather:
        raise ValueError("No overnight weather data available")

    results = []
    seen = set()

    for hour in night_weather:

        if not isinstance(hour, dict):
            raise ValueError("Invalid hourly record")

        time = hour.get("time")

        if not isinstance(time, str) or "T" not in time:
            raise ValueError("Invalid forecast time")

        timestamp = datetime.fromisoformat(time)

        if timestamp in seen:
            raise ValueError("Duplicate forecast hour")

        seen.add(timestamp)

        temperature = _number(hour, "temperature")
        dew_point = _number(hour, "dew_point")
        wind = _number(hour, "wind_speed")
        clouds = _number(hour, "cloud_cover")

        if wind < 0:
            raise ValueError("Invalid wind speed")

        if not 0 <= clouds <= 100:
            raise ValueError("Invalid cloud cover")

        adjustment = 0
        reason = "Limited radiative cooling"

        if wind < 8:
            if clouds < 30:
                adjustment = 2
                reason = "Clear sky and calm wind"

            elif clouds <= 60:
                adjustment = 1
                reason = "Partly cloudy sky and calm wind"

        adjusted_temp = round(temperature - adjustment, 2)

        results.append({
            "time": time,
            "temperature": temperature,
            "adjusted_temperature": adjusted_temp,
            "dew_point": dew_point,
            "dew_point_gap": round(temperature - dew_point, 2),
            "cooling_adjustment_c": adjustment,
            "wind_speed": wind,
            "cloud_cover": clouds,
            "reason": reason
        })

    critical_hour = min(
        results,
        key=lambda hour: hour["adjusted_temperature"]
    )

    lowest_temp = critical_hour["adjusted_temperature"]

    if lowest_temp <= 0:
        risk = "HIGH"
    elif lowest_temp <= 2:
        risk = "MODERATE"
    else:
        risk = "LOW"

    return {
        "risk": risk,
        "critical_hour": critical_hour,
        "hourly_analysis": results,
        "model_version": MODEL_VERSION,
        "model_note": (
            "Experimental risk screening, not a measured field "
            "temperature or a confirmed frost event."
        )
    }