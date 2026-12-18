# Assessment 06 — FastAPI geospatial search

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Filter bounded listing candidates by great-circle radius, sort accurately by distance and report the mean asking rent for matched listings.

Source locations: python-service/app/main.py; backend/src/catalog.ts.

## Acceptance and error handling

Exercise coordinate bounds, antipodes, the date line and known distances. Nearby results describe available listing candidates, with a maximum of 1,000 candidates per query.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/python-tests.log; reports/python-benchmark.log; evidence/assessment-06/api-responses.
