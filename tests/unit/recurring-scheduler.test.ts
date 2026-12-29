import {it,expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {prisma} from '../../lib/prisma';
import {GET} from '../../app/api/cron/recurring/route';

it('recurring generation uses locked current data and skips a renewal disabled since the scan',async()=>{
 const originalFind=prisma.invoice.findMany,originalTransaction=prisma.$transaction;
 const env={CRON_SECRET:process.env.CRON_SECRET,EMAIL_USER:process.env.EMAIL_USER,EMAIL_PASS:process.env.EMAIL_PASS};
 process.env.CRON_SECRET='test-only-cron';delete process.env.EMAIL_USER;delete process.env.EMAIL_PASS;
 const scanned:any={id:'recurring',userId:'test',status:'sent',invoiceType:'recurring',clientName:'Old client',clientEmail:'test@example.invalid',amount:100,user:{invoicePrefix:'INV'},metadata:{autoRenewal:true,nextBillingDate:'2020-01-01',billingCycle:'monthly',businessName:'Old business'}};
 let current:any={...scanned,amount:200,clientName:'Current client',metadata:{...scanned.metadata,billingCycle:'yearly',businessName:'Current business',providerPaymentLinkId:'plink_parent',timeEntryIds:['parent-session'],timeBillingKey:'parent-key'}};
 let created:any,updated:any,locked=false;
 const tx:any={user:{findUnique:async()=>({invoicePrefix:'INV'})},workspaceRecord:{findUnique:async()=>null,upsert:async()=>({})},$executeRaw:async()=>{locked=true;},invoice:{findMany:async()=>[],findFirst:async()=>null,findUnique:async()=>{expect(locked).toBe(true);return current;},create:async({data}:any)=>{created=data;return data;},update:async({data}:any)=>{updated=data;return data;}}};
 (prisma.invoice as any).findMany=async()=>[scanned];(prisma as any).$transaction=async(fn:any)=>fn(tx);
 const run=()=>GET(new NextRequest('http://localhost/api/cron/recurring',{headers:{Authorization:'Bearer test-only-cron'}}));
 try{
  let result=await (await run()).json();expect(result.generated).toBe(1);expect(created.amount).toBe(200);expect(created.clientName).toBe('Current client');expect(created.status).toBe('draft');expect(created.metadata.businessName).toBe('Current business');expect(updated.metadata.nextBillingDate).toBe('2021-01-01');
  expect(created.metadata.providerPaymentLinkId).toBeUndefined();expect(created.metadata.timeEntryIds).toBeUndefined();expect(created.metadata.timeBillingKey).toBeUndefined();expect(updated.metadata.timeEntryIds).toEqual(['parent-session']);
  created=undefined;current={...current,metadata:{...current.metadata,autoRenewal:false}};result=await (await run()).json();expect(result.generated).toBe(0);expect(created).toBeUndefined();
  scanned.metadata.nextBillingDate='2026-02-30';
  current={...current,metadata:{...current.metadata,autoRenewal:true,nextBillingDate:'2026-02-30'}};
  const invalidResponse=await run();expect(invalidResponse.status).toBe(503);result=await invalidResponse.json();expect(result.success).toBe(false);expect(result.errors.length).toBe(1);expect(created).toBeUndefined();
 }finally{prisma.invoice.findMany=originalFind;prisma.$transaction=originalTransaction;for(const [key,value] of Object.entries(env)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
