import {expect,test} from 'bun:test';
import {convertProposal} from '../../lib/proposal-conversion';

function fixture(proposal:any,financials:any=null) {
  const calls:string[] = [];
  let saved:any;
  const tx:any = {
    user:{findUnique:async()=>({invoicePrefix:'INV'})},
    workspaceRecord:{findUnique:async({where}:any)=>where.userId_kind_id.id.startsWith('_internal_proposal_financials_')&&financials?{data:financials}:null,upsert:async()=>({})},
    $executeRaw:async()=>{calls.push('serialize');},
    $queryRaw:async()=>{calls.push('lock');},
    invoice:{
      findMany:async()=>[],
      findFirst:async()=>saved,
      create:async({data}:any)=>{calls.push('create');saved={id:'invoice',...data};return saved;},
    },
    proposal:{
      findFirst:async({where}:any)=>{calls.push('read');expect(where).toEqual({id:'p1',userId:'owner'});return proposal;},
      update:async()=>{calls.push('accept');},
    },
  };
  return {db:{$transaction:async(fn:any)=>fn(tx)},calls,get saved(){return saved;}};
}
const proposal = {
  id:'p1',amount:999999,clientName:'Client',clientEmail:'client@example.com',
  proposalNumber:'P1',items:JSON.stringify([{description:'Design',quantity:2,rate:125}]),
};
test('conversion locks before reading and derives totals from legacy line items',async()=>{
  const state = fixture(proposal);
  const invoice = await convertProposal(state.db,'owner','p1',new Date('2026-12-17T00:00:00Z'));
  expect(state.calls).toEqual(['serialize','lock','read','serialize','create','accept']);
  expect(invoice.invoiceNumber).toBe('INV-0001');
  expect(invoice.amount).toBe(250);
  expect(invoice.items[0].amount).toBe(250);
  expect(invoice.dueDate).toBe('2027-01-16');
  const retry = await convertProposal(state.db,'owner','p1');
  expect(retry.id).toBe(invoice.id);
  expect(state.calls.filter(call=>call==='create')).toHaveLength(1);
});
test('missing or foreign proposals never create invoices',async()=>{
  const state = fixture(null);
  expect(await convertProposal(state.db,'owner','p1')).toBeNull();
  expect(state.saved).toBeUndefined();
});
test('malformed legacy items fail before invoice creation or acceptance',async()=>{
  const state = fixture({...proposal,items:'invalid JSON'});
  await expect(convertProposal(state.db,'owner','p1')).rejects.toThrow();
  expect(state.calls).toEqual(['serialize','lock','read']);
});

test('conversion retains the saved proposal tax, discount and accepted total',async()=>{
 const state=fixture({...proposal,items:[{description:'Consulting',quantity:1,rate:100}],amount:88},{currency:'USD',subtotal:100,taxRate:10,discountRate:20,taxAmount:8,discountAmount:20,amount:88});
 const invoice=await convertProposal(state.db,'owner','p1');
 expect(invoice.amount).toBe(88);expect(invoice.taxRate).toBe(10);expect(invoice.discountRate).toBe(20);expect(invoice.taxAmount).toBe(8);expect(invoice.discountAmount).toBe(20);
});
