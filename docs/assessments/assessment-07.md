# Assessment 07 — Rental lifecycle engine

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Inquiry, confirmed and completed visit, application, review, approval, draft, explicit consent, activation, scheduled rent, payment, deposit, renewal offer and maintenance.

Source locations: backend/src/resources.ts; database/migrations; docs/diagrams/rental-lifecycle.mmd.

## Acceptance and error handling

Competing activations must yield one active tenancy. Early activation must fail. Renewal requires a staff offer and tenant acceptance. Automated coverage exercises transitions and transactional conflicts.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/integration-tests.log; evidence/assessment-07/screenshots.
