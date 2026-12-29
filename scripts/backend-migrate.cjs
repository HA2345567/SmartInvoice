// Additive bridge for legacy databases without Prisma migration history.
// Default is read-only. --apply never drops tables, resets data, or records a false baseline.
require('dotenv').config({path:'.env.local',override:false});
require('dotenv').config({path:'.env',override:false});
const {PrismaClient}=require('@prisma/client');
const {readFileSync}=require('fs');
const {planInvoiceNumberRepairs}=require('./invoice-number-repair.cjs');
const db=new PrismaClient({log:[]});
async function main(){
 const apply=process.argv.includes('--apply');
 const tables=(await db.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`).map(t=>t.table_name);
 if(!['users','clients','invoices'].every(t=>tables.includes(t)))throw new Error('Legacy baseline is missing. Use Prisma migrate deploy for an empty database.');
 const projectTables=['projects','tasks','time_entries'];const count=projectTables.filter(t=>tables.includes(t)).length;
 if(count!==0&&count!==3)throw new Error('Partial project migration detected; manual schema review required.');
 const migrations=[];
 if(count===0)migrations.push('0004_projects_tasks_time_entries');
 if(!tables.includes('workspace_records'))migrations.push('0005_workspace_persistence');
 const hasWorkspaceRecords=tables.includes('workspace_records');
 const workspaceKindCheck=hasWorkspaceRecords?await db.$queryRaw`SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid='workspace_records'::regclass AND conname='workspace_records_kind_check'`:[];
 if(!hasWorkspaceRecords||!workspaceKindCheck[0]?.definition?.includes('document-share-quotes')||!workspaceKindCheck[0]?.definition?.includes('billing'))migrations.push('0010_document_sharing_records');
 if(!hasWorkspaceRecords||!['proposal-delivery','proposal-public','proposal-acceptance'].every(kind=>workspaceKindCheck[0]?.definition?.includes(kind)))migrations.push('0011_proposal_sharing_records');
 if(!hasWorkspaceRecords||!['client-contacts','project-workspace'].every(kind=>workspaceKindCheck[0]?.definition?.includes(kind)))migrations.push('0013_workspace_details');
 const expenseColumns=await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='expenses'`;
 if(!['projectid','vendordomain'].every(name=>expenseColumns.some(column=>column.column_name===name)))migrations.push('0012_expense_project_details');
 const sharedTables=['workspaces','workspace_members','workspace_invitations'];
 const sharedCount=sharedTables.filter(t=>tables.includes(t)).length;
 if(sharedCount!==0&&sharedCount!==3)throw new Error('Partial shared-workspace migration detected; manual schema review required.');
 if(sharedCount===0)migrations.push('0007_shared_workspaces');
 const invitationColumns=sharedCount===3?await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='workspace_invitations'`:[];
 if(!invitationColumns.some(c=>c.column_name==='tokenhash'))migrations.push('0008_workspace_invitation_tokens');
 const timerColumns=count===3?await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='time_entries'`:[];
 const hasTimerActor=timerColumns.some(c=>c.column_name==='trackedby');
 if(count===3&&!hasTimerActor)migrations.push('0009_workspace_timer_actors');
 if(tables.includes('workspace_records')&&count===0)throw new Error('Unexpected migration order; manual review required.');
 const duplicateStats=await db.$queryRaw`SELECT COUNT(*)::int AS groups,COALESCE(SUM(invoice_count-1),0)::int AS extra_rows FROM (SELECT COUNT(*) AS invoice_count FROM invoices GROUP BY userid,invoicenumber HAVING COUNT(*)>1) conflicts`;
 const duplicateGroups=Number(duplicateStats[0]?.groups||0),duplicateRows=Number(duplicateStats[0]?.extra_rows||0);
 const indexRows=await db.$queryRaw`SELECT EXISTS(SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='invoices' AND indexname='invoices_userid_invoicenumber_key') AS present`;
 const hasInvoiceNumberIndex=indexRows[0]?.present===true;
 console.log(JSON.stringify({mode:apply?'apply':'read-only',migrations,duplicateInvoiceNumberGroups:duplicateGroups,invoiceRowsToRenumber:duplicateRows,invoiceNumberUniqueIndex:hasInvoiceNumberIndex,...(duplicateRows?{plan:'Keep the oldest number and suffix later copies; retain their original number in invoice metadata.'}:{})}));
 if(!apply)return;
 if(count===3&&!hasTimerActor){const duplicates=await db.$queryRaw`SELECT userid FROM time_entries WHERE stoppedat IS NULL GROUP BY userid HAVING COUNT(*)>1 LIMIT 1`;if(duplicates.length)throw new Error('Multiple active timers exist. Stop them before migration.');}
 let renumberedInvoices=0,invoiceNumberIndexCreated=false;
 await db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('smartinvoice:additive-migration'))`;
  // Prevent invoice writes racing the repair and unique-index creation.
  await tx.$executeRawUnsafe('LOCK TABLE "invoices" IN SHARE ROW EXCLUSIVE MODE');
  for(const name of migrations){
   const sql=readFileSync(`prisma/migrations/${name}/migration.sql`,'utf8');
   for(const statement of sql.split(';').map(v=>v.trim()).filter(Boolean))await tx.$executeRawUnsafe(statement);
  }
  const conflictingOwners=duplicateGroups?await tx.$queryRaw`SELECT DISTINCT userid FROM (SELECT userid,invoicenumber FROM invoices GROUP BY userid,invoicenumber HAVING COUNT(*)>1) conflicts ORDER BY userid`:[];
  if(conflictingOwners.length){
   const owners=conflictingOwners.map(row=>row.userid);
   for(const ownerId of owners)await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`invoice-number:${ownerId}`}))`;
   const rows=await tx.invoice.findMany({where:{userId:{in:owners}},select:{id:true,userId:true,invoiceNumber:true,createdAt:true,metadata:true}});
   const plan=planInvoiceNumberRepairs(rows);
   const byId=new Map(rows.map(row=>[row.id,row]));
   for(const repair of plan.repairs){
    const row=byId.get(repair.id);if(!row)throw new Error('Invoice repair plan referenced a missing row.');
    const metadata=row.metadata&&typeof row.metadata==='object'&&!Array.isArray(row.metadata)?{...row.metadata}:{ };
    metadata.invoiceNumberRepair={originalNumber:repair.from,repairedAt:new Date().toISOString()};
    await tx.invoice.update({where:{id:repair.id},data:{invoiceNumber:repair.to,metadata,updatedAt:new Date().toISOString()}});
   }
   renumberedInvoices=plan.repairs.length;
  }
  const remainingConflicts=await tx.$queryRaw`SELECT 1 FROM invoices GROUP BY userid,invoicenumber HAVING COUNT(*)>1 LIMIT 1`;
  if(remainingConflicts.length)throw new Error('Invoice numbers are still duplicated after the repair plan; transaction rolled back.');
  if(!hasInvoiceNumberIndex){
   await tx.$executeRawUnsafe('CREATE UNIQUE INDEX "invoices_userid_invoicenumber_key" ON "invoices"("userid","invoicenumber")');
   invoiceNumberIndexCreated=true;
  }
  if(!hasTimerActor&&!migrations.includes('0009_workspace_timer_actors'))await tx.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS "time_entries_one_running_per_user" ON "time_entries"("userid") WHERE "stoppedat" IS NULL');
 },{timeout:60000});
 console.log(JSON.stringify({applied:true,renumberedInvoices,invoiceNumberIndexCreated,existingBusinessRecordsRetained:true}));
}
main().catch(e=>{console.error(e.code?`Migration failed (${e.code}); transaction rolled back.`:e.message);process.exitCode=1;}).finally(()=>db.$disconnect());
