import {expect,it} from 'bun:test';
import {productPath,productEventSchema,isCrmOwner} from '../../lib/product-events';
it('strips private query values and rejects arbitrary payloads',()=>{
 expect(productPath('/dashboard/create?edit=private-id')).toBe('/dashboard/create');
 expect(productPath('/api/proposals/public/private-token')).toBe('/other');
 expect(productPath('/dashboard/settings/account')).toBe('/dashboard/settings');
 expect(productEventSchema.safeParse({id:crypto.randomUUID(),sessionId:crypto.randomUUID(),name:'pdf_download',path:'/',userId:'owner'}).success).toBe(false);
 expect(productEventSchema.safeParse({id:crypto.randomUUID(),sessionId:crypto.randomUUID(),name:'password',path:'/'}).success).toBe(false);
});
it('uses a server-controlled owner allowlist',()=>{
 const previous=process.env.CRM_OWNER_EMAILS;process.env.CRM_OWNER_EMAILS='founder@example.com';
 try{expect(isCrmOwner('FOUNDER@example.com')).toBe(true);expect(isCrmOwner('other@example.com')).toBe(false);}finally{if(previous===undefined)delete process.env.CRM_OWNER_EMAILS;else process.env.CRM_OWNER_EMAILS=previous;}
});
