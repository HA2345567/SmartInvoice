import {EMAIL_TEMPLATES} from '../lib/email-templates';
import {writeFileSync} from 'node:fs';
const header='# SmartInvoice email copy\n\nAll templates use plain text. Replace the placeholders with confirmed values before sending. Attach a PDF only where the email says one is attached.\n\nExisting delivery flows use plain text for invoices, recurring invoices, reminders, proposals, shared documents, workspace invitations, AI follow-ups, and delivery tests. Account, trial, subscription, export, and support templates below are prepared copy. Their presence does not enable automatic delivery. Connect each to a confirmed application event before use. Subscription copy must use the actual paid plan and provider-confirmed dates. Security alerts must describe recorded events.\n\n';
const body=Object.entries(EMAIL_TEMPLATES).map(([name,template])=>`## ${name.replaceAll('_',' ')}\n\nSubject — ${template.subject}\n\n${template.body}`).join('\n\n---\n\n');
writeFileSync('docs/EMAIL-TEMPLATES.md',header+body+'\n');
console.log(`Wrote ${Object.keys(EMAIL_TEMPLATES).length} plain-text email templates.`);
