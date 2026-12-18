# Assessment 12 — Property workflow testing

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Tests cover concurrent overlaps and duplicates, ownership and assignment, renewal agreement, rent, deposits, payment and maintenance.

Source locations: tests/integration/workflow.test.ts; backend/tests; frontend/features/dialogs.test.tsx; python-service/tests.

## Acceptance and error handling

Replay negative transitions and check that failed writes leave consistent schedules and payments. Current coverage is focused on critical workflows, rather than an exhaustive endpoint matrix.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/integration-tests.log; reports/python-tests.xml; reports/node-and-react-tests.log.
