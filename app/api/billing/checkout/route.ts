import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {createSubscriptionCheckout,SubscriptionProvider} from '@/lib/subscription-billing';
import {billingOwner,billingFailure} from '@/lib/billing-http';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){try{const owner=await billingOwner(req);const provider=new SubscriptionProvider();const result=await createSubscriptionCheckout(prisma,owner.id,provider);return NextResponse.json({...result,billingCycles:provider.cycles},{headers:{'Cache-Control':'private, no-store'}});}catch(e){return billingFailure(e);}}
