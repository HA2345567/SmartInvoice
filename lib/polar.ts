import {createPolar, type Environment, type Polar, type webhooks} from '@polar-sh/sdk/2027-01';
import {PaymentConfigurationError} from './payment-service';
import {BillingError,subscriptionEntitled} from './subscription-billing';
export type PolarPlanId='solo'|'team';
export interface PolarPlanConfig{id:PolarPlanId;name:string;amount:number;currency:'USD';period:'monthly';interval:1;productId:string}
export function getPolarPlans():Record<PolarPlanId,PolarPlanConfig>{return {
 solo:{id:'solo',name:'SmartInvoice Solo',amount:700,currency:'USD',period:'monthly',interval:1,productId:process.env.POLAR_SOLO_PRODUCT_ID||'55d3e3d8-ee59-48aa-8cab-827ade2e5316'},
 team:{id:'team',name:'SmartInvoice Team',amount:1500,currency:'USD',period:'monthly',interval:1,productId:process.env.POLAR_TEAM_PRODUCT_ID||'658e42c1-9c82-42d0-80f5-68b42e747485'},
};}
export function resolvePlanByProductId(id?:string|null){return Object.values(getPolarPlans()).find(plan=>plan.productId===id)||null;}
export function assertPolarPlanId(value:unknown):PolarPlanId{if(value==='solo'||value==='team')return value;throw new BillingError('Choose Solo or Team.',400);}
export function getPolarWebhookSecret(){const secret=process.env.POLAR_WEBHOOK_SECRET?.trim();if(!secret)throw new PaymentConfigurationError('Polar webhook is not configured');return secret;}
export function getPolarEnvironment():Environment{return process.env.POLAR_ENVIRONMENT==='sandbox'?'sandbox':'production';}
let cached:{token:string;environment:Environment;client:Polar}|undefined;
export function getPolarClient():Polar{const token=process.env.POLAR_ACCESS_TOKEN?.trim();if(!token)throw new PaymentConfigurationError('Polar billing is not configured');const environment=getPolarEnvironment();if(!cached||cached.token!==token||cached.environment!==environment)cached={token,environment,client:createPolar({accessToken:token,environment,timeout:8})};return cached.client;}
export function getAppBaseUrl(fallback?:string){const url=new URL(process.env.NEXT_PUBLIC_APP_URL||fallback||'https://smartinvoice.dev');if(url.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(url.hostname))throw new PaymentConfigurationError('A secure application URL is required');return url.origin;}
export function trustedPolarUrl(value:string){const url=new URL(value),host=getPolarEnvironment()==='sandbox'?'sandbox.polar.sh':'polar.sh';if(url.protocol!=='https:'||url.hostname!==host||url.username||url.password)throw new BillingError('Polar returned an invalid redirect URL.',502);return url.href;}
const key=(userId:string,id='current')=>({userId_kind_id:{userId,kind:'billing',id}});
async function lock(tx:any,id:string){await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`billing:${id}`}))`;}
const seconds=(value:unknown)=>{const ms=typeof value==='string'?Date.parse(value):value instanceof Date?value.getTime():NaN;return Number.isFinite(ms)?Math.floor(ms/1000):null;};
export function normalizePolarStatus(status?:string|null){return status==='trialing'?'active':status||'none';}
export function mapPolarSubscriptionToBilling(sub:any,existing?:any){const plan=resolvePlanByProductId(sub.product_id);return {provider:'polar',providerId:sub.id,polarCustomerId:sub.customer_id||existing?.polarCustomerId||null,polarProductId:sub.product_id||null,planId:plan?.id||null,planName:plan?.name||null,status:normalizePolarStatus(sub.status),currentEnd:seconds(sub.current_period_end)||seconds(sub.ends_at),cancelAtCycleEnd:Boolean(sub.cancel_at_period_end),planVerified:Boolean(plan),price:plan?{amount:plan.amount,currency:plan.currency,period:plan.period,interval:plan.interval}:null,updatedAt:new Date().toISOString()};}

/** Stable server-linked customer IDs bind billing to accounts. Email addresses never confer ownership. */
export async function resolveOwnerIdFromPolar(db:any,candidate:{externalCustomerId?:string|null;metadataOwnerId?:unknown;polarCustomerId?:string|null;customerEmail?:string|null}){
 const external=candidate.externalCustomerId?.trim(),metadata=typeof candidate.metadataOwnerId==='string'?candidate.metadataOwnerId.trim():'';
 if(external&&metadata&&external!==metadata)return null;
 const direct=external||metadata;if(direct){const user=await db.user.findUnique({where:{id:direct},select:{id:true}});return user?.id||null;}
 if(candidate.polarCustomerId){const row=await db.workspaceRecord.findFirst({where:{kind:'billing',id:'current',data:{path:['polarCustomerId'],equals:candidate.polarCustomerId}},select:{userId:true}});return row?.userId||null;}
 return null;
}
/** Re-read current provider state under the same owner lock, including for stale event deliveries. */
export async function reconcilePolarBilling(db:any,ownerId:string,client:any=getPolarClient(),options:{webhookId?:string;type?:string;customerId?:string;allowMissing?:boolean}={}){
 return db.$transaction(async(tx:any)=>{
  await lock(tx,ownerId);const eventId=options.webhookId?`polar-event:${options.webhookId}`:undefined;
  if(eventId&&await tx.workspaceRecord.findUnique({where:key(ownerId,eventId)}))return {handled:true,duplicate:true,ownerId};
  const row=await tx.workspaceRecord.findUnique({where:key(ownerId)}),existing=row?.data;let state:any;
  try{state=await client.customers.getStateExternal(ownerId);}catch(error){if((error as any)?.statusCode!==404||!options.allowMissing)throw error;}
  if(state&&state.external_id!==ownerId)throw new BillingError('Polar customer does not match this workspace.',409);
  if(state&&options.customerId&&state.id!==options.customerId)throw new BillingError('Polar customer changed. Reconcile billing before retrying.',409);
  const active=(state?.active_subscriptions||[]).filter((sub:any)=>{const plan=resolvePlanByProductId(sub.product_id);return plan&&['active','trialing'].includes(sub.status)&&sub.amount===plan.amount&&String(sub.currency).toUpperCase()==='USD'&&sub.recurring_interval==='month'&&Number(sub.recurring_interval_count??1)===1&&(seconds(sub.current_period_end)||0)>Date.now()/1000;}).sort((a:any,b:any)=>(resolvePlanByProductId(b.product_id)?.amount||0)-(resolvePlanByProductId(a.product_id)?.amount||0));
  let snapshot:any;if(active[0])snapshot=mapPolarSubscriptionToBilling({...active[0],customer_id:state.id});
  else if(existing?.provider==='polar')snapshot={...existing,status:'revoked',planVerified:false,currentEnd:null,cancelAtCycleEnd:false,updatedAt:new Date().toISOString()};
  else snapshot=existing||{provider:'polar',status:'none',planVerified:false,currentEnd:null,polarCustomerId:state?.id||null};
  if(row)await tx.workspaceRecord.update({where:key(ownerId),data:{data:snapshot,version:{increment:1}}});else await tx.workspaceRecord.create({data:{userId:ownerId,kind:'billing',id:'current',data:snapshot}});
  if(eventId)await tx.workspaceRecord.create({data:{userId:ownerId,kind:'billing',id:eventId,data:{type:options.type||'reconcile',processedAt:new Date().toISOString()}}});
  return {handled:true,ownerId,status:snapshot.status,snapshot};
 },{timeout:15000,maxWait:5000});
}
export interface PolarWebhookResult {handled:boolean;duplicate?:boolean;ownerId?:string|null;status?:string;snapshot?:any}
export async function processPolarWebhookEvent(db:any,webhookId:string,event:webhooks.WebhookPayload,client?:any):Promise<PolarWebhookResult>{
 if(!webhookId||webhookId.length>200)throw new BillingError('Invalid webhook identifier.',400);
 if(!event.type.startsWith('subscription.')&&!['order.paid','order.refunded','customer.deleted','customer.state_changed'].includes(event.type))return {handled:false};
 const data=event.data as any,customer=event.type.startsWith('customer.')?data:data.customer;
 const ownerId=await resolveOwnerIdFromPolar(db,{externalCustomerId:customer?.external_id,metadataOwnerId:data.metadata?.ownerId,polarCustomerId:customer?.id||data.customer_id});
 if(!ownerId)return {handled:false,ownerId:null};
 return reconcilePolarBilling(db,ownerId,client,{webhookId,type:event.type,customerId:customer?.id||data.customer_id,allowMissing:event.type==='customer.deleted'});
}
export async function createPolarCheckout(db:any,owner:{id:string;email?:string;name?:string},planId:PolarPlanId,baseUrl:string,client:any=getPolarClient()){
 const plan=getPolarPlans()[planId],product=await client.products.get(plan.productId),prices=(product.prices||[]).filter((price:any)=>!price.is_archived);
 if(product.is_archived||product.recurring_interval!=='month'||product.recurring_interval_count!==1||!prices.some((price:any)=>price.amount_type==='fixed'&&price.price_amount===plan.amount&&String(price.price_currency).toUpperCase()==='USD'))throw new BillingError('The configured product does not match the advertised monthly plan.',503);
 // Recover paid access even if the original webhook was delayed or missed.
 await reconcilePolarBilling(db,owner.id,client,{allowMissing:true});
 const checkoutId=`polar-checkout:${planId}`;
 const previous=await db.$transaction(async(tx:any)=>{
  await lock(tx,owner.id);const billing=await tx.workspaceRecord.findUnique({where:key(owner.id)});
  if(subscriptionEntitled(billing?.data))throw new BillingError('A subscription is already active. Manage it in the customer portal.',409);
  if(planId==='solo'&&await tx.workspaceMember.count({where:{workspace:{ownerId:owner.id},userId:{not:owner.id}}})>0)throw new BillingError('Remove other workspace members before choosing Solo, or choose Team.',409);
  for(const other of ['solo','team']){const row=await tx.workspaceRecord.findUnique({where:key(owner.id,`polar-checkout:${other}`)});if(!row)continue;const data=row.data;
   if(data.state==='ready'&&Date.parse(data.expiresAt)>Date.now()){if(other===planId)return data;throw new BillingError('Another plan checkout is open. Finish it or wait for it to expire before switching plans.',409);}
   if(data.state==='creating'||data.state==='unconfirmed')throw new BillingError('Checkout is awaiting provider reconciliation. Contact support before retrying.',409);
  }
  await tx.workspaceRecord.upsert({where:key(owner.id,checkoutId),create:{userId:owner.id,kind:'billing',id:checkoutId,data:{state:'creating',planId}},update:{data:{state:'creating',planId},version:{increment:1}}});return null;
 });
 if(previous)return {checkoutId:previous.checkoutId,checkoutUrl:trustedPolarUrl(previous.checkoutUrl),planId};
 try{
  const checkout=await client.checkouts.create({products:[plan.productId],external_customer_id:owner.id,customer_email:owner.email,customer_name:owner.name,currency:'usd',success_url:`${baseUrl}/dashboard/upgrade?checkout_id={CHECKOUT_ID}`,return_url:`${baseUrl}/dashboard/upgrade`,allow_trial:false,allow_discount_codes:false,metadata:{ownerId:owner.id,planId}});
  const checkoutUrl=trustedPolarUrl(checkout.url);
  if(!Number.isFinite(Date.parse(checkout.expires_at))||Date.parse(checkout.expires_at)<=Date.now())throw new BillingError('Polar returned an invalid checkout expiry.',502);
  await db.workspaceRecord.update({where:key(owner.id,checkoutId),data:{data:{state:'ready',planId,checkoutId:checkout.id,checkoutUrl,expiresAt:checkout.expires_at},version:{increment:1}}});return {checkoutId:checkout.id,checkoutUrl,planId};
 }catch(error){const status=Number((error as any)?.statusCode),definite=status>=400&&status<500&&status!==408;await db.workspaceRecord.update({where:key(owner.id,checkoutId),data:{data:{state:definite?'rejected':'unconfirmed',planId},version:{increment:1}}}).catch(()=>{});throw error;}
}
