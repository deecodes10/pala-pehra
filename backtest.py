"""Historical, offline-score replay for Pala Pehra.

Inputs: Open-Meteo 24-hour lead archived forecasts.
Reference: ERA5-Land 2-m air temperature (freezing-air proxy, NOT observed field frost).
All January 2026 nights for three preselected locations; no handpicked outcomes.
Run from the project root: python backtest.py
"""
import csv
import importlib.util
import json
import math
from datetime import date, datetime, timedelta
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent

# Load the exact AWS Lambda implementation, even if backend/risk.py exists.
def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


risk = load_module("aws_frost_risk", ROOT / "aws" / "frost_engine" / "risk.py")
weather = load_module("pala_weather", ROOT / "backend" / "weather.py")

START = date(2026, 1, 1)
END = date(2026, 1, 31)
LOCATIONS = [
    ("Srinagar", 34.08, 74.80),
    ("Ludhiana", 30.90, 75.85),
    ("Nashik", 19.9975, 73.7898),
]
FIELDS = ("temperature_2m", "dew_point_2m", "cloud_cover", "wind_speed_10m")
PREVIOUS_URL = "https://previous-runs-api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"


def download(url, params):
    response = requests.get(url, params=params, timeout=90)
    if not response.ok:
        raise RuntimeError(f"HTTP {response.status_code}: {response.text[:350]}")
    data = response.json()
    if not isinstance(data, dict) or not isinstance(data.get("hourly"), dict):
        raise ValueError("API returned no hourly data")
    return data["hourly"]


def fetch_location(lat, lon):
    params = {
        "latitude": lat,
        "longitude": lon,
        "timezone": "Asia/Kolkata",
        "temperature_unit": "celsius",
        "wind_speed_unit": "kmh",
        "start_date": START.isoformat(),
        # The final night's 08:00 reading falls on the next date.
        "end_date": (END + timedelta(days=1)).isoformat(),
    }
    past = download(PREVIOUS_URL, {
        **params,
        "hourly": ",".join(field + "_previous_day1" for field in FIELDS)
    })
    # Rename the archived lead-1 forecast variables into the live-engine schema.
    forecast = {"hourly": {"time": past["time"], **{
        field: past[field + "_previous_day1"] for field in FIELDS
    }}}
    actual = download(ARCHIVE_URL, {
        **params,
        "hourly": "temperature_2m",
        "models": "era5_land",
    })
    if len(actual["time"]) != len(actual["temperature_2m"]):
        raise ValueError("Reference temperature data are incomplete")
    reference = {
        datetime.fromisoformat(t): value
        for t, value in zip(actual["time"], actual["temperature_2m"])
    }
    return forecast, reference


def evaluate_night(forecast, reference, night):
    # Reuse the production 20:00–08:00 window and the exact AWS scorer.
    records = weather.get_night_weather(forecast, night.isoformat())
    result = risk.calculate_frost_risk(records)
    start = datetime.fromisoformat(night.isoformat() + "T20:00")
    temperatures = []
    for hour in range(13):
        value = reference.get(start + timedelta(hours=hour))
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError("Missing or invalid reference temperature")
        temperatures.append(value)

    raw_min = min(rec["temperature"] for rec in records)
    ref_min = min(temperatures)
    return {
        "status": "evaluated",
        "risk": result["risk"],
        "forecast_min_c": raw_min,
        "adjusted_min_c": result["critical_hour"]["adjusted_temperature"],
        "reference_min_c": round(ref_min, 2),
        "reference_freezing_air": ref_min <= 0,
        # Amber and red both count as warnings, chosen before evaluating.
        "warned": result["risk"] in ("MODERATE", "HIGH"),
        # Compare with an unadjusted, equally conservative threshold.
        "baseline_warned": raw_min <= 2,
        "critical_hour": result["critical_hour"]["time"],
    }


def metrics(rows, warning_field):
    tp = fp = fn = tn = 0
    for row in rows:
        expected = row["reference_freezing_air"]
        warned = row[warning_field]
        if expected and warned:
            tp += 1
        elif warned:
            fp += 1
        elif expected:
            fn += 1
        else:
            tn += 1

    def percent(numerator, denominator):
        return round(100 * numerator / denominator, 1) if denominator else None

    return {
        "hits": tp,
        "false_alarms": fp,
        "misses": fn,
        "correct_negatives": tn,
        "detection_rate_percent": percent(tp, tp + fn),
        "false_alarm_ratio_percent": percent(fp, tp + fp),
        "agreement_percent": percent(tp + tn, tp + fp + fn + tn),
    }


def main():
    rows = []
    print("Pala Pehra | Historical freezing-air proxy evaluation")
    print(f"Period: {START} to {END}; nights start at 20:00 IST")
    print("Forecast lead: 24 hours per valid hour. Reference: ERA5-Land 2m air temperature.")
    print("Not direct field frost verification. No accuracy values are assumed.\n")

    for name, lat, lon in LOCATIONS:
        print(f"Fetching {name}...", flush=True)
        error = None
        try:
            forecast, reference = fetch_location(lat, lon)
        except (requests.RequestException, ValueError, KeyError, RuntimeError, TypeError) as exc:
            error = str(exc)
            print(f"  DATA UNAVAILABLE: {error}", flush=True)

        night = START
        while night <= END:
            row = {"location": name, "latitude": lat, "longitude": lon, "night": night.isoformat()}
            try:
                if error:
                    raise ValueError(error)
                row.update(evaluate_night(forecast, reference, night))
            except (ValueError, KeyError, TypeError) as exc:
                row.update({"status": "skipped", "reason": str(exc)})
            rows.append(row)
            night += timedelta(days=1)

        city = [row for row in rows if row["location"] == name and row["status"] == "evaluated"]
        print(f"  Evaluated {len(city)}/{(END - START).days + 1} nights", flush=True)

    valid = [row for row in rows if row["status"] == "evaluated"]
    summary = {
        "model_version": getattr(risk, "MODEL_VERSION", "unknown"),
        "period_start": START.isoformat(),
        "period_end": END.isoformat(),
        "locations": [name for name, _, _ in LOCATIONS],
        "planned_nights": len(rows),
        "evaluated_nights": len(valid),
        "skipped_nights": len(rows) - len(valid),
        "reference_freezing_air_nights": sum(row["reference_freezing_air"] for row in valid),
        "forecast_source": "Open-Meteo Previous Runs API, previous_day1",
        "reference_source": "Open-Meteo Historical Weather API, ERA5-Land, 2m air temperature",
        "reference_definition": "Overnight minimum 2m air temperature <= 0 C; proxy only, not observed frost.",
        "warning_definition": "MODERATE or HIGH; baseline raw forecast minimum <= 2 C.",
        "pala_pehra": metrics(valid, "warned"),
        "baseline": metrics(valid, "baseline_warned"),
        "per_location": {
            name: {
                "evaluated_nights": len(city := [row for row in valid if row["location"] == name]),
                **metrics(city, "warned")
            }
            for name, _, _ in LOCATIONS
        }
    }
    reports = ROOT / "reports"
    reports.mkdir(exist_ok=True)
    fields = [
        "location", "latitude", "longitude", "night", "status", "reason", "risk",
        "forecast_min_c", "adjusted_min_c", "reference_min_c", "reference_freezing_air",
        "warned", "baseline_warned", "critical_hour"
    ]
    with (reports / "backtest_results.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    (reports / "backtest_summary.json").write_text(
        json.dumps(summary, indent=2, allow_nan=False), encoding="utf-8"
    )
    print("\n" + json.dumps(summary, indent=2, allow_nan=False))
    print("\nSaved reports/backtest_results.csv and reports/backtest_summary.json")
    if not valid:
        print("No historical evaluation completed. Check API errors above; do not claim performance.")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
