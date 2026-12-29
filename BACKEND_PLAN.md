# Backend completion plan

## Current follow-up verification

The latency follow-up replaces retained response-stream clones with immutable response snapshots while keeping actor/workspace isolation, cache lifetimes, and write invalidation. A 300-reader regression verifies independent bodies and headers. The latest full unit run passed 157 tests with 3,170 assertions.

Neon pooled URLs now omit the legacy pgbouncer parameter at runtime. Other providers keep their existing parameter. SSL, timeouts, and explicit connection limits are retained. Read-only comparison against the configured Neon endpoint measured warm SELECT 1 calls at 1,341–1,375 ms in legacy mode and 274–281 ms with modern prepared-statement support. Prisma recommends omitting the legacy flag for PgBouncer 1.21 and newer. [Prisma guidance](https://www.prisma.io/docs/orm/v6/prisma-client/setup-and-configuration/databases-connections/pgbouncer)

The production rebuild for these changes passed in .next-latency-verify. Its server passed 91 HTTP smoke checks and 38 invoice checks. Sequential 500-request mixed-load probes completed with no HTTP or network failures. Personal median/p95/p99 were 251.2/1,944.1/2,485.9 ms at 46.4 completed RPS. Shared-editor median/p95/p99 were 910.9/1,786.1/1,991.8 ms at 45.3 completed RPS. The offered rate was 50 RPS in each probe, with 90% reads and 10% writes. These short local measurements do not establish sustained production capacity at 50 RPS.

The latest backend review fixed retryable account-storage outage reporting, shared customer input normalization, locked proposal conversion with authoritative totals, explicit reminder delivery failures, and payment-provider redirect refusal. The latest full unit run passed 147 tests across 49 files with 2,225 assertions.

PostgreSQL resource/time/proposal-conversion integration passed 48 checks, expense/proposal workflow integration passed 11, concurrency integration passed 14, and CSV integration passed 20. Provider-flow integration passed 56 checks against local SMTP and payment stubs. Transactional suites rolled back fixtures. Other integration suites removed disposable accounts in cleanup. No external email or real payment was sent.

The read-only migration preflight now reports no pending bridge migrations, zero duplicate invoice-number groups, and an active invoice-number unique index. This supersedes the earlier deferred-index finding below.

Real provider delivery, paid-plan rollout, backup/restore drills, scheduled production execution, and the earlier 50 RPS capacity target still require deployment evidence.

The Great Vibes signature font is now bundled locally with its SIL Open Font License from the Google Fonts source repository. The signature editor uses next/font/local, removing its build-time Google Fonts request. A fresh production build passed with type checking, lint, all 49 static pages, and build traces. Verification used NEXT_DIST_DIR=.next-backend-verify to preserve the active development output. Existing image-optimization lint warnings remain.

The compiled production server also passed 91 HTTP smoke checks using real login cookies, including authorization boundaries, CRUD, time billing retries, proposal conversion, and PDF endpoints. All test accounts were disposable and cleaned up.

The invoice HTTP QA passed 38 checks for catalog items, customization persistence, removed covers, validation, and the saved-invoice PDF response. The downloaded PDF contained 9,372 bytes with the expected content type and file header.

## Scope and assumptions

- Existing Next.js route handlers and shared PostgreSQL database stay in place.
- User confirmed a small SaaS target: up to 50 requests/sec, mostly reads. This is a target, not a benchmark result.
- User-owned resources contain PII and business records. Payment-card data must remain with the configured payment provider.
- No existing records will be reset or used as test fixtures. Schema changes must be additive and reviewable; outbound email and payments will be mocked in tests.
- Reliability targets and backup RPO/RTO are not yet established. No production-readiness or uptime guarantee will be inferred from local tests.

## Baseline findings

- Products, Quotes and Pages use unscoped browser storage rather than authenticated persistence.
- Projects, Tasks and TimeEntry exist in Prisma and APIs; a previous live run reported missing projects tables. Verify database migration state before changing anything.
- Invoice create/update validation, server totals, public-link ownership, timer races, email side effects and payment reconciliation require review.
- The old PRODUCTION_READY.md contains obsolete claims and hard-coded credential examples; replace with verified setup guidance without secret values.

## Acceptance criteria

1. Every currently shipped workspace resource persists to authenticated, user-scoped APIs and survives reload.
2. Cross-user reads and writes fail; user input cannot change ownership or authoritative totals.
3. Timer, conversion, recurring generation and payment delivery are retry-safe where they mutate durable state.
4. Core workflows have meaningful automated tests; TypeScript and build checks pass.
5. Schema migrations, environment prerequisites and remaining external setup are explicitly documented. No unsupported completion claims.

## Work order

1. Read-only database and test baseline; audit auth/data contracts.
2. Durable Products, Quotes, Pages and preferences; wire existing interfaces.
3. Invoice arithmetic/validation, time-to-invoice flow, ownership and lifecycle fixes.
4. Payment verification and cron idempotency; validate email/PDF integration without sending real messages.
5. Migration preflight, integration tests, operational documentation and final verification.

## Completed implementation and current limits

Authenticated Products, Quotes, Pages, preferences, Projects, Tasks and Time tracking persist through owner-scoped APIs. Shared workspaces support owner, editor and viewer roles, secret-token invitations, membership revocation, shared invoice defaults, and per-member timer ownership. CSV import covers customers, projects, tasks, expenses and draft invoices with bounded parsing, transaction rollback, retry-safe IDs and server-calculated totals.

Invoice/proposal validation, authoritative arithmetic, payment signature reconciliation, recurring/conversion serialization, atomic time billing, reminder locking, JWT validation, and outbound AI endpoint protections are implemented. Migrations 0007–0009 were applied additively; existing records remain intact. Legacy duplicate invoice numbers still defer the global unique index.

2026-12-14 evidence: 82 unit tests passed; one Chromium PDF launch timed out during a concurrent build/dev-server run, then the isolated PDF suite passed all 3 tests. TypeScript and the clean production build passed. Built-server HTTP smoke passed 91 checks and quote/page sharing PostgreSQL integration passed 17 checks in a rolled-back transaction. Migration 0010 was applied additively for billing and document-sharing records; existing invoice rows were retained. No email or payment was sent. The local mixed-load benchmark did **not** reach the 50 RPS completion target: 44.2 RPS personal and 36.5 RPS shared-editor at the default 25-connection pool; a 50-connection shared run fell to 29.7 RPS. Details and limits are recorded in `artifacts/backend/VERIFICATION.md`.

Subscription price is **USD 8/month only**. Payment-provider credentials and subscription plan, cron scheduling, backup/restore objectives and provider delivery reconciliation remain external setup. Paid-access enforcement remains disabled until legacy access policy and provider test-mode checkout are complete. See `PRODUCTION_READY.md`; do not claim production capacity at 50 RPS based on the local probe.
