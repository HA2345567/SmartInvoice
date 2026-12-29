import {invoiceTotals} from './invoice-validation';
import {z} from 'zod';
import {PROPOSAL_FINANCIAL_PREFIX} from './workspace-internal-records';

// The database restricts record kinds; internal preferences already host owner-scoped system records.
export const PROPOSAL_FINANCIAL_KIND='preferences';
export const proposalFinancialRecordId=(id:string)=>PROPOSAL_FINANCIAL_PREFIX+id;
export class ProposalFinancialConflictError extends Error {}
const percentage=z.coerce.number().finite().min(0).max(100);
const financialSchema=z.object({currency:z.literal('USD'),taxRate:percentage,discountRate:percentage,subtotal:z.number().finite().nonnegative(),taxAmount:z.number().finite().nonnegative(),discountAmount:z.number().finite().nonnegative(),amount:z.number().finite().nonnegative()});
export type ProposalFinancials=z.infer<typeof financialSchema>;

/** Proposals currently support USD; reuse the invoice rounding rules at every boundary. */
export function calculateProposalFinancials(items:unknown,input:Record<string,unknown>={},previous?:ProposalFinancials|null){
 const totals=invoiceTotals({items,clientCurrency:'USD',taxRate:input.taxRate??previous?.taxRate??0,discountRate:input.discountRate??previous?.discountRate??0,shippingAmount:0,withholdingRate:0});
 const financials:ProposalFinancials={currency:'USD',taxRate:totals.taxRate,discountRate:totals.discountRate,subtotal:totals.subtotal,taxAmount:totals.taxAmount,discountAmount:totals.discountAmount,amount:totals.amount};
 return {items:totals.items,financials};
}
export function storedProposalFinancials(value:unknown):ProposalFinancials|null{const result=financialSchema.safeParse(value);return result.success?result.data:null;}
export const proposalFinancialKey=(userId:string,id:string)=>({userId_kind_id:{userId,kind:PROPOSAL_FINANCIAL_KIND,id:proposalFinancialRecordId(id)}});
export async function readProposalFinancials(db:any,userId:string,id:string):Promise<ProposalFinancials|null>{const row=await db.workspaceRecord.findUnique({where:proposalFinancialKey(userId,id)});return storedProposalFinancials(row?.data);}
/** Missing records are legacy proposals: preserve their amount and existing public-link digest. */
export function withProposalFinancials(proposal:any,financials:ProposalFinancials|null){return financials?{...proposal,...financials,amount:Number(proposal.amount)}:proposal;}
export async function writeProposalFinancials(db:any,userId:string,id:string,financials:ProposalFinancials){
 await db.workspaceRecord.upsert({where:proposalFinancialKey(userId,id),create:{userId,kind:PROPOSAL_FINANCIAL_KIND,id:proposalFinancialRecordId(id),data:financials},update:{data:financials,version:{increment:1}}});
}
export function proposalFinancialBreakdown(value:unknown){
 const financials=storedProposalFinancials(value);if(!financials)return '';
 const money=(value:number)=>`USD ${value.toFixed(2)}`;
 return `<p>Subtotal: ${money(financials.subtotal)}</p>${financials.discountRate?`<p>Discount (${financials.discountRate}%): −${money(financials.discountAmount)}</p>`:''}${financials.taxRate?`<p>Tax (${financials.taxRate}%): ${money(financials.taxAmount)}</p>`:''}`;
}
