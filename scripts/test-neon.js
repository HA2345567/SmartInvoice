const { neon } = require('@neondatabase/serverless');
const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

async function testNeon() {
  console.log('Testing Neon Serverless HTTP driver...');
  console.log('DATABASE_URL is set?', !!process.env.DATABASE_URL);
  console.log('DIRECT_URL is set?', !!process.env.DIRECT_URL);

  const urlsToTest = [
    { name: 'DATABASE_URL', url: process.env.DATABASE_URL },
    { name: 'DIRECT_URL', url: process.env.DIRECT_URL }
  ];

  for (const { name, url } of urlsToTest) {
    if (!url) continue;
    console.log(`\n--- Testing ${name} with neon() ---`);
    try {
      const sql = neon(url);
      const res = await sql`SELECT 1 as connected, NOW() as current_time`;
      console.log(`${name} query success:`, res);

      const tables = await sql`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
      `;
      console.log(`${name} tables:`, tables.map(t => t.table_name));

      const users = await sql`SELECT id, email, name FROM users LIMIT 5`;
      console.log(`${name} users count:`, users.length, users);

      const invoices = await sql`SELECT id, invoicenumber, clientname, amount, status, userid FROM invoices LIMIT 5`;
      console.log(`${name} invoices count:`, invoices.length, invoices);

    } catch (err) {
      console.error(`${name} failed:`, err.message);
    }
  }
}

testNeon();
