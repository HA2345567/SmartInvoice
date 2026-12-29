# Launch readiness audit

The local production build passed. A full paid launch still requires the external services below to be configured and verified.

## Verified locally

- Production build, TypeScript and lint passed.
- 188 unit tests passed, including invoice PDF rendering and financial calculations.
- Dashboard and settings routes were reviewed at desktop and mobile widths. See the latest route results in `artifacts/launch-audit/production-pages/results.json`.
- Browser workflows covered customers and contacts, projects and notes, tasks, time tracking, products, pages, quotes, business settings, invoices and PDF downloads.
- Expense receipts, CSV imports, project recovery and proposal totals were checked through the browser. Proposal discounts and tax now persist and carry through to converted invoices and client-facing proposals.
- Account settings fit narrow screens. Keyboard logout clears the session, and a failed logout leaves the session active with a retry message.
- Invoice date initialization now happens after hydration. Guest and signed-in editor sessions passed browser checks in different time zones.
- 91 HTTP checks passed. Provider simulation passed 56 checks with a local SMTP sink and a simulated payment provider. No real payment or customer email was sent.
- Team membership and role changes were checked with temporary accounts. A bounded local load test completed 50 requests without failures. This does not establish production capacity.

## Remaining before launch

- Configure working SMTP credentials. The configured Gmail server rejected authentication during connection verification. Verify delivery to an authorized test inbox afterward.
- Configure the hosted app URL and Google OAuth callback. Google authorization initiation passed locally. Consent and the hosted callback still need a real sign-in test.
- Configure the hosted cron secret and scheduler, then verify a scheduled run in the target environment.
- Dodo Payments remains deferred until credentials are available. The public Pro price is $5 per month and checkout remains unavailable. Existing Razorpay flows were simulated locally. Live payment credentials and a provider test transaction remain outstanding if those flows are launched.
- Review dependency audit results before production. The local npm audit reported 56 findings, including 4 critical and 40 high. These counts include transitive dependencies and do not establish exploitability. Plan compatible upgrades and rerun the build and tests.
- Confirm production database migrations, backup recovery and environment configuration in the hosting environment. Hosted deployment and live provider behavior were not verified in this local audit.

## Evidence

Results and build logs are in `artifacts/launch-audit/`. Temporary test accounts were removed after their runs. The production preview used port 3097 and an isolated build directory.
