import requests
from datetime import datetime, timedelta


def get_weather(latitude, longitude):
    url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": "temperature_2m,dew_point_2m,cloud_cover,wind_speed_10m",
        "timezone": "Asia/Kolkata",
        "forecast_days": 2
    }

    response = requests.get(url, params=params, timeout=20)
    response.raise_for_status()

    return response.json()

def get_night_weather(weather):
    hourly = weather["hourly"]

    first_date = hourly["time"][0][:10]

    start = datetime.fromisoformat(first_date + "T20:00")
    end = start + timedelta(hours=12)

    night_data = []

    for i, time in enumerate(hourly["time"]):
        timestamp = datetime.fromisoformat(time)

        if start <= timestamp <= end:
            night_data.append({
                "time": time,
                "temperature": hourly["temperature_2m"][i],
                "dew_point": hourly["dew_point_2m"][i],
                "cloud_cover": hourly["cloud_cover"][i],
                "wind_speed": hourly["wind_speed_10m"][i]
            })

    return night_data

if __name__ == "__main__":
    weather = get_weather(19.9975, 73.7898)
    night_weather = get_night_weather(weather)

    for hour in night_weather:
        print(hour)