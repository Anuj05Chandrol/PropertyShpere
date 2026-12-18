# Database architecture

The stable anchor for leasing is the unit, with separate published listing and listing history. An application references the source inquiry, unit and applicant. An active lease retains the approved application relationship and uses a half-open date range. Payment and deposit amounts are integer paise. The rent calendar and GiST constraints run in PostgreSQL to close concurrency gaps.

See [database documentation](../../DATABASE_DOCUMENTATION.md) and [the ER diagram](../diagrams/database-er-diagram.mmd).
