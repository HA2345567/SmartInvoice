import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import {PrismaClient} from '@prisma/client';
import {randomUUID,randomBytes} from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
const db=new PrismaClient({log:[]}),base=process.env.SMOKE_BASE_URL||process.argv[2]||'http://localhost:3001',ids=[randomUUID(),randomUUID()];let checks=0;
function check(actual:unknown,expected:unknown){assert.deepEqual(actual,expected);checks++;}
async function call(path:string,method='GET',body?:unknown,cookie='',extra:Record<string,string>={}){
 try {
 const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
 return {response,status:response.status,data:response.headers.get('content-type')?.includes('json')?await response.json():null};
 } catch(error) { throw new Error(method+' '+path+' failed: '+(error instanceof Error?error.message:'request failed')); }
}
async function main(){
 try{
  check((await call('/api/health')).status,200);
  for(const path of ['products','quotes','pages','preferences','time'])check((await call('/api/'+path)).status,401);
  for(const path of ['clients','invoices','projects','tasks','expenses','proposals','analytics','accounting/report','tax/report','export/invoices','export/clients','user/settings'])check((await call('/api/'+path)).status,401);
  for(const path of ['email/send','upload/logo','ai/chat','ai/enhance','reminders/send','import'])check((await call('/api/'+path,'POST',{})).status,401);
  const guestPdf=await fetch(base+'/api/invoices/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientName:'Guest client',invoiceNumber:'GUEST-VERIFY',items:[{description:'Work',quantity:1,rate:100}],date:'2026-12-13',dueDate:'2026-12-31',shippingAmount:5,withholdingRate:5}),signal:AbortSignal.timeout(30000)});
  check(guestPdf.status,200);check(Buffer.from(await guestPdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  check((await call('/api/invoices/preview','POST',{items:[{description:'Work',quantity:1,rate:-1}]})).status,400);
  check((await call('/api/invoices/preview','POST',{items:[{description:'Work',quantity:1,rate:100}],date:'2026-02-31'})).status,400);
  const password=randomBytes(18).toString('hex');
  for(const id of ids)await db.user.create({data:{id,email:`http-check-${id}@example.invalid`,name:'Temporary HTTP verification',password:await bcrypt.hash(password,12),aiApiKey:'test-marker-not-a-real-key',createdAt:new Date().toISOString()}});
  const cookies:string[]=[];
  for(const id of ids){const login=await call('/api/auth/login','POST',{email:`http-check-${id}@example.invalid`,password});check(login.status,200);check(login.data.user.aiApiKey,undefined);const token=login.response.headers.get('set-cookie')?.match(/(?:^|,\s*)auth-token=([^;]+)/)?.[1];assert.ok(token,'Login must issue auth cookie');cookies.push('auth-token='+token);}
  check((await call('/api/auth/signup','POST',{name:'X',email:'invalid',password:'x'})).status,400);
  const a=cookies[0],b=cookies[1];
  check((await call('/api/email/send','POST',{to:'foreign@example.invalid',subject:'Verification',html:'<p>No email should be sent.</p>'},a)).status,403);
  const csv='name,email\nHTTP Import,imported@example.invalid\n';
  const imported=await call('/api/import','POST',{kind:'Customers',csv},a);check(imported.status,200);check(imported.data.imported,1);
  check((await call('/api/import','POST',{kind:'Customers',csv},a)).data.imported,0);
  check(await db.client.count({where:{userId:ids[1],email:'imported@example.invalid'}}),0);
  for(const options of [{},{expiresIn:-1},{algorithm:'HS384',expiresIn:60}] as jwt.SignOptions[]){const token=jwt.sign({userId:ids[0]},process.env.JWT_SECRET!,options);check((await call('/api/products','GET',undefined,'auth-token='+token)).status,401);}
  const product=await call('/api/products','POST',{name:'Consulting',quantity:2,price:125,userId:ids[1]},a);check(product.status,201);
  check((await call('/api/products','GET',undefined,b)).data,[]);
  check((await call('/api/products/'+product.data.id,'GET',undefined,b)).status,404);
  check((await call('/api/products/'+product.data.id,'PUT',{...product.data,price:150},a)).status,200);
  check((await call('/api/products/'+product.data.id,'PUT',{...product.data,price:200},a)).status,409);
  const quote=await call('/api/quotes','POST',{number:'CHECK',client:'Temporary client',date:'2026-12-01',validUntil:'2026-12-31',currency:'USD',total:1,items:[{id:'line',description:'Consulting',quantity:2,rate:125}]},a);check(quote.status,201);check(quote.data.total,250);
  check((await call('/api/pages','POST',{title:'Brief',blocks:[],status:'Draft'},a)).status,201);
  check((await call('/api/preferences','POST',{id:'workspace',values:{Name:'Verification'}},a)).status,201);
  const client=await db.client.create({data:{userId:ids[0],name:'HTTP test client',email:'http-client@example.invalid'}});
  const project=await call('/api/projects','POST',{name:'Verification project',clientId:client.id},a);check(project.status,201);
  check((await call('/api/tasks','POST',{title:'Verification task',projectId:project.data.id},a)).status,201);
  check((await call('/api/time','POST',{projectId:project.data.id,hourlyRate:-1},a)).status,400);
  const timer=await call('/api/time','POST',{projectId:project.data.id,hourlyRate:'125'},a);check(timer.status,201);
  check((await call('/api/time','POST',{projectId:project.data.id,hourlyRate:'125'},a)).status,409);
  const stopped=await call('/api/time/'+timer.data.id,'PATCH',undefined,a);check(stopped.status,200);
  const retry=await call('/api/time/'+timer.data.id,'PATCH',undefined,a);check(retry.data.stoppedAt,stopped.data.stoppedAt);
  await db.timeEntry.update({where:{id:timer.data.id,userId:ids[0]},data:{durationSeconds:3600}});
  const billing={projectId:project.data.id,entryIds:[timer.data.id],idempotencyKey:randomUUID()};
  const invoice=await call('/api/time/invoice','POST',billing,a);check(invoice.status,200);check(Number(invoice.data.invoice.amount),125);
  const repeat=await call('/api/time/invoice','POST',billing,a);check(repeat.data.invoice.id,invoice.data.invoice.id);
  check((await call('/api/invoices/'+invoice.data.invoice.id,'GET',undefined,b)).status,404);
  check((await call('/api/invoices/'+invoice.data.invoice.id+'/pay','POST',{},a)).status,409);
  const directBody={invoiceNumber:'CHECK-'+randomUUID(),clientName:'HTTP client',clientEmail:'direct@example.invalid',items:[{description:'Precision rate',quantity:100,rate:.0125}],amount:999,status:'draft'};
  check((await call('/api/invoices','POST',{...directBody,date:'2026-02-31'},a)).status,400);
  const direct=await call('/api/invoices','POST',directBody,a);check(direct.status,200);check(direct.data.invoice.amount,1.25);
  check((await call('/api/invoices/'+direct.data.invoice.id,'PUT',{date:'2026-12-20',dueDate:'2026-12-01'},a)).status,400);
  const previewReminder=await call('/api/reminders/send','POST',{invoiceIds:[direct.data.invoice.id],sendEmail:false},a);check(previewReminder.status,200);check(previewReminder.data.results[0].success,false);
  check((await db.invoice.findUniqueOrThrow({where:{id:direct.data.invoice.id}})).status,'draft');
  check((await call('/api/products','GET',undefined,a)).data.some((item:any)=>item.id===product.data.id),true);
  check((await call('/api/invoices/'+direct.data.invoice.id+'/pdf','GET',undefined,b)).status,404);
  const pdf=await fetch(base+'/api/invoices/'+direct.data.invoice.id+'/pdf',{headers:{Cookie:a},signal:AbortSignal.timeout(30000)});check(pdf.status,200);check(pdf.headers.get('content-type'),'application/pdf');check(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  check((await call('/api/export/invoices','GET',undefined,a)).status,200);
  check((await call('/api/invoices','POST',directBody,a)).status,409);
  const edited=await call('/api/invoices/'+direct.data.invoice.id,'PUT',{items:directBody.items,paymentLink:'https://invalid.example'},a);check(edited.status,200);check(edited.data.invoice.amount,1.25);check(edited.data.invoice.paymentLink,undefined);
  if(!process.env.RAZORPAY_KEY_ID&&!process.env.RAZORPAY_KEY_SECRET){check((await call('/api/invoices/'+direct.data.invoice.id,'PUT',{status:'sent'},a)).status,200);check((await call('/api/invoices/'+direct.data.invoice.id+'/pay','POST',{},a)).status,503);}
  const proposal=await call('/api/proposals','POST',{title:'HTTP proposal',clientName:'HTTP client',clientEmail:'proposal@example.invalid',items:[{description:'Consulting',quantity:1,rate:10,amount:999}]},a);check(proposal.status,200);check(proposal.data.proposal.amount,10);
  const converted=await call('/api/proposals/'+proposal.data.proposal.id+'/convert','POST',{},a);check(converted.status,200);check((await call('/api/proposals/'+proposal.data.proposal.id+'/convert','POST',{},a)).data.invoice.id,converted.data.invoice.id);
  check((await call('/api/proposals/'+proposal.data.proposal.id+'/convert','POST',{},b)).status,404);
  await db.invoice.update({where:{id:direct.data.invoice.id},data:{status:'paid'}});
  check((await call('/api/invoices/'+direct.data.invoice.id+'/send','POST',{},a)).status,409);
  const settledReminder=await call('/api/reminders/send','POST',{invoiceIds:[direct.data.invoice.id],sendEmail:false},a);check(settledReminder.data.results[0].success,false);
  check((await db.invoice.findUniqueOrThrow({where:{id:direct.data.invoice.id}})).status,'paid');
  check((await call('/api/cron/recurring')).status,401);
  check((await call('/api/cron/reminders')).status,401);
  console.log(JSON.stringify({passed:true,checks,transport:'HTTP + cookie authentication',outbound:'No emails or payment requests sent'}));
 }finally{await db.user.deleteMany({where:{id:{in:ids}}});await db.$disconnect();}
}
main().catch(e=>{console.error(JSON.stringify({passed:false,error:e instanceof Error?e.message:'Smoke test failure'}));process.exitCode=1;});
