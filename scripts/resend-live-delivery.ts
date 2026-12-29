import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import {EmailService} from '../lib/email-service';
import {invoiceEmailText} from '../lib/email-copy';
import {generateInvoiceDocumentPdf} from '../lib/invoice-document-pdf';
import {mapInvoiceToPdfData} from '../lib/invoice-pdf-mapper';
import {mkdirSync,writeFileSync} from 'node:fs';

async function main(){
 const number='TEST-RESEND-'+Date.now(),date=new Date().toISOString().slice(0,10);
 const invoice={invoiceNumber:number,invoiceTitle:'EMAIL DELIVERY TEST',clientName:'Harsh',clientEmail:'curiousharsh03@gmail.com',clientAddress:'Test delivery only',clientCurrency:'USD',date,dueDate:date,items:[{id:'1',description:'Email delivery test — no payment required',quantity:1,rate:0,amount:0}],amount:0,subtotal:0,taxAmount:0,discountAmount:0,taxRate:0,discountRate:0,notes:'TEST DOCUMENT ONLY. No payment is required.',terms:'No payment is required.',documentTemplate:'modern',headerCover:'none',companyName:'SmartInvoice delivery test'};
 const {documentTemplate: _template,...testDocument}=invoice;
 const pdf=await generateInvoiceDocumentPdf(mapInvoiceToPdfData(testDocument));
 const service=new EmailService();const client=(service as any).resend;
 if(!client)throw Error('Resend is not configured');
 let providerResult:any;const original=client.emails.send.bind(client.emails);
 client.emails.send=async(payload:any)=>{providerResult=await original(payload);return providerResult;};
 const subject=`SmartInvoice email delivery test — ${number}`;
 console.log(JSON.stringify({phase:'sending',recipient:invoice.clientEmail,subject,from:process.env.RESEND_FROM||process.env.EMAIL_FROM||'onboarding@resend.dev'}));
 const accepted=await service.sendEmail({to:invoice.clientEmail,subject,text:'This is the live delivery test you requested. No payment is required.\n\n'+invoiceEmailText(invoice,{name:'SmartInvoice delivery test'}),attachments:[{filename:`${number}.pdf`,content:Buffer.from(pdf),contentType:'application/pdf'}]});
 const id=providerResult?.data?.id;
 const result={accepted,providerMessageId:id||null,subject,recipient:invoice.clientEmail,pdfBytes:pdf.length,error:providerResult?.error||null};
 mkdirSync('artifacts/resend-live',{recursive:true});writeFileSync('artifacts/resend-live/direct-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 if(!accepted)process.exitCode=1;
 if(id){const status=await client.emails.get(id);console.log(JSON.stringify({providerStatus:status?.data?.last_event||null,statusError:status?.error?.message||null}));}
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
