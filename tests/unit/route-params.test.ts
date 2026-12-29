import {expect,test} from 'bun:test';
import {NextRequest} from 'next/server';
import {withRouteParams} from '../../lib/route-params';
import {createWorkspaceBoundary} from '../../lib/workspace-access';
test('App Router promised parameters reach public and authenticated handlers as resolved values',async()=>{
 const publicHandler=withRouteParams(async(_request,context)=>Response.json({id:context.params.id}));
 const request=new NextRequest('https://example.test/api/products/record',{method:'PUT'});
 expect(await (await publicHandler(request,{params:Promise.resolve({id:'record'})})).json()).toEqual({id:'record'});
 const wrap=createWorkspaceBoundary(async()=>({id:'owner',actorId:'owner',workspaceRole:'owner'} as any),{enabled:()=>false,entitlement:async()=>({entitled:true})});
 const privateHandler=wrap(async(_request,context)=>Response.json({id:context.params.id}));
 expect(await (await privateHandler(request,{params:Promise.resolve({id:'record'})})).json()).toEqual({id:'record'});
});
