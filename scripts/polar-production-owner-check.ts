import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import assert from 'node:assert/strict';
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';
import {trustedPolarUrl} from '../lib/polar';
async function main(){try{
 const owner=await prisma.user.findUnique({where:{email:'curiousharsh03@gmail.com'},select:{id:true}});assert.ok(owner);
 const headers={Cookie:'auth-token='+AuthService.generateToken(owner.id),Origin:'https://smartinvoice.dev','Content-Type':'application/json'};
 const response=await fetch('https://smartinvoice.dev/api/billing/polar/checkout',{method:'POST',headers,body:JSON.stringify({planId:'solo'})});
 const checkout=await response.json();assert.equal(response.status,200);trustedPolarUrl(checkout.checkoutUrl);assert.equal(checkout.planId,'solo');
 console.log(JSON.stringify({authenticatedProductionCheckout:response.status,plan:checkout.planId,trustedHost:true,paymentSubmitted:false}));
 const portal=await fetch('https://smartinvoice.dev/api/billing/polar/portal',{method:'POST',headers,body:'{}'}),body=await portal.json();
 assert.equal(portal.status,503);assert.match(body.error,/activation/);console.log(JSON.stringify({portalBlockedByMerchantActivation:portal.status,clearMessage:true}));
}finally{await prisma.$disconnect();}}
main().catch(error=>{console.error('Production owner check failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;});
