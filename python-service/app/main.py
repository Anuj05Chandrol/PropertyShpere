from time import perf_counter

from fastapi import FastAPI, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .calculations import distance_km, portfolio

app = FastAPI(title="PropertySphere Processing", version="1.0")
request_count = 0
request_seconds = 0.0


@app.middleware("http")
async def measure(request, call_next):
    global request_count, request_seconds
    start = perf_counter()
    result = await call_next(request)
    request_count += 1
    request_seconds += perf_counter() - start
    return result


class Coordinates(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, extra="forbid")
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class Place(Coordinates):
    id: str = Field(min_length=1, max_length=64)
    rent_cents: int = Field(gt=0, le=2_147_483_647)


class Nearby(Coordinates):
    radius_km: float = Field(gt=0, le=500)
    places: list[Place] = Field(max_length=1000)

    @model_validator(mode="after")
    def unique_places(self):
        if len({item.id for item in self.places}) != len(self.places):
            raise ValueError("Place identifiers must be unique")
        return self


class Portfolio(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, extra="forbid")
    total_units: int = Field(ge=0, le=10_000_000)
    occupied_units: int = Field(ge=0, le=10_000_000)
    monthly_rent_cents: int = Field(ge=0)
    property_value_cents: int = Field(ge=0)
    arrears_cents: int = Field(ge=0)
    maintenance_cost_cents: int = Field(ge=0)
    cap_rate: float = Field(default=0.06, ge=0.001, le=1)

    @model_validator(mode="after")
    def validate_occupancy(self):
        if self.occupied_units > self.total_units:
            raise ValueError("Occupied units cannot exceed total units")
        return self


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/metrics")
def metrics():
    return Response(
        f"propertysphere_processing_requests_total {request_count}\n"
        f"propertysphere_processing_request_seconds_total {request_seconds}\n",
        media_type="text/plain",
    )


@app.post("/analytics/portfolio")
def analytics(body: Portfolio):
    return portfolio(**body.model_dump())


@app.post("/geo/nearby")
def nearby(body: Nearby):
    matches = []
    rents = []
    for place in body.places:
        distance = distance_km(body.latitude, body.longitude, place.latitude, place.longitude)
        if distance <= body.radius_km:
            matches.append((distance, place.id))
            rents.append(place.rent_cents)
    matches.sort()
    return {
        "count": len(matches),
        "mean_rent_cents": round(sum(rents) / len(rents)) if rents else None,
        "places": [{"id": identifier, "distance_km": round(distance, 3)} for distance, identifier in matches],
    }

