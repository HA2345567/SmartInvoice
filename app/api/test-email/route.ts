import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {getWorkspaceUser,withWorkspaceAccess} from '@/lib/workspace-access';
import {EmailService} from '@/lib/email-service';
import {checkRateLimit,getClientIp} from '@/lib/rate-limit';
async function testEmail(request:NextRequest){
 const user=await getWorkspaceUser(request);
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(user.workspaceRole!=='owner')return NextResponse.json({error:'Only the workspace owner can test email delivery.'},{status:403});
 const input=z.object({testEmail:z.string().trim().email().max(320)}).safeParse(await request.json().catch(()=>null));
 if(!input.success)return NextResponse.json({error:'A valid test email address is required.'},{status:400});
 if(input.data.testEmail.toLowerCase()!==user.email.toLowerCase())return NextResponse.json({error:'Test messages can only be sent to your account email.'},{status:400});
 const account=checkRateLimit('email:test:'+user.actorId,3,3600000),ip=checkRateLimit('email:test:ip:'+getClientIp(request),10,3600000);
 if(!account.allowed||!ip.allowed)return NextResponse.json({error:'Test email limit reached. Please try later.'},{status:429,headers:{'Retry-After':String(Math.max(account.retryAfterSec,ip.retryAfterSec))}});
 if(!EmailService.isConfigured())return NextResponse.json({error:'Email delivery is not configured.'},{status:503});
 const sent=await new EmailService().sendEmail({to:user.email,subject:'SmartInvoice email delivery test',text:`Hi ${user.name||'there'},\n\nThis is the email delivery test you requested from SmartInvoice. No payment is required and no customer action is needed.\n\nIf you can read this message, it has reached this mailbox.\n\nThe SmartInvoice team`});
 return NextResponse.json(sent?{success:true,message:'Test email sent to your account.'}:{success:false,error:'Email delivery failed. Check the server delivery logs.'},{status:sent?200:502});
}
export const POST=withWorkspaceAccess(testEmail);
