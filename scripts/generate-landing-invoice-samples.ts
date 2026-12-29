import {mkdir,writeFile} from 'node:fs/promises';
import {generateInvoiceDocumentPdf} from '../lib/invoice-document-pdf';
import {invoiceAppearancePreset} from '../lib/invoice-appearance';
import {invoiceTotals} from '../lib/invoice-validation';
import {closeSandboxedBrowser} from '../lib/pdf-chromium';
const directory='public/landing/invoice-samples';
async function main(){await mkdir(directory,{recursive:true});for(const id of ['floral','midnight','meadow','classic','editorial']){
 const data={...invoiceAppearancePreset(id),documentFont:'Inter' as const,documentLayout:'Left Aligned',invoiceType:'sales',invoiceTitle:'INVOICE',invoiceNumber:`SI-${id.toUpperCase()}-DEMO`,date:'2026-12-22',dueDate:'2027-01-21',clientCurrency:'USD',companyName:'Studio North',companyEmail:'studio@example.com',companyAddress:'25 Sample Street\nLondon, United Kingdom',companyWebsite:'studio.example.com',companyLogo:id==='midnight'?'/brand/pixel-s.svg':'/brand/pixel-s-ink.svg',clientName:'Harbor Studio',clientEmail:'accounts@example.com',clientAddress:'10 Example Avenue\nBristol, United Kingdom',items:[{id:'strategy',description:'Creative strategy workshop',quantity:1.5,rate:120},{id:'research',description:'Research and concept development',quantity:2,rate:85},{id:'handover',description:'Final design and handover',quantity:1,rate:150}],taxRate:10,discountRate:0,shippingAmount:0,withholdingRate:0,showSignature:true,signatureName:'Alex Morgan',paymentMethod:'Bank Transfer',paymentNotes:'Example Bank · Account 0000 1234\nReference: invoice number',notes:'Thank you for your business. This is a sample invoice for design preview.',terms:'Payment due within 30 days.',showPaymentDetails:true};
 await writeFile(`${directory}/${id}.pdf`,await generateInvoiceDocumentPdf({...data,...invoiceTotals(data)} as any));console.log(`Generated ${id} PDF`);
}}main().finally(()=>closeSandboxedBrowser());
