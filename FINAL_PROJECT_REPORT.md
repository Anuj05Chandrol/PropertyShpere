# PropertySphere final project report

PropertySphere connects the Next.js portal, Express API, FastAPI processing, PostgreSQL system of record and the Redis-backed local runtime. The primary business flows include property search, reporting, inquiry and visit management, application review, explicit contract consent, lease activation, rent, payment, deposits, maintenance, documents and workspaces for six roles.

The capstone check is performed with two simultaneous activations against the same unit and dates. PostgreSQL permits one activation, rejects the second and leaves availability, authorization, schedules and related records consistent. Separate test cases check duplicate applications, signed payment reconciliation, deposit transitions, maintenance assignment, renewal, and restricted document download.

The submission stays local. The 15 assessment documents cross-reference real verification outputs and synthetic fixtures. Full checklist equivalence remains open where criteria require broader CRUD, additional browser and incident evidence, or the learner’s live assessment. See the [completion matrix](ASSESSMENT_COMPLETION_MATRIX.md), [evidence index](evidence/MASTER_EVIDENCE_INDEX.md) and [known limitations](KNOWN_LIMITATIONS.md).

## Verification results

The local runs passed five Vitest tests, eight Python tests, two end-to-end API scenarios and the Playwright browser workflow. The PostgreSQL checks found zero active overlaps and zero unreconciled payments. They also rejected attempts to store an unsigned active lease or a mismatched payment amount. The worker delivered an activation notification through BullMQ, and the backup restored into a disposable database. The npm advisory scan reported zero known vulnerabilities at execution time. Unit and component line coverage was 18.92% and Python line coverage was 93%. The API scenario coverage comes from requests sent to the running stack and is outside the unit coverage percentage.

## Design decisions

- PostgreSQL exclusion constraints arbitrate concurrent lease windows. Express transactions group related writes.
- All amounts use paise and rent scheduling uses the original calendar day as its monthly anchor.
- FastAPI calculates scoped portfolio and geographic results. Express remains responsible for resource selection.
- Sandbox integrations preserve the workflow using local payments, document bytes, explicit consent and an in-app inbox.
- Docker Compose binds browser endpoints to loopback and isolates dependencies. A separate overlay exercises HTTPS and monitoring locally.
