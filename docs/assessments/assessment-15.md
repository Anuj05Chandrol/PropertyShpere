# Assessment 15 — Property incident simulation

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Exercise incorrect availability, duplicate application, amount mismatch, cross-tenant document access and invalid activation. Review an observed integration defect and the regression run.

Source locations: docs/assessments/incident-simulation.md; tests/integration/workflow.test.ts.

## Acceptance and error handling

The five incident scenarios exercise the existing guards against realistic failures. Separate historical screenshots or deliberately vulnerable application builds are absent.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/integration-initial-failure.log; reports/integration-tests.log; reports/database-verification.log.
