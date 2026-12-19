"""Offline regression tests. These check code, not real-world accuracy."""
from datetime import datetime, timedelta
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "aws" / "frost_engine"))
sys.path.insert(0, str(ROOT / "backend"))

from risk import calculate_frost_risk
from weather import get_night_weather, get_weather


def hour(temp=5, wind=3, clouds=10, time="2026-12-19T05:00"):
    return {
        "time": time, "temperature": temp, "wind_speed": wind,
        "cloud_cover": clouds, "dew_point": temp - 1
    }


def forecast():
    start = datetime(2026, 12, 19)
    times = [(start + timedelta(hours=i)).isoformat(timespec="minutes")
             for i in range(48)]
    return {"hourly": {
        "time": times,
        "temperature_2m": [5] * 48,
        "dew_point_2m": [3] * 48,
        "cloud_cover": [10] * 48,
        "wind_speed_10m": [4] * 48
    }}


class FrostEngineTests(unittest.TestCase):
    def test_calm_clear_high(self):
        result = calculate_frost_risk([hour(1.5)])
        self.assertEqual(result["risk"], "HIGH")
        self.assertEqual(result["critical_hour"]["adjusted_temperature"], -0.5)

    def test_exact_zero_high(self):
        self.assertEqual(calculate_frost_risk([hour(2)])["risk"], "HIGH")

    def test_exact_two_moderate(self):
        self.assertEqual(calculate_frost_risk([hour(4)])["risk"], "MODERATE")

    def test_above_two_low(self):
        self.assertEqual(calculate_frost_risk([hour(4.01)])["risk"], "LOW")

    def test_partly_cloudy_adjustment(self):
        for clouds in (30, 60):
            with self.subTest(clouds=clouds):
                result = calculate_frost_risk([hour(3, clouds=clouds)])
                self.assertEqual(result["critical_hour"]["cooling_adjustment_c"], 1)
                self.assertEqual(result["risk"], "MODERATE")

    def test_cloudy_no_adjustment(self):
        result = calculate_frost_risk([hour(3, clouds=61)])
        self.assertEqual(result["critical_hour"]["cooling_adjustment_c"], 0)
        self.assertEqual(result["risk"], "LOW")

    def test_wind_boundary(self):
        self.assertEqual(calculate_frost_risk([hour(3, wind=8)])["risk"], "LOW")

    def test_windy_subzero_still_high(self):
        self.assertEqual(calculate_frost_risk([hour(-1, wind=25, clouds=90)])["risk"], "HIGH")

    def test_critical_hour_is_coldest_adjusted(self):
        result = calculate_frost_risk([
            hour(2, wind=9, time="2026-12-19T04:00"),
            hour(3, time="2026-12-19T05:00")
        ])
        self.assertEqual(result["critical_hour"]["time"], "2026-12-19T05:00")

    def test_empty_weather_rejected(self):
        with self.assertRaises(ValueError):
            calculate_frost_risk([])

    def test_invalid_values_rejected(self):
        for key, value in (
            ("temperature", None), ("temperature", float("nan")),
            ("dew_point", None), ("wind_speed", -1),
            ("cloud_cover", 101), ("temperature", True)
        ):
            with self.subTest(key=key, value=value):
                record = hour()
                record[key] = value
                with self.assertRaises(ValueError):
                    calculate_frost_risk([record])

    def test_duplicate_rejected(self):
        with self.assertRaises(ValueError):
            calculate_frost_risk([hour(), hour()])

    def test_dew_point_context(self):
        result = calculate_frost_risk([hour(5)])
        self.assertEqual(result["critical_hour"]["dew_point_gap"], 1)
        self.assertIn("experimental", result["model_note"].lower())


class WeatherWindowTests(unittest.TestCase):
    def test_complete_window(self):
        records = get_night_weather(forecast())
        self.assertEqual(len(records), 13)
        self.assertEqual(records[0]["time"], "2026-12-19T20:00")
        self.assertEqual(records[-1]["time"], "2026-12-20T08:00")

    def test_missing_hour_rejected(self):
        data = forecast()
        for series in data["hourly"].values():
            del series[25]
        with self.assertRaises(ValueError):
            get_night_weather(data)

    def test_missing_value_rejected(self):
        data = forecast()
        data["hourly"]["temperature_2m"][25] = None
        with self.assertRaises(ValueError):
            get_night_weather(data)

    def test_mismatched_array_rejected(self):
        data = forecast()
        data["hourly"]["wind_speed_10m"].pop()
        with self.assertRaises(ValueError):
            get_night_weather(data)

    @patch("weather.requests.get")
    def test_forecast_api_units(self, mock_get):
        mock_get.return_value.json.return_value = forecast()
        get_weather(19.99, 73.78)
        params = mock_get.call_args.kwargs["params"]
        self.assertEqual(params["temperature_unit"], "celsius")
        self.assertEqual(params["wind_speed_unit"], "kmh")
        self.assertEqual(params["timezone"], "Asia/Kolkata")


if __name__ == "__main__":
    unittest.main(verbosity=2)
