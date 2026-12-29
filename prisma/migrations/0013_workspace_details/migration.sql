-- Add workspace-owned contact lists and project notes without changing existing records.
ALTER TABLE "workspace_records" DROP CONSTRAINT IF EXISTS "workspace_records_kind_check";
ALTER TABLE "workspace_records" ADD CONSTRAINT "workspace_records_kind_check"
CHECK ("kind" IN (
  'products', 'quotes', 'pages', 'preferences',
  'document-share-quotes', 'document-share-pages',
  'document-delivery-quotes', 'document-delivery-pages', 'billing',
  'proposal-delivery', 'proposal-public', 'proposal-acceptance',
  'client-contacts', 'project-workspace'
));
