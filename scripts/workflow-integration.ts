import 'dotenv/config';
import dotenv from 'dotenv';dotenv.config({path:'.env.local',override:true});
import {randomUUID} from 'crypto';
import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {NextRequest} from 'next/server';
import {createProposalDelivery} from '../lib/proposal-delivery';
import {createPublicProposal} from '../lib/proposal-public';
const db=new PrismaClient({log:[]}),owner=randomUUID();let checks=0;
const check=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++;};
(async()=>{
 try{await db.$transaction(async tx=>{
  await tx.user.create({data:{id:owner,email:'workflow-'+owner+'@example.invalid',name:'Temporary workflow verification',password:'unused'}});
  const project=await tx.project.create({data:{userId:owner,name:'Verification project'}});
  const expense=await tx.expense.create({data:{userId:owner,description:'Hosting',amount:12,currency:'INR',projectId:project.id,vendorDomain:'example.com',paymentMethod:'Card',receiptUrl:'https://example.test/receipt.png'}});
  const read=await tx.expense.findFirstOrThrow({where:{id:expense.id,userId:owner}});
  check(read.projectId,project.id);check(read.vendorDomain,'example.com');check(read.paymentMethod,'Card');
  await tx.expense.update({where:{id:expense.id},data:{paymentMethod:'Cash',receiptUrl:null}});
  check((await tx.expense.findUniqueOrThrow({where:{id:expense.id}})).receiptUrl,null);
  const proposal=await tx.proposal.create({data:{userId:owner,proposalNumber:'P-CHECK',title:'Website',clientName:'Client',clientEmail:'client@example.invalid',amount:100,status:'draft',date:new Date().toISOString().slice(0,10),validUntilDays:30,items:[{description:'Design',quantity:1,rate:100}],terms:'Net 30',updatedAt:new Date().toISOString()}});
  const adapter={proposal:tx.proposal,workspaceRecord:tx.workspaceRecord,$transaction:async(arg:any)=>typeof arg==='function'?arg(tx):Promise.all(arg)};
  let email='';
  const send=createProposalDelivery({db:adapter,auth:async()=>({id:owner,actorId:owner,workspaceRole:'owner',name:'Studio'} as any),configured:()=>true,baseUrl:'https://app.example.test',send:async data=>{email=data.text;return true;}});
  check((await send(new NextRequest('https://app.example.test/api/proposals/'+proposal.id+'/send',{method:'POST'}),{params:{id:proposal.id}})).status,200);
  const token=email.match(/\/api\/proposals\/public\/([a-f0-9]{64})/)?.[1];assert.ok(token);checks++;
  const publicApi=createPublicProposal({db:adapter}),context={params:{token:token!}};
  const url='https://app.example.test/api/proposals/public/'+token;
  check((await publicApi.GET(new NextRequest(url),context)).status,200);
  check((await publicApi.POST(new NextRequest(url,{method:'POST',headers:{origin:'https://app.example.test'}}),context)).status,200);
  check((await tx.proposal.findUniqueOrThrow({where:{id:proposal.id}})).status,'accepted');
  check(await tx.workspaceRecord.count({where:{userId:owner,kind:'proposal-acceptance'}}),1);
  throw new Error('EXPECTED_ROLLBACK');
 },{timeout:60000});}catch(error){if(!(error instanceof Error)||error.message!=='EXPECTED_ROLLBACK')throw error;}
 check(await db.user.count({where:{id:owner}}),0);
 console.log(JSON.stringify({passed:true,checks,fixtures:'rolled back',email:'simulated; no external messages'}));
})().catch(error=>{console.error('Workflow integration failed',error instanceof Error?error.message:'Unknown error');process.exitCode=1;}).finally(()=>db.$disconnect());
