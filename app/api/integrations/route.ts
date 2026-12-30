import {NextRequest,NextResponse} from 'next/server';
import {getWorkspaceUser,withWorkspaceAccess} from '@/lib/workspace-access';
import {listIntegrations,saveIntegration,testIntegration,disconnectIntegration,integrationId} from '@/lib/workspace-integrations';
import {checkRateLimit} from '@/lib/rate-limit';
export const runtime='nodejs';
export const dynamic='force-dynamic';
async function handler(request:NextRequest){
 const user=await getWorkspaceUser(request);
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(user.workspaceRole!=='owner')return NextResponse.json({error:'Only the workspace owner can manage integrations.'},{status:403});
 const headers={'Cache-Control':'private, no-store'};
 if(request.method==='GET')return NextResponse.json({integrations:await listIntegrations(user.id)},{headers});
 if(request.headers.get('origin')&&request.headers.get('origin')!==request.nextUrl.origin)return NextResponse.json({error:'Cross-origin requests are not allowed.'},{status:403,headers});
 const limit=checkRateLimit(`integration:${user.id}`,12,60000);if(!limit.allowed)return NextResponse.json({error:'Please wait before trying again.'},{status:429,headers});
 try{
  const raw=await request.text();if(raw.length>5000)throw new Error('Request is too large.');
  const input=JSON.parse(raw),id=integrationId(input?.id);
  if(input.action==='save'){
   if(typeof input.url!=='string'||!input.url.trim())throw new Error('Enter a webhook URL.');
   return NextResponse.json(await saveIntegration(user.id,id,input.url),{headers});
  }
  if(input.action==='test'){
   const result=await testIntegration(user.id,id);
   return NextResponse.json(result.delivered?{connected:true}:{error:'The endpoint did not confirm delivery. Check your webhook URL and retry.',connected:false},{status:result.delivered?200:502,headers});
  }
  if(input.action==='disconnect'){await disconnectIntegration(user.id,id);return NextResponse.json({connected:false},{headers});}
  throw new Error('Choose save, test or disconnect.');
 }catch(error){return NextResponse.json({error:error instanceof SyntaxError?'Invalid request.':error instanceof Error?error.message:'Unable to update integration.'},{status:400,headers});}
}
export const GET=withWorkspaceAccess(handler);
export const POST=withWorkspaceAccess(handler);
