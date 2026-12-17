def calculate_frost_risk(night_weather):

    if not night_weather:
        raise ValueError("No overnight weather data available")

    results = []

    for hour in night_weather:

        temperature = hour["temperature"]
        wind = hour["wind_speed"]
        clouds = hour["cloud_cover"]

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
            "time": hour["time"],
            "temperature": temperature,
            "adjusted_temperature": adjusted_temp,
            "dew_point": hour["dew_point"],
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
        "hourly_analysis": results
    }