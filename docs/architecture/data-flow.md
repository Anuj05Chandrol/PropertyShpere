# Data flow

Public search queries the available listing view. Nearby search forwards coordinates and the bounded matching candidate set to FastAPI. A rental action scopes and locks its target record, writes business data and persistence-backed notification work, then adds an audit record within the same transaction. The worker writes notifications under a unique event key.

See [search](../diagrams/property-search-flow.mmd), [payment](../diagrams/payment-flow.mmd) and [maintenance](../diagrams/maintenance-workflow.mmd).
