export type DemoInvoice = { id:string; category:string; title:string; client:string; description:string; items:Array<{name:string;quantity:number;rate:number}> };
export const demoInvoices:DemoInvoice[]=[
 {id:'freelance',category:'Freelance work',title:'Brand identity',client:'Paper & Pine',description:'For independent projects with clear deliverables and a single invoice.',items:[{name:'Visual identity',quantity:1,rate:1200},{name:'Brand guidelines',quantity:1,rate:600}]},
 {id:'web',category:'Web design',title:'Website design & build',client:'Fieldwork Studio',description:'Bring discovery, design and development together in one document.',items:[{name:'Website design',quantity:1,rate:1800},{name:'Frontend development',quantity:1,rate:3200}]},
 {id:'retainer',category:'Monthly retainer',title:'Monthly design support',client:'Juniper Goods',description:'A familiar starting point for ongoing work and monthly billing.',items:[{name:'Design support',quantity:1,rate:1600},{name:'Website maintenance',quantity:1,rate:400}]},
 {id:'consulting',category:'Consulting',title:'Strategy & advisory',client:'Common Ground',description:'Make time, sessions and professional advice easy to account for.',items:[{name:'Strategy workshop',quantity:1,rate:900},{name:'Follow-up consultation',quantity:2,rate:150}]},
];
export const invoiceTotal=(invoice:DemoInvoice)=>invoice.items.reduce((total,item)=>total+item.quantity*item.rate,0);
export const demoMoney=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(value);

export const faqItems=[
 ['What is SmartInvoice?','SmartInvoice is an invoicing workspace for freelancers and independent businesses. Create a document, customize its design, download a PDF, and keep saved invoices and clients together.'],
 ['Can I download an invoice without an account?','Yes. You can create an invoice and download its PDF as a guest. You will need an account to save invoices to your workspace or send them through the application.'],
 ['Do my clients need an account?','Clients can receive a downloaded PDF without a SmartInvoice account. When you share a client invoice link, share it only with the intended recipient. Anyone with that link may be able to view its contents.'],
 ['Can I change the invoice template?','Yes. The editor includes a template picker, business logo upload, currency settings, and editable client details and line items. Switching a built-in design keeps your invoice information in place.'],
 ['How do reminders work?','Signed-in workspaces include reminder tools for unpaid invoices. Email delivery and scheduled reminders depend on the email provider and deployment configuration. Review a reminder before sending it.'],
 ['Where are my invoices stored?','Invoices saved while signed in are stored in your account workspace. Some frontend preferences and saved design templates use your browser storage. A guest PDF download does not create a saved workspace invoice.'],
 ['Can I add tax and discounts?','You can enter tax and discount rates and review the calculated totals before downloading. SmartInvoice is not tax, accounting or legal advice. Check your local invoicing requirements or speak with a qualified professional.'],
 ['What will Pro include?','Pro is a planned offering for businesses that want a more tailored workflow. Paid-plan prices, limits and availability have not been finalized. The pricing section labels these plans as planned rather than offering checkout.'],
 ['Can I use SmartInvoice with a team?','The current workspace includes team-management screens, but paid seats and invitations are not a completed subscription service. Contact us about your requirements before relying on a shared-team workflow.'],
];

export const workflowSteps=[
 {name:'Draft',title:'Start with the work, not a blank page.',description:'Add your business, client and line items. The invoice takes shape as you go.',event:'Invoice created',detail:'Your project details are ready to review.'},
 {name:'Customize',title:'Make every detail feel like you.',description:'Choose a template, add your logo and check the dates, tax and payment details.',event:'Design reviewed',detail:'Branding and invoice details checked.'},
 {name:'Send',title:'Give your client one clear next step.',description:'Download a PDF or use your signed-in workspace to send the invoice.',event:'Invoice sent',detail:'The invoice has reached your client.'},
 {name:'Track',title:'Know what still needs your attention.',description:'Keep sent invoices, reminders and recorded payments together in your workspace.',event:'Payment recorded',detail:'The invoice is marked as paid.'},
];
