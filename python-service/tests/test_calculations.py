import math
import unittest

from app.calculations import distance_km, portfolio


class CalculationTests(unittest.TestCase):
    def test_portfolio(self):
        result = portfolio(5, 2, 60_000, 12_000_000, 15_000, 5_000)
        self.assertEqual(result["occupancy_percent"], 40)
        self.assertEqual(result["gross_yield_percent"], 6)
        self.assertEqual(result["estimated_valuation_cents"], 12_000_000)
        self.assertEqual(result["arrears_cents"], 15_000)
        self.assertEqual(result["maintenance_cost_cents"], 5_000)

    def test_empty_and_invalid_portfolios(self):
        result = portfolio(0, 0, 0, 0, 0, 0)
        self.assertIsNone(result["gross_yield_percent"])
        self.assertIsNone(result["occupancy_percent"])
        with self.assertRaises(ValueError):
            portfolio(1, 2, 0, 0, 0, 0)

    def test_one_degree(self):
        self.assertAlmostEqual(distance_km(0, 0, 0, 1), 111.195, places=3)

    def test_date_line_and_antipodes(self):
        self.assertAlmostEqual(distance_km(0, 179, 0, -179), 222.390, places=3)
        self.assertAlmostEqual(distance_km(0, 0, 0, 180), math.pi * 6371.0088, places=6)

    def test_same_point(self):
        self.assertEqual(distance_km(12.9719, 77.6412, 12.9719, 77.6412), 0)

