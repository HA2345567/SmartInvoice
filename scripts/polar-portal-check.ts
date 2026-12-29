import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {prisma} from '../lib/prisma';
import {getPolarClient,trustedPolarUrl} from '../lib/polar';
async function main(){try{
 const owner=await prisma.user.findUnique({where:{email:'curiousharsh03@gmail.com'},select:{id:true}});if(!owner)throw new Error('Founder account unavailable');
 const session=await getPolarClient().customerSessions.create({external_customer_id:owner.id,return_url:'https://smartinvoice.dev/dashboard/settings#billing'});
 trustedPolarUrl(session.customer_portal_url);console.log(JSON.stringify({customerPortalCreated:true,trustedHost:true,subscriptionChanged:false}));
}finally{await prisma.$disconnect();}}
main().catch(error=>{console.error(JSON.stringify({customerPortalCreated:false,status:(error as any)?.statusCode,type:error instanceof Error?error.name:'Unknown'}));process.exitCode=1;});
