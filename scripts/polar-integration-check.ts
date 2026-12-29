import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHmac} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';
import {createPolarCheckout,getPolarPlans,processPolarWebhookEvent} from '../lib/polar';
import {readWorkspaceEntitlement} from '../lib/workspace-entitlement';
import {createWorkspaceBoundary} from '../lib/workspace-access';
import {POST as webhook} from '../app/api/webhooks/polar/route';
const id=randomUUID(),checks:string[]=[];let calls=0,stateCalls=0,active=false;
const check=(name:string,value:unknown,expected:unknown)=>{assert.deepEqual(value,expected,name);checks.push(name);};
async function run(){
 const originalSecret=process.env.POLAR_WEBHOOK_SECRET;
 try{
  const now=Date.now(),plan=getPolarPlans().team;
  await prisma.user.create({data:{id,email:`polar-${id}@example.invalid`,name:'Disposable Polar integration test',password:'not-a-login',createdAt:new Date(now-8*86400000).toISOString()}});
  const client={products:{get:async()=>({id:plan.productId,recurring_interval:'month',recurring_interval_count:1,prices:[{amount_type:'fixed',price_amount:1500,price_currency:'usd'}]})},checkouts:{create:async(body:any)=>{calls++;assert.equal(body.external_customer_id,id);return {id:'checkout-test',url:'https://polar.sh/checkout/integration-test',expires_at:new Date(now+3600000).toISOString()};}},customers:{getStateExternal:async(owner:string)=>{stateCalls++;assert.equal(owner,id);return {id:'polar-customer',external_id:id,active_subscriptions:active?[{id:'polar-subscription',status:'active',product_id:plan.productId,amount:1500,currency:'usd',recurring_interval:'month',current_period_end:new Date(now+30*86400000).toISOString(),cancel_at_period_end:false}]:[]};}}};
  const owner={id,email:`polar-${id}@example.invalid`,name:'Disposable test'};
  await Promise.allSettled(Array.from({length:3},()=>createPolarCheckout(prisma,owner,'team','https://smartinvoice.dev',client)));
  check('Concurrent checkout creation issues exactly one provider request',calls,1);
  check('Repeated checkout reuses the saved session',(await createPolarCheckout(prisma,owner,'team','https://smartinvoice.dev',client)).checkoutId,'checkout-test');
  const event={type:'subscription.active',data:{id:'polar-subscription',customer_id:'polar-customer',customer:{id:'polar-customer',external_id:id},metadata:{ownerId:id}}} as any;
  active=true;
  await processPolarWebhookEvent(prisma,'integration-active',event,client);
  check('Webhook snapshot grants paid Team access',(await readWorkspaceEntitlement(id,prisma)).planId,'team');
  check('Team snapshot exposes three seats',(await readWorkspaceEntitlement(id,prisma)).seatLimit,3);
  const callsBefore=stateCalls;const duplicate=await processPolarWebhookEvent(prisma,'integration-active',event,client);
  check('Duplicate webhook delivery is deduplicated',duplicate.duplicate,true);check('Duplicate does not query the provider again',stateCalls,callsBefore);
  active=false;await processPolarWebhookEvent(prisma,'integration-delayed-active',event,client);
  check('A delayed active event cannot restore provider-revoked access',(await readWorkspaceEntitlement(id,prisma)).status,'expired');
  const identity={id,actorId:id,workspaceRole:'owner'} as any;
  const wrap=createWorkspaceBoundary(async()=>identity,{enabled:()=>true,entitlement:userId=>readWorkspaceEntitlement(userId,prisma)});
  const route=wrap(async()=>NextResponse.json({ok:true}));
  check('Expired workspace writes are denied',(await route(new NextRequest('https://smartinvoice.dev/api/products',{method:'POST'}))).status,402);
  check('Expired workspace data remains readable for export',(await route(new NextRequest('https://smartinvoice.dev/api/products'))).status,200);
  const secret=randomBytes(24).toString('base64');process.env.POLAR_WEBHOOK_SECRET='whsec_'+secret;
  const raw=JSON.stringify({type:'checkout.created',timestamp:new Date().toISOString(),data:{id:'ignored-verification'}}),time=Math.floor(now/1000).toString(),messageId='integration-signature';
  const signature=createHmac('sha256',Buffer.from(secret,'base64')).update(`${messageId}.${time}.${raw}`).digest('base64');
  const request=(signatureValue:string)=>new NextRequest('https://smartinvoice.dev/api/webhooks/polar',{method:'POST',body:raw,headers:{'webhook-id':messageId,'webhook-timestamp':time,'webhook-signature':signatureValue}});
  check('Valid signed unhandled events are acknowledged',(await webhook(request('v1,'+signature))).status,202);
  check('Invalid signatures are rejected before data processing',(await webhook(request('v1,invalid'))).status,403);
  const result={passed:true,checks,realDatabase:true,provider:'simulated',externalCheckout:false,realPayment:false,outboundEmails:false};mkdirSync('artifacts/polar',{recursive:true});writeFileSync('artifacts/polar/integration.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{if(originalSecret===undefined)delete process.env.POLAR_WEBHOOK_SECRET;else process.env.POLAR_WEBHOOK_SECRET=originalSecret;await prisma.user.deleteMany({where:{id}});await prisma.$disconnect();}
}
run().catch(error=>{console.error('Polar integration verification failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;});
