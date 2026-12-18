# Logs and monitoring

Express emits JSON records with request IDs, method, route pattern, status and duration. Use the X-Request-ID value from the response to locate the event and the audit row for a successful mutation. Payment payloads and document contents stay out of operational logs.

Use `docker compose logs api worker processing` and `docker compose ps` to inspect the local stack. API readiness checks PostgreSQL and the configured Redis connection. Worker heartbeat keys expire if Redis updates stop. The outbox attempts notification delivery up to five times before requiring an administrator to retry the failed job.

The optional local Prometheus service scrapes the API and processing metrics. Baseline checks cover request errors, processing duration, worker heartbeat and outstanding jobs.
