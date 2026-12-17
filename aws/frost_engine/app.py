import json
from risk import calculate_frost_risk


def create_response(status, data):
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json"
        },
        "body": json.dumps(data)
    }


def lambda_handler(event, context):

    if event.get("path") == "/health":
        return create_response(200, {
            "project": "Pala Pehra",
            "status": "running",
            "message": "Frost engine is ready!"
        })

    if event.get("path") == "/risk":
        try:
            data = json.loads(event["body"])
            result = calculate_frost_risk(data["night_weather"])

            return create_response(200, result)

        except (ValueError, KeyError, TypeError):
            return create_response(400, {
                "error": "Invalid weather data"
            })

    return create_response(404, {
        "error": "Endpoint not found"
    })