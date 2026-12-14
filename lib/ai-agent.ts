import { DatabaseService, Invoice,invalidateInvoicesCache } from './database';
import {prisma} from './prisma';
import {processScheduledReminder} from './scheduled-reminders';

export type Tone = 'polite' | 'firm' | 'final';

export interface FollowUpAction {
    invoiceId: string;
    invoiceNumber: string;
    clientName: string;
    clientEmail: string;
    amount: number;
    daysOverdue: number;
    suggestedTone: Tone;
    subject: string;
    body: string;
}

export class AIAgentService {
    private static readonly TEMPLATES = {
        polite: {
            subject: (inv: string) => `Quick check-in regarding Invoice #${inv}`,
            body: (name: string, inv: string, date: string) => `Hi ${name},\n\nI hope you're having a great week!\n\nI just wanted to drop a friendly note regarding Invoice #${inv} which was due on ${new Date(date).toLocaleDateString()}. It may have slipped through.\n\nCould you please check on this when you have a moment?\n\nBest regards,`
        },
        firm: {
            subject: (inv: string) => `Reminder: Payment overdue for Invoice #${inv}`,
            body: (name: string, inv: string, days: number) => `Hi ${name},\n\nThis is a reminder that payment for Invoice #${inv} is now ${days} days overdue.\n\nWe would appreciate it if you could settle this at your earliest convenience to avoid any service disruptions.\n\nPlease let us know if there is an issue with the payment.\n\nRegards,`
        },
        final: {
            subject: (inv: string) => `URGENT: Final Notice for Invoice #${inv}`,
            body: (name: string, inv: string) => `Hi ${name},\n\nWe still have not received payment for Invoice #${inv}, which requires immediate attention.\n\nPlease remit payment promptly to close this balance.\n\nIf payment is not received, we may have to escalate this matter.\n\nSincerely,`
        }
    };

    private static escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    private static utcDayStart(d: Date): number {
        return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }

    /**
     * Scans all invoices for a user and identifies those requiring follow-up.
     */
    static async scanForFollowUps(userId: string): Promise<FollowUpAction[]> {
        const invoices = await DatabaseService.getInvoicesSummary(userId);
        const todayStart = this.utcDayStart(new Date());
        const actions: FollowUpAction[] = [];

        for (const invoice of invoices) {
            if (!['sent','overdue'].includes(invoice.status) || (invoice.remindersSent || 0) >= 5) continue;

            const dueDate = new Date(invoice.dueDate);
            if (Number.isNaN(dueDate.getTime())) continue;
            const daysOverdue = Math.floor((todayStart - this.utcDayStart(dueDate)) / (1000 * 60 * 60 * 24));

            if (daysOverdue > 0) {
                let tone: Tone = 'polite';
                if (daysOverdue > 7) tone = 'firm';
                if (daysOverdue > 14) tone = 'final';

                // Enforce true 72h (3-day) reminder cooldown
                const lastSent = invoice.lastReminderSent ? new Date(invoice.lastReminderSent) : null;
                if (lastSent && !Number.isNaN(lastSent.getTime())) {
                    const daysSinceLast = Math.floor((todayStart - this.utcDayStart(lastSent)) / (1000 * 60 * 60 * 24));
                    if (daysSinceLast < 3) continue;
                }

                const subject = this.TEMPLATES[tone].subject(invoice.invoiceNumber);
                const body = tone === 'firm'
                    ? this.TEMPLATES.firm.body(invoice.clientName, invoice.invoiceNumber, daysOverdue)
                    : this.TEMPLATES[tone].body(invoice.clientName, invoice.invoiceNumber, invoice.dueDate);

                actions.push({
                    invoiceId: invoice.id,
                    invoiceNumber: invoice.invoiceNumber,
                    clientName: invoice.clientName,
                    clientEmail: invoice.clientEmail,
                    amount: invoice.amount,
                    daysOverdue,
                    suggestedTone: tone,
                    subject,
                    body
                });
            }
        }

        return actions;
    }

    /**
     * Executes the action: verifies invoice ownership, sends email to DB-verified recipient, and updates DB.
     */
    static async executeFollowUp(userId: string, action: FollowUpAction): Promise<boolean> {
        const result=await processScheduledReminder(prisma,action.invoiceId,new Date(),async invoice=>{
        const recipientEmail=invoice.clientEmail.trim();
        const safeHtml = this.escapeHtml(action.body).replace(/\n/g, '<br/>');
        let emailSent = false;

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            try {
                const { EmailService } = await import('@/lib/email-service');
                const emailService = new EmailService();
                emailSent = await emailService.sendEmail({
                    to: recipientEmail,
                    subject: action.subject,
                    html: safeHtml,
                });
            } catch (smtpErr: any) {
                console.warn('[AI Agent] SMTP dispatch warning:', smtpErr?.message || smtpErr);
            }
        }

        if (!emailSent && process.env.RESEND_API_KEY) {
            try {
                const { Resend } = await import('resend');
                const resend = new Resend(process.env.RESEND_API_KEY);
                const res = await resend.emails.send({
                    from: process.env.EMAIL_FROM || 'SmartInvoice AI <ai@onboarding.resend.dev>',
                    to: [recipientEmail],
                    subject: action.subject,
                    html: safeHtml,
                });
                if (!res?.error) {
                    emailSent = true;
                }
            } catch (emailErr: any) {
                console.warn('[AI Agent] Resend email warning:', emailErr?.message || emailErr);
            }
        }

        if (!emailSent) {
            throw new Error('Email delivery failed or no email provider (SMTP/Resend) is configured');
        }

        return true;
        },userId);
        if(result.remindersSent!==1)throw new Error('Invoice is not eligible for a reminder. Check its status, due date, preferences and cooldown.');
        invalidateInvoicesCache(userId);
        return true;
    }
}
