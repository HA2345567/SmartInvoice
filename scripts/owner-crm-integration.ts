import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
async function main(){
 const base=process.argv[2]||'http://127.0.0.1:3000';let userId='';const eventIds:string[]=[];
 try{
  const {user}=await AuthService.createUser({email:`owner-crm-check-${randomUUID()}@example.invalid`,name:'CRM verification'});userId=user.id;
  const jobs=await prisma.workspaceRecord.findMany({where:{userId}});
  assert.equal(jobs.filter(job=>job.kind==='trial-email').length,4);assert.equal(jobs.filter(job=>job.kind==='founder-follow-up').length,1);assert.ok(jobs.some(job=>job.id==='plan-trial'));
  const cookie='auth-token='+AuthService.generateToken(userId);
  const request=async(path:string,init:RequestInit={})=>fetch(base+path,{...init,headers:{...(init.headers as any)},signal:AbortSignal.timeout(120000)});
  assert.equal((await request('/api/owner/crm')).status,401);
  assert.equal((await request('/api/owner/crm',{headers:{Cookie:cookie}})).status,403);
  const payload={id:randomUUID(),sessionId:randomUUID(),name:'pdf_download',path:'/dashboard/create?private=must-not-store',source:'editor'};eventIds.push(payload.id);
  const post=()=>request('/api/events',{method:'POST',headers:{'Content-Type':'application/json',Origin:base,Cookie:cookie},body:JSON.stringify(payload)});
  assert.equal((await post()).status,204);assert.equal((await post()).status,204);
  assert.equal(await prisma.productEvent.count({where:{id:payload.id}}),1);
  const event=await prisma.productEvent.findUniqueOrThrow({where:{id:payload.id}});assert.equal(event.path,'/dashboard/create');assert.equal(event.userId,userId);
  assert.equal((await request('/api/events',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://foreign.example'},body:JSON.stringify(payload)})).status,403);
  const ownerEmail=(process.env.CRM_OWNER_EMAILS||'curiousharsh03@gmail.com').split(',')[0].trim().toLowerCase();
  const owner=await prisma.user.findUnique({where:{email:ownerEmail}});assert.ok(owner,'Configured owner must have an account');
  const response=await request('/api/owner/crm?days=7',{headers:{Cookie:'auth-token='+AuthService.generateToken(owner.id)}});const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));assert.ok(body.summary.totalUsers>=1);assert.ok(body.summary.events.some((row:any)=>row.name==='pdf_download'&&row.count>=1));
  const result={passed:true,checks:['New account queues four trial emails and one founder email','Trial start is stored at signup','Anonymous owner access rejected','Non-owner access rejected','Signed-in event ingestion','Event ID deduplication','Private query removed','Foreign origin rejected','Owner CRM reads persisted metrics'],outboundEmails:'None'};
  mkdirSync('artifacts/owner-crm',{recursive:true});writeFileSync('artifacts/owner-crm/integration.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{if(eventIds.length)await prisma.productEvent.deleteMany({where:{id:{in:eventIds}}});if(userId)await prisma.user.deleteMany({where:{id:userId}});await prisma.$disconnect();}
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
