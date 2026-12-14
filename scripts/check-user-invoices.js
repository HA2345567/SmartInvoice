const { neon } = require('@neondatabase/serverless');
const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

async function checkInvoicesByUser() {
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`
    SELECT id, invoicenumber, clientname, clientemail, amount, status, userid, createdat 
    FROM invoices 
    ORDER BY createdat DESC 
    LIMIT 20
  `;
  console.log('Total invoices in DB:', rows.length);
  rows.forEach(r => {
    console.log(`Invoice: ${r.invoicenumber} | Client: ${r.clientname} | Status: ${r.status} | UserID: ${r.userid} | Date: ${r.createdat}`);
  });

  const demoInvoices = await sql`SELECT count(*) FROM invoices WHERE userid = '00000000-0000-0000-0000-000000000000'`;
  console.log('Invoices under DEMO user:', demoInvoices[0].count);
}

checkInvoicesByUser();
