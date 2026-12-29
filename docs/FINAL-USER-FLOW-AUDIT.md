# User flow audit

The audit used temporary test accounts and checked the local application through Chromium. Customer data belonging to existing users was preserved.

## Verified coverage

- TypeScript passed. All 200 unit tests passed, including PDF rendering, persistence, calculations, workspace access, and provider failure handling.
- Public pages and guest Quote, Receipt, and Proposal editor entries rendered at 1440 and 360 pixels. Document choices were present and the requested title appeared.
- Dashboard, Customers, Invoices, Create Invoice, Expenses, Projects, Tasks, Time, Products, Pages, Quotes, Proposals, Tax, Reminders, Reports, report subpages, Upgrade, and settings sections rendered at 1440, 320, and 360 pixels without detected horizontal overflow or broken images.
- Removed-page redirects resolved to Dashboard or Reports.
- Customer creation, additional contacts, project association, project notes, task completion, timer start/stop, product favorite/duplicate, page save/reload, quote totals, and business-settings persistence passed browser and database checks.
- Profile-menu sign-out cleared access to protected pages.
- The final focused invoice run passed save, reload, and PDF export. Quote and Proposal drafts saved from the shared editor, with database assertions confirming no additional invoice records were created. That focused run exited successfully.

## Fixes

- Restored the default INVOICE document heading.
- Prevented overlapping header timer requests and canceled requests when switching workspace or unmounting.
- Restarted a single local development server after finding two listeners on port 3000. Preserved the old build directory as an ignored backup.
- Updated stale audit interactions for task status and the visible profile-menu logout.

## Remaining verification limits

The broad HTTP suite encountered request timeouts during local development compilation, including login, import, and proposal conversion on different attempts. Conversion later returned HTTP 200 after approximately 62 seconds. These runs do not establish acceptable launch performance.

Resend subsequently accepted a live plain-text message with a PDF attachment and reported it delivered. The user confirmed receiving it. SMTP credentials are unnecessary when Resend is configured. The HTTP invoice-send attempt and browser PDF renderer timed out during that test, so the successful provider test used the standard PDF generator directly. Hosted Google OAuth, scheduled cron execution, and paid checkout remain outside this local verification because their configuration was explicitly deferred. Dependency updates were also deferred.

Machine-readable evidence is stored under artifacts/dashboard-audit, artifacts/final-settings-audit, artifacts/final-logout-audit, artifacts/dashboard-workflows, and artifacts/final-audit. Some broad runs ended on a test wait timeout. Successful route measurements and recorded workflow phases remain useful evidence, with those run failures retained in their results.
