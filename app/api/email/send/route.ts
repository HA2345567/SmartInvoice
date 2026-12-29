import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { EmailService } from '@/lib/email-service';
import { checkRateLimit } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';

const SendEmailSchema = z.object({
  to: z.string().email().max(320),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).max(100_000),
});

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limited = checkRateLimit(`workspace:email:${user.actorId}`, 20, 60_000);
    if(!limited.allowed)return NextResponse.json({error:'Please wait before sending more emails.'},{status:429,headers:{'Retry-After':String(limited.retryAfterSec)}});
    const parsed = SendEmailSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid email payload' },
        { status: 400 }
      );
    }

    const { to, subject, html } = parsed.data;
    const cleanSubject = subject.replace(/[\r\n]/g, ' ').trim();
    if(!cleanSubject)return NextResponse.json({error:'A subject is required.'},{status:400});
    const recipient = to.toLowerCase();
    if(recipient!==user.email.toLowerCase()){
      const [client,invoice]=await Promise.all([
        prisma.client.findFirst({where:{userId:user.id,email:{equals:recipient,mode:'insensitive'}},select:{id:true}}),
        prisma.invoice.findFirst({where:{userId:user.id,clientEmail:{equals:recipient,mode:'insensitive'}},select:{id:true}}),
      ]);
      if(!client&&!invoice)return NextResponse.json({error:'Choose a customer from your workspace before sending email.'},{status:403});
    }

    const provider = EmailService.getProvider();
    if (provider === 'none') {
      return NextResponse.json({ error: 'No email provider configured' }, { status: 503 });
    }

    try {
      const emailService = new EmailService();
      const sent = await emailService.sendEmail({
        to,
        subject: cleanSubject,
        html,
      });

      if (sent) {
        return NextResponse.json({ success: true, provider });
      }
    } catch (sendError: unknown) {
      console.error('[Email API] Email send exception:', sendError instanceof Error ? sendError.message : sendError);
    }

    // Do not fall through to a second provider after an ambiguous delivery failure.
    return NextResponse.json({ error: 'Email delivery failed. Check delivery logs before retrying.' }, { status: 502 });
  } catch (error) {
    console.error('Email API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export const POST=withWorkspaceAccess(POSTHandler);
