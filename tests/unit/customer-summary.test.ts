import {it,expect} from 'bun:test';
import {DatabaseService} from '../../lib/database';
import {prisma} from '../../lib/prisma';
it('customer paid totals exclude drafts and other currencies while invoice counts retain all records',async()=>{
 const original={clients:prisma.client.findMany,invoices:prisma.invoice.groupBy};let query:any;
 (prisma.client.findMany as any)=async()=>[{id:'customer',userId:'owner',name:'Customer',email:'customer@example.invalid',currency:'USD'}];
 (prisma.invoice.groupBy as any)=async(args:any)=>{query=args;return [
  {clientId:'customer',clientCurrency:'USD',status:'draft',_count:{_all:1},_sum:{amount:70}},
  {clientId:'customer',clientCurrency:'USD',status:'paid',_count:{_all:2},_sum:{amount:50}},
  {clientId:'customer',clientCurrency:'EUR',status:'paid',_count:{_all:1},_sum:{amount:999}},
 ];};
 try{const [customer]=await DatabaseService.getClients('owner');expect(query.where.userId).toBe('owner');expect(query.by).toEqual(['clientId','clientCurrency','status']);expect(customer.totalInvoices).toBe(4);expect(customer.totalAmount).toBe(120);expect(customer.totalPaid).toBe(50);}
 finally{prisma.client.findMany=original.clients;prisma.invoice.groupBy=original.invoices;}
});
