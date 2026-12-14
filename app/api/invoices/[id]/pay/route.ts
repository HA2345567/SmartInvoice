import {withWorkspaceAccess} from '@/lib/workspace-access';
import {NextRequest,NextResponse} from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import {prisma} from '@/lib/prisma';
import {PaymentService,PaymentConfigurationError} from '@/lib/payment-service';
export const dynamic='force-dynamic';
async function POSTHandler(req:NextRequest,{params}:{params:{id:string}}){
 const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 try{
  const paymentLink=await prisma.$transaction(async tx=>{
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`payment:${params.id}`}))`;
   const invoice=await tx.invoice.findFirst({where:{id:params.id,userId:user.id}});
   if(!invoice)throw new Error('NOT_FOUND');
   if(!['sent','overdue'].includes(invoice.status||''))throw new Error('INVALID_STATE');
   if(invoice.paymentLink)return invoice.paymentLink;
   const link=await new PaymentService().createPaymentLinkForInvoice(invoice);
   if(!link.short_url?.startsWith('https://')||link.reference_id!==invoice.id)throw new Error('Invalid payment provider response');
   await tx.invoice.update({where:{id:invoice.id},data:{paymentLink:link.short_url,metadata:{...((invoice.metadata as any)||{}),providerPaymentLinkId:link.id},updatedAt:new Date().toISOString()}});
   return link.short_url;
  },{maxWait:5000,timeout:20000});
  return NextResponse.json({paymentLink});
 }catch(e){const message=e instanceof Error?e.message:'';const status=e instanceof PaymentConfigurationError?503:message==='NOT_FOUND'?404:message==='INVALID_STATE'?409:502;return NextResponse.json({error:status===503?'Payments are not configured':status===404?'Invoice not found':status===409?'Only sent or overdue invoices can receive payment links':'Unable to create payment link. Please retry or contact support.'},{status});}
}

export const POST=withWorkspaceAccess(POSTHandler);
