# Assessment 03 — Property relational database

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Normalized identity, property, leasing, payment and facility records, audited listing snapshots, relational constraints and transactional workflows.

Source locations: database/migrations; database/schema/verify.sql.

## Acceptance and error handling

Inspect applied migration versions, monthly anchor dates, overlap and payment reconciliation. The relational model includes lease occupants but the portal has no occupant editor.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/database-verification.log; reports/integration-tests.log; docs/diagrams/database-er-diagram.mmd.
