# Assessment completion matrix

The local build addresses all 15 assessment topics. This matrix distinguishes the implementation and verification achieved from remaining feature and evidence gaps. Review the [known limitations](KNOWN_LIMITATIONS.md) before treating the submission as fully complete.

| # | Assessment | Scope | Acceptance coverage and limitation |
| --- | --- | --- | --- |
| 01 | [Property frontend](docs/assessments/assessment-01.md) | Implemented | Check desktop and mobile search, form validation, authorized workspace access and error states. Some workflow stages have API evidence rather than a dedicated browser screenshot. |
| 02 | [Property backend APIs](docs/assessments/assessment-02.md) | Implemented with CRUD gaps | Search by city, reject a malformed coordinate pair and inspect the request ID. Workflow updates use explicit domain actions. General-purpose delete coverage is incomplete. |
| 03 | [Property relational database](docs/assessments/assessment-03.md) | Implemented | Inspect applied migration versions, monthly anchor dates, overlap and payment reconciliation. The relational model includes lease occupants but the portal has no occupant editor. |
| 04 | [Property authorization](docs/assessments/assessment-04.md) | Implemented | Role-denied mutations and unassigned or unrelated records are rejected. Authorization verification includes attachment bytes and refresh-token replay. |
| 05 | [Python property analytics](docs/assessments/assessment-05.md) | Implemented | Occupancy is occupied units / total units. Gross yield is annualized rent / declared property value. Estimated value is annualized rent / cap rate, default 6%. Empty denominators return null. Monetary values are integer paise. |
| 06 | [FastAPI geospatial search](docs/assessments/assessment-06.md) | Implemented | Exercise coordinate bounds, antipodes, the date line and known distances. Nearby results describe available listing candidates, with a maximum of 1,000 candidates per query. |
| 07 | [Rental lifecycle engine](docs/assessments/assessment-07.md) | Implemented | Competing activations must yield one active tenancy. Early activation must fail. Renewal requires a staff offer and tenant acceptance. Automated coverage exercises transitions and transactional conflicts. |
| 08 | [Property integrations](docs/assessments/assessment-08.md) | Local adapters | Verify webhook signature, replay and amount handling. The local storage and notification paths do not require provider credentials. Live provider integrations are outside the local scope. |
| 09 | [Docker property stack](docs/assessments/assessment-09.md) | Implemented | Check database and cache readiness, processing health and worker heartbeat. Docker Desktop supplies the container engine and image/volume storage. |
| 10 | [Git collaboration](docs/assessments/assessment-10.md) | Local simulation | Demonstrate the sample review for the GiST migration and explain the release gate. Collaboration records are simulations. |
| 11 | [Property CI/CD](docs/assessments/assessment-11.md) | Implemented locally | Run the local pipeline with seeded services for integration and browser checks. GitHub Actions is an example only. |
| 12 | [Property workflow testing](docs/assessments/assessment-12.md) | Critical paths covered | Replay negative transitions and check that failed writes leave consistent schedules and payments. Current coverage is focused on critical workflows, rather than an exhaustive endpoint matrix. |
| 13 | [Property API documentation](docs/assessments/assessment-13.md) | Implemented | Open Swagger, import Postman, authenticate and explore an authorized resource. Response models describe the envelope and do not enumerate every individual response field. |
| 14 | [Property deployment](docs/assessments/assessment-14.md) | Local production-like setup | Validate TLS and scrape targets locally and restore a synthetic archive. The local certificate is self-signed. External hosting is outside the requested scope. |
| 15 | [Property incident simulation](docs/assessments/assessment-15.md) | Guarded scenarios verified | The five incident scenarios exercise the existing guards against realistic failures. Separate historical screenshots or deliberately vulnerable application builds are absent. |

All assessments also require the learner to explain the design and make a small requested change during the reviewer’s live session. That review is pending.
