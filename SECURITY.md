# Security model

Credentials are salted with a per-user random salt and hashed using scrypt. Access tokens are signed HS256 JWTs with fixed issuer and audience, a 15-minute expiration and a live session check. Refresh tokens contain 256 bits of entropy, are stored as hashes, expire after seven days and rotate in a transaction. Logout revokes the session. Login has an in-process request budget.

| Role | Resource scope |
| --- | --- |
| Owner | Owned properties, associated leasing and facilities records, related documents |
| Broker | Assigned properties and related leasing records |
| Prospective tenant | Own inquiries, applications, draft contracts and attached documents |
| Active tenant | Own tenancy, rent, payments, documents, deposits and maintenance |
| Facility manager | Assigned properties and facilities records, with assignee checks on status updates |
| Administrator | Cross-property administrative access and audit records |

Backend checks combine role with property ownership, staff assignment or resident identity. Files are returned as attachments after an independent scoped lookup. Uploaded objects reside as PostgreSQL bytes and are limited to 1 MiB. HTTPS should be used when accessing the production-like setup. Operational logs exclude tokens, passwords and document bytes. Webhook authenticity and replay checks use timestamped signatures and durable event IDs.

Local demo credentials are public synthetic fixtures. The application setup expects random JWT and webhook secrets. Use the isolated Docker network and avoid entering personal or financial data.
