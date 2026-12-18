# Assessment 11 — Property CI/CD

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

PowerShell validation for formatting, lint, types, tests, contract generation, Docker build, optional advisory scan and browser evidence.

Source locations: scripts/ci.ps1; .github/workflows/local-assessment.yml.

## Acceptance and error handling

Run the local pipeline with seeded services for integration and browser checks. GitHub Actions is an example only.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/formatting.log; reports/lint.log; reports/typecheck.log; reports/npm-audit.json; reports/docker-verified-startup.log.
