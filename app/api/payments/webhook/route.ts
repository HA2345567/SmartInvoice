import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {currencyCode,verifyPaymentSignature} from '@/lib/payment-service';
import {toMinorUnits} from '@/lib/money';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
 const secret=process.env.RAZORPAY_WEBHOOK_SECRET;if(!secret)return NextResponse.json({error:'Webhook is not configured'},{status:503});
 const raw=await req.text();if(Buffer.byteLength(raw)>1024*1024)return NextResponse.json({error:'Payload too large'},{status:413});
 if(!verifyPaymentSignature(raw,req.headers.get('x-razorpay-signature')||'',secret))return NextResponse.json({error:'Invalid signature'},{status:401});
 try{
  const event=JSON.parse(raw);if(event.event!=='payment_link.paid')return NextResponse.json({received:true,ignored:true});
  const link=event.payload?.payment_link?.entity;
  if(!link||typeof link.reference_id!=='string'||link.status!=='paid')return NextResponse.json({error:'Invalid payment event'},{status:400});
  const invoice=await prisma.invoice.findUnique({where:{id:link.reference_id}});
  if(!invoice)return NextResponse.json({error:'Invoice not found'},{status:404});
  const metadata=(invoice.metadata as any)||{};
  const amount=toMinorUnits(Number(invoice.amount),currencyCode(invoice.clientCurrency||'USD'));
  if(metadata.providerPaymentLinkId!==link.id||invoice.paymentLink!==link.short_url||link.currency!==currencyCode(invoice.clientCurrency||'USD')||link.amount!==amount||link.amount_paid!==amount)return NextResponse.json({error:'Payment does not match invoice'},{status:409});
  // Compare the exact financial snapshot that was validated above. A concurrent
  // edit must not settle a different amount or replace another provider link.
  const changed=await prisma.invoice.updateMany({where:{id:invoice.id,status:{in:['sent','overdue']},updatedAt:invoice.updatedAt,amount:invoice.amount,clientCurrency:invoice.clientCurrency,paymentLink:invoice.paymentLink},data:{status:'paid',paidDate:new Date().toISOString().slice(0,10),paymentMethod:'razorpay',updatedAt:new Date().toISOString()}});
  if(!changed.count){
   const current=await prisma.invoice.findUnique({where:{id:invoice.id}});
   const matchingReceipt=current?.status==='paid'&&current.paymentMethod==='razorpay'&&Number(current.amount)===Number(invoice.amount)&&current.clientCurrency===invoice.clientCurrency&&current.paymentLink===link.short_url&&(current.metadata as any)?.providerPaymentLinkId===link.id;
   if(!matchingReceipt)return NextResponse.json({error:'Invoice changed or cannot accept this payment. Reconciliation is required.'},{status:409});
  }
  return NextResponse.json({received:true});
 }catch(e){if(e instanceof SyntaxError)return NextResponse.json({error:'Invalid JSON'},{status:400});console.error('Payment reconciliation failed');return NextResponse.json({error:'Unable to reconcile payment'},{status:500});}
}
