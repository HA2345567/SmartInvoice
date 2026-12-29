import {z} from 'zod';
import {advanceBillingDate} from './recurring-date';
import {invoicePresentation} from './invoice-presentation';
import { invoiceAdjustments, adjustmentCurrency } from './invoice-adjustments';
import {calculateInvoiceTotals,fromMinorUnits,getCurrencyDecimals,halfToEven} from './money';
export const invoiceDateSchema=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{
 const parsed=new Date(value+'T12:00:00Z');
 return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
},'Enter a valid calendar date.');
export function validateInvoiceDates(data:{date?:unknown;dueDate?:unknown}){
 const date=invoiceDateSchema.parse(data.date||new Date().toISOString().slice(0,10));
 const due=data.dueDate?invoiceDateSchema.parse(data.dueDate):undefined;
 if(due&&due<date)throw new RangeError('Due date cannot precede issue date.');
}
export const invoiceItems=z.array(z.object({id:z.string().max(80).optional(),description:z.string().trim().min(1).max(1000),quantity:z.coerce.number().finite().min(0).max(1_000_000),rate:z.coerce.number().finite().min(0).max(1_000_000_000)})).min(1).max(100);
export const createInvoiceSchema=z.object({clientName:z.string().trim().min(1).max(200),clientEmail:z.string().trim().email().max(320),invoiceNumber:z.preprocess(value=>value===''?undefined:value,z.string().trim().min(1).max(64).optional()),autoNumber:z.boolean().optional(),items:invoiceItems,taxRate:z.coerce.number().finite().min(0).max(100).default(0),discountRate:z.coerce.number().finite().min(0).max(100).default(0),status:z.enum(['draft','sent']).default('draft'),clientCurrency:z.string().trim().min(1).max(10).default('USD')}) .extend({shippingAmount:z.coerce.number().finite().min(0).max(1_000_000_000).default(0),withholdingRate:z.coerce.number().finite().min(0).max(100).default(0),signatureName:z.string().trim().max(100).default(''),showSignature:z.boolean().default(false)}).passthrough();
export function sanitizeInvoiceInput(input:Record<string,any>){
 const data:Record<string,any>={...input,...invoicePresentation(input)};
 for(const key of ['userId','id','clientId','paymentLink','emailSent','remindersSent','lastReminderSent','publicToken','publicEnabled','viewedAt','createdAt','updatedAt'])delete data[key];
 if(data.metadata){const meta=typeof data.metadata==='object'&&!Array.isArray(data.metadata)?{...data.metadata}:{};Object.assign(meta,invoicePresentation(meta));for(const key of ['providerPaymentLinkId','lastGeneratedAt','generatedFromRecurringId','convertedFromProposalId','timeEntryIds','timeBillingKey'])delete meta[key];data.metadata=meta;}
 const recurringValue=(key:string)=>data[key]??data.metadata?.[key];
 const renewal=recurringValue('autoRenewal'),cycle=recurringValue('billingCycle'),next=recurringValue('nextBillingDate');
 if(renewal!==undefined&&typeof renewal!=='boolean')throw new RangeError('Auto renewal must be a boolean.');
 if(cycle!==undefined&&cycle!==''&&typeof cycle!=='string')throw new RangeError('Invalid billing cycle.');
 if(next!==undefined&&next!==''&&typeof next!=='string')throw new RangeError('Invalid next billing date.');
 if(cycle)advanceBillingDate(next||'2000-01-01',cycle);
 else if(next)advanceBillingDate(next,'monthly');
 if(renewal===true&&(!next||!cycle))throw new RangeError('Auto renewal requires a billing cycle and next billing date.');
 return data;
}
export function invoiceTotals(data:any){
 const items=invoiceItems.parse(data.items),currency=adjustmentCurrency(data.clientCurrency||'USD');
 if(!/^[A-Z]{3}$/.test(currency))throw new RangeError('Invalid currency');
 const taxRate=z.coerce.number().finite().min(0).max(100).parse(data.taxRate??0),discountRate=z.coerce.number().finite().min(0).max(100).parse(data.discountRate??0);
 const shippingAmount=z.coerce.number().finite().min(0).max(1_000_000_000).parse(data.shippingAmount??data.metadata?.shippingAmount??0), withholdingRate=z.coerce.number().finite().min(0).max(100).parse(data.withholdingRate??data.metadata?.withholdingRate??0);
 const scale=10**Math.max(0,4-getCurrencyDecimals(currency));
 const totals=calculateInvoiceTotals({currency,items:items.map(i=>({quantity:i.quantity,unitPriceMinor:halfToEven(i.rate*10**getCurrencyDecimals(currency)*scale),unitPriceScale:scale})),taxBasisPoints:Math.round(taxRate*100),discountBasisPoints:Math.round(discountRate*100)});
 const adjusted=invoiceAdjustments(fromMinorUnits(totals.subtotalMinor,currency),fromMinorUnits(totals.discountMinor,currency),fromMinorUnits(totals.taxMinor,currency),currency,shippingAmount,withholdingRate);
 return {shippingAmount,withholdingRate,withholdingAmount:adjusted.withholdingAmount,items:items.map((i,index)=>({...i,id:i.id||`item_${index+1}`,amount:fromMinorUnits(totals.lineAmountsMinor[index],currency)})),subtotal:fromMinorUnits(totals.subtotalMinor,currency),discountAmount:fromMinorUnits(totals.discountMinor,currency),taxAmount:fromMinorUnits(totals.taxMinor,currency),amount:adjusted.total,taxRate,discountRate};
}
