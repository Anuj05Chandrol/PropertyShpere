# Simulated collaboration records

The sample references below are fictional review records for a local assessment.

| Item | Scenario | Acceptance |
| --- | --- | --- |
| PS-013 | Two approved applications race for the same unit | Exactly one transaction can activate a lease for the interval |
| PS-014 | An expired refresh token is replayed | The API returns 401 and creates no new session |
| PS-015 | A lease document is accessed from another tenancy | The API returns 404 with a request ID |
| PS-016 | A renewal changes an existing rent schedule | Existing installment identifiers stay stable |

## Example review for PS-013

Proposed change. Add a GiST exclusion constraint on unit and half-open lease dates. Keep lease activation, schedule generation, tenant promotion and notification insertion within a single transaction.

Reviewer request. Add a simultaneous activation test and verify the losing transaction creates no installment. Add valid adjacent date coverage before any change to the interval semantics.

Simulated review outcome. Approval applies after migration review and execution of the workflow suite against PostgreSQL.

## Local release practice

Use topic branches from the latest reviewed main branch if this code enters an approved repository in the future. A protected branch would require one reviewer, current quality checks and resolved comments. Any DDL change requires a separate schema review, a backup and restore check, and testing with synthetic existing records. Prefer a forward corrective migration after release. Tag the reviewed commit with a semantic version after checking the changelog, generated API contract and executable validation logs. This workspace uses a local release checklist and sample version 0.1.0.

## Release sample 0.1.0

Public listing search, scoped workspace, application review, activation guard, rent tracking, facility workflows and local processing service.
