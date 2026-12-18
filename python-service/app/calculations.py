from math import asin, cos, radians, sin, sqrt


def distance_km(lat_a: float, lon_a: float, lat_b: float, lon_b: float) -> float:
    """Great-circle distance on a sphere with the IUGG mean Earth radius."""
    d_lat = radians(lat_b - lat_a)
    d_lon = radians(lon_b - lon_a)
    chord = sin(d_lat / 2) ** 2 + cos(radians(lat_a)) * cos(radians(lat_b)) * sin(d_lon / 2) ** 2
    return 2 * 6371.0088 * asin(sqrt(min(1.0, max(0.0, chord))))


def portfolio(total_units, occupied_units, monthly_rent_cents, property_value_cents,
              arrears_cents, maintenance_cost_cents, cap_rate=0.06):
    if occupied_units > total_units:
        raise ValueError("Occupied units cannot exceed total units")
    annual_rent = 12 * monthly_rent_cents
    return {
        "total_units": total_units,
        "occupied_units": occupied_units,
        "occupancy_percent": round(100 * occupied_units / total_units, 2) if total_units else None,
        "gross_yield_percent": round(100 * annual_rent / property_value_cents, 2) if property_value_cents else None,
        "arrears_cents": arrears_cents,
        "maintenance_cost_cents": maintenance_cost_cents,
        "estimated_valuation_cents": round(annual_rent / cap_rate),
    }

