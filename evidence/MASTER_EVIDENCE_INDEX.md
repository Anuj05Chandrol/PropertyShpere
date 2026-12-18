# PropertySphere master evidence index

| # | Assessment | Scope | Relevant implementation | Evidence |
| --- | --- | --- | --- | --- |
| 01 | [Property frontend](../docs/assessments/assessment-01.md) | Implemented | frontend/app/page.tsx; frontend/features/dialogs.tsx | React component checks in reports/node-and-react-tests.log, browser scenarios in reports/browser-tests.log, screenshots in this assessment. |
| 02 | [Property backend APIs](../docs/assessments/assessment-02.md) | Implemented with CRUD gaps | backend/src/catalog.ts; backend/src/resources.ts; backend/src/app.ts | reports/integration-tests.log; docs/api/openapi.json; evidence/assessment-02/api-responses |
| 03 | [Property relational database](../docs/assessments/assessment-03.md) | Implemented | database/migrations; database/schema/verify.sql | reports/database-verification.log; reports/integration-tests.log; docs/diagrams/database-er-diagram.mmd |
| 04 | [Property authorization](../docs/assessments/assessment-04.md) | Implemented | backend/src/auth.ts; backend/src/scope.ts; SECURITY.md | reports/integration-tests.log; evidence/assessment-04/api-responses; evidence/assessment-04/screenshots |
| 05 | [Python property analytics](../docs/assessments/assessment-05.md) | Implemented | python-service/app/calculations.py; python-service/app/main.py | reports/python-tests.log; reports/python-coverage.xml; reports/python-benchmark.log |
| 06 | [FastAPI geospatial search](../docs/assessments/assessment-06.md) | Implemented | python-service/app/main.py; backend/src/catalog.ts | reports/python-tests.log; reports/python-benchmark.log; evidence/assessment-06/api-responses |
| 07 | [Rental lifecycle engine](../docs/assessments/assessment-07.md) | Implemented | backend/src/resources.ts; database/migrations; docs/diagrams/rental-lifecycle.mmd | reports/integration-tests.log; evidence/assessment-07/screenshots |
| 08 | [Property integrations](../docs/assessments/assessment-08.md) | Local adapters | backend/src/sandbox.ts; workers/worker.ts; docs/integrations.md | reports/node-and-react-tests.log; reports/integration-tests.log |
| 09 | [Docker property stack](../docs/assessments/assessment-09.md) | Implemented | compose.yaml; infrastructure/docker | reports/docker-health.log; reports/docker-verified-startup.log; evidence/assessment-09/api-responses |
| 10 | [Git collaboration](../docs/assessments/assessment-10.md) | Local simulation | docs/collaboration/simulated-records.md; .github | docs/collaboration/release-checklist.md |
| 11 | [Property CI/CD](../docs/assessments/assessment-11.md) | Implemented locally | scripts/ci.ps1; .github/workflows/local-assessment.yml | reports/formatting.log; reports/lint.log; reports/typecheck.log; reports/npm-audit.json; reports/docker-verified-startup.log |
| 12 | [Property workflow testing](../docs/assessments/assessment-12.md) | Critical paths covered | tests/integration/workflow.test.ts; backend/tests; frontend/features/dialogs.test.tsx; python-service/tests | reports/integration-tests.log; reports/python-tests.xml; reports/node-and-react-tests.log |
| 13 | [Property API documentation](../docs/assessments/assessment-13.md) | Implemented | docs/api; API_DOCUMENTATION.md | evidence/assessment-13/screenshots; evidence/assessment-13/api-responses |
| 14 | [Property deployment](../docs/assessments/assessment-14.md) | Local production-like setup | compose.production-local.yaml; infrastructure/nginx; infrastructure/monitoring; scripts/backup.ps1 | reports/backup.log; reports/restore.log; reports/production-local-startup.log; evidence/assessment-14/screenshots |
| 15 | [Property incident simulation](../docs/assessments/assessment-15.md) | Guarded scenarios verified | docs/assessments/incident-simulation.md; tests/integration/workflow.test.ts | reports/integration-initial-failure.log; reports/integration-tests.log; reports/database-verification.log |

## Verification records

- [Python test execution](../reports/python-tests.log), [JUnit report](../reports/python-tests.xml) and [coverage](../reports/python-coverage.xml)
- [Node and React test execution](../reports/node-and-react-tests.log) and [API integration execution](../reports/integration-tests.log)
- [Node unit and React component coverage](../reports/node-coverage/coverage-summary.json)
- [Browser test log](../reports/browser-tests.log) and [screenshot manifest](../reports/browser-evidence.json)
- [PostgreSQL verification](../reports/database-verification.log), [database backup](../reports/backup.log) and [scratch restore](../reports/restore.log)
- [Dependency audit](../reports/npm-audit.json) and [container health](../reports/docker-health.log)

Each role screenshot uses the real seeded local API. Assessment-level source, acceptance coverage and known limitations are in the linked documents and [completion matrix](../ASSESSMENT_COMPLETION_MATRIX.md).
