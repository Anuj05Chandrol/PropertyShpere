# Developer guide

The Next.js client uses TanStack Query for requests, React Hook Form and Zod for login validation, reusable action dialogs and Tailwind-backed styling. Express route modules own the transaction boundary and use parameterised queries through node-postgres. FastAPI receives validated, bounded calculation inputs.

Run `npm run typecheck`, `npm test`, `npm run test:db` and `npm run test:e2e`. The integration and browser checks use the seeded loopback stack. Rebuild Compose after making application changes. To refresh OpenAPI and Postman artifacts, run `npm run api:docs`.

Use `./scripts/ci.ps1 -Integration -Browser` for the local validation pipeline. Add -Audit to call the npm advisory registry. Audit output is a point-in-time result. The manual workflow YAML is a reference artifact. See [service boundaries](docs/architecture/service-boundaries.md) and [testing strategy](docs/testing/testing-strategy.md).
