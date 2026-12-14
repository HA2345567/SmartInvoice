import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {verifySubscriptionWebhook,reconcileSubscription,BillingError} from '@/lib/subscription-billing';
import {billingFailure} from '@/lib/billing-http';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){try{const raw=await req.text();if(Buffer.byteLength(raw)>1024*1024)throw new BillingError('Payload too large',413);if(!verifySubscriptionWebhook(raw,req.headers.get('x-razorpay-signature')||''))throw new BillingError('Invalid signature',401);let event:any;try{event=JSON.parse(raw);}catch{throw new BillingError('Invalid JSON',400);}if(!String(event.event).startsWith('subscription.'))return NextResponse.json({received:true,ignored:true});const sub=event.payload?.subscription?.entity;if(typeof sub?.notes?.ownerId!=='string'||typeof sub?.id!=='string')throw new BillingError('Invalid subscription event',400);await reconcileSubscription(prisma,sub.notes.ownerId,undefined,sub.id);return NextResponse.json({received:true});}catch(e){return billingFailure(e);}}
