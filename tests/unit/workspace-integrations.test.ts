import {it,expect} from 'bun:test';
import {listIntegrations,saveIntegration,testIntegration,deliverIntegration,disconnectIntegration,sealIntegrationUrl,openIntegrationUrl,validateIntegrationUrl} from '../../lib/workspace-integrations';
process.env.JWT_SECRET ||= 'integration-test-key-for-unit-tests-only-32bytes';
function fixture(){const rows=new Map<string,any>();const index=(w:any)=>JSON.stringify([w.userId,w.kind,w.id]);return {rows,db:{workspaceRecord:{
 findMany:async({where}:any)=>Array.from(rows.values()).filter(row=>row.userId===where.userId&&row.kind===where.kind),
 findUnique:async({where}:any)=>rows.get(index(where.userId_kind_id))||null,
 upsert:async({where,create,update}:any)=>{const k=index(where.userId_kind_id),old=rows.get(k),row=old?{...old,data:update.data,version:old.version+1}:{...create,version:1};rows.set(k,row);return row;},
 updateMany:async({where,data}:any)=>{const row=rows.get(index(where));if(!row||row.version!==where.version)return {count:0};row.data=data.data;row.version++;return {count:1};},
 }}};}
it('stores webhook credentials encrypted and rejects changed ciphertext',()=>{
 const url='https://hooks.slack.com/services/A/B/SECRET',sealed=sealIntegrationUrl(url);
 expect(sealed).not.toContain('SECRET');expect(openIntegrationUrl(sealed)).toBe(url);
 const bytes=Buffer.from(sealed,'base64');bytes[30]^=1;expect(()=>openIntegrationUrl(bytes.toString('base64'))).toThrow();
});
it('accepts provider URLs, preserves trailing slashes and rejects private or spoofed destinations',()=>{
 expect(validateIntegrationUrl('zapier','https://hooks.zapier.com/hooks/catch/123/token/').endsWith('/')).toBe(true);
 expect(validateIntegrationUrl('slack','https://hooks.slack.com/services/A/B/C')).toContain('hooks.slack.com');
 for(const url of ['http://hooks.slack.com/services/A/B/C','https://hooks.slack.com.evil.test/services/A','https://127.0.0.1/services/A','https://user:pass@hooks.slack.com/services/A'])expect(()=>validateIntegrationUrl('slack',url)).toThrow();
 expect(()=>validateIntegrationUrl('webhooks','https://169.254.169.254/metadata')).toThrow();
});
it('connections activate only after confirmed delivery, remain owner-scoped and disconnect stops delivery',async()=>{
 const {db,rows}=fixture(),calls:any[]=[];
 const send=async(url:string,body:unknown,headers:Record<string,string>)=>{calls.push({url,body,headers});return {status:200};};
 await saveIntegration('owner','slack','https://hooks.slack.com/services/A/B/SECRET',db);
 expect((await listIntegrations('owner',db))[0].enabled).toBe(false);
 expect((await listIntegrations('other-owner',db)).every(row=>!row.configured)).toBe(true);
 expect(JSON.stringify(await listIntegrations('owner',db))).not.toContain('SECRET');
 expect((await testIntegration('owner','slack',db,send)).delivered).toBe(true);
 expect((await listIntegrations('owner',db))[0].enabled).toBe(true);
 expect(calls[0].headers['X-SmartInvoice-Signature'].startsWith('sha256=')).toBe(true);
 await disconnectIntegration('owner','slack',db);
 await deliverIntegration('owner','slack',{id:'event',type:'invoices.created',resource:'invoices',occurredAt:'2026-12-30T00:00:00Z'},false,db,send);
 expect(calls.length).toBe(1);expect(rows.size).toBe(1);
});
it('failed tests remain inactive and delivery errors never expose webhook secrets',async()=>{
 const {db}=fixture();await saveIntegration('owner','webhooks','https://example.com/private-webhook-token',db);
 const result=await testIntegration('owner','webhooks',db,async()=>{throw new Error('private-webhook-token');});
 expect(result.delivered).toBe(false);const list=await listIntegrations('owner',db);
 expect(list.find(row=>row.id==='webhooks')?.enabled).toBe(false);
 expect(list.find(row=>row.id==='webhooks')?.lastStatus).toBe('failed');
 expect(JSON.stringify(list)).not.toContain('private-webhook-token');
});
