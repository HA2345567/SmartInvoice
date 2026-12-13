# Frontend validation and backend dependencies

This change contains the landing/dashboard UI, invoice editor/templates/assets, client hooks and browser PDF export. API route implementations, Prisma/schema/migrations, server auth, payment/email services, and deployment configuration are intentionally excluded.

The workspace UI expects the separate backend implementation for Products, Quotes, Pages, preferences and shared-workspace endpoints. This draft PR should be integrated with that backend work before releasing those workflows. Existing authentication implementation is retained on this branch.

Invoice export validation on the combined local checkout: 70 browser cases across Modern, Classic, Apple, Floral, Meadow, Midnight and Editorial. Standard data, 50 items, lengthy text, USD 12,344,444,332.11 and saved-data loading were exercised at desktop and 390px mobile widths. Saved-data tests used mocked authenticated API fixtures; no real records were modified. All 70 downloaded A4 PDFs, all 30 applicable rendered cover headers were verified, and 50-item PDFs took 3–4 pages. Desktop long PDFs were additionally checked with OCR; all 50 item numbers and totals were found after accounting for OCR reading 11 as ll. Mobile viewport emulation does not certify physical iOS/Android PDF behavior.

Run `node scripts/invoice-export-matrix.cjs` against a running development server to regenerate artifacts. The isolated frontend branch is checked separately with TypeScript; the 70-case results above came from the combined checkout, not a frontend-only live backend deployment.
