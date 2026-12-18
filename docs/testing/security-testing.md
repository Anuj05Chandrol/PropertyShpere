# Security testing

The integration suite checks unauthenticated requests, refresh reuse, logout revocation, unassigned brokers, unrelated tenants, facility document denial and administrator-only audit data. The webhook test compares invalid signatures, mismatch rollback, replay and modified duplicate events. The dependency scan is executed separately through npm audit.
