import {it,expect} from 'bun:test';
import {NextRequest,NextResponse} from 'next/server';
import {createWorkspaceResolver,createWorkspaceBoundary,WorkspaceAccessError} from '../../lib/workspace-access';

const workspaceId='10000000-0000-4000-8000-000000000001';
const request=(method='GET',selected=workspaceId)=>new NextRequest('http://localhost/api/team-test',{method,headers:selected?{Cookie:`active-workspace=${selected}`}:{}});
function fixture(role:string|null='viewer'){
 let queries=0,owners=0;
 const actor={id:'actor',email:'actor@example.invalid',name:'Actor'};
 const db:any={workspace:{findUnique:async()=>{queries++;return {id:workspaceId,ownerId:'owner',members:role?[{role}]:[]};}}};
 const resolve=createWorkspaceResolver({db,authenticate:async()=>actor,ownerById:async()=>{owners++;return {id:'owner',email:'owner@example.invalid',name:'Business owner',aiApiKey:'must-not-leak',createdAt:'',updatedAt:''};}});
 return {resolve,queries:()=>queries,owners:()=>owners};
}
it('keeps no-cookie personal scope and memoizes the selected workspace lookup per request',async()=>{
 const f=fixture('editor');
 const own=await f.resolve(request('GET',''));expect(own?.id).toBe('actor');expect(own?.workspaceRole).toBe('owner');expect(f.queries()).toBe(0);
 const req=request(),[a,b]=await Promise.all([f.resolve(req),f.resolve(req)]);
 expect(a?.id).toBe('owner');expect(a?.actorId).toBe('actor');expect(a?.workspaceRole).toBe('editor');expect(a?.aiApiKey).toBeUndefined();expect(b).toEqual(a);expect(f.queries()).toBe(1);expect(f.owners()).toBe(1);
});
it('denies removed memberships without falling back to the personal account',async()=>{
 const f=fixture(null);await expect(f.resolve(request())).rejects.toBeInstanceOf(WorkspaceAccessError);
});
it('permits viewer reads, rejects viewer writes, and permits editor writes',async()=>{
 let called=0;
 const viewer=fixture(),editor=fixture('editor');
 const handler=async(_request:NextRequest)=>{called++;return NextResponse.json({ok:true});};
 const readOnly=createWorkspaceBoundary(viewer.resolve)(handler);
 expect((await readOnly(request('GET'))).status).toBe(200);expect((await readOnly(request('POST'))).status).toBe(403);expect(called).toBe(1);
 expect((await createWorkspaceBoundary(editor.resolve)(handler)(request('POST'))).status).toBe(200);expect(called).toBe(2);
});
it('returns 403 for stale workspace selection and 503 for unavailable authentication',async()=>{
 const removed=createWorkspaceBoundary(fixture(null).resolve)(async(_request:NextRequest)=>NextResponse.json({ok:true}));expect((await removed(request())).status).toBe(403);
 const unavailable=createWorkspaceBoundary(async()=>{throw Object.assign(new Error('unavailable'),{status:503});})(async(_request:NextRequest)=>NextResponse.json({ok:true}));expect((await unavailable(request())).status).toBe(503);
});
it('coalesces concurrent GET responses, caches briefly, then refreshes after expiry',async()=>{
 let calls=0,release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const f=fixture('editor');
 const wrapped=createWorkspaceBoundary(f.resolve)(async(_request:NextRequest)=>{calls++;await gate;return NextResponse.json({scope:'owner'});});
 const a=wrapped(new NextRequest('http://localhost/api/team-coalesce')),b=wrapped(new NextRequest('http://localhost/api/team-coalesce'));
 release();const responses=await Promise.all([a,b]);
 expect(calls).toBe(1);expect(await responses[0].json()).toEqual({scope:'owner'});expect(await responses[1].json()).toEqual({scope:'owner'});
 await wrapped(new NextRequest('http://localhost/api/team-coalesce'));expect(calls).toBe(1);
 await new Promise(resolve=>setTimeout(resolve,510));await wrapped(new NextRequest('http://localhost/api/team-coalesce'));expect(calls).toBe(2);
});
it('invalidates a cached route after a successful mutation',async()=>{
 let calls=0;
 const f=fixture('editor'),wrapped=createWorkspaceBoundary(f.resolve)(async(_request:NextRequest)=>NextResponse.json({call:++calls}));
 expect(await (await wrapped(new NextRequest('http://localhost/api/products'))).json()).toEqual({call:1});
 await wrapped(new NextRequest('http://localhost/api/products',{method:'POST'}));
 expect(await (await wrapped(new NextRequest('http://localhost/api/products'))).json()).toEqual({call:3});
});

it('serves independent cached response bodies without branching a retained stream',async()=>{
 let calls=0;
 const user={id:'snapshot-owner',actorId:'snapshot-owner',workspaceId:null,workspaceRole:'owner' as const,email:'test@example.invalid'};
 const wrapped=createWorkspaceBoundary(async()=>user)(async()=>{
  calls++;
  const response=NextResponse.json({value:'cached data'},{headers:{'X-Document-Version':'7'}});
  response.clone=()=>{throw new Error('Retained streams must not be cloned');};
  return response;
 });
 const responses=await Promise.all(Array.from({length:300},()=>wrapped(new NextRequest('http://localhost/api/quotes-snapshots'))));
 expect(calls).toBe(1);
 for(const response of responses){
  expect(response.status).toBe(200);
  expect(response.headers.get('X-Document-Version')).toBe('7');
  expect(await response.json()).toEqual({value:'cached data'});
 }
 const repeated=await wrapped(new NextRequest('http://localhost/api/quotes-snapshots'));
 expect(await repeated.json()).toEqual({value:'cached data'});
 expect(calls).toBe(1);
});
