-- Keep public-share credentials and delivery state in dedicated, non-document rows.
-- This is additive: it changes only the allowed kind values, not existing records.
ALTER TABLE "workspace_records"
  DROP CONSTRAINT IF EXISTS "workspace_records_kind_check";

ALTER TABLE "workspace_records"
  ADD CONSTRAINT "workspace_records_kind_check"
  CHECK ("kind" IN (
    'products', 'quotes', 'pages', 'preferences',
    'document-share-quotes', 'document-share-pages',
    'document-delivery-quotes', 'document-delivery-pages', 'billing'
  ));
