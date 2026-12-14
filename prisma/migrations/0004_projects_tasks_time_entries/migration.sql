CREATE TABLE "projects" (
  "id" TEXT NOT NULL,
  "userid" TEXT NOT NULL,
  "clientid" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "budget" DECIMAL(12,2) DEFAULT 0,
  "currency" TEXT DEFAULT 'USD',
  "startdate" TEXT,
  "duedate" TEXT,
  "createdat" TEXT,
  "updatedat" TEXT,
  CONSTRAINT "projects_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "projects_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "projects_clientid_fkey" FOREIGN KEY ("clientid") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "tasks" (
  "id" TEXT NOT NULL,
  "userid" TEXT NOT NULL,
  "projectid" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'todo',
  "priority" TEXT NOT NULL DEFAULT 'normal',
  "duedate" TEXT,
  "createdat" TEXT,
  "updatedat" TEXT,
  CONSTRAINT "tasks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "tasks_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "tasks_projectid_fkey" FOREIGN KEY ("projectid") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "time_entries" (
  "id" TEXT NOT NULL,
  "userid" TEXT NOT NULL,
  "projectid" TEXT NOT NULL,
  "taskid" TEXT,
  "description" TEXT,
  "startedat" TEXT NOT NULL,
  "stoppedat" TEXT,
  "durationseconds" INTEGER NOT NULL DEFAULT 0,
  "hourlyrate" DECIMAL(12,2) DEFAULT 0,
  "billable" BOOLEAN NOT NULL DEFAULT true,
  "invoiced" BOOLEAN NOT NULL DEFAULT false,
  "createdat" TEXT,
  CONSTRAINT "time_entries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "time_entries_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "time_entries_projectid_fkey" FOREIGN KEY ("projectid") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "time_entries_taskid_fkey" FOREIGN KEY ("taskid") REFERENCES "tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "projects_userid_status_idx" ON "projects"("userid", "status");
CREATE INDEX "projects_clientid_idx" ON "projects"("clientid");
CREATE INDEX "tasks_userid_status_idx" ON "tasks"("userid", "status");
CREATE INDEX "tasks_projectid_status_idx" ON "tasks"("projectid", "status");
CREATE INDEX "time_entries_userid_startedat_idx" ON "time_entries"("userid", "startedat");
CREATE INDEX "time_entries_projectid_invoiced_idx" ON "time_entries"("projectid", "invoiced");
