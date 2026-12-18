# Local environments

The default Compose file exposes the API on localhost port 4000 and the UI on localhost port 3100. PostgreSQL, Redis and processing run on the private Compose network. Database and Redis persistence use Docker-managed volumes.

The production-like overlay removes direct API and web ports and uses a local HTTPS proxy on port 8443. Put an appropriate local certificate and key at .tools/certs/local.crt and .tools/certs/local.key. Use the overlay with `docker compose -f compose.yaml -f compose.production-local.yaml up -d --build`. The browser uses the same origin for the proxy and API. Prometheus is exposed on localhost port 9090.

Keep .env and generated credentials local. Modify WEB_PORT and WEB_ORIGIN together if changing the direct web port. Use project-local npm, pip and Playwright caches.
