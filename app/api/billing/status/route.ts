import {NextRequest,NextResponse} from 'next/server';
import {readOwnerEntitlement,reconcileSubscription} from '@/lib/subscription-billing';
import {billingOwner,billingFailure} from '@/lib/billing-http';
import {prisma} from '@/lib/prisma';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){try{const owner=await billingOwner(req);return NextResponse.json(await readOwnerEntitlement(owner.id,prisma),{headers:{'Cache-Control':'private, no-store'}});}catch(e){return billingFailure(e);}}
export async function POST(req:NextRequest){try{const owner=await billingOwner(req);await reconcileSubscription(prisma,owner.id);return NextResponse.json(await readOwnerEntitlement(owner.id,prisma),{headers:{'Cache-Control':'private, no-store'}});}catch(e){return billingFailure(e);}}
