# Service boundaries

| Service | Ownership | Failure behaviour |
| --- | --- | --- |
| Next.js | Interaction and client query state | Displays API errors, validation and retry controls |
| Express | Identity, business rules, persistence and public catalog | Returns request IDs and scoped errors |
| FastAPI | Pure portfolio and spatial calculations | Invalid values return validation errors, dependency failure surfaces as 503 in Express |
| PostgreSQL | Durable records, outbox, audit history and integrity | Transactions prevent partially applied workflow transitions |
| Redis | Non-authoritative locations cache and worker heartbeat | Location requests fall back to PostgreSQL |
| Worker | Notification delivery from the outbox | Database retries use backoff and expose failed jobs to administrators |
