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

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const emailService = new EmailService();
        const sent = await emailService.sendEmail({
          to,
          subject: cleanSubject,
          html,
        });

        if (sent) {
          return NextResponse.json({ success: true, provider: 'smtp' });
        }
      } catch (smtpError: unknown) {
        console.error('[Email API] SMTP Exception:', smtpError instanceof Error ? smtpError.message : smtpError);
      }
      // An ambiguous SMTP failure must not trigger a second delivery through another provider.
      return NextResponse.json({error:'Email delivery failed. Check delivery logs before retrying.'},{status:502});
    }

    if (process.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(process.env.RESEND_API_KEY);

        const { data, error } = await resend.emails.send({
          from: process.env.EMAIL_FROM || 'SmartInvoice AI <ai@onboarding.resend.dev>',
          to: [to],
          subject: cleanSubject,
          html,
        });

        if (error) {
          console.error('Resend API Error:', error);
          return NextResponse.json({ error: 'Failed to send email' }, { status: 400 });
        }

        return NextResponse.json({ success: true, provider: 'resend', data });
      } catch (resendError: unknown) {
        console.error('[Email API] Resend Exception:', resendError instanceof Error ? resendError.message : resendError);
      }
    }

    return NextResponse.json({ error: 'No email provider configured' }, { status: 503 });
  } catch (error) {
    console.error('Email API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export const POST=withWorkspaceAccess(POSTHandler);
