# Polar setup

Products saved and verified in the SmartInvoice organization `smartinvoicedev`:

| Plan | Monthly price | Users | Polar product ID |
| --- | --- | --- | --- |
| Solo | USD 7 | 1 | 55d3e3d8-ee59-48aa-8cab-827ade2e5316 |
| Team | USD 15 | Up to 3 | 658e42c1-9c82-42d0-80f5-68b42e747485 |

Both products use fixed recurring monthly prices and have checkout descriptions. The seven-day trial starts at application signup; no additional checkout trial is added.

## Application integration

- Checkout: `POST /api/billing/polar/checkout`, authenticated workspace owners only. The server resolves the owner and validates the catalog product, currency, monthly interval and price. Repeated clicks reuse an open checkout. Concurrent requests cannot create duplicate checkouts. Ambiguous provider failures require reconciliation rather than automatic retries.
- Customer portal: `POST /api/billing/polar/portal`. Billing settings use Polar's portal for payment details and cancellation. Legacy Razorpay records remain supported; Polar IDs never reach the Razorpay cancellation endpoint.
- Webhook: `POST /api/webhooks/polar`, registered at `https://www.smartinvoice.dev/api/webhooks/polar`, API version `2027-01`. The SDK validates the raw signed body. Event IDs are durable and deduplicated. The handler reads current provider customer state under an owner lock so delayed events cannot restore revoked access. Email addresses never establish billing ownership.
- Access: seven-day server-controlled trial, Solo one user, Team up to three. Expired users can read/export existing records and use free invoice/PDF creation; paid workspace mutations require access. Checkout redirects alone never unlock paid features.
- Configuration: `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_ENVIRONMENT`, `POLAR_SOLO_PRODUCT_ID`, `POLAR_TEAM_PRODUCT_ID`; `BILLING_ENFORCE_SUBSCRIPTIONS=true` enables enforcement. Credentials are stored in local/Vercel environment variables, never source control or browser bundles.

## Verification — 28 December 2026

- Full unit suite: 224 passed, zero failed.
- Disposable real-database integration: 11 checks passed, including concurrent checkout, signed events, replay handling, revocation, trial expiry and data-export access.
- Hosted preview: 10 checks passed, including database health, owner/viewer boundaries, signed/unsigned webhooks, expired writes and guest Midnight PDF rendering.
- The same 10 checks passed against the final production deployment `dpl_GEphbySYQbGJU6nbvw2wz84yuzGN`. Authenticated production checkout returned HTTP 200 for Solo; portal returned the expected HTTP 503 with a clear activation message. Root/www page redirects and the unsigned www webhook rejection were checked directly.
- Browser verification of the deployed landing page confirmed Solo/Team prices and guest plan selection redirecting to sign-in with the upgrade destination retained.
- Production Polar API created a Solo checkout; the browser showed USD 7/month and the correct product details. No payment was submitted.
- Polar's own delivery history confirms signed `checkout.updated` delivery `545d9015-6381-44c1-b532-7cdca2be84a5` received HTTP 202 at the production www endpoint after deployment. Earlier HTTP 404 entries predate the endpoint deployment. The API key lacks redelivery permission; no permission expansion was needed because automatic provider delivery succeeded.
- Customer portal session creation is blocked by Polar's `HostedPortalUnavailable` response until merchant activation; the UI returns a clear support message rather than an unexplained provider error.
- The checkout visibly reports merchant test mode and “Payments are currently unavailable.” Real paid subscription and renewal testing remains blocked until Polar activates the merchant account. Simulated provider events test application entitlement transitions, not an actual settled payment.

Reproducible checks: `bun test tests/unit`, `bun scripts/polar-integration-check.ts`, `bun scripts/polar-hosted-check.ts <deployment-url>`. The live checkout script creates/reuses a real checkout for the founder account without paying. `polar-delivery-check.ts --redeliver` redelivers only an existing `checkout.created` event, which cannot grant access.

The organization's business description was saved with Software/SaaS and Subscription selected. It describes the free invoice/PDF offering, seven-day workspace trial, paid plans, and support contact. Existing country and organization details were preserved.

Account review still requires identity verification and a payout account. The account-review page also lists checkout setup. Submit for review remains disabled. No identity documents, banking details, legal agreements, or account-review submission were entered or submitted.

The Windows Polar CLI is installed at version 3.8.1. Project skills were installed under `.agents/skills`. Codex plugin installation failed because the installed Codex version lacks supported plugin capabilities. CLI authentication returned organizations that do not include `smartinvoicedev`; do not use that session for SmartInvoice writes. The products above were created using the correct signed-in Chrome organization.
