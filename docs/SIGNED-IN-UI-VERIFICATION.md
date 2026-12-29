# Signed-in UI and workflow verification

Verified locally with a disposable account and browser-created records. Existing
customer accounts and records were not edited. Gmail and Razorpay remain deferred.

## Reference and implementation

The supplied Runey screenshot shows a slim sidebar, compact document toolbar,
large invoice heading, centered paper, inline customer and line-item fields,
right-side customization controls and floating document actions.

The application keeps its dark shell and its own branding. This pass enlarged the
Modern invoice heading and reserves desktop space for the open customization
panel. At 1440px, the paper ended at x=1092 and the panel began at x=1118: no overlap.
Invoice creation offers Invoice only, as requested in the preceding change.

Full Runey video access remains blocked by the browser's saved origin permission.
This is screenshot-based reference work, not a full-video analysis or a claim of
pixel-exact reproduction.

## Workflows exercised through the browser

| Surface | Verified behavior |
| --- | --- |
| Authentication | Disposable account signed in through the normal email/password UI. |
| Customers | Empty state, create with INR, edit company, update acknowledgement, list persistence, invoice association and billed total. Final saved company: `QA Customer Final`. |
| Invoices | Select saved customer, save draft with two units at INR 1250, edit on 320px to three units, persist INR 3750, list row, summary currency, PDF download, change status to Paid through Record Payment, collection totals. |
| Expenses | Empty state, create INR 299.50 with vendor/category/domain/notes, edit to INR 349.75 and update notes, persisted list and currency-aware summary. |
| Settings | Workspace rename, business name/address/phone, invoice currency/tax/notes, saved acknowledgement, reload, and defaults applied to a new invoice. |

The saved invoice PDF downloaded through the browser: 7,588 bytes with a valid
`%PDF-` header. This verifies download and file framing; a complete visual PDF
comparison was not performed.

## Defects fixed

- Invoice filtering was never executed, leaving the list empty while summary counts were populated. The list now derives from records and current filters.
- The invoice list API omitted currency. It now includes `clientCurrency`; cards and dialogs display that currency.
- Shared overviews previously summed currencies together and labelled every result USD. A summary currency selector now keeps currency groups separate.
- Invoice currency controls now normalize stored symbols and ISO codes consistently. New invoices honor the saved invoicing currency preference.
- The Paid status action now collects payment date/method through Record Payment, instead of sending a rejected incomplete update.
- Mobile signed-in headers no longer expose the desktop Upgrade button and overflow the viewport.
- At 320px the invoice description field had zero width. Its line-item region now scrolls horizontally with a usable description width of 214px.
- Expense mobile forms stack fields so dates and domains remain readable; edit/delete actions now have accessible names.
- Populated expense rows stack their details, amounts and actions on mobile; this final row adjustment was source-checked but browser access became unavailable before its recheck.
- Expense category totals group by both category and currency.
- Settings no longer clear their own success confirmation as preferences update. Mobile settings categories use a scrollable tab row; forms stack narrow columns.

## Evidence and checks

- 17 PostgreSQL assertions passed against the browser-created customer, paid invoice, expense and settings preferences (`scripts/signed-in-ui-fixture.ts verify`).
- 7 focused tests passed, 28 assertions: currency normalization/formatting, calendar ranges and expense validation/persistence.
- TypeScript passed. Lint passed with existing image optimization warnings. `git diff --check` passed.
- Browser measurements at 320px: customers, invoice list and invoice editor document widths were 316px; the expense dialog was 288px inside the viewport. Mobile settings navigation height was 55px.
- Source Design QA scan: two known false-positive blockers for the real task status value `todo`, five findings for parent-wired Radix triggers/form submits, plus existing raw-color/template warnings. This is not a clean automated accessibility sign-off.

## Limits

No external emails, payment-provider calls, subscription purchase, invitations or
real money movement were exercised. Manual Paid recording used only the
disposable invoice. Additional customer contacts and saved invoice templates
still explicitly use browser-local storage. All settings categories and all
other application routes have not received a complete state-by-state browser
audit. Production deployment and full rendered contrast/screen-reader checks
are outside this verification pass.

## Charcoal theme follow-up

At the user's request, the shared application palette now uses charcoal canvas
`#212121`, sidebar `#171717`, surfaces `#262626`, raised controls `#303030`,
borders `#424242`, text `#ececec` and muted text `#b4b4b4`. Existing green action
and status colors were preserved. Shared tokens cover the dashboard, landing,
authentication and portal UI. Document paper and customizable invoice designs
keep their presentation colors. This is a ChatGPT/Codex-inspired palette, not an
assertion about exact official brand tokens.

The final palette and expense-row reflow need a browser recheck: local browser
access became unavailable in this chat after the earlier successful flow tests.
Final TypeScript and lint checks passed after palette updates (lint retains
existing image optimization warnings). All 17 persistence assertions passed
again; the disposable account and its database records were then removed.
