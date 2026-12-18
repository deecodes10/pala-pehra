import requests


def search_locations(name):

    url = "https://geocoding-api.open-meteo.com/v1/search"

    params = {
        "name": name,
        "count": 10,
        "language": "en",
        "countryCode": "IN",
        "format": "json"
    }

    response = requests.get(
        url, params=params, timeout=15
    )

    response.raise_for_status()

    locations = response.json().get("results", [])

    return [
        {
            "name": location["name"],
            "state": location.get("admin1", ""),
            "district": location.get("admin2", ""),
            "latitude": location["latitude"],
            "longitude": location["longitude"]
        }
        for location in locations
        if location.get("country_code") == "IN"
    ]