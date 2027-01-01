import {NextRequest,NextResponse} from 'next/server';
import {verifyCronRequest} from '@/lib/cron-auth';
import {prisma} from '@/lib/prisma';
import {EmailService} from '@/lib/email-service';
import {processTrialEmails} from '@/lib/trial-emails';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!verifyCronRequest(request))return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!EmailService.isConfigured())return NextResponse.json({error:'Email is not configured'},{status:503});
 const origin=process.env.NEXT_PUBLIC_APP_URL;if(!origin||!/^https?:\/\//.test(origin))return NextResponse.json({error:'App URL is not configured'},{status:503});
 try{const service=new EmailService();const result=await processTrialEmails(prisma,message=>service.sendEmail(message),origin.replace(/\/$/,''));return NextResponse.json(result,{status:result.unconfirmed?502:200,headers:{'Cache-Control':'no-store'}});}catch(error){const code=typeof error==='object'&&error!==null&&'code'in error&&typeof error.code==='string'?error.code:undefined;console.error('[CRON_TRIAL_EMAILS] Processing failed',{name:error instanceof Error?error.name:'UnknownError',code});return NextResponse.json({error:'Trial email processing failed. Check delivery records before retrying.'},{status:500});}
}
