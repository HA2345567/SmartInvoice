# Approved covers and matching workspace backgrounds

The selectable library now contains only the three retained covers (Mountain landscape, Floral garden and Cloud trails) plus the eleven supplied images: Floating lanterns, Forest birds, Serenox 051, Dreamor 027, Zephyr 006, Horizon 046, Nocturne 030, Elysian 036, Surrealis 2 015, Ultramarine 002 and Golden Nebula 005.

Preset replacements:

| Design | Cover |
| --- | --- |
| Modern | Existing mountain photograph, retained |
| Floral | Existing floral garden, retained |
| Classic | Existing cloud trails, retained |
| Apple | Supplied Ultramarine winter landscape |
| Editorial | Supplied floating lanterns |
| Meadow | Supplied Serenox waterfall |
| Midnight | Supplied Surrealis black silk |

The initial default remains Modern with white paper and the original City wallpaper. Reset appearance restores that default. Explicit cover selection or upload applies the same image to the workspace background. Selecting a different style preset also links its newly selected cover to the background. Position dragging and the vertical slider remain available; changing image resets the crop to the selected image's suggested position. Old legacy upload fields are cleared on explicit replacement so they cannot override the newly selected image.

Both background and cover uploads now update the two images together. Background files within the existing 3 MB limit are normalized when necessary to fit the cover metadata limit. No background is embedded behind the invoice paper in PDF output. Explicit background removal and the City override remain available.

The supplied originals are untouched. Optimized WebP copies, with full image composition retained, are installed in `public/invoice-covers/approved/`. These copies range from about 77 KB to 986 KB. The asset manifest records each source path, original dimensions, output dimensions, size and checksum. Removed preset images are no longer selectable. Existing explicitly saved images remain readable for compatibility; no stored invoice or upload was migrated or deleted.

Verification:

- Production build passed: `UsyuTESKAaA1ICGWB5-Wa`.
- TypeScript check passed.
- Full unit suite: 176 passed, 0 failed, 3,454 assertions across 58 files.
- Fourteen cover PDF samples and all seven design PDFs generated successfully.
- Compiled-app checks passed for all 14 cover options and all seven designs at 1440px and 320px. Every design retained its chosen cover, matching background and crop position after saving and reopening. Both Customize uploads and the canvas cover upload matched the background. The supplied 2.97 MB Surrealis PNG also passed the background-upload normalization path. Default/reset City wallpaper remained unchanged. JavaScript page errors: none.
- Compiled-app results and the updated showcase are recorded under `artifacts/approved-covers/` and `artifacts/invoice-shared/index.html`.
- All seven saved/preview PDFs render identically. All fourteen approved-cover samples remain one-page A4 invoices with the expected text and total.

An initial verification run during simultaneous build/render work hit an unrelated 5-second unit timeout and a browser startup timeout. Serialized reruns passed without application timeout changes. Physical mobile devices, Safari and physical printing were not tested. No deployment was performed.
