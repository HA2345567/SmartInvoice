# Monthly billing setup and verification

The only product price is **USD 8 each month** (800 USD minor units). No annual plan, client-selected price, quantity, coupon or entitlement claim is accepted by checkout.

The integration keeps Razorpay. Current official docs describe international subscription card payments for eligible accounts, settled in INR: https://razorpay.com/docs/payments/subscriptions/ . Verify account eligibility before configuring USD checkout. Plan and subscription contracts: https://razorpay.com/docs/api/payments/subscriptions/create-plan and https://razorpay.com/docs/api/payments/subscriptions/create-subscription . Razorpay requires a bounded `total_count` or `end_at`; there is no invented indefinite-plan default.

Configure existing `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`, plus:

- `RAZORPAY_SUBSCRIPTION_PLAN_ID`: a provider plan whose period is monthly, interval 1, item amount 800, currency USD. Every checkout/reconciliation verifies these facts remotely.
- `RAZORPAY_SUBSCRIPTION_TOTAL_COUNT`: required positive integer number of monthly cycles. The response exposes `billingCycles`; the UI must disclose the term before redirecting to checkout.
- `RAZORPAY_SUBSCRIPTION_WEBHOOK_SECRET`: separate signing secret for `/api/billing/webhook`; subscribe to subscription lifecycle/charge events.
- Test keys are required by default. `BILLING_ALLOW_LIVE=true` explicitly permits live credentials after provider test-mode verification and launch approval.

Authenticated workspace owners can POST `/api/billing/checkout`, GET `/api/billing/status`, POST `/api/billing/status` to refresh authoritative provider state, and POST `/api/billing/cancel` for end-of-cycle cancellation. Members inherit their selected owner's entitlement via `readOwnerEntitlement`; this module does not enable endpoint-wide enforcement. The parent integration owns the enforcement rollout flag and legacy-access policy.

Checkout commits a `billing/current` WorkspaceRecord creation marker before calling the provider. An ambiguous failure becomes `needs_reconciliation` and blocks automatic duplicate creation. A signed lifecycle webhook can recover the provider ID by fetching and validating that subscription's owner notes, configured plan and quantity. If no webhook arrives, support must look up the provider subscription by owner notes and perform reviewed reconciliation; deleting the marker and blindly creating another is unsafe.

Webhook payloads do not directly grant access. Reconciliation serializes by owner and fetches the current provider subscription, so duplicate or stale events do not roll local state back to event-supplied values. Entitlement requires active status, a verified plan and an unexpired provider period end. Provider errors fail without granting new access; local state expires at its recorded period end.

No real provider call, checkout, email or payment was performed in implementation tests. Execute provider test-mode checkout, first charge, renewal, failed payment, cancellation, duplicate/stale webhook and recovery tests before live rollout. SMTP acceptance is not proof of delivery to an inbox, and payment/email provider operations plus database commits are not distributed transactions.

Regression command: `rtk proxy bun test tests/unit/subscription-billing.test.ts tests/unit/delivery-readiness.test.ts` (7 tests, 33 assertions at implementation time).

The Settings billing section now displays one USD8 monthly product, loads owner-only status, exposes explicit checkout, provider refresh and cancellation controls, and renders 401/403/configuration/reconciliation errors. It requires confirmation before leaving for checkout and discloses configured billing cycles. No preview annual/lifetime or Solo/Team/Agency plans remain in the billing sections.
