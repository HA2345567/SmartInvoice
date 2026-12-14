-- Existing legacy duplicate numbers must be reviewed before this migration is applied.
CREATE UNIQUE INDEX IF NOT EXISTS "invoices_userid_invoicenumber_key"
ON "invoices"("userid", "invoicenumber");
