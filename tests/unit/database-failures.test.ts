import {it,expect} from 'bun:test';
import {randomUUID} from 'node:crypto';
import {prisma} from '../../lib/prisma';
import {DatabaseService} from '../../lib/database';

it('does not represent a database outage as an empty invoice list or missing invoice',async()=>{
 const originalList=prisma.invoice.findMany,originalOne=prisma.invoice.findFirst;
 const failure=async()=>{throw new Error('simulated database unavailable');};
 try {
  prisma.invoice.findMany=failure as any;prisma.invoice.findFirst=failure as any;
  await expect(DatabaseService.getInvoices(randomUUID())).rejects.toThrow('simulated database unavailable');
  await expect(DatabaseService.getInvoiceById(randomUUID(),randomUUID())).rejects.toThrow('simulated database unavailable');
  await expect(DatabaseService.getAnalytics(randomUUID())).rejects.toThrow('simulated database unavailable');
 } finally {prisma.invoice.findMany=originalList;prisma.invoice.findFirst=originalOne;}
});
