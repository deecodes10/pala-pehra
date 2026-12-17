import requests
import json

from weather import get_weather, get_night_weather


def predict_frost(latitude, longitude):

    weather = get_weather(latitude, longitude)
    night_weather = get_night_weather(weather)

    response = requests.post(
        "http://127.0.0.1:3001/risk",
        json={"night_weather": night_weather},
        timeout=60
    )

    response.raise_for_status()

    return response.json()


if __name__ == "__main__":
    result = predict_frost(19.9975, 73.7898)

    print("Tonight's Frost Risk:", result["risk"])

    print(json.dumps(
        result["critical_hour"],
        indent=4
    ))