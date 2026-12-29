// Bounded local mixed-workload probe. Only generated account data is touched.
import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import {PrismaClient} from '@prisma/client';
import {randomUUID,randomBytes} from 'crypto';
import bcrypt from 'bcryptjs';
import {mkdirSync,writeFileSync} from 'fs';
const db=new PrismaClient({log:[]}),id=randomUUID(),actorId=randomUUID(),base=process.env.SMOKE_BASE_URL||'http://localhost:3001',shared=process.env.LOAD_WORKSPACE_MODE==='shared';
async function main(){
 try{
  const password=randomBytes(18).toString('hex'),email=`load-${shared?actorId:id}@example.invalid`,hash=await bcrypt.hash(password,12);
  await db.user.create({data:{id,email:`load-${id}@example.invalid`,name:'Disposable load verification',password:hash}});
  let workspaceId='';
  if(shared){await db.user.create({data:{id:actorId,email,name:'Disposable editor verification',password:hash}});const workspace=await db.workspace.create({data:{ownerId:id,name:'Load test workspace',members:{create:{userId:actorId,role:'editor'}}}});workspaceId=workspace.id;}
  await db.workspaceRecord.createMany({data:Array.from({length:100},(_,i)=>({userId:id,kind:'products',id:randomUUID(),data:{name:`Service ${i}`,details:'Controlled load fixture',quantity:1,price:125,favorite:false,archived:false}}))});
  const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:AbortSignal.timeout(30000)});
  if(!login.ok)throw new Error('Load fixture login failed');
  const token=login.headers.get('set-cookie')?.match(/(?:^|,\s*)auth-token=([^;]+)/)?.[1];if(!token)throw new Error('Login did not issue an auth cookie');
  let cookie='auth-token='+token;
  if(shared){const selected=await fetch(base+'/api/workspaces/'+workspaceId+'/select',{method:'POST',headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});if(!selected.ok)throw new Error('Unable to select shared workspace');cookie+='; active-workspace='+workspaceId;}
  const paths=process.env.LOAD_READ_PATH==='quotes'
    ? Array.from({length:9},()=> 'quotes')
    : ['products','quotes','pages','preferences','projects','clients','invoices','time','products'];
  for(const path of paths){const r=await fetch(base+'/api/'+path,{headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});await r.text();if(!r.ok)throw new Error('Warmup failed: '+path);}
  const samples:number[]=[],statuses:Record<string,number>={},pending:Promise<void>[]=[];
  const failures:Array<{path:string;status:number|string;error:string}>=[];
  const rate=process.env.LOAD_READ_PATH==='quotes'?200:50,seconds=10,total=rate*seconds,start=performance.now();
  for(let i=0;i<total;i++){
   const delay=start+i*1000/rate-performance.now();if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay));
   pending.push((async()=>{
    const write=i%10===9,path=write?'products':paths[i%10];
    const before=performance.now();
    try{
     const response=await fetch(base+'/api/'+path,{method:write?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(write?{body:JSON.stringify({name:'Generated load record',quantity:1,price:10})}:{}),signal:AbortSignal.timeout(15000)});
     const text=await response.text();statuses[response.status]=(statuses[response.status]||0)+1;
     if(!response.ok&&failures.length<10){
      let error='Non-JSON error response';
      try{const body=JSON.parse(text);if(typeof body.error==='string')error=body.error.slice(0,300);}catch{}
      failures.push({path,status:response.status,error});
     }
    }catch(error){statuses.network=(statuses.network||0)+1;if(failures.length<10)failures.push({path,status:'network',error:error instanceof Error?error.name:'Request failed'});}
    samples.push(performance.now()-before);
   })());
  }
  await Promise.all(pending);samples.sort((a,b)=>a-b);
  const elapsedMs=performance.now()-start;
  const percentile=(p:number)=>Math.round(samples[Math.ceil(samples.length*p)-1]*10)/10;
  const result={passed:Object.entries(statuses).every(([code])=>['200','201'].includes(code)),mode:shared?'shared-editor':'personal-owner',requestedRequestsPerSecond:rate,scheduledSeconds:seconds,requests:total,readPercent:90,writePercent:10,elapsedMs:Math.round(elapsedMs),completedRequestsPerSecond:Math.round(total/(elapsedMs/1000)*10)/10,latencyMs:{p50:percentile(.5),p95:percentile(.95),p99:percentile(.99)},statuses,failures,scope:'Local built server; generated account(s); 100 initial products; not a production capacity certification'};
  const output=process.env.LOAD_READ_PATH==='quotes'?'load-quotes-stress.json':shared?'load-shared.json':'load.json';
  mkdirSync('artifacts/backend',{recursive:true});writeFileSync('artifacts/backend/'+output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
  if(!result.passed)process.exitCode=1;
 }finally{await db.user.deleteMany({where:{id:{in:[id,actorId]}}});await db.$disconnect();}
}
main().catch(e=>{console.error({passed:false,error:e instanceof Error?e.message:'Load probe failed'});process.exitCode=1;});
