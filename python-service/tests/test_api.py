from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_nearby_sorts_and_filters():
    result = client.post("/geo/nearby", json={
        "latitude": 0, "longitude": 0, "radius_km": 150, "places": [
            {"id": "far", "latitude": 0, "longitude": 2, "rent_cents": 400},
            {"id": "next", "latitude": 0, "longitude": 1, "rent_cents": 200},
            {"id": "here", "latitude": 0, "longitude": 0, "rent_cents": 100},
        ],
    })
    assert result.status_code == 200
    assert [item["id"] for item in result.json()["places"]] == ["here", "next"]
    assert result.json()["mean_rent_cents"] == 150


def test_coordinate_bounds():
    result = client.post("/geo/nearby", json={
        "latitude": 91, "longitude": 0, "radius_km": 10, "places": [],
    })
    assert result.status_code == 422


def test_analytics_validation():
    response = client.post("/analytics/portfolio", json={
        "total_units": 0, "occupied_units": 1, "monthly_rent_cents": 0,
        "property_value_cents": 0, "arrears_cents": 0, "maintenance_cost_cents": 0,
    })
    assert response.status_code == 422

