import {test,expect} from 'bun:test';
import {DatabaseService} from '../../lib/database';
import {prisma} from '../../lib/prisma';

test('ordinary media saves use one atomic update with owner, status and stale-edit guards',async()=>{
 const original={get:DatabaseService.getInvoiceById,update:prisma.invoice.update,transaction:prisma.$transaction};
 const existing:any={id:'invoice',userId:'owner',invoiceNumber:'INV-1',invoiceType:'sales',status:'draft',updatedAt:'2026-12-22T00:00:00.000Z',createdAt:'2026-12-21T00:00:00.000Z',date:'2026-12-21',dueDate:'2027-01-20',clientName:'Client',clientEmail:'client@example.test',clientCurrency:'USD',amount:10,subtotal:10,items:[],metadata:{}};
 let query:any,calls=0;const media='data:video/mp4;base64,'+'A'.repeat(2_600_000);
 try{
  DatabaseService.getInvoiceById=(async(owner:string)=>owner==='owner'?existing:null) as any;
  prisma.$transaction=(async()=>{throw Error('Unexpected interactive transaction');}) as any;
  prisma.invoice.update=(async(q:any)=>{query=q;calls++;return {...existing,...q.data};}) as any;
  await DatabaseService.updateInvoice('owner','invoice',{invoiceNumber:'INV-1',pageBackgroundVideo:media});
  expect(calls).toBe(1);expect(query.where).toEqual({id:'invoice',userId:'owner',status:'draft',updatedAt:existing.updatedAt});expect(query.data.metadata.pageBackgroundVideo.length).toBe(media.length);
  expect(await DatabaseService.updateInvoice('other','invoice',{notes:'foreign edit'})).toBeNull();expect(calls).toBe(1);
  prisma.invoice.update=(async()=>{throw Object.assign(Error('Stale edit'),{code:'P2025'});}) as any;
  await expect(DatabaseService.updateInvoice('owner','invoice',{notes:'stale edit'})).rejects.toThrow('Stale edit');
  existing.status='paid';expect(await DatabaseService.updateInvoice('owner','invoice',{metadata:{paperColor:'#ffffff'}})).toBeNull();
 }finally{DatabaseService.getInvoiceById=original.get;prisma.invoice.update=original.update;prisma.$transaction=original.transaction;}
});

test('number changes still require the numbering transaction before persisting',async()=>{
 const original={get:DatabaseService.getInvoiceById,transaction:prisma.$transaction};let called=false,options:any;
 try{
  DatabaseService.getInvoiceById=(async()=>({id:'invoice',invoiceNumber:'INV-1',status:'draft',metadata:{}})) as any;
  prisma.$transaction=(async(_fn:any,opts:any)=>{called=true;options=opts;throw Error('Numbering transaction required');}) as any;
  await expect(DatabaseService.updateInvoice('owner','invoice',{invoiceNumber:'INV-2'})).rejects.toThrow('Numbering transaction required');expect(called).toBe(true);expect(options).toBeUndefined();
  await expect(DatabaseService.updateInvoice('owner','invoice',{invoiceNumber:'INV-3',pageBackgroundVideo:'data:video/mp4;base64,'+'A'.repeat(600_000)})).rejects.toThrow('Numbering transaction required');expect(options.timeout).toBe(60_000);
 }finally{DatabaseService.getInvoiceById=original.get;prisma.$transaction=original.transaction;}
});

test('new numbered invoices retain their transaction and allow bounded time for media',async()=>{
 const service=DatabaseService as any,original={client:service.getOrCreateClientId,transaction:prisma.$transaction};let options:any;
 try{
  service.getOrCreateClientId=async()=> 'client';
  prisma.$transaction=(async(_fn:any,opts:any)=>{options=opts;throw Error('Creation transaction required');}) as any;
  await expect(DatabaseService.createInvoice('owner',{clientName:'Client',clientEmail:'client@example.test',pageBackgroundVideo:'data:video/mp4;base64,'+'A'.repeat(600_000)})).rejects.toThrow('Creation transaction required');expect(options.timeout).toBe(60_000);
  await expect(DatabaseService.createInvoice('owner',{clientName:'Client',clientEmail:'client@example.test'})).rejects.toThrow('Creation transaction required');expect(options).toBeUndefined();
 }finally{service.getOrCreateClientId=original.client;prisma.$transaction=original.transaction;}
});
