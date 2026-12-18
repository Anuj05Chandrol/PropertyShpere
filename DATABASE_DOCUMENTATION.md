# Database documentation

[The core migration](database/migrations/001_core.sql) defines the tables, indexes, history and public view. [Workflow safeguards](database/migrations/002_workflow_guards.sql) check application provenance, payment amounts and offer persistence. [The rent calendar migration](database/migrations/003_rent_calendar.sql) anchors monthly due dates to the lease start day, clipping to the last calendar day when necessary.

Resource queries bind all user values as parameters. Static routing definitions select trusted table, join and sort expressions. The scoped relationship predicate is evaluated before a row is locked for a mutation. PostgreSQL uses a GiST exclusion constraint to serialize conflicting windows for the same active unit. Lease ranges include the start date and exclude the end date. Activation asserts an approved application with matching unit and applicant, explicit contract completion and a successful rent schedule insert.

Use [the database verification query](database/schema/verify.sql) for rent calendar, migration, overlap and reconciliation evidence. The [database ER diagram](docs/diagrams/database-er-diagram.mmd) visualizes primary relationships.
