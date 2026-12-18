# Assessment 04 — Property authorization

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Session revocation and resource scoping for owner, broker, renter, active tenant, facility manager and administrator.

Source locations: backend/src/auth.ts; backend/src/scope.ts; SECURITY.md.

## Acceptance and error handling

Role-denied mutations and unassigned or unrelated records are rejected. Authorization verification includes attachment bytes and refresh-token replay.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/integration-tests.log; evidence/assessment-04/api-responses; evidence/assessment-04/screenshots.
