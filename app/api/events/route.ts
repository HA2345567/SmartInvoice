import {NextRequest,NextResponse} from 'next/server';
import {getAuthUser} from '@/lib/auth-helpers';
import {prisma} from '@/lib/prisma';
import {productEventSchema,productPath} from '@/lib/product-events';
import {checkRateLimit,getClientIp} from '@/lib/rate-limit';
export async function POST(request:NextRequest){
 const origin=request.headers.get('origin');
 try{if(!origin||new URL(origin).host!==request.headers.get('host'))return new NextResponse(null,{status:403});}catch{return new NextResponse(null,{status:403});}
 if(!checkRateLimit('events:'+getClientIp(request),300,60000).allowed)return new NextResponse(null,{status:429});
 try{
  const raw=await request.text();if(raw.length>2048)return new NextResponse(null,{status:413});
  const event=productEventSchema.safeParse(JSON.parse(raw));if(!event.success)return new NextResponse(null,{status:400});
  const user=await getAuthUser(request);
  await prisma.productEvent.createMany({data:[{...event.data,path:productPath(event.data.path),userId:user?.id||null}],skipDuplicates:true});
  return new NextResponse(null,{status:204});
 }catch{return new NextResponse(null,{status:503});}
}
