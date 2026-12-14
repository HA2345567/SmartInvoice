import {it,expect} from 'bun:test';
import {AuthService,AuthBackendUnavailableError,invalidateUserCache} from '../../lib/auth';
import {prisma} from '../../lib/prisma';

it('coalesces concurrent identity lookups and never treats database failure as a missing identity',async()=>{
 const original=prisma.user.findUnique,id='single-flight-auth-test';let calls=0;
 let resolve!:(value:any)=>void;
 const wait=new Promise<any>(done=>{resolve=done;});
 (prisma.user as any).findUnique=async()=>{calls++;return wait;};
 invalidateUserCache(id);
 try{
  const requests=Array.from({length:100},()=>AuthService.getUserById(id));
  expect(calls).toBe(1);resolve({id,email:'test@example.invalid',name:'Test'});
  const users=await Promise.all(requests);expect(users.every(u=>u?.id===id)).toBe(true);expect(calls).toBe(1);
  await AuthService.getUserById(id);expect(calls).toBe(1);
  invalidateUserCache(id);
  (prisma.user as any).findUnique=async()=>{throw {code:'P2024'};};
  let error:unknown;try{await AuthService.getUserById(id);}catch(e){error=e;}
  expect(error instanceof AuthBackendUnavailableError).toBe(true);expect((error as AuthBackendUnavailableError).status).toBe(503);
 }finally{prisma.user.findUnique=original;invalidateUserCache(id);}
});
