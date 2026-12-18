# Assessment 14 — Property deployment

## Learner implementation checklist

- [x] Locate the implementation and its module boundaries.
- [x] Document setup, data ownership and important design choices.
- [x] Identify success and failure checks and the available verification evidence.
- [ ] Complete the learner’s live explanation and requested walkthrough during review.

## Implementation

Loopback production-like HTTPS proxy, private services, persistent attachments, Prometheus, backup and isolated scratch restore.

Source locations: compose.production-local.yaml; infrastructure/nginx; infrastructure/monitoring; scripts/backup.ps1.

## Acceptance and error handling

Validate TLS and scrape targets locally and restore a synthetic archive. The local certificate is self-signed. External hosting is outside the requested scope.

Use the [local installation instructions](../../INSTALLATION.md) to run the implementation. The [completion matrix](../../ASSESSMENT_COMPLETION_MATRIX.md) records the verified scope and limitations.

## Evidence

reports/backup.log; reports/restore.log; reports/production-local-startup.log; evidence/assessment-14/screenshots.
