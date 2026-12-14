-- Add public token & viewed tracking to invoices and performance indexes across tables
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "publictoken" TEXT;
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "publicenabled" BOOLEAN DEFAULT true;
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "viewedat" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "invoices_publictoken_key" ON "invoices"("publictoken");
CREATE INDEX IF NOT EXISTS "clients_userid_idx" ON "clients"("userid");
CREATE INDEX IF NOT EXISTS "clients_userid_email_idx" ON "clients"("userid", "email");
CREATE INDEX IF NOT EXISTS "invoices_userid_status_idx" ON "invoices"("userid", "status");
CREATE INDEX IF NOT EXISTS "invoices_userid_duedate_idx" ON "invoices"("userid", "duedate");
CREATE INDEX IF NOT EXISTS "invoices_userid_createdat_idx" ON "invoices"("userid", "createdat");
CREATE INDEX IF NOT EXISTS "invoices_userid_invoicenumber_idx" ON "invoices"("userid", "invoicenumber");
CREATE INDEX IF NOT EXISTS "invoices_clientid_idx" ON "invoices"("clientid");
CREATE INDEX IF NOT EXISTS "expenses_userid_date_idx" ON "expenses"("userid", "date");
CREATE INDEX IF NOT EXISTS "proposals_userid_status_idx" ON "proposals"("userid", "status");
