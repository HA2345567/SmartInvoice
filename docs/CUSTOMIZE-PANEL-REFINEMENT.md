# Customize panel refinement

Reviewed the existing panel and its compiled screenshots before changing it. Its settings were interleaved, cover positioning was always expanded, and the background picker duplicated the cover library as a custom button grid.

The panel now has four labeled groups, in order:

- **Style:** all seven presets, four layouts and five fonts.
- **Colors:** text and paper colors, plus the existing Dark paper switch. Its label explains that it switches between Midnight and Modern presets.
- **Cover & background:** cover visibility, the approved cover selector, thumbnail and upload/removal actions. Cover position and background overrides use native expandable sections. Background selection uses a two-column photo-thumbnail gallery with native radio controls, visible selection borders/checkmarks and arrow-key navigation. All fourteen approved images, City, None, uploaded images and saved custom backgrounds remain supported.
- **Logo:** the existing size slider.

Inputs, buttons, ranges and the close control have consistent spacing and 44px targets. The appearance panel is wider on desktop, fits within a 320px mobile viewport and scrolls independently with a sticky close header. Visible focus indicators, native selects, fieldset legends and keyboard-operable disclosure summaries support keyboard use. The existing miniature appearance preview remains available at the bottom.

Opening or closing the panel does not rewrite saved values. Live updates, cover/background matching, upload validation, default City wallpaper and reset behavior remain intact. Re-enabling a hidden cover now preserves its crop position. Saved template snapshots also include the existing cover-position field; template storage remains local as before.

Verification:

- Production build passed: `021RY_hgm-eSeMO8OmjZS`, including type checking and all 49 static pages.
- Full unit suite: 176 passed, 0 failed, 3,454 assertions across 58 files.
- Compiled Chrome at 1440×1000 and 320×700: group order, option counts, preserved custom values on open, Tab order and visible focus, keyboard file upload, keyboard disclosure toggles, range adjustment, Escape, cover visibility, crop preservation, background selection/removal/matching, font/layout/colors/logo updates, independent panel scrolling, mobile bounds, save/reload, reset and saved-template crop persistence all passed. No page JavaScript errors.
- The mobile panel measured 296px wide within a 320px page, with no horizontal document overflow.
- A fresh PDF used Georgia, the selected ink/paper colors, a centered heading and a 64 CSS-pixel logo (48 PDF points). The total and document number were retained, and preview/saved PDF raster output matched exactly. Paper color was within one RGB level after PDF rasterization.
- Evidence: `artifacts/customize-panel/browser-results.json`, `pdf-results.json`, desktop/mobile screenshots, and `SmartInvoice-Customized.pdf`.

Disposable test records were removed. Physical devices, Safari and physical printer output were not exercised. Existing nonblocking image/hook lint warnings remain. Nothing was deployed.

## Visual background-picker follow-up

Replaced the text-only background dropdown after user review. Every image option now shows its actual picture; uploaded backgrounds get their own selected thumbnail. The None option uses an image-off symbol. The gallery scrolls with the panel and retains native keyboard radio behavior.

Build `7jZWnKFrjvPRdx85E6VTJ` passed. Fourteen related appearance/cover tests passed. Compiled desktop and 320px mobile checks passed for all 16 choices (15 pictures plus None), thumbnail decoding, arrow keys, focus visibility, selection marking, no horizontal overflow, uploads and save/reload. The saved PDF and preview still render identically and retain the calculated total. Evidence: `artifacts/background-gallery/`.
