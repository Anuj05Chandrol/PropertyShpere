# Assessment 05 — Python property analytics

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Compute occupancy, gross yield, arrears, maintenance costs and an estimated value indicator from portfolio inputs.

Source locations: python-service/app/calculations.py; python-service/app/main.py.

## Acceptance and error handling

Occupancy is occupied units / total units. Gross yield is annualized rent / declared property value. Estimated value is annualized rent / cap rate, default 6%. Empty denominators return null. Monetary values are integer paise.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/python-tests.log; reports/python-coverage.xml; reports/python-benchmark.log.
