import {expect,test} from 'bun:test';
import {assignDocumentNumber,previewDocumentNumber,documentNumberOverview} from '../../lib/document-numbering';
import {DOCUMENT_NUMBER_TYPES,validateNumberSettings,invoiceNumberType,type DocumentNumberType} from '../../lib/document-number-config';
function fixture(){
 const records:any[]=[],invoices:any[]=[],proposals:any[]=[],users:any={a:{invoicePrefix:'INV'},b:{invoicePrefix:'INV'}};
 const matches=(row:any,where:any):boolean=>Object.entries(where).every(([key,value]:any)=>key==='data'?row.data?.number===value.equals:key==='id'&&value?.not?row.id!==value.not:typeof value==='object'&&value?.startsWith?String(row[key]).startsWith(value.startsWith):value?.in?value.in.includes(row[key]):row[key]===value);
 const tx:any={
  $executeRaw:async()=>1,user:{findUnique:async({where}:any)=>users[where.id]},
  workspaceRecord:{findUnique:async({where}:any)=>records.find(r=>matches(r,where.userId_kind_id)),findMany:async({where}:any)=>records.filter(r=>matches(r,where)),findFirst:async({where}:any)=>records.find(r=>matches(r,where)),upsert:async({where,create,update}:any)=>{let row=records.find(r=>matches(r,where.userId_kind_id));if(row)row.data=update.data;else records.push(row={...create});return row;}},
  invoice:{findMany:async({where}:any)=>invoices.filter(r=>matches(r,where)),findFirst:async({where}:any)=>invoices.find(r=>matches(r,where))},
  proposal:{findMany:async({where}:any)=>proposals.filter(r=>matches(r,where)),findFirst:async({where}:any)=>proposals.find(r=>matches(r,where))},
 };
 async function save(type:DocumentNumberType,userId='a',number?:string){const value=await assignDocumentNumber(tx,userId,type,number);const row={id:String(invoices.length+proposals.length+records.length),userId};if(type==='quote')records.push({...row,kind:'quotes',data:{number:value}});else if(type==='proposal')proposals.push({...row,proposalNumber:value});else invoices.push({...row,invoiceNumber:value});return value;}
 const settings=(values:any)=>{const row=records.find(r=>r.kind==='preferences');if(row)row.data={values};else records.push({userId:'a',kind:'preferences',id:'invoicing',data:{values}});};
 return {tx,records,invoices,proposals,users,save,settings};
}
test('each document type and workspace has an independent durable sequence; previews do not consume numbers',async()=>{
 const f=fixture();for(const type of Object.keys(DOCUMENT_NUMBER_TYPES) as DocumentNumberType[]){
  expect((await previewDocumentNumber(f.tx,'a',type)).number).toBe(DOCUMENT_NUMBER_TYPES[type].prefix+'-0001');
  expect((await previewDocumentNumber(f.tx,'a',type)).number).toBe(DOCUMENT_NUMBER_TYPES[type].prefix+'-0001');
  expect(await f.save(type)).toBe(DOCUMENT_NUMBER_TYPES[type].prefix+'-0001');
  expect(await f.save(type)).toBe(DOCUMENT_NUMBER_TYPES[type].prefix+'-0002');
 }
 expect(await f.save('sales','b')).toBe('INV-0001');
 f.invoices.length=0;expect(await f.save('sales')).toBe('INV-0003');
});
test('legacy and manual numbers are preserved and seed the next number; duplicates cannot be saved',async()=>{
 const f=fixture();f.invoices.push({id:'old',userId:'a',invoiceNumber:'INV-0042'});
 expect(await f.save('sales')).toBe('INV-0043');expect(await f.save('sales','a','CUSTOM-2026')).toBe('CUSTOM-2026');
 expect(await f.save('sales','a','INV-0100')).toBe('INV-0100');expect(await f.save('sales')).toBe('INV-0101');
 expect(f.invoices[0].invoiceNumber).toBe('INV-0042');await expect(f.save('sales','a','INV-0042')).rejects.toThrow('already exists');
 await f.save('quote','a','QT-0020');await expect(f.save('quote','a','QT-0020')).rejects.toThrow('already exists');expect(await f.save('quote')).toBe('QT-0021');
});
test('prefix, next number and optional date settings apply without resetting the counter',async()=>{
 const f=fixture();f.settings({'Invoice Prefix':'SI/','Next Invoice Number':'25','Include date in number':true});
 expect(await assignDocumentNumber(f.tx,'a','sales',undefined,{now:new Date('2026-12-21T00:00:00Z')})).toBe('SI/20261221-0025');
 f.settings({'Invoice Prefix':'BILL','Next Invoice Number':'1'});expect(await f.save('sales')).toBe('BILL-0026');
 const overview=await documentNumberOverview(f.tx,'a');expect(overview.sales.next).toBe(27);expect(overview.quote.next).toBe(1);
});
test('manual mode, duplicate edits, bounds and settings validation fail safely',async()=>{
 const f=fixture();f.users.a.autoGenerateNumbers=false;expect((await previewDocumentNumber(f.tx,'a','sales')).number).toBe('');
 await expect(f.save('sales')).rejects.toThrow('disabled');expect(await f.save('sales','a','MANUAL-1')).toBe('MANUAL-1');
 expect(await assignDocumentNumber(f.tx,'a','sales','MANUAL-1',{excludeId:f.invoices[0].id})).toBe('MANUAL-1');
 for(const values of [{'Invoice Prefix':''},{'Quote Prefix':'bad prefix'},{'Next Invoice Number':'0'},{'Next Proposal Number':'1.5'},{'Next Tax Number':'1000000000'},{'Include date in number':'yes'}])expect(()=>validateNumberSettings(values)).toThrow();
 validateNumberSettings({'Invoice Prefix':'SI-','Next Invoice Number':'100'});expect(invoiceNumberType('constructor')).toBe('sales');
 f.users.a.autoGenerateNumbers=true;await f.save('sales','a','INV-999999999');await expect(f.save('sales')).rejects.toThrow('limit');
});
