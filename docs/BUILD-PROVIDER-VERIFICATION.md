# Build and provider verification â€” 2026-12-18

## Production build
- Cold isolated production build passed in approximately 352 seconds: compilation, lint/type checking, all 49 static pages and dependency tracing.
- The earlier no-output period was slow cold compilation, not a demonstrated deadlock.
- Reproduced Windows EPERM when unconditional Prisma generation attempted to replace an engine DLL held by a running test process.
- npm run build now uses scripts/build.cjs: preserve Next cache; compare source/generated Prisma schemas while tolerating formatter whitespace; generate only when the generated schema is absent or stale.
- Updated build command passed with cached Next output. Schema-comparison regression test and actual generated-client comparison passed.
- Old isolated .next-* output is ignored by Git and excluded from TypeScript scans.
- Existing image optimization lint warnings remain; no lint/type errors.

## Email
- Configured live SMTP authentication was attempted and rejected with Gmail 535 / EAUTH. No live test message was sent.
- Real Nodemailer SMTP delivery to an isolated local SMTP sink passed, including PDF attachment, retry deduplication and explicit SMTP rejection preserving the saved draft.
- scripts/test-send-emails.ts defaults to connection-only verification. --send sends one clearly labeled verification to the configured SMTP sender account; no fallback recipient or sample financial emails.

## Payments
- Razorpay API, webhook and subscription configuration is absent locally.
- Isolated HTTP payment-provider simulator plus real PostgreSQL verified payment-link persistence, stable reference, minor-unit amount, retry reuse, signature rejection, mismatched amount rejection, settlement and duplicate webhook handling.
- No actual Razorpay checkout, money transfer or subscription transaction occurred.

## Scheduled jobs
- Real cron route handlers tested against the disposable account only, with a process-local test secret and local SMTP sink.
- Verified unauthorized cron rejection, overdue transition, reminder count/cooldown, recurring child creation, PDF email and duplicate generation prevention.
- The local deployment environment has no CRON_SECRET; hosted scheduler execution has not been verified.
- Tests never scanned or emailed ordinary customer accounts.

## Results and commands
- scripts/provider-flow-integration.ts: 35 checks passed, three locally captured SMTP messages, one simulated provider request; disposable account removed in finally.
- scripts/backend-http-smoke.ts against the built server: 91 checks passed over HTTP and cookie authentication, including PDF generation.
- Payment, scheduler, delivery and subscription unit suites: 16 tests passed.
- Build schema comparison: one test passed.
- Run local provider flow: rtk proxy npm run test:providers.
- Live completion requires valid SMTP credentials, Razorpay test-mode credentials/webhook configuration and the host scheduler secret. Never paste secrets into this report.

## Scheduled workflow follow-up — 2026-12-18
- Gmail credentials and Razorpay setup are explicitly deferred by the user.
- Recurring editor now exposes automatic renewal. Activating it requires a valid billing cycle and next date; the existing annually value is supported.
- Billing date advancement is UTC-based and rejects impossible dates/cycles; monthly and leap-year boundaries are covered.
- Recurring delivery now uses deliverOwnedInvoice locking and rereads the saved child before rendering/sending, preventing a stale status write over a settled/void invoice.
- Partial recurring failures set success=false and HTTP 503. Reminder batch exceptions also use HTTP 503. Unconfirmed recurring delivery retains the generated draft for review, without generating another child on an immediate cron retry.
- Focused scheduling/date/invoice regressions: 16 passed. Additional HTTP 503 regression passed. TypeScript passed.
- PostgreSQL + isolated SMTP/provider integration: 55 checks passed, including renewal settings save/disable, rejected recurring delivery, and three concurrent recurring runs producing exactly one child invoice.
- Test fixtures were deleted; four SMTP messages stayed in the local sink. No external email or actual payment occurred. Hosted cron timing was not exercised.

