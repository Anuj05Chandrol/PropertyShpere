# Assessment 08 — Property integrations

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Local processing for distance, scoped attachment store, sandbox consent and payment, signed webhooks and retryable in-app notifications.

Source locations: backend/src/sandbox.ts; workers/worker.ts; docs/integrations.md.

## Acceptance and error handling

Verify webhook signature, replay and amount handling. The local storage and notification paths do not require provider credentials. Live provider integrations are outside the local scope.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/node-and-react-tests.log; reports/integration-tests.log.
