import {it,expect} from 'bun:test';
import {NextRequest,NextResponse} from 'next/server';
import {createWorkspaceBoundary,type WorkspaceUser} from '../../lib/workspace-access';

const identity=(actor='editor-a',workspaceId:string|null='workspace-a',role='editor')=>({id:'owner',actorId:actor,workspaceId,workspaceRole:role,email:'test@example.invalid',name:'Test',createdAt:'',updatedAt:''} as WorkspaceUser);
const req=(path:string,method='GET')=>new NextRequest(`http://localhost/api/${path}`,{method});

it('does not reuse personal-context responses after selecting a workspace or changing role',async()=>{
 let user=identity('owner',null,'owner'),calls=0;
 const wrapped=createWorkspaceBoundary(async()=>user)(async()=>NextResponse.json({workspace:user.workspaceId,role:user.workspaceRole,call:++calls}));
 expect((await(await wrapped(req('launch-context'))).json()).workspace).toBeNull();
 user=identity('owner','workspace-a','owner');
 expect((await(await wrapped(req('launch-context'))).json()).workspace).toBe('workspace-a');
 user=identity('owner','workspace-a','viewer');
 expect((await(await wrapped(req('launch-context'))).json()).role).toBe('viewer');
 expect(calls).toBe(3);
});

it('evicts other member reads when a shared owner resource changes',async()=>{
 let value=1;
 const a=createWorkspaceBoundary(async()=>identity('editor-a'))(async r=>{if(r.method==='POST')value++;return NextResponse.json({value});});
 const b=createWorkspaceBoundary(async()=>identity('editor-b'))(async()=>NextResponse.json({value}));
 expect(await(await b(req('launch-members'))).json()).toEqual({value:1});
 await a(req('launch-members','POST'));
 expect(await(await b(req('launch-members'))).json()).toEqual({value:2});
});

it('does not join or cache a pre-write in-flight read after mutation succeeds',async()=>{
 let value=1,release!:()=>void,started!:()=>void,calls=0;
 const gate=new Promise<void>(r=>release=r),ready=new Promise<void>(r=>started=r);
 const wrapped=createWorkspaceBoundary(async()=>identity())(async r=>{
  if(r.method==='POST'){value=2;return NextResponse.json({ok:true});}
  calls++;const snapshot=value;if(calls===1){started();await gate;}
  return NextResponse.json({value:snapshot});
 });
 const old=wrapped(req('launch-race'));await ready;
 await wrapped(req('launch-race','POST'));
 const fresh=await wrapped(req('launch-race'));expect(await fresh.json()).toEqual({value:2});
 release();expect(await(await old).json()).toEqual({value:1});
 expect(await(await wrapped(req('launch-race'))).json()).toEqual({value:2});expect(calls).toBe(2);
});
