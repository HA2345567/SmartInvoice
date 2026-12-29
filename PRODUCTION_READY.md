# SmartInvoice backend deployment status

> Current launch decision (29 December 2026): see [Launch readiness](docs/LAUNCH-READINESS.md) and [Polar setup](docs/POLAR-SETUP.md). The historical stack, pricing, provider configuration and test counts below are superseded by those records. Next 15.5.31 is deployed, the dependency audit is clear, email scheduling is active, an isolated backup restore passed, and live Google sign-in passed after credential replacement. Operational follow-ups and assessment limits are recorded in the launch report; payment activation remains separate.

## Latest compiled-server verification

The signature editor now bundles the official Great Vibes font and its SIL Open Font License locally. Production builds use next/font/local and complete without requesting Google Fonts. The production build passed compilation, type checking, lint, all 49 static pages, and build tracing in an isolated .next-backend-verify output directory.

The latest verification passed 157 unit tests (3,170 assertions) and 149 PostgreSQL/provider integration checks. The compiled server passed 91 authenticated HTTP smoke checks and 38 invoice HTTP QA checks. Integration accounts were rolled back or deleted. Provider delivery used local SMTP and payment stubs, with no real email or payment.

These results supersede the earlier font-build blocker. Actual provider availability, production cron scheduling, backup recovery, and deployment capacity require environment-specific evidence.

This is a verification record and deployment guide, not a production-readiness certification.

## Stack and target

Next.js 14 route handlers, Prisma 6 and PostgreSQL. Shared database with authenticated owner-scoped records and owner/editor/viewer workspaces. Requested target: up to 50 requests/sec, mostly reads. The bounded local benchmark below did not meet that target; no availability SLO has been established.

## Implemented in this backend pass

- Authenticated, paginated Products, Quotes, Pages and settings-preference CRUD. Every query includes the authenticated owner. JSON data is validated by resource; totals are computed on the server. Optimistic versions prevent stale overwrites.
- Existing interfaces use the APIs, retain drafts on failed saves and offer explicit import of old browser drafts. Unscoped browser data is never silently assigned to a signed-in account. The original browser copies remain untouched.
- Additive project/task/time/document tables applied to the configured database. No existing invoices or users were reset. A partial unique index enforces one active timer per user; repeated stops preserve the first stop time.
- Completed, billable time entries can create draft invoices atomically. Ownership, project/customer association and prior billing are checked; idempotency keys return the same invoice on retries.
- Invoice and proposal arithmetic rejects invalid numbers and client-supplied totals. Fractional quantities and four-decimal unit rates use the shared minor-unit calculation. Provider/delivery metadata is protected from ordinary invoice input.
- Real Razorpay payment-link requests replace fabricated links. Missing keys fail closed. Notifications remain disabled during link creation. Payment events require a raw-body HMAC signature plus matching provider ID, invoice reference, URL, amount and currency. Duplicate paid events do not record payment twice.
- Recurring generation and proposal conversion serialize on database locks. Recurring children remain drafts until email delivery succeeds. Conversion retries find their existing invoice.
- Signup/login input validation, required JWT expiry and algorithm checks, and removal of AI credentials from login responses.
- Shared workspaces with owner/editor/viewer enforcement, revocable invitations protected by one-time tokens, separate member timer attribution, and safe shared seller branding.
- CSV import for customers, projects, tasks, expenses and draft invoices: 512 KB / 100-row limits, validation before commit, all-or-none writes and retry-safe deterministic IDs. Imported invoices remain drafts and send no email.
- Custom AI endpoints require HTTPS, reject private/metadata addresses, pin validated DNS answers per request and disable redirects. A one-off endpoint override requires its own non-empty API key.
- Anonymous feedback and guest PDF previews have per-IP throttles; authenticated previews use per-account throttles. Process-local limiter storage is capped at 10,000 buckets. Public invoice views accept only the dedicated public token, not an internal invoice ID. Google OAuth enforces PKCE and uses bounded provider requests. One effective Next.js security-header policy is configured.
- Prisma uses one process-wide client and defaults to a configurable 25-connection pool (`PRISMA_CONNECTION_LIMIT`, bounded 1–50). Actor-scoped GET responses have a bounded 500 ms in-process cache; successful route writes invalidate the matching collection.

## Configuration and external verification

Never put real credentials in this document or commit environment files.

Required core settings: `DATABASE_URL`, strong `JWT_SECRET`, and the deployed `NEXT_PUBLIC_APP_URL`.

At the time of preflight, database, JWT, SMTP and Google OAuth variables were present. Their presence does not prove successful SMTP delivery or OAuth redirect configuration.

The following were absent at the latest local preflight:

- `CRON_SECRET`: configure it in the host and scheduler. Send it as a Bearer authorization header to `/api/cron/recurring` and `/api/cron/reminders`. Routes reject requests when no secret is configured.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: configure provider test credentials first. Subscribe the provider to `payment_link.paid` at `/api/payments/webhook`, then verify a complete provider test-mode payment before enabling live payments.
- `RAZORPAY_SUBSCRIPTION_PLAN_ID`, `RAZORPAY_SUBSCRIPTION_TOTAL_COUNT`, `RAZORPAY_SUBSCRIPTION_WEBHOOK_SECRET`: configure a provider-verified USD 8/month plan and bounded monthly term, then test subscription checkout, renewal, cancellation and webhook reconciliation. Subscription enforcement is disabled (`BILLING_ENFORCE_SUBSCRIPTIONS` is false); decide the legacy-user access policy before enabling it.

Payment creation and local persistence are not one distributed transaction. A provider success followed by a database failure can leave a provider link requiring reconciliation by its stable invoice reference. Never create a second reference to bypass such a failure. The API uses the invoice ID as the reference and serializes local requests. See [Razorpay payment-link API](https://github.com/razorpay/markdown-docs/blob/master/api/payments/payment-links/create-standard.md) and [webhook contract](https://github.com/razorpay/markdown-docs/blob/master/webhooks/payment-links.md).

No real messages or payment transactions were sent during verification. Email delivery, OAuth and scheduled execution need deployment-specific checks. Credentials previously copied into old documentation should be rotated if they were real; this pass removed the examples without changing account credentials.

## Schema deployment

The configured database has legacy tables but no Prisma migration history. Do **not** run the initial migration blindly against it, reset it, or use `db push --accept-data-loss`.

```powershell
rtk proxy node scripts/backend-inspect.cjs
rtk proxy node scripts/backend-migrate.cjs
# Apply reviewed additive changes only:
rtk proxy node scripts/backend-migrate.cjs --apply
```

The bridge checks for partial schemas and active-timer conflicts, uses a transaction/advisory lock and retains existing data. Migrations 0007 (shared workspace), 0008 (hashed invite tokens), 0009 (timer actor) and 0010 (billing and document-sharing record kinds) were applied additively to the configured legacy database. It does not invent a Prisma baseline. For an empty database use the checked-in Prisma migration chain instead; for future legacy deployments reconcile the baseline before switching to `prisma migrate deploy`.

**Existing duplicate invoice numbers were detected.** They were preserved. Migration `0006_invoice_number_uniqueness` is deliberately deferred on the configured legacy database until these business records are reviewed. New creates through DatabaseService serialize and reject a duplicate; database-wide uniqueness is still pending. Empty databases can apply this migration normally.

Migration `0010_document_sharing_records` only expands the allowed `workspace_records.kind` values for billing, quote/page share links and delivery ledgers. No customer rows were changed. The authenticated sharing integration passed 17 checks inside a rolled-back transaction after the migration.

## Verification commands

```powershell
rtk proxy bun test tests/unit
rtk proxy bun scripts/backend-integration.ts
rtk proxy bun scripts/backend-concurrency.ts
rtk proxy node node_modules/typescript/bin/tsc --noEmit --pretty false
rtk proxy node node_modules/next/dist/bin/next build
```

Integration fixtures use newly generated users inside a transaction and are rolled back. They do not repurpose existing customer records. See `artifacts/backend/VERIFICATION.md` for the latest results and limits.

For a running production build on localhost:3001, run `rtk proxy bun scripts/backend-http-smoke.ts` and `rtk proxy bun scripts/backend-load.ts`. These create disposable accounts and remove them in `finally`. The load probe schedules 500 requests at 50 requests/sec, with 90% reads and 10% product writes. Latest local results: 44.2 completed RPS personal (all 500 succeeded), 36.5 RPS shared-editor (all 500 succeeded), and 29.7 RPS shared-editor with a 50-connection pool (all 500 succeeded). A separate 25-pool/cache personal run had 1 HTTP 503. These results do **not** certify the 50 RPS target or production capacity; the data source and small single-process fixture differ from deployment.

Scheduled reminders lock and reread each invoice before changing its state or delivering email. Concurrent scheduler attempts observe the committed cooldown, and failed delivery is not counted. Manual reminder previews never mutate the invoice. Paid and void invoices cannot be reopened by reminder or send actions. SMTP connection, greeting and socket operations have timeouts. SMTP delivery and a subsequent database commit are still not one atomic operation: a crash or ambiguous transport error needs delivery-log reconciliation before retrying; exactly-once external email delivery is not claimed.

Recurring invoices are copied from the locked current parent, respect a renewal disabled since the initial scan, and retain current business details. New children do not inherit the parent's payment receipt or time-billing references. Webhook settlement compares the exact financial state validated from the event and rejects a concurrent change for reconciliation. Backend bearer tokens, as well as dashboard middleware, require HS256, a string user ID and an unexpired expiry claim.

## Remaining product and operational work

Anonymous invoice editing/PDF export remains free without signup. Invoice delivery persists a draft before attempting email, retains the saved ID on failure, and serializes confirmed retries. Shipping/withholding metadata is preserved in time-billing and CSV writes. Calendar dates are validated on guest preview, invoice create and update. Database read failures propagate rather than appearing as empty customer data.

The agreed product price is **USD 8 per month only**; no annual plan is configured. Subscription checkout, webhook reconciliation, owner-only billing and optional paid-workspace enforcement are implemented, but provider plan/credentials are absent locally and enforcement remains disabled. Complete provider test-mode checkout, renewal, cancellation and webhook verification before enabling paid access.

Quote/page public links and email-send flows are implemented with hashed, expiring links, owner/editor authorization, public-field allowlists and a durable delivery ledger. Test coverage used mocks and a rolled-back PostgreSQL transaction; no real email was sent. SMTP acceptance, ambiguous delivery reconciliation and provider delivery remain deployment checks. Workspace invitations still create a one-time link for the owner to share rather than sending invitation email.

Backups, restore drills, RPO/RTO, distributed rate limiting, payment/email delivery reconciliation and database capacity work remain operational tasks. Current rate limits and the 500 ms cache are process-local. Latest verification: production build and TypeScript passed; 82 unit tests passed with one transient Chromium launch timeout (all 3 PDF tests passed on isolated rerun); built-server HTTP smoke passed 91 checks; document-sharing PostgreSQL integration passed 17 checks in a rolled-back transaction. Do not describe the application as production-ready or as meeting 50 RPS until the benchmark gap, duplicate invoice number review, provider setup and operational checks are closed.
