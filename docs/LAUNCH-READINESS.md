# Launch check - 29 December 2026

Scope: SmartInvoice production at https://smartinvoice.dev, excluding payment activation. The security release is deployed and the replacement Google OAuth client passed a live sign-in test.

## Verified release

Production deployment: `dpl_84NCE5wUaoQHYSrGzpkHeH7zXfDR`, including the unused-component cleanup and fixed login viewport. Both `smartinvoice.dev` and `www.smartinvoice.dev` point to this deployment. Build, static generation, type checks and tracing passed on Vercel.

| Check | Result |
| --- | --- |
| Dependency audit | Bun 1.4.2: no vulnerabilities found across 678 packages |
| Unit regression suite | 225 passed, 0 failed, 3,803 assertions across 73 files |
| Production HTTP workflows | 91 passed after the security deployment |
| Production owner CRM and telemetry | 9 checks passed after the security deployment |
| PostgreSQL/provider integration | 56 passed with local email/payment stubs |
| Hosted security/PDF gate | 10 checks passed on the Next 15 release preview, including guest Midnight PDF and expired-trial access rules |
| Email scheduler | Published on default branch; manual and actual scheduled executions succeeded |
| Encrypted backup and isolated restore | 14 tables, 285 rows; every table count and content hash matched; zero production writes |
| Live Google sign-in | Passed with `curiousharsh03@gmail.com`; callback completed and the signed-in profile showed the correct account |
| Production page walkthrough | All 13 main workspace pages opened; no error screens or desktop horizontal overflow |
| Settings navigation | All 13 non-payment categories opened; exactly one settings navigation and no duplicate tablist |
| Invoice design PDFs | All seven catalog designs returned complete PDFs; no email or payment requests |

HTTP checks cover cookie authentication, account isolation, products/quotes, projects/tasks, timer start/stop and retry safety, invoices/save/edit/PDF/export, proposal conversion and cron authentication. Disposable fixtures were cleaned up. No payment requests or external mail were sent by these regression checks. Earlier approved live Resend delivery was received by the founder inbox.

The current deployment includes the local application changes. The scheduler workflow is published separately on the default branch. The release source checkpoint is pushed to `release/nonpayment-launch-20261229` and available in [PR #4](https://github.com/HA2345567/SmartInvoice/pull/4); merge it before relying on default-branch Git deployments. Local CI includes the dependency audit, unit suite and a disposable PostgreSQL service for UI tests instead of the former unreachable placeholder database. The CI workflow edits have not been published or verified in GitHub, and the PR remains a draft while its external hosting checks complete.

## Final cleanup and login layout

Removed 14 obsolete verification build directories (7,569 files, 4,973,650,451 bytes) while preserving the active build and encrypted backups. Removed 64 component modules proved unreachable from Next route entrypoints, scripts and tests. A compressed source recovery copy is kept in ignored `.backups/unused-source-20261229.json.gz`; runtime routes, fonts, media, migrations and test coverage were preserved. Type checking and all 225 unit tests passed after removal. Deployment exclusions now also cover local agent/editor metadata, documentation and browser test reports.

Fixed the Tailwind config's CommonJS `require()` call, which crashed the Node 24 local development server when the TypeScript config loaded as ESM. The plugin now uses a normal import. The login shell has a bounded fixed viewport, compact spacing and a scaled video panel. Only its form can scroll when zoom or a virtual keyboard makes the viewport too small; the page itself remains fixed. Signup keeps its existing layout.

The disposable UI trial account was removed after the production walkthrough. No existing business records were changed by that walkthrough. The PDF check initially used the display label `minimal` as an API ID; validation correctly rejected it. The actual catalog ID is `apple`, and its PDF passed when checked with that ID.

The deployed login was checked at 1440x900, 660x544, 375x560, 844x390 and 320x480: no page scrolling, no horizontal overflow, no inner form scrolling at these sizes, and the submit button remained visible. The 320x480 layout was also inspected visually. Existing real-user trial restrictions were preserved. After the final deployment, the 91 HTTP workflow checks, 9 CRM checks, seven Google configuration checks and dependency audit passed again.

## Security remediation

Next.js is now 15.5.31, with matching ESLint configuration and the asynchronous request API migration. Nodemailer, Resend, Axios, UUID, Zod and PostCSS were updated. Unused SQLite/legacy packages were removed; Puppeteer is a development dependency. Scoped transitive overrides keep compatible legacy CommonJS dependency APIs while resolving the audit findings.

`bun.lock` is the canonical lockfile. Vercel explicitly installs Bun 1.4.2 with the frozen lockfile. Run `rtk proxy bun run security-audit` for the current installed dependency audit. The superseded npm lock was archived locally under ignored `artifacts/security-upgrade/`; it is not the deployed dependency source. Evidence: `artifacts/security-upgrade/audit-final.txt` and `unit-tests.txt`. Audit results are time-specific and should be repeated for later releases.

## Email schedule is active

`.github/workflows/customer-emails.yml` calls the trial and founder routes every five minutes using the existing GitHub secret. The server determines which messages are due; the workflow does not contain customer data or secret values. Signup/day-3/day-6/day-7 trial mail and the separate 24-hour founder follow-up retain their existing timing and deduplication.

- Manual run: https://github.com/HA2345567/SmartInvoice/actions/runs/52332248941
- Actual scheduled run: https://github.com/HA2345567/SmartInvoice/actions/runs/52418134494

Both completed successfully. The manual execution logs show HTTP 200 for both cron routes. GitHub scheduling can be delayed; a five-minute cron expression is not an exact delivery-time guarantee. The temporary Vercel ignored-build policy used during workflow publication was restored.

Final scheduler verification: the later automatic run [52474346190](https://github.com/HA2345567/SmartInvoice/actions/runs/52474346190) and the final manual run [52546732840](https://github.com/HA2345567/SmartInvoice/actions/runs/52546732840) both completed successfully.

## Database recovery

See [Database recovery](DATABASE-RECOVERY.md). A read-only production snapshot was encrypted locally and restored into a disposable, loopback-only PostgreSQL 18 container. All 14 table hashes matched. The full drill took 52.1 seconds; restore itself took 2 seconds on this machine. These observed times are not an operational recovery SLA.

A read-only schema check found zero duplicate invoice-number groups and the invoice-number unique index present. Migration history remains unbaselined; do not run initial migrations against production or introduce automatic `prisma migrate deploy` before reconciling that history. Provider backup retention and independent off-host archive/key storage have not been verified.

## Google sign-in repaired

The previous client returned `401: deleted_client`. The owner supplied a replacement web OAuth client. Its ID and secret were updated in local environment configuration and Vercel production secrets, and the verified release was rebuilt. Temporary credential input was removed; no secret is recorded in this report.

Seven production configuration checks passed: the active client matches, redirect URI is canonical, scopes are limited to identity/profile, PKCE is enabled, and state/verifier cookies are Secure and HttpOnly. The production callback remains `https://smartinvoice.dev/api/auth/google/callback`.

The live browser test chose the authorized `curiousharsh03@gmail.com` account, completed the Google callback and opened the signed-in workspace. The profile menu showed Harsh Bhardwaj and the correct email. The account's expired trial correctly routed dashboard access to the upgrade page; access rules were not bypassed or changed. Existing Google OAuth regression tests also passed (2 tests, 7 assertions). This verifies that account's live flow, rather than every possible Google Workspace policy or audience restriction.

## Assessment limits

Functional checks do not certify every signed-in page visually, an availability SLA or the earlier 50 RPS target. Rate limiting remains process-local. Payment merchant activation is excluded and remains separate. Source checkpointing, independent off-host backup/key storage and provider retention verification remain operational follow-up items.

Verdict: the checked core application is suitable for a small, monitored launch with payments excluded. A broad launch with promised recovery guarantees still needs provider retention/off-host storage verification. The local restore drill does not replace that operational requirement. CI workflow publication and merging the source checkpoint are release-maintenance follow-ups; do not claim that an unpublished CI workflow has passed.
