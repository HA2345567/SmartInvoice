import { describe, expect, test } from 'bun:test';
import { NextRequest } from 'next/server';
import { createProposalDelivery } from '../../lib/proposal-delivery';
import { createPublicProposal } from '../../lib/proposal-public';

function fixture() {
  const rows:any[] = [];
  const proposal:any = {id:'p1',userId:'owner',status:'draft',updatedAt:'v1',clientEmail:'client@example.test',clientName:'Client',proposalNumber:'P-1',title:'Website',amount:200,items:[{description:'Design',quantity:2,rate:100}],scope:'Build site',terms:'Net 30',date:new Date().toISOString().slice(0,10),validUntilDays:30};
  let email = '';
  const db:any = {
    proposal:{
      findFirst:async({where}:any)=>where.id===proposal.id && where.userId===proposal.userId ? {...proposal} : null,
      updateMany:({where,data}:any)=>{if(where.id!==proposal.id || where.userId!==proposal.userId || where.status!==proposal.status || where.updatedAt!==proposal.updatedAt)return Promise.resolve({count:0}); Object.assign(proposal,data);return Promise.resolve({count:1});}
    },
    workspaceRecord:{
      findUnique:async({where}:any)=>{const k=where.userId_kind_id;return rows.find(r=>r.id===k.id&&r.kind===k.kind&&r.userId===k.userId)||null;},
      create:async({data}:any)=>{if(rows.some(r=>r.id===data.id&&r.kind===data.kind&&r.userId===data.userId)) throw Object.assign(new Error(),{code:'P2002'});rows.push(data);return data;},
      findFirst:async({where}:any)=>rows.find(r=>r.id===where.id&&r.kind===where.kind)||null,
      update:async({where,data}:any)=>{const k=where.userId_kind_id;const row=rows.find(r=>r.id===k.id&&r.kind===k.kind&&r.userId===k.userId);Object.assign(row,data);return row;}
    }
  };
  db.$transaction=async(input:any)=>typeof input==='function'?input(db):Promise.all(input);
  const delivery=createProposalDelivery({db,auth:async()=>({id:'owner',actorId:'test-flow',workspaceRole:'owner',name:'Studio'} as any),configured:()=>true,baseUrl:'https://app.example.test',send:async data=>{email=data.text;return true}});
  const publicApi=createPublicProposal({db});
  return {db,rows,proposal,delivery,publicApi,email:()=>email};
}
const sendRequest=()=>new NextRequest('https://app.example.test/api/proposals/p1/send',{method:'POST'});
const viewRequest=(token:string,method='GET')=>new NextRequest(`https://app.example.test/api/proposals/public/${token}`,{method,headers:{origin:'https://app.example.test'}});
async function send(f:ReturnType<typeof fixture>) {
  const response=await f.delivery(sendRequest(),{params:{id:'p1'}});
  expect(response.status).toBe(200);
  const token=f.email().match(/\/api\/proposals\/public\/([a-f0-9]{64})/)?.[1];
  expect(token).not.toBeUndefined();
  return token!;
}
describe('public proposal flow',()=>{
  test('tax and discount appear in client terms and changed rates invalidate the link even at the same total',async()=>{
    const f=fixture();f.proposal.amount=88;f.proposal.items=[{description:'Consulting',quantity:1,rate:100}];
    const financials={currency:'USD',subtotal:100,taxRate:10,discountRate:20,taxAmount:8,discountAmount:20,amount:88};
    f.rows.push({userId:'owner',kind:'preferences',id:'_internal_proposal_financials_p1',data:financials});
    const token=await send(f),ctx={params:{token}};
    const html=await(await f.publicApi.GET(viewRequest(token),ctx)).text();
    expect(html).toContain('Subtotal: USD 100.00');expect(html).toContain('Discount (20%)');expect(html).toContain('Tax (10%)');expect(html).toContain('USD 88.00');
    f.rows.find(row=>row.id.startsWith('_internal_proposal_financials_')).data={...financials,taxRate:0,discountRate:12,taxAmount:0,discountAmount:12};
    expect((await f.publicApi.GET(viewRequest(token),ctx)).status).toBe(404);
  });
  test('delivery link shows sent terms and records one acceptance',async()=>{
    const f=fixture(), token=await send(f), ctx={params:{token}};
    expect(JSON.stringify(f.rows)).not.toContain(token);
    const view=await f.publicApi.GET(viewRequest(token),ctx);
    expect(view.status).toBe(200);
    const html=await view.text();
    expect(html).toContain('Build site');
    expect(html).toContain('Accept proposal');
    expect(html).not.toContain('client@example.test');
    const accepted=await f.publicApi.POST(viewRequest(token,'POST'),ctx);
    expect(accepted.status).toBe(200);
    expect(f.proposal.status).toBe('accepted');
    expect(f.rows.filter(r=>r.kind==='proposal-acceptance')).toHaveLength(1);
    expect((await f.publicApi.POST(viewRequest(token,'POST'),ctx)).status).toBe(200);
    expect(f.rows.filter(r=>r.kind==='proposal-acceptance')).toHaveLength(1);
  });
  test('rejects expired links and changed proposal terms',async()=>{
    const f=fixture(), token=await send(f),ctx={params:{token}};
    f.proposal.terms='Changed';
    expect((await f.publicApi.POST(viewRequest(token,'POST'),ctx)).status).toBe(404);
    expect(f.proposal.status).toBe('sent');
    f.proposal.terms='Net 30';
    const future=createPublicProposal({db:f.db,now:()=>new Date(Date.now()+8*86400000)});
    expect((await future.GET(viewRequest(token),ctx)).status).toBe(404);
  });
  test('does not allow acceptance after the proposal validity date',async()=>{
    const f=fixture();
    f.proposal.date=new Date(Date.now()-3*86400000).toISOString().slice(0,10);
    f.proposal.validUntilDays=1;
    const token=await send(f),ctx={params:{token}};
    expect(await (await f.publicApi.GET(viewRequest(token),ctx)).text()).toContain('This proposal has expired');
    expect((await f.publicApi.POST(viewRequest(token,'POST'),ctx)).status).toBe(409);
    expect(f.proposal.status).toBe('sent');
  });
  test('rejects cross-origin acceptance and unknown links',async()=>{
    const f=fixture(),token=await send(f);
    const bad=new NextRequest(`https://app.example.test/api/proposals/public/${token}`,{method:'POST',headers:{origin:'https://evil.example'}});
    expect((await f.publicApi.POST(bad,{params:{token}})).status).toBe(403);
    expect((await f.publicApi.GET(viewRequest('bad'),{params:{token:'bad'}})).status).toBe(404);
  });
});
