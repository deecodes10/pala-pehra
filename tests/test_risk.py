import unittest

from aws.frost_engine.risk import calculate_frost_risk


class TestFrostRisk(unittest.TestCase):

    def make_weather(self, temp, wind, clouds):
        return [{
            "time": "2026-12-18T05:00",
            "temperature": temp,
            "wind_speed": wind,
            "cloud_cover": clouds,
            "dew_point": 0
        }]

    def test_high_risk(self):
        weather = self.make_weather(1.5, 3, 10)
        self.assertEqual(
            calculate_frost_risk(weather)["risk"], "HIGH"
        )

    def test_moderate_risk(self):
        weather = self.make_weather(3, 3, 10)
        self.assertEqual(
            calculate_frost_risk(weather)["risk"], "MODERATE"
        )

    def test_low_risk(self):
        weather = self.make_weather(15, 3, 10)
        self.assertEqual(
            calculate_frost_risk(weather)["risk"], "LOW"
        )

    def test_windy_cloudy(self):
        weather = self.make_weather(3, 15, 90)
        self.assertEqual(
            calculate_frost_risk(weather)["risk"], "LOW"
        )

    def test_freezing_temperature(self):
        weather = self.make_weather(-2, 15, 90)
        self.assertEqual(
            calculate_frost_risk(weather)["risk"], "HIGH"
        )

    def test_empty_weather(self):
        with self.assertRaises(ValueError):
            calculate_frost_risk([])


if __name__ == "__main__":
    unittest.main()