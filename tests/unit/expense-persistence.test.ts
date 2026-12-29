import {test,expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {AuthService} from '../../lib/auth';
import {prisma} from '../../lib/prisma';

process.env.JWT_SECRET ||= 'expense-persistence-test-secret';
test('expense writes reject foreign projects and preserve receipt/payment updates',async()=>{
 const owner='d0000000-0000-4000-8000-000000000001';
 const originals={user:prisma.user.findUnique,project:prisma.project.findFirst,create:prisma.expense.create,find:prisma.expense.findFirst,update:prisma.expense.update};
 const request=(method:string,body:unknown)=>new NextRequest('http://localhost/api/expenses',{method,headers:{cookie:'auth-token='+AuthService.generateToken(owner),'content-type':'application/json'},body:JSON.stringify(body)});
 let created=false,updated:any;
 prisma.user.findUnique=(async()=>({id:owner,name:'Owner',email:'owner@example.test'})) as any;
 prisma.project.findFirst=(async()=>null) as any;
 prisma.expense.create=(async()=>{created=true;return {};}) as any;
 const receipt='https://example.test/receipt.png';
 prisma.expense.findFirst=(async()=>({id:'expense',userId:owner,amount:10,category:'Software',receiptUrl:receipt,paymentMethod:'Card'})) as any;
 prisma.expense.update=(async({data}:any)=>{updated=data;return {id:'expense',...data};}) as any;
 try{
  const {POST,PUT}=await import('../../app/api/expenses/route');
  const denied=await POST(request('POST',{description:'Hosting',amount:10,projectId:'d0000000-0000-4000-8000-000000000002'}));
  expect(denied.status).toBe(400);expect(created).toBe(false);
  const changed=await PUT(request('PUT',{id:'expense',description:'Hosting',amount:12,paymentMethod:'Cash',receiptUrl:''}));
  expect(changed.status).toBe(200);expect(updated.paymentMethod).toBe('Cash');expect(updated.receiptUrl).toBeNull();
  await PUT(request('PUT',{id:'expense',description:'Hosting',amount:13}));
  expect(updated.receiptUrl).toBe(receipt);expect(updated.paymentMethod).toBe('Card');
 }finally{
  prisma.user.findUnique=originals.user;prisma.project.findFirst=originals.project;prisma.expense.create=originals.create;prisma.expense.findFirst=originals.find;prisma.expense.update=originals.update;
 }
});
