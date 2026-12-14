// Read-only deployment preflight. Never print connection strings or secret values.
require('dotenv').config({path:'.env.local',override:false});
require('dotenv').config({path:'.env',override:false});
const {PrismaClient}=require('@prisma/client');
const db=new PrismaClient({log:[]});
(async()=>{
 const configured=Object.fromEntries(['DATABASE_URL','JWT_SECRET','CRON_SECRET','EMAIL_USER','EMAIL_PASS','RESEND_API_KEY','RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','RAZORPAY_WEBHOOK_SECRET','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'].map(k=>[k,Boolean(process.env[k])]));
 const tables=await db.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`;
 console.log(JSON.stringify({configured,tables:tables.map(t=>t.table_name)},null,2));
})().catch(e=>{console.error(JSON.stringify({error:'Database preflight failed',code:e.code||'CONNECTION_ERROR'}));process.exitCode=1}).finally(()=>db.$disconnect());
