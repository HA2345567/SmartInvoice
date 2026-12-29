import { describe, expect, test } from 'bun:test';
import { NextRequest } from 'next/server';
import { createProposalDelivery, proposalEmail } from '../../lib/proposal-delivery';

const proposal = { id:'p1', userId:'u1', status:'draft', clientEmail:'client@example.com', clientName:'<Client>', proposalNumber:'P-1', title:'Design', amount:100, items:[{description:'<script>',quantity:1,rate:100}], scope:'Scope', terms:'Terms' };
const user = {id:'u1', actorId:'actor-test', workspaceRole:'owner', name:'Studio'};
const request = () => new NextRequest('http://localhost/api/proposals/p1/send',{method:'POST'});
const ctx = {params:{id:'p1'}};

describe('proposal delivery', () => {
  test('escapes client content in the email', () => {
    const html = proposalEmail(proposal, 'Studio');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });
  test('does not send without email configuration', async () => {
    let sends = 0;
    const db = {proposal:{findFirst:async()=>proposal}};
    const handler = createProposalDelivery({db,auth:async()=>user as any,configured:()=>false,send:async()=>{sends++;return true}});
    expect((await handler(request(),ctx)).status).toBe(503);
    expect(sends).toBe(0);
  });
  test('records successful delivery and updates status only after acceptance', async () => {
    const calls:string[] = [];
    const db:any = {
      proposal:{findFirst:async()=>proposal,updateMany:()=>{calls.push('status');return Promise.resolve({count:1})}},
      workspaceRecord:{findUnique:async()=>null,create:async()=>{calls.push('ledger')},update:()=>{calls.push('ledger-update');return Promise.resolve({})}},
      $transaction:async(promises:Promise<unknown>[])=>Promise.all(promises),
    };
    const handler = createProposalDelivery({db,auth:async()=>user as any,configured:()=>true,baseUrl:'https://app.example.test',send:async email=>{calls.push('send');expect(email.to).toBe('client@example.com');return true}});
    expect((await handler(request(),ctx)).status).toBe(200);
    expect(calls).toEqual(['ledger','ledger','send','status','ledger-update']);
  });
  test('unconfirmed delivery never marks proposal sent', async () => {
    let updated = false;
    const db:any = {proposal:{findFirst:async()=>proposal,updateMany:()=>{updated=true}},workspaceRecord:{findUnique:async()=>null,create:async()=>{},update:async()=>{}}};
    const handler = createProposalDelivery({db,auth:async()=>user as any,configured:()=>true,baseUrl:'https://app.example.test',send:async()=>false});
    expect((await handler(request(),ctx)).status).toBe(502);
    expect(updated).toBe(false);
  });
});
