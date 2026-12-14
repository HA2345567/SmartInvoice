import type {PrismaClient} from '@prisma/client';
export async function deleteOwnedInvoice(db:Pick<PrismaClient,'$transaction'>,userId:string,id:string){
 return db.$transaction(async tx=>{
  const invoice=await tx.invoice.findFirst({where:{id,userId}});if(!invoice)return false;
  if(['paid','void'].includes(invoice.status||''))throw new Error('INVOICE_LOCKED');
  const removed=await tx.invoice.deleteMany({where:{id,userId,status:invoice.status,updatedAt:invoice.updatedAt}});
  if(!removed.count)throw new Error('INVOICE_CHANGED');
  const ids=(invoice.metadata as any)?.timeEntryIds;
  if(invoice.status==='draft'&&Array.isArray(ids)&&ids.length<=100&&ids.every(id=>typeof id==='string'))await tx.timeEntry.updateMany({where:{userId,id:{in:ids}},data:{invoiced:false}});
  return true;
 });
}
