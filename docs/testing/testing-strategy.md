# Testing strategy

Vitest covers validation and signature behavior. React Testing Library verifies credential errors and a successful form mutation. pytest and HTTPX-based TestClient cover calculations, invalid coordinates and portfolio validation. Supertest sends requests to the running Compose API and verifies role boundaries, competing activations, billing, renewal, deposits, documents and maintenance. Playwright checks the executed interface and captures screenshots under evidence.

Prefer isolated synthetic records with randomized identifiers for integration runs. Run the SQL validation queries against the synthetic Compose database.
