import {describe,it,expect} from 'bun:test';
import {ensureOwnedWorkspace} from '../../lib/workspace-team';

describe('owner workspace initialization',()=>{
 it('returns the winning workspace when concurrent first-load upserts conflict',async()=>{
  let row:any=null,attempts=0,complete!:()=>void;
  const created=new Promise<void>(resolve=>{complete=resolve;});
  const store={workspace:{
   upsert:async()=>{attempts++;if(attempts===1){await created;return row;}await created;throw Object.assign(new Error('unique owner workspace'),{code:'P2002'});},
   findUnique:async()=>row,
  }};
  const user={id:'owner',name:'Workspace owner',company:'Example'} as any;
  const first=ensureOwnedWorkspace(user,undefined,store);
  const second=ensureOwnedWorkspace(user,undefined,store);
  row={id:'workspace',ownerId:'owner',name:'Example'};complete();
  expect(await Promise.all([first,second])).toEqual([row,row]);
  expect(attempts).toBe(2);
 });
 it('rethrows non-unique failures and a duplicate error without a winning row',async()=>{
  const failure=Object.assign(new Error('database unavailable'),{code:'P2024'});
  await expect(ensureOwnedWorkspace({id:'owner'} as any,undefined,{workspace:{upsert:async()=>{throw failure;},findUnique:async()=>null}})).rejects.toBe(failure);
  const conflict=Object.assign(new Error('conflict'),{code:'P2002'});
  await expect(ensureOwnedWorkspace({id:'owner'} as any,undefined,{workspace:{upsert:async()=>{throw conflict;},findUnique:async()=>null}})).rejects.toBe(conflict);
 });
});
