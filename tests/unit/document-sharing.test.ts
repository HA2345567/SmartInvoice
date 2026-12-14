import {describe,test,expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {documentSharing,publicDocument,publicDocumentHtml} from '../../lib/document-sharing';

function fixture(){
 const rows:any[]=[{userId:'owner',kind:'quotes',id:'quote1',data:{number:'Q-1',client:'Customer',email:'customer@example.test',total:100,secret:'private'}},{userId:'owner',kind:'pages',id:'page1',data:{title:'Project',customer:'Customer',blocks:[]}}];
 let sends=0;const db={client:{findFirst:async({where}:any)=>where.email==='customer@example.test'&&where.name==='Customer'?{email:where.email}:null},workspaceRecord:{
 create:async({data}:any)=>{if(rows.some(r=>r.userId===data.userId&&r.kind===data.kind&&r.id===data.id))throw Object.assign(new Error(),{code:'P2002'});rows.push(data);return data;},
 findUnique:async({where}:any)=>{const k=where.userId_kind_id;return rows.find(r=>r.userId===k.userId&&r.kind===k.kind&&r.id===k.id)||null;},
 findFirst:async({where}:any)=>rows.find(r=>r.kind===where.kind&&r.id===where.id)||null,
 deleteMany:async({where}:any)=>{const remove=rows.filter(r=>r.userId===where.userId&&r.kind===where.kind&&r.data.documentId===where.data.equals);remove.forEach(r=>rows.splice(rows.indexOf(r),1));return {count:remove.length};},
 update:async({where,data}:any)=>{const k=where.userId_kind_id;Object.assign(rows.find(r=>r.userId===k.userId&&r.kind===k.kind&&r.id===k.id),data);},
 }};
 const auth=async()=>({id:'owner',actorId:'owner',name:'Owner',email:'owner@example.test',workspaceRole:'owner'} as any);
 return {rows,db,auth,send:async()=>{sends++;return true;},sends:()=>sends};
}
const req=(method='POST',body?:any)=>new NextRequest('http://localhost/api/quotes/quote1/share',{method,...(body?{body:JSON.stringify(body)}:{})});
const ctx={params:{id:'quote1'}};
describe('document sharing',()=>{
 test('browser view escapes stored content and does not include recipient email',()=>{const html=publicDocumentHtml('pages',{title:'<script>alert(1)</script>',email:'private@example.test',blocks:[{type:'text',text:'<img src=x onerror=alert(1)>'}]});expect(html).not.toContain('<script>');expect(html).not.toContain('<img');expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('private@example.test');});
 test('public projection excludes private metadata and recipient email',()=>expect(publicDocument('quotes',{number:'Q1',email:'private',secret:'x'})).toEqual({number:'Q1'}));
 test('tokens are hashed, expire, revoke, and never authorize another owner',async()=>{const f=fixture(),h=documentSharing('quotes',{...f,now:()=>new Date('2026-12-13')});const issued=await(await h.share(req(),ctx)).json();expect(issued.token).toHaveLength(64);expect(JSON.stringify(f.rows)).not.toContain(issued.token);const read=await h.publicRead(req('GET'),{params:{token:issued.token}});expect(read.status).toBe(200);expect((await read.json()).document.secret).toBeUndefined();expect((await documentSharing('quotes',{...f,now:()=>new Date('2026-12-21')}).publicRead(req('GET'),{params:{token:issued.token}})).status).toBe(404);expect((await documentSharing('quotes',{...f,auth:async()=>({id:'other',workspaceRole:'owner'} as any)}).share(req(),ctx)).status).toBe(404);await h.revoke(req('DELETE'),ctx);expect((await h.publicRead(req('GET'),{params:{token:issued.token}})).status).toBe(404);});
 test('viewers cannot create public links',async()=>{const f=fixture();expect((await documentSharing('quotes',{...f,auth:async()=>({id:'owner',workspaceRole:'viewer'} as any)}).share(req(),ctx)).status).toBe(403);});
 test('confirmed and ambiguous sends cannot be duplicated by retries',async()=>{const old=process.env.NEXT_PUBLIC_APP_URL;process.env.NEXT_PUBLIC_APP_URL='https://app.example.test';try{for(const outcome of [true,false]){const f=fixture();let calls=0;const h=documentSharing('quotes',{...f,send:async()=>{calls++;return outcome;}});expect((await h.send(req(),ctx)).status).toBe(outcome?200:502);expect((await h.send(req(),ctx)).status).toBe(outcome?200:409);expect(calls).toBe(1);}}finally{if(old===undefined)delete process.env.NEXT_PUBLIC_APP_URL;else process.env.NEXT_PUBLIC_APP_URL=old;}});
 test('pages reject arbitrary recipients',async()=>{const f=fixture();expect((await documentSharing('pages',f).send(req('POST',{email:'attacker@example.test'}),{params:{id:'page1'}})).status).toBe(400);});
});
