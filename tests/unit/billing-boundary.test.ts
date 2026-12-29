import {describe,it,expect} from 'bun:test';
import {NextRequest,NextResponse} from 'next/server';
import {createWorkspaceBoundary} from '../../lib/workspace-access';

const identity={id:'owner',actorId:'member',workspaceId:'workspace',workspaceRole:'editor'} as any;
describe('Paid workspace boundary',()=>{
 it('checks the selected owner and denies inactive plans before invoking handlers',async()=>{
  let called=false,checked='';const wrap=createWorkspaceBoundary(async()=>identity,{enabled:()=>true,entitlement:async(id)=>{checked=id;return {entitled:false,status:'none',price:{} as any,currentEnd:null};}});
  const response=await wrap(async()=>{called=true;return NextResponse.json({ok:true});})(new NextRequest('http://localhost/api/products',{method:'POST'}));
  expect(response.status).toBe(402);expect(checked).toBe('owner');expect(called).toBe(false);expect((await response.json()).code).toBe('SUBSCRIPTION_REQUIRED');
 });
 it('allows an active owner plan, preserves viewer write restrictions and leaves billing accessible',async()=>{
  const billing={enabled:()=>true,entitlement:async()=>({entitled:true,status:'active',price:{} as any,currentEnd:9999999999})};
  const handler=async()=>NextResponse.json({ok:true});
  expect((await createWorkspaceBoundary(async()=>identity,billing)(handler)(new NextRequest('http://localhost/api/products'))).status).toBe(200);
  expect((await createWorkspaceBoundary(async()=>({...identity,workspaceRole:'viewer'}),billing)(handler)(new NextRequest('http://localhost/api/products',{method:'POST'}))).status).toBe(403);
  const exempt=createWorkspaceBoundary(async()=>identity,{enabled:()=>true,entitlement:async()=>{throw new Error('should not check');}})(handler);
  for(const route of ['/api/billing/status','/api/workspaces','/api/invoices/preview'])expect((await exempt(new NextRequest('http://localhost'+route))).status).toBe(200);
 });
 it('fails closed when entitlement storage is unavailable',async()=>{
  const route=createWorkspaceBoundary(async()=>identity,{enabled:()=>true,entitlement:async()=>{throw Object.assign(new Error('database unavailable'),{code:'P2024'});}})(async()=>NextResponse.json({ok:true}));
  expect((await route(new NextRequest('http://localhost/api/products',{method:'POST'}))).status).toBe(503);
 });
});
