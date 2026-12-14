const { PrismaClient } = require('@prisma/client');

async function testConnection() {
  console.log('Testing Prisma connection to Neon DB...');
  console.log('DATABASE_URL:', process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@') : 'NOT SET');
  
  const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error']
  });

  try {
    const userCount = await prisma.user.count();
    console.log('Successfully connected! User count:', userCount);

    const invoiceCount = await prisma.invoice.count();
    console.log('Invoice count:', invoiceCount);

    const users = await prisma.user.findMany({ select: { id: true, email: true, name: true } });
    console.log('Users in DB:', users);

    const recentInvoices = await prisma.invoice.findMany({
      take: 5,
      orderBy: { id: 'desc' },
      select: { id: true, invoiceNumber: true, clientName: true, amount: true, status: true, userId: true, createdAt: true }
    });
    console.log('Recent invoices in DB:', recentInvoices);

  } catch (error) {
    console.error('Error connecting to database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
