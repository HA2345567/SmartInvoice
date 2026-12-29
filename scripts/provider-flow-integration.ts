import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import assert from 'node:assert/strict';
import {createServer as smtpServer} from 'node:net';
import {createServer as httpServer} from 'node:http';
import {randomUUID,createHmac} from 'node:crypto';
import {NextRequest} from 'next/server';
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';

const id=randomUUID(), messages:string[]=[];let checks=0,providerCalls=0,rejectNext=false;
const check=(actual:unknown,expected:unknown)=>{assert.deepEqual(actual,expected);checks++;};
const envKeys=['RESEND_API_KEY','RESEND_FROM','EMAIL_HOST','EMAIL_PORT','EMAIL_SECURE','EMAIL_USER','EMAIL_PASS','EMAIL_FROM','CRON_SECRET','RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','RAZORPAY_WEBHOOK_SECRET','BILLING_ENFORCE_SUBSCRIPTIONS'];
const previous=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
const savedFetch=globalThis.fetch,findMany=prisma.invoice.findMany;
const sockets=new Set<import('node:net').Socket>();
const smtp=smtpServer(socket=>{
 sockets.add(socket);socket.on('close',()=>sockets.delete(socket));socket.setEncoding('utf8');let buffer='',data=false,message='',login=0;
 socket.write('220 localhost test SMTP\r\n');
 socket.on('data',chunk=>{
  buffer+=chunk;
  while(buffer.includes('\r\n')){
   const i=buffer.indexOf('\r\n'),line=buffer.slice(0,i);buffer=buffer.slice(i+2);
   if(data){if(line==='.') {messages.push(message);message='';data=false;socket.write('250 queued\r\n');}else message+=line+'\r\n';continue;}
   if(login){login++;if(login===2)socket.write('334 UGFzc3dvcmQ6\r\n');else{login=0;socket.write('235 authenticated\r\n');}continue;}
   if(/^EHLO|^HELO/i.test(line))socket.write('250-localhost\r\n250 AUTH PLAIN LOGIN\r\n');
   else if(/^AUTH LOGIN/i.test(line)){login=1;socket.write('334 VXNlcm5hbWU6\r\n');}
   else if(/^AUTH/i.test(line))socket.write('235 authenticated\r\n');
   else if(/^MAIL FROM/i.test(line)&&rejectNext){rejectNext=false;socket.write('550 rejected for verification\r\n');}
   else if(/^DATA/i.test(line)){data=true;socket.write('354 send message\r\n');}
   else if(/^QUIT/i.test(line)){socket.end('221 bye\r\n');}
   else socket.write('250 OK\r\n');
  }
 });
});
const provider=httpServer(async(req,res)=>{
 let raw='';for await(const chunk of req)raw+=chunk;
 const body=JSON.parse(raw||'{}');providerCalls++;
 check(body.notify,{sms:false,email:false});
 res.writeHead(200,{'Content-Type':'application/json'});
 res.end(JSON.stringify({id:'plink_Integration',status:'created',amount:body.amount,amount_paid:0,currency:body.currency,reference_id:body.reference_id,short_url:'https://rzp.io/l/integration',created_at:Math.floor(Date.now()/1000)}));
});
const listen=(server:any)=>new Promise<number>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server.address().port));});
const close=(server:any)=>new Promise<void>(resolve=>server.close(()=>resolve()));
const request=(path:string,method='GET',body?:unknown,extra:Record<string,string>={})=>new NextRequest('http://localhost'+path,{method,headers:{cookie:'auth-token='+AuthService.generateToken(id),'content-type':'application/json',...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
async function run(){
 try{
  // Always exercise the local SMTP sink, even on a developer machine with Resend configured.
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
  const smtpPort=await listen(smtp),providerPort=await listen(provider);
  Object.assign(process.env,{EMAIL_HOST:'127.0.0.1',EMAIL_PORT:String(smtpPort),EMAIL_SECURE:'false',EMAIL_USER:'test@example.invalid',EMAIL_PASS:'local-test-only',EMAIL_FROM:'test@example.invalid',CRON_SECRET:randomUUID(),RAZORPAY_KEY_ID:'rzp_test_integration',RAZORPAY_KEY_SECRET:'local-test-only',RAZORPAY_WEBHOOK_SECRET:randomUUID(),BILLING_ENFORCE_SUBSCRIPTIONS:'false'});
  globalThis.fetch=(async(input:any,init?:any)=>{
   const url=String(input instanceof Request?input.url:input);
   if(url==='https://api.razorpay.com/v1/payment_links')return savedFetch('http://127.0.0.1:'+providerPort+'/',init);
   throw new Error('External network disabled in provider integration');
  }) as typeof fetch;
  await prisma.user.create({data:{id,email:'delivery-'+id+'@example.invalid',name:'Disposable provider test',password:'not-a-login',reminderEmails:true}});
  const today=new Date().toISOString().slice(0,10),future=new Date(Date.now()+7*86400000).toISOString().slice(0,10),past=new Date(Date.now()-5*86400000).toISOString().slice(0,10);
  const invoice=await prisma.invoice.create({data:{userId:id,invoiceNumber:'DELIVERY',status:'draft',clientName:'Local test client',clientEmail:'client@example.invalid',clientCurrency:'USD',amount:100,subtotal:100,date:today,dueDate:future,items:[{id:'1',description:'Verification only',quantity:1,rate:100,amount:100}]}});
  const send=await import('../app/api/invoices/[id]/send/route');
  const context={params:{id:invoice.id}};
  check((await send.POST(request('/api/invoices/'+invoice.id+'/send','POST'),context)).status,200);
  check(messages.length,1);check(messages[0].includes('application/pdf'),true);
  check((await prisma.invoice.findUniqueOrThrow({where:{id:invoice.id}})).emailSent,true);
  check((await send.POST(request('/api/invoices/'+invoice.id+'/send','POST'),context)).status,200);check(messages.length,1);
  const failed=await prisma.invoice.create({data:{userId:id,invoiceNumber:'REJECTED',status:'draft',clientName:'Local test',clientEmail:'client@example.invalid',amount:10,items:[{description:'Rejected verification',quantity:1,rate:10}]}});
  rejectNext=true;
  check((await send.POST(request('/api/invoices/'+failed.id+'/send','POST'),{params:{id:failed.id}})).status,502);
  check((await prisma.invoice.findUniqueOrThrow({where:{id:failed.id}})).status,'draft');
  check((await prisma.invoice.findUniqueOrThrow({where:{id:failed.id}})).emailSent,false);
  check(messages.length,1);
  const pay=await import('../app/api/invoices/[id]/pay/route');
  check((await pay.POST(request('/api/invoices/'+invoice.id+'/pay','POST'),context)).status,200);
  check((await pay.POST(request('/api/invoices/'+invoice.id+'/pay','POST'),context)).status,200);check(providerCalls,1);
  const webhook=await import('../app/api/payments/webhook/route');
  const event={event:'payment_link.paid',payload:{payment_link:{entity:{id:'plink_Integration',reference_id:invoice.id,status:'paid',short_url:'https://rzp.io/l/integration',currency:'USD',amount:10000,amount_paid:10000}}}};
  const settle=(body:unknown,bad=false)=>{const raw=JSON.stringify(body),signature=createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest('hex');return webhook.POST(new NextRequest('http://localhost/api/payments/webhook',{method:'POST',body:raw,headers:{'x-razorpay-signature':bad?'bad':signature}}));};
  check((await settle(event,true)).status,401);
  check((await settle({...event,payload:{payment_link:{entity:{...event.payload.payment_link.entity,amount_paid:1}}}})).status,409);
  check((await settle(event)).status,200);check((await settle(event)).status,200);
  check((await prisma.invoice.findUniqueOrThrow({where:{id:invoice.id}})).status,'paid');
  // Restrict the global scheduler candidate query to this disposable account.
  prisma.invoice.findMany=(async(args:any)=>findMany.call(prisma.invoice,{...args,where:{AND:[args?.where||{},{userId:id}]}})) as any;
  const overdue=await prisma.invoice.create({data:{userId:id,invoiceNumber:'REMINDER',status:'sent',clientName:'Local test',clientEmail:'client@example.invalid',amount:50,date:past,dueDate:past}});
  const reminders=await import('../app/api/cron/reminders/route');
  check((await reminders.GET(request('/api/cron/reminders'))).status,401);
  const cronHeaders={authorization:'Bearer '+process.env.CRON_SECRET};
  const first=await reminders.GET(request('/api/cron/reminders','GET',undefined,cronHeaders));
  check(first.status,200);check((await first.json()).remindersSent,1);check(messages.length,2);
  const second=await reminders.GET(request('/api/cron/reminders','GET',undefined,cronHeaders));
  check((await second.json()).remindersSent,0);check(messages.length,2);
  check((await prisma.invoice.findUniqueOrThrow({where:{id:overdue.id}})).remindersSent,1);
  const parent=await prisma.invoice.create({data:{userId:id,invoiceNumber:'RECURRING',status:'sent',invoiceType:'recurring',clientName:'Local test',clientEmail:'client@example.invalid',amount:25,subtotal:25,date:today,dueDate:future,items:[{id:'1',description:'Recurring verification',quantity:1,rate:25}],metadata:{autoRenewal:true,nextBillingDate:past,billingCycle:'monthly'}}});
  const recurring=await import('../app/api/cron/recurring/route');
  check((await recurring.GET(request('/api/cron/recurring'))).status,401);
  const generated=await recurring.GET(request('/api/cron/recurring','GET',undefined,cronHeaders));
  check(generated.status,200);const stats=await generated.json();check(stats.generated,1);check(stats.emailed,1);check(stats.errors,[]);check(messages.length,3);
  const repeated=await recurring.GET(request('/api/cron/recurring','GET',undefined,cronHeaders));
  check((await repeated.json()).generated,0);check(messages.length,3);
  check(await prisma.invoice.count({where:{userId:id,metadata:{path:['generatedFromRecurringId'],equals:parent.id}}}),1);
  const rejectedParent=await prisma.invoice.create({data:{userId:id,invoiceNumber:'RECURRING-REJECTED',status:'sent',invoiceType:'recurring',clientName:'Local test',clientEmail:'client@example.invalid',amount:25,subtotal:25,date:today,dueDate:future,items:[{description:'Rejected renewal',quantity:1,rate:25}],metadata:{autoRenewal:true,nextBillingDate:past,billingCycle:'monthly'}}});
  rejectNext=true;
  const rejectedRun=await recurring.GET(request('/api/cron/recurring','GET',undefined,cronHeaders));
  check(rejectedRun.status,503);
  const rejectedStats=await rejectedRun.json();check(rejectedStats.success,false);check(rejectedStats.generated,1);check(rejectedStats.emailed,0);check(rejectedStats.errors.length,1);check(messages.length,3);
  const savedDraft=await prisma.invoice.findFirstOrThrow({where:{userId:id,metadata:{path:['generatedFromRecurringId'],equals:rejectedParent.id}}});
  check(savedDraft.status,'draft');check(savedDraft.emailSent,false);
  const retriedRun=await recurring.GET(request('/api/cron/recurring','GET',undefined,cronHeaders));
  check((await retriedRun.json()).generated,0);check(messages.length,3);
  const invoiceApi=await import('../app/api/invoices/route');
  const configured=await invoiceApi.POST(request('/api/invoices','POST',{invoiceNumber:'RENEWAL-FORM',clientName:'Local form test',clientEmail:'client@example.invalid',clientCurrency:'USD',invoiceType:'recurring',status:'draft',date:today,dueDate:future,items:[{description:'Yearly work',quantity:1,rate:100}],autoRenewal:true,billingCycle:'annually',nextBillingDate:future}));
  check(configured.status,200);
  const configuredBody=await configured.json(),configuredId=configuredBody.invoice.id;
  const configuredRow=await prisma.invoice.findUniqueOrThrow({where:{id:configuredId}});
  check(configuredRow.invoiceType,'recurring');check((configuredRow.metadata as any).autoRenewal,true);check((configuredRow.metadata as any).billingCycle,'annually');check((configuredRow.metadata as any).nextBillingDate,future);
  const updateApi=await import('../app/api/invoices/[id]/route');
  check((await updateApi.PUT(request('/api/invoices/'+configuredId,'PUT',{autoRenewal:false}),{params:{id:configuredId}})).status,200);
  const disabledRow=await prisma.invoice.findUniqueOrThrow({where:{id:configuredId}});
  check((disabledRow.metadata as any).autoRenewal,false);check((disabledRow.metadata as any).nextBillingDate,future);
  const concurrentParent=await prisma.invoice.create({data:{userId:id,invoiceNumber:'RECURRING-CONCURRENT',status:'sent',invoiceType:'recurring',clientName:'Local test',clientEmail:'client@example.invalid',amount:25,subtotal:25,date:today,dueDate:future,items:[{description:'Concurrent renewal',quantity:1,rate:25}],metadata:{autoRenewal:true,nextBillingDate:past,billingCycle:'monthly'}}});
  const parallel=await Promise.all(Array.from({length:3},()=>recurring.GET(request('/api/cron/recurring','GET',undefined,cronHeaders)).then(response=>response.json())));
  check(parallel.reduce((sum,result)=>sum+result.generated,0),1);
  check(await prisma.invoice.count({where:{userId:id,metadata:{path:['generatedFromRecurringId'],equals:concurrentParent.id}}}),1);
  check(messages.length,4);
  console.log(JSON.stringify({passed:true,checks,smtpMessages:messages.length,providerRequests:providerCalls,externalEmail:false,realPayment:false,database:'PostgreSQL',schedulerScope:'disposable account only'}));
 }finally{
  globalThis.fetch=savedFetch;prisma.invoice.findMany=findMany;
  await prisma.user.deleteMany({where:{id}});await prisma.$disconnect();
  sockets.forEach(socket=>socket.destroy());
  await Promise.all([close(smtp),close(provider)]);
  for(const key of envKeys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}
 }
}
run().catch(error=>{console.error('Provider flow verification failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;});
