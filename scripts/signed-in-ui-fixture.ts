import dotenv from 'dotenv';
dotenv.config({path:'.env.local'}); dotenv.config();
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomUUID,randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import assert from 'node:assert/strict';

// Disposable account for manual browser QA. No existing account is modified.
const db=new PrismaClient({log:[]});
const path='artifacts/backend/signed-in-ui-fixture.json';
async function run(){
 try{
  if(process.argv[2]==='setup'){
   if(existsSync(path))throw new Error('An existing disposable fixture must be cleaned up first.');
   const id=randomUUID(),password='Ui-check!'+randomBytes(12).toString('hex');
   const email=`ui-check-${id}@example.invalid`;
   await db.user.create({data:{id,email,password:await bcrypt.hash(password,12),name:'UI Verification',company:'UI Test Studio',createdAt:new Date().toISOString()}});
   mkdirSync('artifacts/backend',{recursive:true});
   writeFileSync(path,JSON.stringify({id,email,password}));
   console.log(JSON.stringify({email,password,disposable:true}));
  }else{
   const fixture=JSON.parse(readFileSync(path,'utf8'));
   const user=await db.user.findUnique({where:{id:fixture.id}});
   if(user && user.email!==fixture.email)throw new Error('Fixture identity mismatch');
   if(process.argv[2]==='cleanup'){
    await db.user.deleteMany({where:{id:fixture.id,email:fixture.email}});
    unlinkSync(path);console.log('Disposable UI account removed.');
   }else{
    const clients=await db.client.findMany({where:{userId:fixture.id}});
    const invoices=await db.invoice.findMany({where:{userId:fixture.id}});
    const expenses=await db.expense.findMany({where:{userId:fixture.id}});
    const preferences=await db.workspaceRecord.findMany({where:{userId:fixture.id,kind:'preferences'}});
    if(process.argv[2]==='verify'){
     let checks=0;
     const check=(actual:unknown,expected:unknown)=>{assert.deepEqual(actual,expected);checks++;};
     check(clients.length,1);check(clients[0].company,'QA Customer Final');
     check(invoices.length,1);check(Number(invoices[0].amount),3750);check(invoices[0].clientCurrency,'INR');
     check(invoices[0].status,'paid');check(invoices[0].paymentMethod,'Bank Transfer');check(Boolean(invoices[0].paidDate),true);
     check(expenses.length,1);check(Number(expenses[0].amount),349.75);check(expenses[0].currency,'INR');
     check(expenses[0].notes,'Updated in mobile expense editor');
     const values=(id:string)=>(preferences.find(row=>row.id===id)?.data as any)?.values;
     check(values('business')['Business Name'],'QA Verified Business Final');
     check(values('invoicing').Currency,'INR (₹)');check(values('invoicing')['Default Tax Rate (%)'],'18');
     check(values('invoicing').Notes,'QA saved invoice note');
     check(values('workspace')['Workspace name'],'QA Verified Workspace');
     const result={passed:true,checks,scope:'Disposable browser-created records, verified in PostgreSQL',outbound:'No email or payment-provider calls'};
     writeFileSync('artifacts/backend/signed-in-ui-verification.json',JSON.stringify(result,null,2));
     console.log(JSON.stringify(result));
    }else console.log(JSON.stringify({user:{name:user?.name,company:user?.company},clients,invoices:invoices.map(({publicToken,...row})=>row),expenses,preferences}));
   }
  }
 }finally{await db.$disconnect();}
}
run().catch(error=>{console.error(error.message);process.exitCode=1;});
