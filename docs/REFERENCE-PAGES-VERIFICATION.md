# Reference page system

The twelve supplied screenshots guide layout and hierarchy. SmartInvoice retains its own logo, artwork, data and access controls.

## Implementation map

| Page | Implementation |
|---|---|
| Dashboard | Compact navigation, five summary cards, balance chart, activity feed, health cards, document activity, tasks, customers/projects and monthly summary |
| Customers | Resource panel, four metrics, searchable customer cards, currency filters, grid/list views and edit/contact persistence |
| Projects | Resource panel, metrics, empty/populated states, search/status/view controls, accessible creation dialog and project workspace |
| Tasks | Status metrics, empty state, project guidance, accessible creation dialog and persisted task completion |
| Pages | Resource panel, ribbon thumbnails, search/status filters, saved document editor and loading state |
| Invoices | Period metrics/chart, integrated list filters, customer-first rows, compact action menus and PDF/edit/status actions |
| Expenses | Period metrics/chart, receipt tools, expense editor and saved expense list |
| Quotes | Period metrics/chart, empty state, document editor, server-calculated totals and persistence |
| Proposals | Period metrics/chart, empty-state create action and existing proposal workflows |
| Product catalog | Shared surfaces, rounded rows, search/sort/favorites/archive and persisted products |
| Reports | Currency-isolated paid revenue/expenses, colored chart, expense/customer rankings, real project progress and retry/loading states |
| Workspace settings | Matching navigation/cards, paginated resource counts and existing saved settings/team flows |

Shared presentation lives in `app/dashboard/reference-system.css`. Resource navigation and modal forms are shared components. Advanced tools and CSV exports remain available from the compact navigation's More menu and expanded navigation.

## Data contracts

- Draft/void/cancelled invoices remain discoverable in the list but do not inflate issued receivables.
- Customer invoice counts include all linked invoices. Financial amounts use the customer's currency; paid totals include paid invoices only. The existing `totalAmount` field remains available and `totalPaid` supplies the card value.
- Dashboard document activity comes from saved invoices, quotes, proposals and expenses.
- Report revenue is paid revenue. Projects show real task progress; they do not invent project revenue attribution that the invoice model does not store.
- Workspace settings label the settled-document tile **Paid invoices** and derive its count from paid invoices. Collection counts follow pagination.
- Existing authentication, workspace membership checks and server validation remain active. No schema migration is required.

## Verification

The final review also corrected the product table's hidden-header overflow at 320px, resource-toggle stacking, customer-search focus, mobile activity-card focus visibility, mobile settings navigation reflow, avatar/separator contrast and the report-link target size. Existing accessible names were retained when redundant visually hidden label spans were removed.

- `bun test tests/unit`: **160 passed**, zero failed, 3,184 assertions across 55 files.
- `bun scripts/dashboard-workflows.ts`: **11 workflows passed**, including real PostgreSQL persistence for customers/contacts, projects/notes, tasks, timer, products, pages, quotes, settings and invoice/PDF.
- Design-QA source scan of six new/reworked components: zero blockers or high findings; one palette-token warning. The palette follows the supplied dark references.
- Final compiled-page screenshots and interaction results are recorded under `artifacts/reference-pages/populated/`; earlier comparison captures are under `artifacts/reference-pages/before/`.

Final compiled build `_m824Y-gJTWtmlWtQm_kw` passed on 2026-12-21. All 12 pages passed at 1063px and 320px: 24 captures, zero page overflow, zero runtime errors and zero unexpected API failures. No styles were injected into the final run. Fifteen interaction checks passed, covering persisted customer metrics, search/filter/views, visible keyboard focus, resource-panel controls, advanced tools, invoice metrics/charts/action menus, saved pages, dialog Escape, report failure/retry recovery and mobile navigation.

The final rendered audit inspected all 24 snapshots with zero blockers and zero high findings. It retained 160 warnings: 38 gradient/image contrast probes, 116 closed-menu or script-focus probes and 6 intentional ellipsis checks. Shared menu/search behavior has explicit keyboard evidence; these warnings are not a full screen-reader or conformance assessment.

The compiled invoice workflow passed guest, saved and mobile UI downloads; save/reload, invoice-number preservation and legacy appearance checks passed without page errors. Each of the three downloaded sample PDFs passed one-page A4 dimensions, full-width cover and colored-artwork checks. The workflow covered 1440px, 768px, 360px and 320px editor widths.

Evidence: `artifacts/reference-pages/build-result.json`, `final-build.log`, `populated/results.json`, `rendered-audit.json` and the before/after gallery at `artifacts/reference-pages/index.html`. The screenshot overview is `artifacts/reference-pages/page-system-preview.png`; sample PDF is `artifacts/invoice-reference/SmartInvoice-Saved-Midnight.pdf`.

All verification writes use disposable identities and clean up their records. No real emails or provider payment actions are sent. This report covers local verification, not deployment or accessibility certification.

## Limits

Browser verification uses installed Chrome on Windows and emulated viewport widths, not physical phones, Safari or Firefox. Screen-reader testing and a full accessibility conformance review remain unverified. The rendered snapshot audit can leave warnings for closed-menu focus probes, gradients and intentional ellipsis; the explicit keyboard interactions cover the shared menu and search controls.

Existing native-image optimization lint warnings and the palette-token source warning remain. Live email/payment-provider delivery and deployment are outside this local verification. The project panel intentionally reports persisted task progress rather than unsupported revenue attribution.
