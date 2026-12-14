import {NextRequest,NextResponse} from 'next/server';
import {getWorkspaceUser,withWorkspaceAccess} from '@/lib/workspace-access';
import {prisma} from '@/lib/prisma';
import {ensureOwnedWorkspace} from '@/lib/workspace-team';
export const dynamic='force-dynamic';
async function profile(request:NextRequest){
 const context=await getWorkspaceUser(request);
 if(!context)return NextResponse.json({error:'Unauthorized'},{status:401});
 const [workspaceId,owner,branding]=await Promise.all([
  context.workspaceId?Promise.resolve(context.workspaceId):ensureOwnedWorkspace(context).then(w=>w.id),
  prisma.user.findUnique({where:{id:context.id},select:{id:true,name:true,email:true,company:true,address:true,gstNumber:true,phone:true,avatar:true,currency:true,invoicePrefix:true,defaultTerms:true,defaultNotes:true,defaultGstRate:true,defaultTaxRate:true}}),
  prisma.workspaceRecord.findUnique({where:{userId_kind_id:{userId:context.id,kind:'preferences',id:'branding'}},select:{data:true}}),
 ]);
 if(!owner)return NextResponse.json({error:'Workspace owner not found'},{status:404});
 const candidate=(branding?.data as any)?.values?.Logo;
 const businessLogo=typeof candidate==='string'&&candidate.length<=200000&&/^(data:image\/(png|jpeg|webp|svg\+xml);base64,|https:\/\/)/i.test(candidate)?candidate:'';
 return NextResponse.json({owner:{id:owner.id,name:owner.name,email:owner.email,company:owner.company||'',companyAddress:owner.address||'',companyGST:owner.gstNumber||'',companyPhone:owner.phone||'',companyWebsite:'',avatar:owner.avatar||'',businessLogo,currency:owner.currency||'USD',invoicePrefix:owner.invoicePrefix||'INV',defaultTerms:owner.defaultTerms||'',defaultNotes:owner.defaultNotes||'',defaultGstRate:Number(owner.defaultGstRate||0),defaultTaxRate:Number(owner.defaultTaxRate||0)},workspaceId,role:context.workspaceRole},{headers:{'Cache-Control':'private, no-store'}});
}
export const GET=withWorkspaceAccess(profile);
