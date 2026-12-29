# Independent document numbering

New documents use separate workspace-owned sequences: Invoice `INV-0001`, Quote `QT-0001`, Proposal `PROP-0001`, Proforma `PRO-0001`, Interim `INT-0001`, Final `FIN-0001`, Recurring `RINV-0001`, Credit Note `CN-0001`, Past Due `DUE-0001`, Commercial `COM-0001`, Tax `TAX-0001`, Timesheet `TIME-0001`, Retainer `RET-0001`, and Expense Report `EXP-0001`.

Existing document numbers are retained. Existing matching numeric suffixes seed the next value. Users may still enter a custom number; duplicate numbers are rejected within the document's workspace and namespace. A custom number matching the configured prefix advances the sequence if needed.

Numbers are assigned inside the document save transaction under a PostgreSQL advisory lock. Opening the invoice editor only requests a suggestion; saving an automatically numbered invoice uses the current authoritative number and updates the displayed number. Duplicate quote drafts get a new number. Proposal conversion and recurring renewal create ordinary invoice numbers; billing tracked time uses the Timesheet sequence. Editing or reopening a document preserves its assigned number. Generated values are not reused after deletion, and failed transactions roll back their counter changes.

Settings → Invoicing shows current next values and supports independent prefixes, minimum next values and an optional UTC date segment (`INV-YYYYMMDD-0001`). Lowering a configured next value does not reset an existing counter or reuse a number. Legacy invoice-prefix and automatic-numbering settings are respected. Numbering inputs wait until the current counters load.

Counters use reserved preference records compatible with the existing database constraints; no schema migration is required. They are hidden from preference lists and cannot be read, overwritten or deleted through preference CRUD. Ownership, shared-workspace resolution and viewer restrictions continue to use the existing access boundary.

Verification:

- TypeScript check passed.
- Full unit suite: 173 passed, 0 failed, 3,351 assertions across 57 files.
- Production build passed: `pwSMS-htGcxDRzKgH-K65`. Existing nonblocking image/hook lint warnings remain.
- Live PostgreSQL integration passed: ten concurrent invoice/quote creations, all eleven additional invoice types, separate workspace counters, proposal numbering, manual-number preservation, duplicate rejection, transaction rollback, deletion without reuse, and prefix/date/next settings. Disposable fixture users were removed.
- Compiled-app checks passed at 1440px and 320px: initial suggestions without consumption, automatic saves with stale suggestions, duplicate rejection, quote editing without renumbering, proposal conversion into the invoice sequence, custom prefixes/start values, invoice save/reload, quote save in the editor, settings displaying actual next values, and protected internal counters. JavaScript page errors: none.
- A newly generated one-page PDF contains the saved number `SI-0100` and the correct amount. Results are recorded in `artifacts/document-numbering/`.
- One initial browser attempt timed out waiting for its suggestion. The full rerun and three independent fresh-session checks passed; that isolated timeout was not reproduced. Fixture users were removed after each run.

Receipt numbering defaults remain configurable, as in the existing settings, but the repository has no standalone receipt-creation workflow. This change does not add a new receipt module. Physical devices and Safari were not exercised. Nothing was deployed.
