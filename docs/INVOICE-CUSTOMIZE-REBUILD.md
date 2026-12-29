# Create invoice and Customize rebuild

Reference: the user-supplied screenshot attached in this conversation. The
implementation uses SmartInvoice branding and the requested charcoal shell with
existing green accents. Invoice paper retains independent appearance controls.

## Implemented

- Large invoice heading, centered editable paper, floral workspace backdrop,
  compact toolbar and right-side inspector; the inspector opens automatically
  at desktop widths of 1200px or more.
- Rebuilt Customize panel: style preset, keyboard-accessible dark-paper switch,
  layout, font, background thumbnails/upload, text/paper colors, header-cover
  switch and image choice, logo slider and complete appearance reset.
- Preview uses the current invoice number, seller/customer, currency and total.
- Modern paper now renders the chosen header cover. Default classic font/paper
  overrides no longer prevent the selected appearance from applying.
- Desktop paper reserves space for the inspector. Mobile retains a toolbar
  trigger and scrollable panel.
- Font, logo size, header cover and workspace background now pass validated
  presentation persistence; remote background URLs and invalid control values
  are rejected. Reset also returns the template to Modern.
- Shared Card components now use the same app theme tokens across routes.

## Validation

13 focused tests / 85 assertions passed for appearance reset, uploads,
presentation save/read mapping, invalid presentation input and invoice amounts.
Design QA's source scan of the new Customize component was clean.
TypeScript and lint passed; lint still reports pre-existing image optimization
warnings. `git diff --check` passed. The local development server was restarted
after its create-route health check timed out during recompilation. It reported
ready, but the subsequent cold create-route request also exceeded the 90-second
check. Local runtime health is therefore not signed off.

Rendered appearance, keyboard behavior and 320px reflow for this rebuild remain
unverified: the browser tool reports local browser access unavailable for this
chat. Earlier signed-in workflow testing is documented separately in
`SIGNED-IN-UI-VERIFICATION.md`; those earlier browser results do not certify this
new panel. No full-app browser sign-off or exact screenshot match is claimed.
