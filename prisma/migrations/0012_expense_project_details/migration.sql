ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "projectid" TEXT;
ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "vendordomain" TEXT;
CREATE INDEX IF NOT EXISTS "expenses_userid_projectid_idx" ON "expenses"("userid","projectid");
