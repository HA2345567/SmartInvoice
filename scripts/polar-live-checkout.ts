import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {mkdirSync,writeFileSync} from 'node:fs';
import {prisma} from '../lib/prisma';
import {createPolarCheckout} from '../lib/polar';
async function main(){try{
 const owner=await prisma.user.findUnique({where:{email:'curiousharsh03@gmail.com'},select:{id:true,email:true,name:true}});
 if(!owner)throw new Error('The approved founder test account was not found.');
 const members=await prisma.workspaceMember.count({where:{workspace:{ownerId:owner.id},userId:{not:owner.id}}});
 const plan=members?'team':'solo';
 const checkout=await createPolarCheckout(prisma,owner,plan,'https://smartinvoice.dev');
 mkdirSync('artifacts/polar',{recursive:true});writeFileSync('artifacts/polar/live-checkout.json',JSON.stringify({...checkout,createdAt:new Date().toISOString(),realPayment:false},null,2));
 console.log(JSON.stringify({accepted:true,plan,provider:'Polar production',paymentSubmitted:false,checkoutSaved:'artifacts/polar/live-checkout.json'}));
 }finally{await prisma.$disconnect();}}
main().catch(error=>{console.error(JSON.stringify({accepted:false,status:(error as any)?.statusCode||(error as any)?.status||null,type:error instanceof Error?error.name:'Unknown',message:(error as any)?.statusCode?'Polar declined live checkout creation. Check account review and API permissions.':error instanceof Error?error.message:'Checkout failed'}));process.exitCode=1;});
