# Installation

`./scripts/setup.ps1 -InstallBrowser` creates .env with random signing keys, installs Node packages locally, creates .venv and downloads Playwright Chromium to .tools/playwright. The browser is optional for ordinary application use. The commands require access to the relevant package registries. Node 24 runs TypeScript using native type stripping.

Start and seed using the README commands. Compose installs runtime dependencies inside container images. Docker Desktop must be installed and running separately. Verify startup with `docker compose ps -a`. The migrate container exits successfully after applying sorted SQL files in a transaction.

The browser client listens on port 3100 and the API on port 4000, both bound to loopback. If the web port is busy, change WEB_PORT and WEB_ORIGIN in .env and rebuild. Use `docker compose stop` to stop the services while preserving synthetic data.

For the optional HTTPS stack, run `./scripts/setup.ps1 -CreateCertificate`, followed by the overlay commands in the [environment guide](docs/operations/local-environment.md). The certificate is self-signed and stored inside the workspace.

For host-based development with externally supplied local PostgreSQL and Redis, update .env connection URLs and run `npm run migrate -- --seed`, `npm run api`, `npm run worker` and `npm run web` in separate shells. In python-service run `../.venv/Scripts/python -m uvicorn app.main:app --port 8000`. You can set the processing URL in .env. Compose keeps those three services private by default.
