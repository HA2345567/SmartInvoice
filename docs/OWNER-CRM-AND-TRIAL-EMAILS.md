# Owner CRM and trial emails

## Owner dashboard

Open /crm after signing in with the founder account. Locally the URL is http://localhost:3000/crm, and after deployment it is https://smartinvoice.dev/crm. This is a separate private owner console with no customer dashboard sidebar entry. The old /dashboard/crm and /owner/crm URLs redirect to /crm. Both the page and API independently check the authenticated account against CRM_OWNER_EMAILS, a comma-separated server configuration. Its default is curiousharsh03@gmail.com. Ordinary workspace owners do not receive platform-owner access.

The dashboard provides total accounts, signups during the selected period, invoice totals, browser PDF download actions, free-editor downloads, upgrade page views, active sessions, and recently active signed-in accounts. Searchable accounts include trial status, trial end time, invoices, recorded PDF actions, last activity, and per-stage email delivery state. Recent actions, popular pages, and daily visits provide product-use context. Metrics can be viewed for 7, 30, or 90 days, with account pagination and manual refresh.

Active means an event was received within two minutes. Visible tabs send a heartbeat every minute. A session represents a browser tab, so this is an estimate of current activity, not a count of unique people. Page visits and successful or failed API writes are tracked without request bodies. Client telemetry can be blocked or spoofed and must not be used as a financial ledger. A PDF action records a browser download trigger, not proof that a file reached a device. Historical downloads cannot be reconstructed. Account and saved-invoice totals come from stored application data.

Usage events contain an event name, random session ID, account ID when signed in, normalized page path, source, and timestamp. They exclude passwords, keys, invoice contents, customer records, and URL parameters. Events are stored in the additive product_events table from migration 0014_product_events. Apply migrations when deploying. The local table was created without modifying existing account or invoice data.

## Trial messages

New password and Google accounts atomically create a seven-day trial and four email jobs. Existing accounts are not enrolled retrospectively.

| Email | Earliest delivery |
| --- | --- |
| Day 1, trial started | Signup |
| Day 3, getting value | Signup plus 48 hours |
| Day 6, trial ending | Signup plus 120 hours |
| Day 7, final day | Signup plus 144 hours |

The trial ends at signup plus 168 hours. The separate founder feedback email is eligible at signup plus 24 hours. Each cron checks every five minutes, so delivery can follow the stated time by up to five minutes under normal operation. Missed cron runs can cause longer delays. Stale trial-stage messages are skipped to avoid sending an entire backlog together. Paid accounts and accounts with email notifications disabled are skipped.

Both cron routes require CRON_SECRET. Trial links require NEXT_PUBLIC_APP_URL. Resend must use a sender authorized to email the intended recipients. The previously tested onboarding@resend.dev address is the current local sender. Deploy the updated application and activate cron on hosting that supports the configured five-minute schedule. Local Next.js development does not execute hosted cron automatically.

Durable claims prevent concurrent duplicate attempts. Accepted emails are marked sent. Ambiguous failures are marked unconfirmed and require provider reconciliation before manual retry. Jobs left in sending after a crash must also be reconciled. No trial, founder, or campaign emails were sent while implementing this dashboard.
