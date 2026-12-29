# Create-invoice user-flow audit

The local editor at `http://localhost:3000/dashboard/create` was checked using temporary accounts and sample documents. Temporary database records were removed after each run. Existing customer invoices were not modified.

## Problems fixed

- The template picker changed only `documentTemplate`. Choosing Midnight from a new Clean invoice retained white paper and dark ink. It now applies the complete existing preset, including cover, matching workspace background and readable palette, while retaining customer details, items, dates and amounts.
- Choosing a design relied on unlabeled visual icons. A visible **Design** control now opens the existing picker on desktop and mobile. Searching **black** finds Midnight.
- A mobile hiding rule and workspace-selector overlap blocked the new control. The redundant mobile Invoice label was removed to keep Design clickable alongside workspace controls at 320 px.
- Landing sample dialogs now offer **Use this design**. The selected design opens in the editor. Edit links and restored pending drafts take precedence, and the URL preset is applied once so later edits are retained.
- Keyboard focus could sit behind the floating editing dock on mobile. Added scroll clearance around invoice inputs. Customize headings retain a visible focus indicator, and the guide close control has improved contrast and a larger target.
- The saved-template form has an explicit submit button.
- The busy label no longer says an invoice is being sent while workspace details are still loading.

## Verification

| Flow | Result |
| --- | --- |
| All seven designs: Midnight, Floral, Meadow, Classic, Editorial, Apple-inspired Minimal, Modern | Applied through the real picker; retained entered data; saved, reopened and downloaded from the saved-document PDF endpoint |
| Black invoice | Verified black paper in editor, guest export and saved PDF; six light designs retained white paper |
| Financial calculation | Two lines totaling $250, 10% discount, 20% tax, $10 shipping and 5% withholding produced $268.75 in saved data and PDFs |
| 12 invoice types | Created, independently numbered, reopened and exported; verified each PDF title, customer and $165 total |
| Quote and proposal numbers | Separate QT/PROP sequences; proposal conversion produced one invoice and returned the same invoice on repeat conversion |
| Customize | 21 themes, seven existing designs, five layouts, 11 bundled open-source fonts, colors and logo-size endpoints |
| Covers and backgrounds | Upload, invalid file rejection, drag/drop, crop, images, video playback, blur/darken; 1.95 MB uploaded video survived save/reload |
| PDF consistency | UI preview/download matched saved PDF pixels; embedded font differed from Arial control; five layouts rendered distinctly |
| Long documents | All 80 lines preserved in a six-page PDF |
| Editor controls | Title/notes dock, custom business fields, supply date, all nine payment-method labels, signature, PNG logo upload and SVG rejection |
| Catalog and settings | Real saved product selection, add/remove line, EUR currency, decimals and payment-detail visibility |
| Saved templates | Saved and reapplied reusable content without copying customer information |
| Send failure | Browser-simulated email outage retained an actual saved draft and its custom fields |
| Responsive and keyboard | 320 px guest and authenticated Design selection; Enter/Escape; independent drawer scroll; no horizontal overflow |
| Automated tests | 182 unit tests and three new Playwright regression tests passed; TypeScript passed |

The 12 invoice types were sales, proforma, interim, final, recurring, credit-note, past-due, commercial, tax, timesheet, retainer and expense. Their PDF titles and separate number prefixes were checked over HTTP; this does not introduce a new invoice-type selection menu.

Regression coverage is in `tests/e2e/invoice-design-selection.spec.ts`. Detailed local evidence is in `artifacts/create-user-audit/`, including `customize/results.json`, `controls/results.json`, `pdf-verification.json`, `documents/pdf-verification.json`, `documents/conversion-results.json` and `mobile-showcase-results.json`.

## Limits and manual review

No real customer emails, live payments, Dodo checkout or deployment were performed. Email failure was simulated in the browser; actual delivery and payment-provider interoperability still require configured providers and separate verification.

Design QA found no remaining measured contrast, reflow or focus-obscuring blockers in the captured desktop/mobile editor states. Its clipping warning concerns the intentionally screen-reader-only page heading. Its three source-level button-handler findings concern Radix menu triggers and keyboard tabs; those controls were exercised successfully in the browser. Closed sidebar links remain outside the captured keyboard coverage. This is not a complete screen-reader or accessibility-conformance assessment, nor certification of every feature in the entire application.
