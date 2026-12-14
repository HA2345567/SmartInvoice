CREATE TABLE "workspaces" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "ownerid" TEXT NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
 "name" TEXT NOT NULL,
 "createdat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "workspace_members" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "workspaceid" TEXT NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
 "userid" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
 "role" TEXT NOT NULL CHECK ("role" IN ('owner','editor','viewer')),
 "createdat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "workspace_members_workspaceid_userid_key" UNIQUE ("workspaceid","userid")
);
CREATE INDEX "workspace_members_userid_idx" ON "workspace_members"("userid");
CREATE TABLE "workspace_invitations" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "workspaceid" TEXT NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
 "email" TEXT NOT NULL,
 "role" TEXT NOT NULL CHECK ("role" IN ('editor','viewer')),
 "expiresat" TIMESTAMP(3) NOT NULL,
 "acceptedat" TIMESTAMP(3),
 "createdat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "workspace_invitations_workspaceid_email_key" UNIQUE ("workspaceid","email")
);
CREATE INDEX "workspace_invitations_email_expiresat_idx" ON "workspace_invitations"("email","expiresat");
