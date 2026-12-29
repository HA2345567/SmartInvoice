# Create invoice review

## Latest reference-layout verification

New invoices default to the Midnight design with a full-width ribbon cover. The editor includes From/Bill to contact columns, issue/due/optional supply dates, line items, payment details, right-aligned totals, signature and notes. Existing saved designs retain their appearance. The customization panel opens on demand.

The reference workflow passed in Chrome at 1440, 768, 360 and 320px without horizontal overflow or page errors. A disposable authenticated account verified save/reload of the contact fields, dates, invoice number and totals; opening an existing invoice made no number-generation request. An older Modern invoice retained its design and absent cover. Test records were removed.

Guest, mobile and saved-invoice UI downloads all passed PDF checks: one A4 page, full-width cover and colored artwork present. SVG covers are rasterized before cropping to avoid Chromium's black-cover rendering defect. Sample output: `artifacts/invoice-reference/SmartInvoice-Saved-Midnight.pdf`; preview: `artifacts/invoice-reference/SmartInvoice-Saved-Midnight-preview.png`. Fixture scripts: `artifacts/invoice-reference-qa.cjs` and `artifacts/verify-invoice-reference.py`.

The older sections below record earlier revisions and their verification limitations; the latest checks above supersede those limitations for this reference workflow.

The latest full unit suite passed: 157 tests, 3,170 assertions, zero failures. `git diff --check` passed. The final `npm run build` completed successfully, including TypeScript, lint and all 49 static pages; existing native-image optimization warnings remain.

Scope: `/dashboard/create`, including the narrow-screen invoice paper in the supplied screenshot.

## Verified in automated tests

`bun test tests/unit/invoice-catalog-item.test.ts tests/unit/invoice-header-cover.test.ts tests/unit/invoice-editor-validation.test.ts tests/unit/invoice-appearance.test.ts tests/unit/invoice-presentation.test.ts tests/unit/invoice-adjustments.test.ts`: **26 passed, 165 assertions**.

TypeScript (`tsc --noEmit`) passed. Full application lint and a final lint of the changed calculation/editor files passed with existing `no-img-element` warnings. `git diff --check` passed.

- Complete and same-day invoices pass editor validation.
- Missing, impossible and reversed dates fail before saving or exporting a PDF.
- Invalid email, empty items, blank descriptions, zero quantity, non-finite/negative/excessive numbers and invalid adjustment percentages fail.
- Appearance reset, upload type/size limits, presentation persistence and invoice adjustments pass the focused existing regression tests.
- Displayed calculations match persisted calculations for fractional lines and USD, INR, JPY and KWD, including discount, tax, shipping and withholding. Unsafe integer totals are rejected before export.

## HTTP workflow verification

`bun scripts/create-invoice-http-qa.ts http://localhost:3000`: **38 checks passed** using real login and the issued authentication cookie, with a disposable account.

Verified unauthenticated-save rejection; invalid date/rate rejection; customized draft creation; editor/server total agreement; save/reload of template, paper/text colors, font, layout, logo size, header cover and workspace background; duplicate-number rejection; draft editing; cleared cover/background persistence; retained font; clearing customer Tax ID; invalid customization rejection; and the saved-invoice PDF endpoint (200, PDF content type, `%PDF-` signature, 9,372 bytes). Catalog product creation, authenticated loading, adding its line item to the invoice and total agreement also passed. An initial connection-pool timeout was resolved on retry; the failed run cleaned up its fixture too.

Two defects fixed during this run:

- A 640-character description could be created, then failed to save on edit with HTTP 400. Update now reuses the creation item schema (1,000-character description / 80-character item ID limits).
- Clearing customer Tax ID retained the old value. Explicit empty/null values now clear it while omitted fields retain it.

Generated QA document: `artifacts/backend/create-invoice-http-qa.pdf`. The script cleans up its disposable account and dependent records. No emails or payment requests are sent. This tests the saved-invoice PDF endpoint; it does **not** verify the create-page browser canvas export or visual template fidelity.

## Inset image cover from the supplied reference

Customize → Header cover → Upload cover image accepts decoded PNG/JPEG/WebP files up to 2 MB. The banner uses an inset, rounded 4.4:1 crop inside the invoice, rather than a flush full-width cover. Modern invoices use a smaller heading and tighter contact spacing when a cover is shown. Covers work across all seven designs, including Classic and Minimal.

The optional “Use cover as workspace background” button applies the same selected image to the surrounding canvas. Uploaded images appear in the Customize preview. Cover selection, image data, removal and matching workspace background passed HTTP save/reload checks. Reset invalidates pending uploads and clears legacy cover uploads too.

TypeScript passed; targeted lint passed with native-image optimization warnings. Design-QA source scan for Customize was clean. Live upload interactions, pixel layout and browser canvas PDF export remain unverified because the Computer Use helper still returns the native-pipe error.

## Editor redesign against the latest screenshot

- Modern paper now places the logo and invoice reference above a large invoice title, with compact contact rows and three-column contact/date alignment on desktop.
- Removed the duplicate template strip; the toolbar template control remains available.
- The charcoal inspector is 280px wide, with compact controls first and a collapsible appearance preview below them.
- Reserved desktop space matches the inspector width. The fixed action dock follows the paper's available area, with separate mobile positioning and page-end padding.
- The inspector sits below modal dialogs/dropdowns in the stacking order. The mobile feedback launcher sits above the action dock instead of overlapping its buttons.
- “From catalog” opens a searchable picker across all designs. It handles loading, empty results, errors/retry, invalid product amounts and the invoice line limit. Guests receive a sign-in explanation without losing the current draft.
- Saved templates now include uploaded cover image data. Existing dark surfaces and green accents are retained.

The new catalog picker passed the Design-QA source scan. Source and API verification do not establish pixel-level fidelity; visual alignment, responsive reflow, keyboard traversal and the floating dock still need a connected browser pass.

## Optional artwork and clean paper fields

New invoices now initialize with the shared appearance defaults: header cover off, no uploaded cover and no workspace image. Selecting a design does not automatically enable a built-in cover. Older explicitly uploaded cover assets can still be read.

Customize provides separate actions for removing the header cover and workspace background. Removing a header cover clears its image and legacy cover fields, sets `headerCover: none` and does not substitute a landscape preset. The independently chosen workspace background stays intact until the user removes it. The background picker includes an explicit None option and no longer shows a floral fallback when empty.

Permanent contact-field borders/underlines, dashed Add field borders and rectangular input focus outlines have been removed from the paper. Keyboard focus uses a green underline; non-input controls retain a visible focus indicator. Table separators remain part of the invoice document layout. With a cover, the Modern heading uses title/reference on the left and logo on the right, following the supplied covered-invoice reference.

Latest verification: 26 unit tests / 165 assertions; TypeScript passed; targeted lint passed with image optimization warnings; Customize Design-QA source scan clean; create route HTTP 200. The Windows Computer Use helper again returned native-pipe error 2, so visual/focus/reflow and browser canvas PDF checks remain pending.

## Fixes from source review

- Save and PDF export now share schema-backed validation, including calendar dates and server amount limits.
- Paper line amounts, invoice totals and the Customize preview use the backend's per-line currency rounding. Invalid numeric input produces a visible calculation alert instead of crashing the preview.
- Customer suggestions close on selection, Escape and focus leaving the customer control.
- Line-item removal stays reachable by keyboard and on touch devices instead of relying on a hover-only `display:none` control.
- Contact placeholders use a darker gray; date targets are 28px tall; extra-field removal targets are 24px; very narrow contact inputs use 16px text.
- Background uploads are decoded before applying, so a corrupt file triggers the error state. Pending uploads are invalidated on reset, another background selection or panel unmount, preventing stale uploads from overwriting the latest choice. These interaction paths still require browser verification.

Design-QA source scan of `RuneyInvoiceWorkspace.tsx`: zero blockers/high findings; warnings for existing raw color values and uppercase invoice labels. Uppercase document labels match the requested invoice reference.

## Browser verification blocked

Existing-tab binding and a fresh visible tab both returned **“Local browser access is unavailable for this chat.”** The supplied screenshot is reference evidence only, not evidence of the updated render.

On resuming, the browser connector was absent. The Windows Computer Use fallback also failed during initialization: `Computer Use native pipe is unavailable: failed to connect native pipe: The system cannot find the file specified. (os error 2)`.

Latest retry: the Windows helper still failed with the same native-pipe error. Separately, port 3000 initially refused connections. Started the project's Next.js development server on port 3000 and confirmed `/dashboard/create` returned **HTTP 200 OK**. This is route availability evidence, not an interactive browser pass.

Still unverified for this revision: actual positioning/reflow at 320px and desktop, pointer/keyboard interaction, customer selection, every template/layout/customization option, logo/background upload and errors, authenticated draft save/reload, PDF download and multipage output. No email delivery or payment action was performed. This report is not launch approval or an accessibility conformance claim.
