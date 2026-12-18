from math import isclose
from time import perf_counter

from app.calculations import distance_km, portfolio

start = perf_counter()
for _ in range(10_000):
    assert isclose(distance_km(0, 0, 0, 1), 111.195080, abs_tol=0.00001)
elapsed = perf_counter() - start
print(f"10,000 Haversine calculations with correctness assertions: {elapsed:.4f}s")
start = perf_counter()
for _ in range(10_000):
    assert portfolio(5, 2, 60_000, 12_000_000, 15_000, 5_000)["gross_yield_percent"] == 6
print(f"10,000 portfolio calculations with correctness assertions: {perf_counter() - start:.4f}s")

