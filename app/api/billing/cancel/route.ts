import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {BillingError,SubscriptionProvider,reconcileSubscription} from '@/lib/subscription-billing';
import {billingOwner,billingFailure} from '@/lib/billing-http';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){try{const owner=await billingOwner(req);const row=await prisma.workspaceRecord.findUnique({where:{userId_kind_id:{userId:owner.id,kind:'billing',id:'current'}}});const data=row?.data as any;if(data?.provider==='polar')throw new BillingError('Manage or cancel your subscription through the Polar customer portal in Billing.',409);const id=data?.providerId;if(!id)throw new BillingError('Subscription not found',404);await new SubscriptionProvider().cancel(id,owner.id);const current=await reconcileSubscription(prisma,owner.id);return NextResponse.json({cancellationRequested:true,status:current.status,cancelAtCycleEnd:current.status==='active'},{headers:{'Cache-Control':'private, no-store'}});}catch(e){return billingFailure(e);}}
