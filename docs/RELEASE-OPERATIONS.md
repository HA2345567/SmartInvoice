# Release operations

The local production build and workflow checks are recorded in [Launch readiness audit](LAUNCH-READINESS-AUDIT.md). Hosting checks require access to the target environment.

## Database rollout

1. Confirm the target database and its most recent recoverable backup in the hosting console.
2. Run `npx prisma migrate status` against the target environment. Review pending migrations before applying them.
3. Apply approved migrations with `npx prisma migrate deploy` in the release environment.
4. Check migration status again. Use a disposable account to create and reopen an invoice, quote and project. Check their totals and PDF output.
5. If the release fails, pause rollout and review the migration and application versions before choosing a recovery path. Do not reset the database.

## Recovery rehearsal

Restore a recent backup into a separate database using the hosting provider's restore facility. Point an isolated preview at the restored database. Check representative record counts, invoice totals, document downloads and workspace settings. Record the backup time, restore duration and results. Keep the current production database unchanged during the rehearsal.

The hosting provider, backup retention and acceptable recovery times have not been confirmed. A successful hosted restore rehearsal remains outstanding.

## Release verification

Run the production build and unit suite, then verify the public landing page, sign-in, invoice creation and PDF download, customer management and settings in the target preview. Check both narrow and desktop screens. Record the deployed version and results before opening access.
