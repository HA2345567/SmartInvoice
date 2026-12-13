# SmartInvoice dark landing page

Updated December 12, 2026. References: https://www.clause.page/, the supplied dark browser screenshot and the 11-page `C:/Users/Harsh/Downloads/clause.pdf`. Visually inspected the PDF contact sheet. Its printed surfaces are light; the browser screenshot determines the dark palette.

The design uses a central ruled frame, serif headings, compact blue actions, product showcase, workflow tabs, dashboard preview, templates, pricing, FAQ and structured footer. Copy, sample invoices, garden illustration and HTML product mockups are original SmartInvoice material. Clause branding and screenshots are not shipped.

Default theme is dark: background #05070a, panels #17191d, text #f5f6f8, supporting text #a8adb5, rules #282c32, action #0066ff with white text. Explicit visitor theme selections persist under `smartinvoice-marketing-theme`. These styles do not change dashboard preferences. Typography uses Georgia headings and existing locally hosted Plus Jakarta Sans. The frame caps at 1104px. Controls target 44px, with reduced-motion support.

All requested landing sections are implemented. Product links use existing routes. Pro and Team are explicitly planned, with no invented prices or checkout. Product captures use example records; their provenance is documented with the assets. Privacy and terms use existing routes.

## Verification

- `rtk npm run type-check`: exit code 0 after implementation and dark theme changes.
- Rendered the actual React components, marketing CSS, Tailwind utilities and local fonts in an isolated Firecrawl browser, without user cookies or account data.
- Checked widths 360, 390, 768, 985 and 1440px. Document widths were 356, 386, 764, 977 and 1432px (scrollbar allocation); no elements extended past the viewport. No captured JavaScript errors after preview mounting.
- Visually inspected the full desktop page, desktop and phone hero, and workspace cards. Fixed a figure margin reset that displaced the hero preview. At 1440px, its corrected frame measured 1104px wide, centered 164px from the left of the 1432px content area.
- Exercised template switching (web design total $5,000), workflow ArrowDown navigation, FAQ expansion, client-name editing, project-type recalculation, theme switching, mobile menu with Escape, and planned-plan dialog with Escape. Dialog removal was verified after its close animation. Clipboard success was visible in the rendered preview.
- Generated the original 1200x630 PNG Open Graph asset and verified logo and garden assets exist.

## Remaining verification limits

Verified the consolidated template section as an isolated browser render at 360, 390, 628, 1075 and 1440px: no horizontal overflow, five template choices, one preview panel, and the supplied background successfully applied. Visually reviewed desktop and phone captures. Existing keyboard switching logic remains unchanged from the prior tested implementation.

The existing lower template section has now been consolidated with the design showcase, removing the duplicate upper section. It retains the heading “Start with your kind of work. Make the invoice yours.” The preview panel keeps the `sl-template-preview` anchor and uses the user's supplied blue/orange artwork, optimized to `template-sunrise.webp` (1600 square). Template labels sit on a solid dark toolbar and the sample note on a dark caption for contrast. Five design choices remain; the surrounding landing UI is unchanged.

Latest section verification: rendered the actual landing React components locally with their CSS, local fonts and public assets. Browser checks passed at 360, 390, 628, 1075 and 1440px with document width equal to viewport width. All five design tabs switched to the expected preview, retained the same sample total, and ArrowDown moved selection. The hero pseudo-element had no background image and no JavaScript errors were captured. Visually reviewed desktop and phone template previews plus the phone hero. The hero headline now keeps its intentional two-line break on phones, and the dashboard's sample-data caption has a solid surface for contrast. These are isolated component renders, not an authenticated app comparison.

Latest content update preserves the existing page layout, typography and muted jade palette, removes the landscape hero background, and restores the deployed headline “Invoice smarter. Get paid faster.” The www host at https://www.smartinvoice.dev/ was successfully read on December 12, 2026; its guest invoice/PDF message informs the hero and feature copy. Claims about customer counts, payment speed, ratings, uptime and compliance were not carried forward without further evidence. Copy also reflects implemented projects, tasks, customers, expenses and invoice tracking.

The former workflow panel is now an invoice design showcase in the same two-column layout. Modern, Classic, Landscape, Midnight and Editorial use names and descriptions from the editor's existing invoice-designs catalog, with read-only illustrative HTML previews sharing sample invoice data. Existing cover assets are reused. The preview stage has no added background artwork, awaiting the user's asset. Tabs support arrows, Home and End, and the CTA opens the invoice editor for selection there. The lower use-case examples remain, now anchored at `invoice-examples`; navigation's Templates link targets the new design showcase. Full TypeScript checking completed successfully with `tsc --noEmit --incremental false`.

The dashboard showcase was refreshed again from the current `DashboardLayout` and `RuneyDashboard` components, rendered in a local isolated browser at 1440x1280 with sanitized sample invoices, projects and tasks. `dashboard-current.webp` replaces the older screenshot in the landing page, with a visible sample-data caption. Captured without browser JavaScript errors. The green tile behind the landing brand mark was removed. Direct side-panel capture was attempted through Computer Use but failed after retries and kernel reset with `Computer Use native pipe is unavailable`; this image is not a capture of the user's authenticated side panel.

The hero-adjacent screenshot slot now contains an optimized copy of the existing `public/dashboard-screenshot.png`, displayed over the user's Viridian artwork. Its full 16:10 frame scales without cropping and links to `/dashboard`. This is the repository's existing dashboard capture, not a newly captured authenticated session; other screenshot slots remain empty.

Latest palette update restores SmartInvoice green throughout the landing page: dark-theme, hero and navigation actions use #00ed64 with #001707 text; light-theme accents use #007a36 with white text. The invoice example uses green with dark text and the brand mark sits in a green tile. Active/focus states inherit the updated tokens. The transparent header and Himalayan artwork remain. CSS parsing passed; this palette change has not received a new rendered comparison.

The user subsequently requested blank screenshot slots instead of the fabricated product mockups. The hero editor, both feature illustrations, workflow preview and main dashboard preview are now empty reserved areas. Removed their sample captions/badges and the dashboard-only appearance controls. Retained section copy, workflow navigation, invoice template examples and the other workspace cards. Prior interaction evidence above describes the earlier mockups, not the removed content.

The subsequent hero update uses the user-supplied Himalayan illustration as `/landing/himalayan-hero.webp` in the top navigation and hero. Dark overlays and local white text tokens keep the artwork compatible with both visitor theme settings; the rest of the page retains its existing theme. The WebP is a format-optimized copy, not generated artwork. This follow-up has not received a rendered comparison.

This was an isolated rendered component preview, not the full Next.js application in the user's side panel. Authentication, dashboard data, actual PDF/email delivery, external assistant navigation and subscriptions were not exercised. No pixel-perfect claim is made; original copy, artwork and product mockups differ from Clause. Confirm production app URL and support address before publishing; current fallback values follow existing project configuration and privacy copy.


## Feature page showcases — December 12, 2026

Replaced the two blank feature panels with 18 current page previews grouped into Invoicing, Client work, Business tools and Workspace. The default Invoicing view contains the editor, invoices, proposals, quotes and catalog. All exposes every page. Each card has a route link, a sample-data label and an enlarged screenshot dialog. Existing hero, section heading, summary columns, template section and overall palette remain in place.

All eight user-supplied background images are optimized in public/landing/backgrounds with a source manifest. Prefer these assets for future landing artwork. Keep the hero plain dark.

Screenshots use the actual current page components and DashboardLayout in an isolated React capture harness, with sample-only auth and API fixtures. No account records were captured or modified. Some pages intentionally show empty states. The capture harness was removed after export. WebP captures total approximately 0.9 MB; images use lazy loading. See public/landing/features/README.md for provenance.

Validation: TypeScript noEmit passed. All 18 referenced dashboard routes and image files exist. Category counts are 5, 5, 5 and 3; All displays 18. Dialog opens and Escape closes it. Rendered widths 390, 640, 900 and default 1280 had no horizontal overflow. Reviewed phone layout and expanded editor image. These checks used the isolated actual landing component render. After compilation completed, the running Next.js landing page at localhost:3001/#features was also verified: All displayed 18 cards, the default filter restored five, the screenshot dialog opened and closed with Escape, and there was no desktop horizontal overflow. The final desktop review screenshot is from the running Next.js page. Backend service behavior was not tested.


## Pixel-S brand update — December 12, 2026

The user-supplied white pixel-S mark is the canonical app identity. Its clean vector geometry lives in public/brand/pixel-s.svg, with pixel-s-dark.svg for light surfaces. Shared Logo and LogoMarkOnly components, landing navigation/footer, auth screens, dashboard sidebar and invoice editor now use this mark. The editor toolbar uses the dark variant. The poster texture is reference artwork; customer business logos remain customer-controlled.

Raster compatibility marks, favicon, app icon and Apple touch icon are generated from matching code-native geometry by scripts/build-brand-assets.py. Metadata uses versioned favicon and social-preview URLs. The social SVG and PNG use the new symbol. All 18 feature captures and the dashboard capture were refreshed from current components using sample fixtures, so the previous logo is not baked into active marketing screenshots.


## Ten-comment landing refinement — December 12, 2026

Retook the dashboard from current DashboardLayout and RuneyDashboard components with example records, including a consistent time series. The hero uses a 1440x667 capture framed at its natural aspect ratio over the supplied forest background. It ends at the cash-flow panel boundary rather than clipping a card. Removed the dashboard figcaption. The larger responsive hero keeps the requested headline and replaces its supporting copy. Primary actions use exact #1DB954 with dark #06140b text and pill corners; shared Button variants are rounded, shared primary tokens and Runey action buttons use the green accent.

Removed every View page badge while retaining accessible image enlargement, the security section and its navigation entries, and the assistant evaluation section and unused handlers. Replaced the empty workspace area and illustrative sample widgets with a three-view section using actual dashboard detail, project and customer captures.

Removed the invented DesignPreview invoice markup. All 11 designs from the editor catalog now use screenshots of the actual RuneyInvoiceWorkspace paper, which delegates to ClassicInvoiceCanvas and DesignedInvoiceCanvas. The capture renderer mounts the real editor with identical sample business, customer, items and total of $2,150; only surrounding editor navigation is hidden for paper capture. No alternative invoice layout was authored. Invoice template captures are 760px wide; full paper images retain the editor content and controls. This is an editor preview, not evidence of PDF or delivery service execution.

Verification: TypeScript noEmit passed. Actual running Next.js page checked at 320, 390, 668, 900 and 1440px: no horizontal document overflow and heading fits its container. All eleven invoice assets load and switch, End selects the final design, all three workspace controls change the displayed page. Verified removals and no broken hash links; no browser error logs. Light and dark hero controls reviewed, exact primary RGB(29,185,84) and 999px radius confirmed. Dark mode and original viewport restored. Temporary capture tooling removed after export.


## Products and label follow-up — December 12, 2026

Retook Products from current DashboardLayout and RuneyProductCatalog with three example catalog entries. Confirmed the product table rendered at 1008px within a 1280px desktop frame before capture. Replaced products.webp and versioned its URL so cached images refresh. Products artwork preserves the complete screenshot without cropping, in both its card and enlarged view. Removed visible Sample data labels from the gallery intro, captions and image dialog. Example-record provenance remains in asset documentation and descriptive alt text.

The old monthly-activity and invoice-link demo cards are absent from the current landing source and fresh live DOM; the real workspace views remain. Reduced hero type approximately 14% at the users 668px layout (58.8px to 50.8px), with proportional phone/desktop sizing. Live checks confirmed zero old cards and zero Sample data text, correct retake asset, working image enlargement, no horizontal overflow at 668px and no browser errors. TypeScript noEmit passed.


## Branded reference invoice update
The compact gallery now renders five read-only examples from the actual invoice canvases: Floral, Midnight, Landscape, Classic and Editorial. Examples use the SmartInvoice pixel mark and business name; user invoice branding remains editable. Floral is available in the editor with a saved custom cover, and Midnight uses the blue/ember ribbon cover. Preview sheets retain desktop composition when scaled on phones. The hero uses the supplied floral painting, and the footer CTA uses the supplied cloud artwork. TypeScript passed; live browser verification was blocked by repeated browser connection timeouts.
