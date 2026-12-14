import {createHash,randomBytes} from 'crypto';
import {z} from 'zod';
import type {PrismaClient} from '@prisma/client';
import {normalizeCsvHeader,parseCsv,csvImportSamples} from './csv';
import {projectSchema,taskSchema} from './project-schemas';
import {invoiceTotals,createInvoiceSchema} from './invoice-validation';

export class CsvImportError extends Error{}
const text=z.string().trim().max(1000),currency=z.string().regex(/^[A-Z]{3}$/),date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Invalid date');
const clientSchema=z.object({name:text.min(1).max(200),email:z.string().trim().email().max(320),company:text.optional(),address:text.optional(),gstNumber:text.optional(),currency:currency.default('USD')});
const expenseSchema=z.object({description:text.min(1),amount:z.coerce.number().finite().positive().max(1e9),date,currency:currency.default('USD'),category:text.default('Other'),vendor:text.optional(),paymentMethod:text.optional(),notes:z.string().max(10000).optional()});
const keys:Record<string,string[]>={Customers:['name','email','company','address','gstNumber','currency'],Projects:['name','description','clientId','clientEmail','status','budget','currency','startDate','dueDate'],Tasks:['title','projectId','description','status','priority','dueDate'],Expenses:['description','amount','date','currency','category','vendor','paymentMethod','notes'],Invoices:['invoiceNumber','clientName','clientEmail','clientCompany','clientAddress','description','quantity','rate','date','dueDate','currency','taxRate','discountRate','notes','terms']};
function stableId(value:string){const chars=createHash('sha256').update(value).digest('hex').slice(0,32).split('');chars[12]='5';chars[16]='8';const h=chars.join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;}

export async function importWorkspaceCsv(db:Pick<PrismaClient,'$transaction'>,userId:string,kind:string,source:string){
 if(!Object.hasOwn(csvImportSamples,kind))throw new CsvImportError('Unsupported import type.');
 const rows=parseCsv(source),headers=rows[0].map(h=>keys[kind].find(k=>normalizeCsvHeader(k)===normalizeCsvHeader(h)));
 if(headers.some(h=>!h))throw new CsvImportError('CSV contains unsupported columns. Download the sample for this import type.');
 const fingerprint=createHash('sha256').update(JSON.stringify([kind,rows])).digest('hex');
 const parsed=rows.slice(1).map((cells,index)=>{
  const input:Record<string,any>={};cells.forEach((v,i)=>{if(v.trim())input[headers[i]!]=v.trim();});
  try{
   let value:any;
   if(kind==='Customers')value=clientSchema.parse(input);
   if(kind==='Projects')value={...projectSchema.parse(input),clientEmail:input.clientEmail?z.string().email().parse(input.clientEmail):undefined};
   if(kind==='Tasks')value=taskSchema.parse(input);
   if(kind==='Expenses')value=expenseSchema.parse(input);
   if(kind==='Invoices'){
    const required=z.object({invoiceNumber:text.min(1).max(64),date,dueDate:date,description:text.min(1),quantity:z.string().min(1),rate:z.string().min(1)}).parse(input);
    if(required.dueDate<required.date)throw new Error('Due date precedes issue date');
    value=createInvoiceSchema.parse({...input,clientCurrency:input.currency||'USD',items:[{description:required.description,quantity:required.quantity,rate:required.rate}],status:'draft'});
    const {shippingAmount,withholdingRate,withholdingAmount,...computed}=invoiceTotals(value);
    value={metadata:{shippingAmount,withholdingRate,withholdingAmount},invoiceNumber:required.invoiceNumber,clientName:value.clientName,clientEmail:value.clientEmail,clientCompany:input.clientCompany||null,clientAddress:input.clientAddress||'',clientCurrency:value.clientCurrency,date:required.date,dueDate:required.dueDate,notes:input.notes||null,terms:input.terms||null,...computed,status:'draft',invoiceType:'sales'};
   }
   return {id:stableId(`${userId}:${fingerprint}:${index}`),...value};
  }catch(error){const detail=error instanceof z.ZodError?error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; '):error instanceof Error?error.message:'Invalid record';throw new CsvImportError(`CSV row ${index+2}: ${detail}`);}
 });
 return db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`invoice-number:${userId}`}))`;
  let imported=0;
  for(const entry of parsed){
   const common={userId,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
   if(kind==='Customers'){
    const existing=await tx.client.findFirst({where:{userId,email:entry.email.toLowerCase()}});
    if(existing&&existing.id!==entry.id)throw new CsvImportError('A customer email already exists. No rows were imported.');
    imported+=(await tx.client.createMany({data:[{...common,...entry,email:entry.email.toLowerCase()}],skipDuplicates:true})).count;
   }
   if(kind==='Projects'){
    const {clientEmail,...data}=entry;
    if(clientEmail){const client=await tx.client.findFirst({where:{userId,email:clientEmail.toLowerCase()},select:{id:true}});if(!client)throw new CsvImportError('Customer email not found in your account. Import customers first.');if(data.clientId&&data.clientId!==client.id)throw new CsvImportError('Customer ID and email do not match.');data.clientId=client.id;}
    if(data.clientId&&!await tx.client.findFirst({where:{id:data.clientId,userId},select:{id:true}}))throw new CsvImportError('Customer not found in your account.');
    imported+=(await tx.project.createMany({data:[{...common,...data}],skipDuplicates:true})).count;
   }
   if(kind==='Tasks'){
    if(!await tx.project.findFirst({where:{id:entry.projectId,userId},select:{id:true}}))throw new CsvImportError('Project not found in your account.');
    imported+=(await tx.task.createMany({data:[{...common,...entry}],skipDuplicates:true})).count;
   }
   if(kind==='Expenses')imported+=(await tx.expense.createMany({data:[{...common,...entry}],skipDuplicates:true})).count;
   if(kind==='Invoices'){
    if(await tx.invoice.findFirst({where:{userId,invoiceNumber:entry.invoiceNumber,id:{not:entry.id}},select:{id:true}}))throw new CsvImportError('Invoice number already exists. No rows were imported.');
    const client=await tx.client.findFirst({where:{userId,email:entry.clientEmail.toLowerCase()},select:{id:true}});
    imported+=(await tx.invoice.createMany({data:[{...common,...entry,clientId:client?.id||null,clientEmail:entry.clientEmail.toLowerCase(),publicToken:randomBytes(24).toString('hex'),publicEnabled:true,emailSent:false}],skipDuplicates:true})).count;
   }
  }
  return {imported,skipped:parsed.length-imported,total:parsed.length};
 },{maxWait:5000,timeout:60000});
}
