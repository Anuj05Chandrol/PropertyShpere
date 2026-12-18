# Performance testing

Run the pure Python benchmark with the processing project on PYTHONPATH and the workspace virtual environment. It times 10,000 Haversine operations with a known equatorial reference and 10,000 portfolio calculations with a verified yield. The result measures computation overhead and correctness on the current machine. PostgreSQL query plans and multi-user application throughput need separate measurements.
