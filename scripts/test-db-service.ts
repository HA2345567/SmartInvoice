const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });
const { DatabaseService } = require('../lib/database.ts');
const testEmail = process.env.TEST_USER_EMAIL;

if (!testEmail) {
  throw new Error('Set TEST_USER_EMAIL to a development account before running this script.');
}

async function testDatabaseServiceUser() {
  console.log('Testing DatabaseService user operations...');
  const user = await DatabaseService.getUserByEmail(testEmail);
  console.log('Found user by email:', user ? { id: user.id, email: user.email, name: user.name } : 'None');

  if (user) {
    const userById = await DatabaseService.getUserById(user.id);
    console.log('Found user by ID:', userById ? { id: userById.id, email: userById.email, name: userById.name } : 'None');

    const invoices = await DatabaseService.getInvoices(user.id);
    console.log(`Found ${invoices.length} invoices for user:`);
    invoices.forEach((inv: any) => {
      console.log(`- #${inv.invoiceNumber} | Client: ${inv.clientName} | Amount: $${inv.amount} | Status: ${inv.status}`);
    });
  }
}

testDatabaseServiceUser().catch(console.error);

export {};
