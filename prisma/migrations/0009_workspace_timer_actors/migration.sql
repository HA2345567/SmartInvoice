-- Legacy NULL actors retain the original owner scope and one-running-timer invariant.
ALTER TABLE "time_entries" ADD COLUMN "trackedby" TEXT;
DROP INDEX IF EXISTS "time_entries_one_running_per_user";
CREATE UNIQUE INDEX "time_entries_one_running_per_actor" ON "time_entries"("userid", COALESCE("trackedby", "userid")) WHERE "stoppedat" IS NULL;
