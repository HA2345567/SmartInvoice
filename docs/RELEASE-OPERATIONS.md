# Release operations

The current production build, workflow checks and limits are recorded in [Launch readiness](LAUNCH-READINESS.md). Hosting checks require access to the target environment.

## Database rollout

1. Confirm the target database and its most recent recoverable backup in the hosting console.
2. Run `rtk proxy node scripts/backend-migrate.cjs` in its default read-only mode and review the schema/history report. The current database has legacy unbaselined migration history.
3. Reconcile that baseline before introducing automatic `prisma migrate deploy`. Do not replay initial migrations against this existing database. Review and back up any explicitly required schema change before applying it.
4. Check migration status again. Use a disposable account to create and reopen an invoice, quote and project. Check their totals and PDF output.
5. If the release fails, pause rollout and review the migration and application versions before choosing a recovery path. Do not reset the database.

## Recovery rehearsal

Restore a recent backup into a separate database using the hosting provider's restore facility. Point an isolated preview at the restored database. Check representative record counts, invoice totals, document downloads and workspace settings. Record the backup time, restore duration and results. Keep the current production database unchanged during the rehearsal.

An encrypted snapshot and isolated PostgreSQL restore passed; see [Database recovery](DATABASE-RECOVERY.md). Provider retention, independent off-host archive/key storage and operational recovery guarantees remain unverified.

## Release verification

Run the production build and unit suite, then verify the public landing page, sign-in, invoice creation and PDF download, customer management and settings in the target preview. Check both narrow and desktop screens. Record the deployed version and results before opening access.
