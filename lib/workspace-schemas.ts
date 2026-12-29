import { z } from 'zod';
import { calculateInvoiceTotals, fromMinorUnits, toMinorUnits, getCurrencyDecimals, halfToEven } from './money';
import {validateNumberSettings} from './document-number-config';

const text=(max:number)=>z.string().trim().max(max);
const money=z.number().finite().min(0).max(1_000_000_000);
export const recordId=z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Invalid date');
const currency=z.string().regex(/^[A-Z]{3}$/);
const appearance=z.object({font:z.string().regex(/^#[0-9a-f]{6}$/i),background:z.string().regex(/^#[0-9a-f]{6}$/i),layout:z.string().max(40)}).optional();
const product=z.object({name:text(200).min(1),details:text(5000).default(''),quantity:z.number().finite().positive().max(1_000_000).default(1),price:money,favorite:z.boolean().default(false),archived:z.boolean().default(false)});
const quote=z.object({appearance,sectionOrder:z.array(z.string().max(40)).max(10).optional(),number:text(64).default(''),client:text(200).min(1),email:z.union([z.string().email().max(320),z.literal('')]).default(''),address:text(1000).default(''),date,validUntil:date,currency,status:z.enum(['draft','sent','accepted','declined']).default('draft'),notes:text(10000).default(''),tax:z.number().finite().min(0).max(100).default(0),discount:money.default(0),items:z.array(z.object({id:recordId,description:text(1000).min(1),quantity:z.number().finite().positive().max(1_000_000),rate:money})).min(1).max(100)}).refine(v=>v.validUntil>=v.date,{message:'Validity must not precede issue date',path:['validUntil']});
const page=z.object({title:text(300).default(''),customer:text(200).default(''),appearance,projectId:recordId.nullable().optional(),status:z.enum(['Draft','Published']).default('Draft'),blocks:z.array(z.object({id:recordId,type:z.enum(['text','heading','quote','list']),text:z.string().max(10000)})).max(200)});
const preferences=z.object({values:z.record(z.string(),z.union([z.string().max(200000),z.number().finite(),z.boolean(),z.null()])).refine(v=>Object.keys(v).length<=100,'Too many preferences'),templates:z.array(z.object({id:recordId,name:text(200),details:text(10000)})).max(100).default([])});
export const workspaceSchemas={products:product,quotes:quote,pages:page,preferences};
export type WorkspaceKind=keyof typeof workspaceSchemas;

export function validateWorkspaceRecord(kind:WorkspaceKind,input:unknown):Record<string,unknown>{
 const data=workspaceSchemas[kind].parse(input);
 if(kind==='preferences'&&(input as any)?.id==='invoicing')validateNumberSettings((data as z.infer<typeof preferences>).values);
 if(kind==='quotes'){
  const q=data as z.infer<typeof quote>;
  const decimals=getCurrencyDecimals(q.currency),scale=10**Math.max(0,4-decimals);
  const result=calculateInvoiceTotals({currency:q.currency,items:q.items.map(i=>({quantity:i.quantity,unitPriceMinor:halfToEven(i.rate*10**decimals*scale),unitPriceScale:scale})),discountMinor:toMinorUnits(q.discount,q.currency),taxBasisPoints:Math.round(q.tax*100)});
  return {...q,subtotal:fromMinorUnits(result.subtotalMinor,q.currency),discount:fromMinorUnits(result.discountMinor,q.currency),taxAmount:fromMinorUnits(result.taxMinor,q.currency),total:fromMinorUnits(result.totalMinor,q.currency)};
 }
 return data;
}
