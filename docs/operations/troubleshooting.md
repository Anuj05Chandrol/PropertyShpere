# Troubleshooting

| Symptom | Inspect | Recovery |
| --- | --- | --- |
| Compose cannot access the named pipe | Docker Desktop running status and session access | Start the existing Docker Desktop runtime and retry from an authorised session |
| Port 3100 unavailable | Operating system listening ports | Set WEB_PORT and WEB_ORIGIN to a free matching port |
| API readiness returns 503 | Database and Redis health in Docker Compose | Inspect migration and dependency logs |
| Login returns 401 | Seed run, email and demo password | Seed the synthetic fixture and retry |
| Geo search or portfolio returns 503 | Processing container health | Start processing and check the internal URL |
| Browser evidence times out | Browser bundle, URLs and seed | Install project-local Chromium and verify both loopback endpoints |
| Renewal returns 409 | Offer freshness and date ranges | Obtain a fresh offer or resolve the conflicting tenancy |
