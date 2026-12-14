const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });
const { AuthService } = require('../lib/auth.ts');
const { DatabaseService } = require('../lib/database.ts');
const testEmail = process.env.TEST_USER_EMAIL;

if (!testEmail) {
  throw new Error('Set TEST_USER_EMAIL to a development account before running this script.');
}

async function testAuthAndInvoices() {
  console.log('--- Testing AuthService & Database ---');
  
  // 1. Get user by email
  const user = await AuthService.authenticateUser(testEmail);
  console.log('Authenticated user:', user ? { id: user.id, email: user.email, name: user.name } : 'None');

  if (!user) {
    console.log('User not found by email, checking all users in DB...');
    const users = await DatabaseService.getSql()`SELECT id, email, name FROM users`;
    console.log('Users in DB:', users);
    return;
  }

  // 2. Generate token
  const token = AuthService.generateToken(user.id);
  console.log('Generated JWT token for user:', token.substring(0, 25) + '...');

  // 3. Verify token
  const decoded = AuthService.verifyToken(token);
  console.log('Verified token decoded userId:', decoded?.userId);

  // 4. Retrieve user by ID using AuthService
  const userById = await AuthService.getUserById(decoded.userId);
  console.log('User fetched by ID:', userById ? { id: userById.id, email: userById.email, name: userById.name } : 'FAILED');

  // 5. Fetch invoices for user
  const invoices = await DatabaseService.getInvoices(user.id);
  console.log(`\nInvoices fetched for ${user.email} (total: ${invoices.length}):`);
  invoices.forEach((inv: any) => {
    console.log(`- #${inv.invoiceNumber} | Client: ${inv.clientName} | Amount: $${inv.amount} | Status: ${inv.status} | Created: ${inv.createdAt}`);
  });
}

testAuthAndInvoices().catch(console.error);

export {};
