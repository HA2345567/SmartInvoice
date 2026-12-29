# Frontend UI verification

This pass applies the Design QA skill to the existing dark workspace. The
`design-system` skill was inspected, but its Markdown-to-HTML onboarding does not
apply to this Next.js application. No Markdown brand configuration was created.

## Changes

- Fixed the legacy theme's `--border` collision with the HSL token used by shared UI components.
- Standardized workspace form radii, surfaces, table spacing, headings, muted text and focus indicators.
- Improved shared dialogs, dropdown viewport bounds and scrollable tables. These shared primitives also serve authentication and public pages.
- Improved dashboard text sizes and contrast without changing its calculations.
- Added responsive proposal form columns and accessible item field/action names.
- Fixed invoice toolbar wrapping and the bottom action bar's mobile horizontal offset.
- Closed mobile navigation is hidden from keyboard navigation; open navigation traps Tab, closes with Escape and restores focus and body scrolling.
- Added current-page navigation semantics and names for menu, logout and feedback buttons.
- Preserved document appearance controls and light invoice/quote paper inside the dark application.

## Coverage

Shared workspace styling covers customers, invoices, expenses, projects, tasks,
time, pages, products, quotes, proposals, tax, reminders, reports, analytics,
agent, help and feedback. Settings has its own scoped layout corrections.
This is source coverage, not a claim that every page and state passed a browser test.

## Validation

- `npx tsc --noEmit`: passed after correcting a Buffer/Uint8Array typing incompatibility in receipt validation and its existing fixture. Receipt checks still pass.
- `npm run lint`: passed with existing `no-img-element` performance warnings.
- `bun test tests/unit/expense-input.test.ts`: 2 passed, 8 assertions.
- `git diff --check`: passed.
- Design QA source scan: 100 dashboard files inspected. Focus warnings reduced from 19 to 0. Two remaining scanner blockers are false positives for the real task status string `todo`; the handler calls the task update API. Five high findings are submit buttons inside forms or Radix triggers wired by their parent, rather than inert controls. Raw-color/template warnings remain; the existing compact dark style is intentional.

## Browser evidence

Local development URL: `http://localhost:3017/dashboard/create`.

- Inspected invoice workspace at 1440 × 900 and 320 × 740.
- At 320px, initial document scroll width was 380px. After toolbar/dock fixes it was 316px, within the viewport.
- Template panel at 320px: left 8px, right 304px, width 296px. Opening focused its close button; Escape closed it.
- Mobile sidebar opening focused its first link. Shift+Tab wrapped to Sign Up inside navigation; Escape closed it and restored focus to Open navigation.
- Temporary viewport override reset after testing.

## Unverified scope

Signed-in pages were not visually tested: the local browser had no authenticated
session and protected routes enforce authentication. Their shared CSS and source
were inspected. Full loading/error/populated-state checks across those routes,
screen-reader testing and complete rendered contrast audits remain unverified.
No Gmail, Razorpay or live provider setup was changed in this UI pass.
