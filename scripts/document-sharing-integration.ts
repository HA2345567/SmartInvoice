import 'dotenv/config';
import dotenv from 'dotenv';dotenv.config({path:'.env.local',override:true});
import {randomUUID} from 'crypto';
import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {NextRequest} from 'next/server';
import {documentSharing} from '../lib/document-sharing';
const db=new PrismaClient({log:[]}),id=randomUUID();let checks=0;
const check=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++;};
const req=(method='POST')=>new NextRequest('http://localhost/api/quotes',{method});
(async()=>{try{await db.$transaction(async tx=>{
 await tx.user.create({data:{id,email:`sharing-check-${id}@example.invalid`,name:'Temporary sharing verification',password:'unused'}});
 for(const kind of ['quotes','pages'] as const){
  const docId=randomUUID();await tx.workspaceRecord.create({data:{userId:id,kind,id:docId,data:kind==='quotes'?{number:'Q-CHECK',client:'Customer',email:'private@example.test',total:100}:{title:'Brief',customer:'Customer',blocks:[{id:'1',type:'text',text:'Hello'}]}}});
  const h=documentSharing(kind,{db:tx,auth:async()=>({id,name:'Test',workspaceRole:'owner'} as any)}),context={params:{id:docId}};
  const issued=await(await h.share(req(),context)).json();check(issued.token.length,64);const link=await tx.workspaceRecord.findFirstOrThrow({where:{userId:id,kind:`document-share-${kind}`}});check(link.id===issued.token,false);
  const pub=await h.publicRead(req('GET'),{params:{token:issued.token}});check(pub.status,200);check((await pub.json()).document.email,undefined);
  const html=await h.publicRead(new NextRequest('http://localhost',{headers:{Accept:'text/html'}}),{params:{token:issued.token}});check(html.headers.get('content-type'),'text/html; charset=utf-8');check((await html.text()).includes(kind==='quotes'?'Q-CHECK':'Hello'),true);
  check((await documentSharing(kind,{db:tx,auth:async()=>({id:'foreign',workspaceRole:'owner'} as any)}).share(req(),context)).status,404);
  await h.revoke(req('DELETE'),context);check((await h.publicRead(req('GET'),{params:{token:issued.token}})).status,404);
 }
 throw new Error('EXPECTED_ROLLBACK');
 },{timeout:60000});}catch(e){if(!(e instanceof Error)||e.message!=='EXPECTED_ROLLBACK')throw e;}check(await db.user.count({where:{id}}),0);console.log(JSON.stringify({passed:true,checks,fixtures:'transaction rolled back; no real email'}));})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.$disconnect());
