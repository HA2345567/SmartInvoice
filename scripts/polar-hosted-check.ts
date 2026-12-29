import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {randomUUID,createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';
const deployment=process.argv[2];if(!deployment||!/^https:\/\/[a-z0-9.-]+\.vercel\.app$/.test(deployment))throw new Error('Pass the exact preview deployment URL.');
const ownerId=randomUUID(),memberId=randomUUID(),results:any[]=[];
mkdirSync('artifacts/polar/hosted',{recursive:true});
function request(path:string,method='GET',body?:unknown,headers:Record<string,string>={}){
 const name=String(results.length)+'-'+randomUUID(),out=`artifacts/polar/hosted/${name}.response`,args=['proxy','vercel','curl',path,'--deployment',deployment,'--scope','harsh-bhardwajs-projects-4d0346d1','--','--silent','--show-error','--max-time','60','--request',method,'--output',out,'--write-out','%{http_code}'];
 if(body!==undefined){const file=`artifacts/polar/hosted/${name}.request.json`;writeFileSync(file,typeof body==='string'?body:JSON.stringify(body));args.push('--header','Content-Type: application/json','--data-binary','@'+file);}
 for(const [key,value] of Object.entries(headers))args.push('--header',key+': '+value);
 const run=spawnSync('rtk',args,{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
 if(run.error||run.status!==0)throw new Error('Hosted request failed: '+path);
 const status=Number(run.stdout.match(/(\d{3})\s*$/)?.[1]);
 return {status,body:readFileSync(out)};
}
function check(name:string,response:ReturnType<typeof request>,status:number){results.push({name,status:response.status,expected:status,passed:response.status===status});console.log(JSON.stringify(results[results.length-1]));assert.equal(response.status,status,name);return response;}
async function run(){try{
 check('Hosted database health',request('/api/health'),200);
 check('Anonymous checkout denied',request('/api/billing/polar/checkout','POST',{planId:'solo'}),401);
 check('Anonymous portal denied',request('/api/billing/polar/portal','POST',{}),401);
 check('Unsigned webhook denied',request('/api/webhooks/polar','POST',{type:'checkout.created'}),403);
 const raw=JSON.stringify({type:'checkout.created',timestamp:new Date().toISOString(),data:{id:'hosted-verification-only'}}),messageId='launch-'+randomUUID(),time=Math.floor(Date.now()/1000).toString();
 const secret=process.env.POLAR_WEBHOOK_SECRET!;const key=Buffer.from(secret.startsWith('whsec_')?secret.slice(6):secret,'base64');
 const signature=createHmac('sha256',key).update(`${messageId}.${time}.${raw}`).digest('base64');
 check('Configured signing secret accepted',request('/api/webhooks/polar','POST',raw,{'webhook-id':messageId,'webhook-timestamp':time,'webhook-signature':'v1,'+signature}),202);
 const pdf=check('Guest Midnight PDF renderer',request('/api/invoices/preview','POST',{invoiceNumber:'HOSTED-POLAR-CHECK',clientName:'Verification',clientEmail:'',clientCurrency:'USD',date:'2026-12-28',dueDate:'2026-12-28',items:[{description:'Verification only',quantity:1,rate:10}],documentTemplate:'midnight',headerCover:'none'}),200);
 assert.equal(pdf.body.subarray(0,5).toString(),'%PDF-');
 await prisma.user.create({data:{id:ownerId,email:`hosted-owner-${ownerId}@example.invalid`,name:'Disposable hosted verification',password:'not-a-login',createdAt:new Date(Date.now()-8*86400000).toISOString()}});
 await prisma.user.create({data:{id:memberId,email:`hosted-member-${memberId}@example.invalid`,name:'Disposable viewer',password:'not-a-login',createdAt:new Date().toISOString()}});
 const cookie={'Cookie':'auth-token='+AuthService.generateToken(ownerId)};
 const expired=check('Expired trial is server-controlled',request('/api/billing/access','GET',undefined,cookie),200);assert.equal(JSON.parse(expired.body.toString()).status,'expired');
 check('Expired workspace writes denied',request('/api/products','POST',{name:'Must not save',price:1},cookie),402);
 check('Expired workspace data readable for export',request('/api/products','GET',undefined,cookie),200);
 const workspace=await prisma.workspace.create({data:{ownerId,name:'Disposable hosted verification',members:{create:[{userId:ownerId,role:'owner'},{userId:memberId,role:'viewer'}]}}});
 check('Shared viewer cannot purchase for the owner',request('/api/billing/polar/checkout','POST',{planId:'team'},{Cookie:`auth-token=${AuthService.generateToken(memberId)}; active-workspace=${workspace.id}`}),403);
 }finally{await prisma.user.deleteMany({where:{id:{in:[ownerId,memberId]}}});await prisma.$disconnect();writeFileSync('artifacts/polar/hosted/results.json',JSON.stringify({deployment,results,realPayment:false,outboundEmails:false},null,2));}}
run().catch(error=>{console.error('Hosted verification failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;});
