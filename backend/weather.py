import requests
from datetime import datetime, timedelta


def get_weather(latitude, longitude):
    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": "temperature_2m,dew_point_2m,cloud_cover,wind_speed_10m",
        "timezone": "Asia/Kolkata",
        "temperature_unit": "celsius",
        "wind_speed_unit": "kmh",
        "forecast_days": 2
    }

    response = requests.get(url, params=params, timeout=20)
    response.raise_for_status()

    return response.json()


def get_night_weather(weather, night_date=None):
    """Extract a complete 20:00–08:00 IST window.

    night_date is optional (YYYY-MM-DD) for historical/replay datasets.
    The live path defaults to the first local date in the forecast.
    """
    fields = {
        "temperature": "temperature_2m",
        "dew_point": "dew_point_2m",
        "cloud_cover": "cloud_cover",
        "wind_speed": "wind_speed_10m"
    }

    if not isinstance(weather, dict):
        raise ValueError("Invalid weather response")

    hourly = weather.get("hourly")
    if not isinstance(hourly, dict):
        raise ValueError("Missing hourly weather data")

    times = hourly.get("time")
    if not isinstance(times, list) or not times:
        raise ValueError("Missing forecast times")

    for field in fields.values():
        values = hourly.get(field)
        if not isinstance(values, list) or len(values) != len(times):
            raise ValueError(f"Missing or incomplete {field} data")

    if not isinstance(times[0], str):
        raise ValueError("Invalid forecast time")

    first_date = night_date if night_date is not None else times[0][:10]
    start = datetime.fromisoformat(first_date + "T20:00")

    by_time = {}
    for i, value in enumerate(times):
        if not isinstance(value, str):
            raise ValueError("Invalid forecast time")
        timestamp = datetime.fromisoformat(value)
        if timestamp in by_time:
            raise ValueError("Duplicate forecast timestamp")
        by_time[timestamp] = i

    night_data = []
    for offset in range(13):
        timestamp = start + timedelta(hours=offset)
        if timestamp not in by_time:
            raise ValueError(f"Missing overnight reading: {timestamp.isoformat()}")
        i = by_time[timestamp]
        record = {"time": times[i]}
        for name, field in fields.items():
            value = hourly[field][i]
            if value is None:
                raise ValueError(f"Missing {field} at {times[i]}")
            record[name] = value
        night_data.append(record)

    return night_data


if __name__ == "__main__":
    weather = get_weather(19.9975, 73.7898)
    for hour in get_night_weather(weather):
        print(hour)
