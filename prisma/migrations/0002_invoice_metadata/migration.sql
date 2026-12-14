-- AlterTable
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "metadata" JSONB;
