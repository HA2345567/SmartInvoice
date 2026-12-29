# Database recovery verification

The non-destructive drill is `rtk proxy node scripts/database-recovery-check.cjs` from the project root. It needs the existing `DATABASE_URL` in `.env.local`, Docker Desktop running and access to the official PostgreSQL image registry. It does not restore over the production database.

The script opens a read-only, repeatable-read production transaction, exports a consistent snapshot and dumps the public schema with the matching PostgreSQL major version. TLS certificate verification stays enabled. It encrypts the dump using AES-256-GCM before writing it to `.backups/`, then restores it into a new disposable local container bound only to loopback. Table counts and canonical row hashes must all match. The container is stopped in cleanup.

`DATABASE_BACKUP_KEY` is a 32-byte hex key. If absent, the script generates it and saves it only to local `.env.local`. Keep a secure independent copy of this key. Without it, encrypted archives cannot be recovered. Never commit the key, archives or manifests; `.backups/` and environment files are excluded from Git and Vercel uploads. Store an encrypted archive and its matching `.json` manifest together, with the key separately in an approved secret store.

Evidence from 29 December 2026 is in `artifacts/launch/database-recovery.json`: 14 tables, 285 rows, all hashes matched, zero production writes, 52.1 seconds total and 2 seconds for the local restore. The successful archive path is recorded in that report. Partial archives without a completed manifest are not verified backups.

For an actual incident, first provision an isolated PostgreSQL instance of the matching major version. Retrieve the archive, manifest and separately stored key. Decrypt with the manifest's GCM IV and authentication tag, restore the PostgreSQL custom dump using `pg_restore --no-owner --no-acl --exit-on-error`, and validate table counts/hashes against the manifest. Test application reads and writes against the restored instance before changing production connection settings. The script's `--clean` flag is confined to its disposable local database; never copy that target to production.

This drill proves the current snapshot can be recovered. It does not establish automatic off-host backups, provider point-in-time retention, a recovery point objective, or a guaranteed recovery time. Verify the Neon retention policy and archive/key storage separately before promising durable disaster recovery.
