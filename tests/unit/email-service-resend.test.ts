import { expect, it } from 'bun:test';
import { EmailService } from '../../lib/email-service';

function withEnv(overrides: Record<string, string | undefined>, fn: () => void | Promise<void>) {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(overrides)) {
    previous[key] = process.env[key];
    if (overrides[key] === undefined) delete process.env[key];
    else process.env[key] = overrides[key];
  }
  const restore = () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  try {
    const result = fn();
    if (result && typeof (result as Promise<void>).finally === 'function') {
      return (result as Promise<void>).finally(restore);
    }
    restore();
    return result;
  } catch (error) {
    restore();
    throw error;
  }
}

it('detects resend, smtp, and none providers cleanly', () => {
  withEnv(
    { RESEND_API_KEY: 're_test_key', EMAIL_USER: 'user@example.com', EMAIL_PASS: 'pass' },
    () => {
      expect(EmailService.getProvider()).toBe('resend');
      expect(EmailService.isConfigured()).toBe(true);
    }
  );

  withEnv(
    { RESEND_API_KEY: undefined, EMAIL_USER: 'user@example.com', EMAIL_PASS: 'pass' },
    () => {
      expect(EmailService.getProvider()).toBe('smtp');
      expect(EmailService.isConfigured()).toBe(true);
    }
  );

  withEnv(
    { RESEND_API_KEY: '', EMAIL_USER: undefined, EMAIL_PASS: undefined },
    () => {
      expect(EmailService.getProvider()).toBe('none');
      expect(EmailService.isConfigured()).toBe(false);
    }
  );
});

it('sends email via Resend when RESEND_API_KEY is configured and maps attachments', async () => {
  await withEnv(
    {
      RESEND_API_KEY: 're_test_only',
      RESEND_FROM: 'SmartInvoice <onboarding@resend.dev>',
      EMAIL_FROM: 'unverified@gmail.com',
    },
    async () => {
      const service = new EmailService();
      const captured: any[] = [];
      (service as any).resend = {
        emails: {
          send: async (payload: any) => {
            captured.push(payload);
            return { data: { id: 'msg_123' }, error: null };
          },
        },
      };

      const sent = await service.sendEmail({
        to: 'client@example.com',
        subject: 'Invoice INV-1',
        html: '<p>Hello</p>',
        attachments: [
          {
            filename: 'invoice-INV-1.pdf',
            content: Buffer.from('%PDF-test'),
            contentType: 'application/pdf',
          },
        ],
      });

      expect(sent).toBe(true);
      expect(captured).toHaveLength(1);
      expect(captured[0].from).toBe('SmartInvoice <onboarding@resend.dev>');
      expect(captured[0].to).toEqual(['client@example.com']);
      expect(captured[0].subject).toBe('Invoice INV-1');
      expect(captured[0].attachments[0].filename).toBe('invoice-INV-1.pdf');
    }
  );
});

it('returns false when Resend returns an error or throws', async () => {
  await withEnv({ RESEND_API_KEY: 're_test_only' }, async () => {
    const service = new EmailService();
    (service as any).resend = {
      emails: {
        send: async () => ({ data: null, error: { name: 'validation_error', message: 'Invalid from' } }),
      },
    };
    expect(
      await service.sendEmail({ to: 'client@example.com', subject: 'Test', html: '<p>Hi</p>' })
    ).toBe(false);

    (service as any).resend = {
      emails: {
        send: async () => {
          throw new Error('network error');
        },
      },
    };
    expect(
      await service.sendEmail({ to: 'client@example.com', subject: 'Test', html: '<p>Hi</p>' })
    ).toBe(false);
  });
});

it('sends text-only templates without an HTML part',async()=>{
 await withEnv({RESEND_API_KEY:'re_test_only'},async()=>{
  const service=new EmailService();let captured:any;
  (service as any).resend={emails:{send:async(payload:any)=>{captured=payload;return {data:{id:'text-message'},error:null};}}};
  expect(await service.sendEmail({to:'client@example.com',subject:'Invoice',text:'Hi Harsh,\n\nYour invoice is attached.',replyTo:'founder@example.com'})).toBe(true);
  expect(captured.text).toContain('Your invoice is attached.');expect(captured.html).toBeUndefined();expect(captured.replyTo).toBe('founder@example.com');
 });
});
