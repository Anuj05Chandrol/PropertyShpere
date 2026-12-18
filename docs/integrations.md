# Local integrations

| Integration | Adapter | Verification |
| --- | --- | --- |
| Maps | Coordinate-based local lookup and Haversine distance | FastAPI endpoint tests and nearby API capture |
| Storage | Private attachment bytes in PostgreSQL with parent-resource authorization | Cross-lease document and owner download tests |
| Contract | Explicit tenant consent recorded as a sandbox signature timestamp | Unsigned activation rejection followed by signed activation |
| Payment | Tenant simulator and timestamped HMAC webhook | Invalid signature, amount mismatch, replay and reconciled payment tests |
| Notifications | Transactional outbox and local in-app delivery | Lease and application state changes write queued notification jobs |

Redis holds derived keys, worker heartbeat and the BullMQ delivery queue. PostgreSQL persists the outbox so a restarted worker can resume pending work. Unique event keys prevent duplicate inbox delivery. Job attempts back off and eventually require administrator recovery. The FastAPI request uses a finite timeout and returns a 503 when processing is unavailable.
