import {createHmac,timingSafeEqual} from 'crypto';
import {toMinorUnits} from './money';
export class PaymentConfigurationError extends Error {}
export type PaymentLinkData={amount:number;currency:string;description:string;reference_id:string;customer:{name:string;email:string};notify:{sms:boolean;email:boolean};reminder_enable:boolean;accept_partial:boolean};
export type PaymentStatus={id:string;status:string;amount:number;amount_paid:number;currency:string;reference_id:string;short_url:string;created_at:number};
export function currencyCode(value:string){return ({'$':'USD','₹':'INR','€':'EUR','£':'GBP'} as Record<string,string>)[value]||value.toUpperCase();}
export function verifyPaymentSignature(raw:string,signature:string,secret:string):boolean{
 if(!secret||!/^[a-f0-9]{64}$/i.test(signature))return false;
 const expected=createHmac('sha256',secret).update(raw).digest();
 return timingSafeEqual(new Uint8Array(expected),new Uint8Array(Buffer.from(signature,'hex')));
}
export class PaymentService {
 constructor(private apiKey=process.env.RAZORPAY_KEY_ID||'',private apiSecret=process.env.RAZORPAY_KEY_SECRET||''){}
 private async request(path:string,body?:unknown):Promise<PaymentStatus>{
  if(!this.apiKey||!this.apiSecret)throw new PaymentConfigurationError('Payment provider is not configured');
  const response=await fetch(`https://api.razorpay.com/v1/payment_links${path}`,{method:body?'POST':'GET',headers:{Authorization:`Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!response.ok)throw new Error('Payment provider request failed');
  const result=await response.json();if(typeof result.id!=='string'||typeof result.status!=='string')throw new Error('Invalid payment provider response');return result;
 }
 async createPaymentLink(data:PaymentLinkData){
  const result=await this.request('',data);
  let url:URL;try{url=new URL(result.short_url);}catch{throw new Error('Invalid payment provider response');}
  if(!/^plink_[a-zA-Z0-9]+$/.test(result.id)||result.status!=='created'||result.reference_id!==data.reference_id||result.amount!==data.amount||result.currency!==data.currency||result.amount_paid!==0||url.protocol!=='https:'||url.username||url.password)throw new Error('Payment provider response does not match invoice');
  return result;
 }
 async createPaymentLinkForInvoice(invoice:any){return this.createPaymentLink(PaymentService.generatePaymentLink(invoice));}
 async getPaymentStatus(id:string){if(!/^plink_[a-zA-Z0-9]+$/.test(id))throw new Error('Invalid payment link ID');return this.request(`/${encodeURIComponent(id)}`);}
 static generatePaymentLink(invoice:any):PaymentLinkData{
  const currency=currencyCode(invoice.clientCurrency||'USD'),amount=toMinorUnits(Number(invoice.amount),currency);
  if(!/^[A-Z]{3}$/.test(currency)||!Number.isSafeInteger(amount)||amount<=0)throw new RangeError('Invoice amount or currency is invalid');
  return {amount,currency,description:`Invoice ${invoice.invoiceNumber}`,reference_id:invoice.id,customer:{name:invoice.clientName,email:invoice.clientEmail},notify:{sms:false,email:false},reminder_enable:false,accept_partial:false};
 }
}
