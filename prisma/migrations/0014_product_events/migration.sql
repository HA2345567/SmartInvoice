CREATE TABLE IF NOT EXISTS "product_events" (
 "id" TEXT PRIMARY KEY,
 "name" TEXT NOT NULL,
 "userid" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
 "sessionid" TEXT NOT NULL,
 "path" TEXT NOT NULL,
 "source" TEXT,
 "createdat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "product_events_name_createdat_idx" ON "product_events"("name","createdat");
CREATE INDEX IF NOT EXISTS "product_events_sessionid_createdat_idx" ON "product_events"("sessionid","createdat");
CREATE INDEX IF NOT EXISTS "product_events_userid_createdat_idx" ON "product_events"("userid","createdat");
