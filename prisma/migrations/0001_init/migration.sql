-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL,
    "company" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "gstnumber" TEXT,
    "currency" TEXT DEFAULT 'USD',
    "invoiceprefix" TEXT DEFAULT 'INV',
    "defaultterms" TEXT DEFAULT 'Payment due within 30 days',
    "defaultnotes" TEXT DEFAULT 'Thank you for your business!',
    "defaultgstrate" DECIMAL(65,30) DEFAULT 18,
    "defaulttaxrate" DECIMAL(65,30) DEFAULT 0,
    "emailnotifications" BOOLEAN DEFAULT true,
    "reminderemails" BOOLEAN DEFAULT true,
    "reminderdays" INTEGER DEFAULT 7,
    "autogeneratenumbers" BOOLEAN DEFAULT true,
    "aiprovider" TEXT DEFAULT 'gemini',
    "aiapikey" TEXT,
    "aimodel" TEXT DEFAULT 'gemini-2.0-flash',
    "aibaseurl" TEXT,
    "avatar" TEXT,
    "createdat" TEXT,
    "updatedat" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" TEXT NOT NULL,
    "userid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT,
    "address" TEXT,
    "gstnumber" TEXT,
    "currency" TEXT DEFAULT 'USD',
    "isactive" BOOLEAN DEFAULT true,
    "createdat" TEXT,
    "updatedat" TEXT,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "userid" TEXT NOT NULL,
    "invoicenumber" TEXT NOT NULL,
    "clientid" TEXT,
    "clientname" TEXT NOT NULL,
    "clientemail" TEXT NOT NULL,
    "clientcompany" TEXT,
    "clientaddress" TEXT,
    "clientgst" TEXT,
    "clientcurrency" TEXT DEFAULT 'USD',
    "amount" DECIMAL(65,30) DEFAULT 0,
    "subtotal" DECIMAL(65,30) DEFAULT 0,
    "taxamount" DECIMAL(65,30) DEFAULT 0,
    "discountamount" DECIMAL(65,30) DEFAULT 0,
    "status" TEXT DEFAULT 'draft',
    "date" TEXT,
    "duedate" TEXT,
    "paiddate" TEXT,
    "paymentmethod" TEXT,
    "paymentnotes" TEXT,
    "items" JSONB,
    "notes" TEXT,
    "terms" TEXT,
    "taxrate" DECIMAL(65,30) DEFAULT 0,
    "discountrate" DECIMAL(65,30) DEFAULT 0,
    "paymentlink" TEXT,
    "emailsent" BOOLEAN DEFAULT false,
    "reminderssent" INTEGER DEFAULT 0,
    "lastremindersent" TEXT,
    "theme" TEXT DEFAULT 'ultra-luxury',
    "invoicetype" TEXT DEFAULT 'sales',
    "customcolors" TEXT,
    "createdat" TEXT,
    "updatedat" TEXT,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" TEXT NOT NULL,
    "userid" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "date" TEXT,
    "category" TEXT,
    "subcategory" TEXT,
    "vendor" TEXT,
    "paymentmethod" TEXT,
    "receipturl" TEXT,
    "notes" TEXT,
    "isrecurring" BOOLEAN DEFAULT false,
    "recurringfrequency" TEXT,
    "aicategorized" BOOLEAN DEFAULT false,
    "currency" TEXT DEFAULT 'USD',
    "createdat" TEXT,
    "updatedat" TEXT,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proposals" (
    "id" TEXT NOT NULL,
    "userid" TEXT NOT NULL,
    "proposalnumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientname" TEXT NOT NULL,
    "clientemail" TEXT NOT NULL,
    "clientcompany" TEXT,
    "clientaddress" TEXT,
    "amount" DECIMAL(65,30) DEFAULT 0,
    "status" TEXT DEFAULT 'draft',
    "date" TEXT,
    "validuntildays" INTEGER DEFAULT 30,
    "items" JSONB,
    "scope" TEXT,
    "terms" TEXT,
    "aisummary" TEXT,
    "aisuggestions" JSONB,
    "createdat" TEXT,
    "updatedat" TEXT,

    CONSTRAINT "proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "type" TEXT,
    "rating" INTEGER,
    "title" TEXT,
    "description" TEXT,
    "email" TEXT,
    "category" TEXT,
    "created_at" TEXT,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_clientid_fkey" FOREIGN KEY ("clientid") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

