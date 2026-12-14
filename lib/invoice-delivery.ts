import type { PrismaClient } from '@prisma/client';

type Invoice = Awaited<ReturnType<PrismaClient['invoice']['findFirstOrThrow']>>;

/** Serialize sends with invoice edits and payments; retries reuse confirmed delivery. */
export async function deliverOwnedInvoice(db: Pick<PrismaClient, '$transaction'>, userId: string, id: string, deliver: (invoice: Invoice) => Promise<boolean>) {
  return db.$transaction(async tx => {
    await tx.$executeRaw`SELECT id FROM invoices WHERE id = ${id} AND userid = ${userId} FOR UPDATE`;
    const invoice = await tx.invoice.findFirst({where:{id,userId}});
    if (!invoice) return {status:404,message:'Invoice not found'};
    if (['paid','void'].includes(invoice.status || '')) return {status:409,message:'Settled or void invoices cannot be sent as unpaid invoices.'};
    if (invoice.emailSent) return {status:200,message:'This invoice has already been sent.',alreadySent:true};
    if (!invoice.clientEmail || !invoice.invoiceNumber) return {status:400,message:'Client email and invoice number are required.'};
    if (!await deliver(invoice)) return {status:502,message:'Email delivery failed. Your invoice is saved; retry after checking email configuration.'};
    const today = new Date().toISOString().slice(0,10);
    await tx.invoice.update({where:{id},data:{emailSent:true,status:invoice.dueDate && invoice.dueDate<today?'overdue':'sent',updatedAt:new Date().toISOString()}});
    return {status:200,message:'Invoice sent successfully.',alreadySent:false};
  }, {maxWait:5000,timeout:60000});
}
