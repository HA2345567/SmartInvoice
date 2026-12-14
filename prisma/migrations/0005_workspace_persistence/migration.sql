CREATE TABLE "workspace_records" (
 "userid" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
 "kind" TEXT NOT NULL CHECK ("kind" IN ('products','quotes','pages','preferences')),
 "id" TEXT NOT NULL,
 "data" JSONB NOT NULL,
 "version" INTEGER NOT NULL DEFAULT 1,
 "createdat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("userid","kind","id")
);
CREATE INDEX "workspace_records_userid_kind_updatedat_idx" ON "workspace_records"("userid","kind","updatedat");
-- A database constraint, rather than a racy preflight SELECT, enforces one running timer.
CREATE UNIQUE INDEX "time_entries_one_running_per_user" ON "time_entries"("userid") WHERE "stoppedat" IS NULL;
