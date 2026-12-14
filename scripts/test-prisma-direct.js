const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

async function testPrismaDirect() {
  console.log('Testing Prisma with DIRECT_URL...');
  console.log('DIRECT_URL:', process.env.DIRECT_URL ? process.env.DIRECT_URL.replace(/:[^:@]+@/, ':****@') : 'NONE');

  const prismaDirect = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DIRECT_URL
      }
    },
    log: ['error', 'warn']
  });

  try {
    const userCount = await prismaDirect.user.count();
    console.log('Prisma DIRECT_URL SUCCESS! User count:', userCount);

    const user = await prismaDirect.user.findFirst();
    console.log('First user:', user ? { id: user.id, email: user.email, name: user.name } : 'None');
  } catch (err) {
    console.error('Prisma DIRECT_URL FAILED:', err);
  } finally {
    await prismaDirect.$disconnect();
  }
}

testPrismaDirect();
