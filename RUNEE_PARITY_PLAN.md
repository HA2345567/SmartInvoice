# SmartInvoice product and UI map

This plan adapts Runey's connected freelancer workflow to SmartInvoice's existing invoice, client, proposal, expense, tax, reports, analytics and AI features. The goal is workflow parity with a distinct SmartInvoice identity, not a page-for-page copy.

## Product spine

Workspace setup → client → quote/proposal → project → tasks and notes → billable time → invoice → payment/reminder → receipt/report.

## Shared workspace UI

- Keep the current dark obsidian canvas and monochrome macOS-style outline icons.
- Use a compact left navigation with grouped workspace and finance sections, clear active state, top-level search, notifications and a persistent create action.
- Use consistent page headers (title, short purpose, primary action), compact KPI cards, searchable/filterable lists, and useful empty states with one next action.
- Keep document creation focused on a live client-facing preview, reusable templates, saved line items, dates, taxes and payment details.
- Responsive behavior: collapsible sidebar on small screens; tables become stacked records; editor preview becomes a tab or drawer.

## Section map and current build status

| Section | Runey pattern to adopt | SmartInvoice status / target |
| --- | --- | --- |
| Dashboard | Revenue, expenses, outstanding, activity and next actions in one view | Existing invoice dashboard; connect projects/tasks and expenses to its data |
| Clients | CRM records linked to documents and projects | Existing clients; add lifecycle, project history and activity |
| Projects | Status, client, budget, dates and work views | **Starting now:** owned project model, list, create/edit and project-linked tasks |
| Tasks | Cross-project work queue with status, priority and due date | **Starting now:** task model/API/UI; task time records next |
| Project pages | Briefs, meeting notes, specs alongside work | Later: rich project notes with attachments |
| Time tracking | Start/stop/manual entries; hourly rates; convert approved work to invoice lines | Later phase; schema includes durable time-entry foundation |
| Invoices | Premium document editor, client preview, payments and reminders | Existing create/list/public payment flow; improve templates and project/time conversion |
| Quotes | Sales estimate with accepted/rejected pipeline | Existing invoice types/proposals; add first-class quote lifecycle |
| Proposals | Structured scope and acceptance | Existing proposal editor; connect accepted proposal to project creation |
| Expenses | Spend capture, categories and receipts | Existing expense CRUD and AI scan; link to projects and reports |
| Products | Reusable service catalog | Planned reusable line items shared by invoice/quote/proposal editors |
| Reports | Period revenue, spend, profit, top clients/projects | Existing reports/analytics; connect new project/time entities |
| Settings | Workspace, branding, billing, integrations and team | Existing user settings; extend for workspace defaults, hourly rates and team |
| Integrations | Stripe, webhooks, Zapier, Slack | Existing payment links; further integrations are later scope |
| Client sharing | Public, branded documents and status/payment actions | Existing public invoice route; proposal acceptance and client portal improvements later |

## Delivery order

1. Operational foundation: projects, tasks, and time entries with user-scoped APIs and consistent UI.
2. Connect projects to clients and accepted proposals; add project detail, task management and time tracking.
3. Convert selected completed tasks/time into invoice line items; preserve current invoice creation and payment behavior.
4. Add quote lifecycle and reusable product catalog, then enrich client and project history.
5. Connect dashboard, reports, expenses, imports, notifications and settings to the new workflow.
6. Add team collaboration, integrations and client portal improvements after the core single-user flow is sound.

## Non-goals for the first slice

- Do not replace the existing invoice editor, authentication, payment routes or database provider.
- Do not copy Runey branding/assets. Preserve SmartInvoice branding and the requested monochrome icon treatment.
- Do not claim team, client portal, recurring or integration workflows are complete until implemented and connected end-to-end.
