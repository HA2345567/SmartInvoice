import {documentCurrency} from './document-currency';

const clean=(value:unknown)=>String(value??'').replace(/\r/g,'').trim();
const link=(value:unknown)=>/^https?:\/\//i.test(clean(value))?clean(value):'';
function money(amount:unknown,currency:unknown){return new Intl.NumberFormat('en-US',{style:'currency',currency:documentCurrency(String(currency||'USD'))}).format(Number(amount)||0);}
function date(value:unknown){const raw=clean(value);if(!raw)return 'Not specified';const parsed=new Date(raw.length===10?raw+'T12:00:00Z':raw);return Number.isNaN(parsed.getTime())?raw:new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(parsed);}

export function invoiceEmailText(invoice:any,company:any){
 const sender=clean(company?.name||company?.company||'SmartInvoice');
 return [
  `Hi ${clean(invoice.clientName)||'there'},`,
  `Thank you for working with ${sender}. Your invoice ${clean(invoice.invoiceNumber)} is ready, and a PDF copy is attached for your records.`,
  [`Invoice ${clean(invoice.invoiceNumber)}`,`Issued ${date(invoice.date)}`,`Due ${date(invoice.dueDate)}`,`Amount due ${money(invoice.amount,invoice.clientCurrency)}`].join('\n'),
  link(invoice.paymentLink)?`You can review the payment details and pay here\n${link(invoice.paymentLink)}`:'Please use the payment details in the attached invoice to arrange payment.',
  'If anything needs clarifying, contact us before making payment. We’re happy to help.',
  `Thank you,\n${sender}${company?.email?'\n'+clean(company.email):''}`,
 ].join('\n\n');
}

export function reminderEmailText(name:string,number:string,currency:string,amount:number,due:string,paymentLink:string,daysOverdue?:number){
 return [`Hi ${clean(name)||'there'},`,
 `A quick reminder that invoice ${clean(number)} for ${money(amount,currency)} ${daysOverdue&&daysOverdue>0?'was due':'is due'} on ${date(due)}.`,
 'If you’ve already paid, thank you. Please send us the payment reference so we can update our records.',
 link(paymentLink)?`Payment details\n${link(paymentLink)}`:'Please refer to the payment details on your invoice.',
 'If you need a copy of the invoice or would like to discuss payment timing, contact the business that issued it.',
 'Thank you,\nSmartInvoice'].join('\n\n');
}

export function proposalEmailText(proposal:any,sender:string,url?:string){
 return [`Hi ${clean(proposal.clientName)||'there'},`,
 `${clean(sender)} has prepared a proposal for you.`,
 `${clean(proposal.title)}\nProposal ${clean(proposal.proposalNumber)}\nTotal ${money(proposal.amount,'USD')}`,
 clean(proposal.scope),clean(proposal.terms),
 link(url)?`Review the full proposal and accept it here\n${link(url)}\nThis link expires in seven days.`:'Contact the sender to review the full proposal.',
 `Please contact ${clean(sender)} with any questions before accepting.`,
 `Thank you,\n${clean(sender)}`].filter(Boolean).join('\n\n');
}

export function welcomeEmailText(name:string,url:string){
 return [`Hi ${clean(name)||'there'},`,'Welcome to SmartInvoice. Your workspace is ready.',
 'Start with your business details, add a customer, and create your first invoice. You can preview your document before downloading or sending it.',
 link(url)?`Open your workspace\n${link(url)}`:'',
 'Your plan and trial details are available in your workspace settings.',
 'Thank you for choosing SmartInvoice,\nThe SmartInvoice team'].filter(Boolean).join('\n\n');
}
