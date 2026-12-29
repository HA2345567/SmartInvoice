# Invoice Customize drawer

The invoice editor uses its existing React state, Radix drawer and server PDF renderer. The main view now has a compact live preview, Theme / Layout / Font / Page Background / Header Cover rows, two color tiles and a 20–80 px logo slider. Selector views replace the main view and retain choices on Back and Close. The drawer scrolls independently.

The theme gallery contains Clean and the 20 requested color combinations, plus the seven existing designs. New invoices use Clean, Left Aligned, Inter, #1A1A1A text, white paper, a 40 px logo and no header cover. Existing invoices retain their saved appearance and legacy defaults. Saved logo sizes up to 96 px continue to load without being changed merely by opening the drawer.

Fonts are bundled locally for preview and PDF: Inter, DM Sans, Manrope, Outfit, Libre Baskerville, Source Serif 4, Space Grotesk, Playfair Display, Archivo, Cormorant Garamond and Space Mono. Their OFL notices are included in public/fonts/invoice. Poppins, Plus Jakarta Sans and the existing system choices remain available. Fontshare faces were replaced with open-source choices as authorized by the user; they can be added when editor-use licenses become available. Font names containing digits are quoted correctly in CSS.

Workspace backgrounds have Color, Image and Video tabs with thumbnails, uploads and media blur/darken controls. Background selection does not alter the invoice paper or header cover. Explicit cover changes retain the existing behavior of matching the workspace background. Cover removal leaves a separately selected background intact. The two supplied video presets are small, silent motion versions of approved artwork. Playback can be paused and respects reduced-motion preferences. The CSP permits same-origin and uploaded data media; remote media origins remain excluded.

Header covers support PNG/JPG upload up to 2 MB, drag/drop, the approved cover collection and vertical positioning. Background images support PNG/JPG/WebP up to 3 MB; videos support MP4/WebM up to 2 MB. Invalid and unreadable files report errors without replacing the current selection. Presentation metadata is validated and saved through existing invoice and template flows; no database migration or invoice financial changes were needed.

The subsequent invoice-page reference is reflected in a floating toolbar over the selected workspace background, a dismissible guide, a 684 px paper column and a compact title/reference with the business logo on the right when no cover is selected in Left Aligned. Other layouts and saved covers remain available. A compact bottom editing bar reuses title, notes, Customize, template, settings and details controls. Save, send, preview and download retain their existing behavior. The native PDF uses the same compact cover-free header.

Large uploaded raster images are resized and encoded as WebP before being stored. This keeps cover/background snapshots smaller without modifying the original files. A near-limit video test also exposed the interactive transaction deadline on ordinary saves. Saves with an unchanged number now use one atomic update with the same owner, status and updatedAt guards. Creation and number changes retain the locked numbering transaction; media snapshots above 512 KiB receive a bounded 60-second transaction allowance. Small writes keep their existing deadline. Dedicated unit tests cover this boundary, missing ownership, settled invoices and stale edits.

Verification results are recorded in artifacts/runey-customize/results.json, pdf-results.json and layout-pdf-results.json. Desktop/mobile screenshots and the review PDF are in the same folder. Final verification details are appended after the compiled-app run.

## Final verification

- Production build passed: `2IOMVQ70yzyjJSRNhWVEV`.
- `bun test tests/unit`: 182 passed, 0 failed, 3,560 assertions across 60 files. `git diff --check` passed.
- Compiled Chrome checks passed at 1440×1000 and 320×700, including the two-row mobile toolbar, independent drawer scrolling, keyboard tabs/radios, Escape, color pickers, logo endpoints, 21 themes, five layouts, local fonts and seven existing designs.
- PNG/JPG/WebP image selection/upload, actual cover drop handling, crop persistence, invalid file rejection, video upload/playback and workspace-only effects passed. A 1.95 MB uploaded video survived save/reload and first-time automatic invoice creation. Temporary test accounts and records were removed.
- Preview and saved PDFs rendered identically. Ink/paper colors, entered data, totals and an 80 px logo printing at 60 points were verified. Chromium exported the selected Playfair face as Type 3 glyph outlines; its rendering differs from an otherwise identical Arial control.
- All five layout PDFs render differently and contain the correct totals. The Clean sample review PDF has one white page and an 18-point compact title. An 80-item invoice produces six pages with all 80 items and the correct $1,000 total; terms headings stay with their content.
- No deployment. Port 3000 was left untouched; the separate verification server was stopped.

Remaining coverage: Chrome viewport emulation was used for mobile; Safari, physical devices and physical printing were not exercised. Saved PDFs and their rendered pages were inspected. Save any open draft before refreshing the editor to load the updated media security policy in an already-open tab.

Review: `artifacts/runey-customize/SmartInvoice-Reference-Review.pdf` uses synthetic sample data. The richer customization and multipage proofs are alongside it.
