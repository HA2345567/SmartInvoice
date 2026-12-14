# Workspace frontend design reference

## Layout audit — December 11, 2026

Source inventory: 24 dashboard route files, including dynamic Settings sections and the two additional Report modes. Reviewed shared shell, Card, Dialog, dashboard CSS, document canvas styles, and route wrappers. Restored the earlier expanded, grouped sidebar, with the New action retained. Authentication, API handlers and persisted business records were not changed.

Fixed: duplicate inset and nested main on Time; full-screen inner canvas on format selection; inconsistent Agent/Feedback spacing; project-grid rule overriding the narrow-screen fix; unwrapping invoice rows and fixed minimum-width filters; forced Card variants; legacy green invoice dialogs; dark input styling leaking into white documents; and unconstrained custom project/task dialogs. Report navigation and date controls now stay in document flow rather than overlapping the shared toolbar. Shared dialog sizing leaves viewport gutters and supports vertical scrolling.

Validation: TypeScript passed after the main audit changes. Source flags for maximum dialog widths and decorative customer-card footer margins were inspected rather than treated as automatic defects. Rendered desktop/mobile comparisons, keyboard focus behavior, actual contrast measurement and populated long-content screenshots remain unverified: the browser tool reports that access is unavailable for this chat. No pixel-perfect or accessibility conformance claim is made.

## Current implementation pass

Settings now uses the supplied thirteen screenshots as its layout reference through `SettingsWorkspace`: fixed secondary navigation, matched section headers and cards, workspace summary tiles, local branding previews, payment-template creation, document defaults, stage templates and ordered labels, email switches, invitation draft, integration cards, simple CSV preview, and billing plan selection. Direct `/dashboard/settings/[section]` URLs are supported; profile maps to Hourly Rate. Existing connected account and AI forms remain under Account & AI. New screenshot-based settings are saved locally and do not alter subscriptions, send invitations, connect integrations or import server records. Browser render verification is unavailable in the current chat.

The authenticated reference now drives Customers, Invoices, Expenses, Quotes and Proposals summary cards; finance overviews include selectable periods and bar/line charts. Projects and Tasks now show four summary cards. Pages has a white block-editing canvas, template insertion, draft status, customer field and browser save. Settings has secondary navigation and frontend preference panels; existing account/business/invoice/email/AI forms remain connected as before. Report has the captured twelve-month overview and three breakdown panels, with the previous accounting reports available through a button. Help now uses searchable category navigation and original SmartInvoice instructional articles.

New frontend settings and document drafts use browser storage. Team invitations, integration connections, imports and billing controls clearly indicate backend integration is pending. Uploaded branding files are selected but not uploaded. Published page status is a local label, not public hosting. The report's top-project panel has no connected project-revenue source yet. Customer creation retains its existing backend fields; full multiple-contact management, product image/quantity controls, document template menus and all sharing states still need implementation. Do not claim end-to-end parity from these screenshots alone.

Reference: https://runey.app/dashboard, inspected in the user browser on December 11, 2026.

The authenticated dashboard and supplied screenshot establish the dark workspace: Poppins typography, monochrome outline navigation, dark canvas, charcoal panels, rounded cards, pill actions, five summary metrics, cashflow chart, activity, health, tasks, customers and projects. SmartInvoice retains its own logo and product name.

The user supplied desktop content padding is 8px 24px 48px 248px. The shared shell owns this spacing; individual pages must not add another horizontal page gutter. Sidebar collapse changes the left content offset to 96px. At smaller widths navigation opens as an overlay.

Implementation palette: canvas #08090a; card #151515; raised element #1b1b1b; border white at 5–8% opacity; text #f3f3f3; secondary #858585. These are implementation choices based on the inspected dashboard, not measured CSS from every private page.

Page patterns: a 28px semibold title, one short description, right-aligned primary creation action, compact summary cards, searchable lists, status filters, clear empty states, and keyboard-accessible dialogs. Keep document previews separate from workspace controls. Icons use monochrome Lucide outlines through the existing MacIcon component.

## Authenticated capture update

On December 11, 2026 the side panel connection succeeded. Inspected screenshots and accessibility states for Customers, Projects, Tasks, Pages, the Pages canvas, Invoices, Expenses, Quotes, Proposals, Products, Report, Settings Workspace, and the invoice editor. Inspected form controls for New Customer, New Project, expanded New Expense and inline New Product. Inspected Settings Hourly Rate, Branding, Business Info, Payments, Invoicing, Projects, Customers, Emails, Team, Integrations, Import, App and Billing. Help is a documentation layout with category navigation, not a workspace card grid.

Observed: Customers/Projects/Tasks use four metrics. Invoices/Expenses/Quotes/Proposals use four metrics followed by a large chart. Pages and Products do not have summary cards. Settings uses a roughly 200px secondary navigation column. Pages uses a white document canvas, a top document toolbar and a floating block toolbar. No records were present in the inspected lists, so populated row/detail states remain unverified. Opening New Page automatically created an untitled draft in the reference workspace; no content was added or shared.

## Earlier capture limits

Firecrawl requested /customers with branding, markdown and a full-page screenshot but received /auth?redirect=%2Fcustomers. Its light sign-in tokens do not establish authenticated workspace colors. The browser connection timed out navigating the private customer page. Exact private page forms, dialogs, mobile behavior and detailed layouts remain unverified and must be compared when browser access responds. Do not describe broad consistency changes as exact page parity.

## Implementation inventory

Dashboard: reference-based structure. Clients, invoices, proposals, expenses, projects, tasks, time, reports, analytics, tax, reminders and settings: existing operational screens using the common workspace style. Projects supports grid/list switching; tasks supports status filters. Pages, products and quotes now have browser-persisted create/edit forms, detail views, duplicate, archive/restore, search and status filters. Quotes has customer, amount, currency and validity fields; pages has content editing; products has pricing. These collections are frontend-only and do not sync to the server. Help remains an initial navigation screen. Exact page parity, rich text, quote line items and client sharing remain pending.
