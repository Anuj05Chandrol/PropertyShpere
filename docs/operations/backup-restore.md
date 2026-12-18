# Backup and restore

Run `./scripts/backup.ps1` from the project. The script captures PostgreSQL in custom archive format, writes it under reports/backups and prints a SHA-256 checksum. The archive includes the contents of tenant documents. Restrict access to this directory and demonstrate the process with synthetic data only.

Run `./scripts/restore-verify.ps1 -Backup reports/backups/<archive>.dump` to restore into an isolated scratch database in the local database container. The script runs PostgreSQL restore with exit-on-error, queries counts and removes only the scratch database it generated.

For a real operational recovery, restore into separately provisioned infrastructure and validate application data, document access, migration metadata and lease exclusions before a controlled connection switch. Choose retention and access policies appropriate to the organisation.
