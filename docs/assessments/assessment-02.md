# Assessment 02 — Property backend APIs

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Versioned public and protected resources, bounded pagination, filtering, sorting, Zod validation, request IDs and consistent response envelopes.

Source locations: backend/src/catalog.ts; backend/src/resources.ts; backend/src/app.ts.

## Acceptance and error handling

Search by city, reject a malformed coordinate pair and inspect the request ID. Workflow updates use explicit domain actions. General-purpose delete coverage is incomplete.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/integration-tests.log; docs/api/openapi.json; evidence/assessment-02/api-responses.
