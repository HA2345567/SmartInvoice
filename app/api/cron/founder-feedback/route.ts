import {NextRequest,NextResponse} from 'next/server';
import {verifyCronRequest} from '@/lib/cron-auth';
import {prisma} from '@/lib/prisma';
import {EmailService} from '@/lib/email-service';
import {processFounderFollowUps} from '@/lib/founder-follow-up';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!verifyCronRequest(request))return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!EmailService.isConfigured())return NextResponse.json({error:'Email delivery is not configured'},{status:503});
 try{
  const email=new EmailService();
  const result=await processFounderFollowUps(prisma,message=>email.sendEmail(message));
  return NextResponse.json(result,{status:result.unconfirmed?502:200,headers:{'Cache-Control':'no-store'}});
 }catch{ return NextResponse.json({error:'Unable to complete founder email delivery. Check delivery records before retrying.'},{status:500}); }
}
