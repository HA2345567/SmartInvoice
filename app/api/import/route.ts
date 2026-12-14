import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {getWorkspaceUser,withWorkspaceAccess} from '@/lib/workspace-access';
import {prisma} from '@/lib/prisma';
import {CsvImportError,importWorkspaceCsv} from '@/lib/csv-import';
import {checkRateLimit} from '@/lib/rate-limit';
import {invalidateInvoicesCache} from '@/lib/database';
export const dynamic='force-dynamic';
const schema=z.object({kind:z.enum(['Customers','Projects','Tasks','Expenses','Invoices']),csv:z.string().max(512*1024)});
async function importCsv(request:NextRequest){
 const user=await getWorkspaceUser(request);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const rate=checkRateLimit(`import:${user.id}`,5,60000);if(!rate.allowed)return NextResponse.json({error:'Please wait before importing more files.'},{status:429,headers:{'Retry-After':String(rate.retryAfterSec)}});
 try{
  const raw=await request.text();if(Buffer.byteLength(raw)>1024*1024)return NextResponse.json({error:'Import payload is too large.'},{status:413});
  const input=schema.parse(JSON.parse(raw));
  const result=await importWorkspaceCsv(prisma,user.id,input.kind,input.csv);
  if(input.kind==='Invoices')invalidateInvoicesCache(user.id);
  return NextResponse.json({success:true,...result},{headers:{'Cache-Control':'private, no-store'}});
 }catch(e){
  if(e instanceof CsvImportError||e instanceof z.ZodError||e instanceof SyntaxError||(e instanceof Error&&e.message.startsWith('CSV'))||e instanceof Error&&/CSV|Import at most|quoted CSV/.test(e.message))return NextResponse.json({error:e instanceof z.ZodError?'Invalid import request.':e.message},{status:400});
  console.error('CSV import failed');return NextResponse.json({error:'Import failed. No rows were saved. Please retry.'},{status:500});
 }
}
export const POST=withWorkspaceAccess(importCsv);
