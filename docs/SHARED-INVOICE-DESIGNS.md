# Seven invoice designs with the shared Midnight structure

## Latest layout refinement

The six light designs now use an inset, rounded panoramic cover, a separate logo/invoice-number row and a larger INVOICE heading, matching the supplied visual reference. Long document titles wrap in the editor. Midnight's existing cover treatment and smaller heading are preserved.

Payment details now occupy the left side directly below the line items in all seven designs. Totals and signature occupy the right side, with notes and terms below a full-width divider. Mobile screens stack payment details, totals/signature and notes in that order. Hidden payment details leave the totals aligned to the right.

The review PDFs use a 60pt title on light designs and retain Midnight's 18pt title. Payment details start approximately 25.5pt below the last item description, beside the totals. A raster comparison of Midnight's cover area confirms that it is unchanged. Preview/download and saved API PDF comparisons are rechecked with the final compiled app; current evidence is linked below.

The final compiled check passed all seven designs at 1440px and 320px, including large-title wrapping, cover insets, payment/totals placement, save/reload and uploads. All seven saved PDFs match their preview PDFs when rasterized. The full unit suite remains 166 passing tests. The current inset Floral PDF is 317,490 bytes; the larger historical size mentioned below documents the earlier image-optimization baseline. Existing non-blocking lint warnings and the platform-testing limits below remain.

[Review all seven designs, PDFs and screenshots](../artifacts/invoice-shared/index.html)

New invoices now start with white Modern paper, a landscape cover and the original city wallpaper (`invoice-kolkata.png`). Modern, Minimal, Editorial, Floral, Meadow and Classic use white paper with distinct text/cover combinations. Midnight remains available as the dark option. All seven share the contact/date columns and line-item structure. Payment details now sit directly below the items on the left, beside totals and signature on the right; notes and terms follow beneath a full-width divider. The six light styles have inset, rounded covers, a logo/number row and a larger INVOICE heading. Midnight keeps its existing cover and heading treatment.

The invoice editor, style-picker thumbnails and generated PDFs now agree on this structure. Selected colours, business logos, user-entered content and calculations remain dynamic. Explicit saved appearance choices and explicit cover/background removal survive reload. Legacy PDF styles outside these seven designs retain their existing generator. Authentication, workspace permissions, billing and ownership rules were not changed. No database migrations or deployment were performed.

## Background and cover fixes

The workspace image now occupies a viewport-sized layer behind the paper, rather than stretching to the height of a long invoice or relying on mobile `background-attachment: fixed`. Selection, upload, replacement, removal and scrolling were exercised. The workspace background stays outside the invoice paper and PDF, so selecting a wallpaper does not replace the white paper.

Cover images have a consistent place in every design. Upload/reset controls preserve the selected design and user content. Readable text/placeholder colours derive from the selected paper and ink. The Editorial placeholder contrast issue was fixed; measured label and placeholder contrast across the default palettes is at least **5.12:1**.

The shared renderer now bounds raster cover resolution to its printed area while retaining SVG covers as vectors. In the review fixture, Floral dropped from **13,628,096 bytes to 424,270 bytes**, approximately **97% smaller**, with unchanged layout. Footer colour adapts to light or dark paper. The preset cover types were corrected to fix the TypeScript build error.

## Actual checks

- Production build **passed**, all 49 pages; the exact current build ID and timestamp are in the linked result. Type checking and lint completed. Existing non-blocking image/hook lint warnings remain. [Build result](../artifacts/invoice-refinement/build-result.json), [build log](../artifacts/invoice-refinement/final-build.log).
- Full unit suite: **166 passed, 0 failed; 3,244 assertions across 56 files**. Includes appearance defaults, cover removal, presentation persistence, calculations and backend permissions.
- Compiled application: all **seven designs at 1440px and 320px**. Correct cover/colours and saved data, matching light-design contact-column geometry, no document/table overflow and no runtime errors.
- Every design: real invoice API save, editor reload, actual preview/download and saved PDF API download. Review totals remained **$465.00**, including fractional quantities. Terms and signature values survived.
- All seven background choices: City, Garden, Meadow, Clouds, Dunes, Charcoal and None. Raster images decoded successfully. The background stayed viewport-sized while scrolling; mobile selection was also checked. Screenshot pixel comparisons against None confirmed that image backgrounds were painted visibly outside the paper.
- Background upload, replacement with a preset, and **uploaded background plus uploaded cover save/reload** passed. Invalid SVG background upload was rejected without replacing the valid image. Explicit removal of both background and cover survived another save/reload.
- All seven palettes passed the browser colour-contrast checks. [Colour results](../artifacts/invoice-shared/colour-results.json).
- All seven review PDFs are one A4 page with searchable text and matching structural coordinates across the six light designs. Preview and saved PDF raster comparisons are recorded in [PDF results](../artifacts/invoice-shared/pdf-results.json).
- `rtk git diff --check` passed.

[Compiled browser results](../artifacts/invoice-shared/browser-results.json)

## Limits and observed environment issues

An initial independent QA database client hit a connection-pool timeout. A subsequent check recovered; the completed run used a single QA connection, and all application API save/reload checks passed. Production database configuration was not changed. The server can still log its previously handled workspace-initialization uniqueness retry.

Physical phones, Safari/iOS, operating-system print jobs, live email/payment delivery and deployment packaging were not exercised in this pass. The checks used local compiled Chrome desktop/mobile viewports and the configured database. This is not a formal accessibility certification or a production load benchmark. Disposable QA users and their associated records were cleaned up; existing user records were not intentionally modified.
