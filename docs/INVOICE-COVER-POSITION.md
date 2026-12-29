# Mountain cover and vertical positioning

The Landscape header cover now uses the supplied mountain photograph. The previous `/invoice-covers/landscape.svg` URL remains compatible and saved selections resolve to the new raster asset. Other cover presets and Midnight artwork remain available.

Choose **Reposition** on the invoice cover and drag vertically, then choose **Done**. Touch dragging works in reposition mode; ordinary page scrolling remains available outside that mode. Arrow keys provide small adjustments, Enter accepts and Escape restores the starting position. Customize also includes a vertical-position slider and reset control. Selecting or uploading a different image starts at its centre.

`headerCoverPosition` is validated between 0 and 100 and stored with invoice presentation metadata. Older invoices without this field default to 50. The editor, customization thumbnails, preview and native PDF renderer use the same position. PDF raster processing applies the selected crop before bounded JPEG encoding, preserving the chosen framing without embedding a full-resolution photo on every export.

Checks for this change:

- Final production build passed: `GFjnISrDMGlSYnygXzFTa`, all 49 pages generated. Existing nonblocking image/hook lint warnings remain.
- Full unit suite: 168 passed, 0 failed, 3,260 assertions across 56 files.
- Compiled-app browser test: desktop drag, arrow keys, Escape, slider, position save/reload, preview download, image switching, uploaded-image save/reload, 320px mobile touch drag and no horizontal page overflow passed.
- Final build mobile check passed: three 44px cover controls do not overlap, compact icon labels stay contained, touch drag and cover reset work, and no page overflow occurs. The saved-position test also checks the API value directly and waits for the actual invoice to load before interacting.
- The copied image is byte-identical to the supplied attachment.
- PDF crops at positions 0, 50 and 100 were compared with corresponding source-image crops. Mean RGB differences were 0.74, 1.23 and 1.02 on a 0–255 scale, consistent with JPEG encoding. Each fixture retained its one-page A4 structure and calculated total.
- Saved and preview PDFs render identically. Review artifact: `artifacts/invoice-cover-position/SmartInvoice-Mountain-Cover.pdf`.
- All seven native invoice designs rendered; light-design geometry, payment/totals alignment and original Midnight cover raster checks passed.
- All seven compiled-app designs passed desktop (1440px) and mobile (320px) checks, including long title wrapping, saved/preview PDF equality, seven workspace-background choices, upload/replacement/removal persistence and rejection of an invalid SVG upload. Browser page errors: none.

Automated mobile testing uses Chrome touch emulation rather than a physical phone. Safari/iOS and physical printing were not exercised. No deployment was performed. Disposable test accounts are isolated from existing invoices.
