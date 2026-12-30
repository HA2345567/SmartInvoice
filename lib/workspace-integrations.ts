import {createCipheriv,createDecipheriv,hkdfSync,randomBytes,randomUUID,createHmac} from 'node:crypto';
import {postAI,validateAIBaseUrl} from './gemini';
import {prisma} from './prisma';

export const INTEGRATION_IDS=['slack','zapier','webhooks'] as const;
export type IntegrationId=typeof INTEGRATION_IDS[number];
type Configuration={id:IntegrationId;enabled:boolean;encryptedUrl:string;secret:string;lastStatus?:'ok'|'failed';lastAttemptAt?:string;lastDeliveredAt?:string};
const key=(userId:string,id:string)=>({userId_kind_id:{userId,kind:'integration',id}});
export function integrationId(value:unknown):IntegrationId{if(!INTEGRATION_IDS.includes(value as IntegrationId))throw new Error('Choose Slack, Zapier or Webhooks.');return value as IntegrationId;}
function encryptionKey(){const secret=process.env.JWT_SECRET;if(!secret)throw new Error('Integration storage is not configured.');return Buffer.from(hkdfSync('sha256',secret,'smartinvoice','workspace-integrations-v1',32));}
export function sealIntegrationUrl(url:string){const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encryptionKey(),nonce);const encrypted=Buffer.concat([cipher.update(url,'utf8'),cipher.final()]);return Buffer.concat([nonce,cipher.getAuthTag(),encrypted]).toString('base64');}
export function openIntegrationUrl(value:string){const bytes=Buffer.from(value,'base64');if(bytes.length<29)throw new Error('Invalid integration configuration.');const decipher=createDecipheriv('aes-256-gcm',encryptionKey(),bytes.subarray(0,12));decipher.setAuthTag(bytes.subarray(12,28));return Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8');}
export function validateIntegrationUrl(id:IntegrationId,raw:string){
 validateAIBaseUrl(raw);const url=new URL(raw.trim());
 if(url.port&&url.port!=='443')throw new Error('Use the default HTTPS port.');
 if(id==='slack'&&(url.hostname!=='hooks.slack.com'||!url.pathname.startsWith('/services/')))throw new Error('Use a Slack incoming webhook URL from hooks.slack.com/services/.');
 if(id==='zapier'&&(url.hostname!=='hooks.zapier.com'||!url.pathname.startsWith('/hooks/catch/')))throw new Error('Use the Catch Hook URL supplied by Zapier.');
 if(raw.length>2048)throw new Error('Webhook URL is too long.');
 return url.toString();
}
export async function listIntegrations(ownerId:string,db:any=prisma){
 const rows=await db.workspaceRecord.findMany({where:{userId:ownerId,kind:'integration'}});
 return INTEGRATION_IDS.map(id=>{
  const data=rows.find((row:any)=>row.id===id)?.data as Configuration|undefined;
  let hostname:string|null=null;try{if(data?.encryptedUrl)hostname=new URL(openIntegrationUrl(data.encryptedUrl)).hostname;}catch{}
  return {id,configured:Boolean(data?.encryptedUrl),enabled:Boolean(data?.enabled),hostname,lastStatus:data?.lastStatus||null,lastAttemptAt:data?.lastAttemptAt||null,lastDeliveredAt:data?.lastDeliveredAt||null};
 });
}
export async function saveIntegration(ownerId:string,id:IntegrationId,url:string,db:any=prisma){
 const normalized=validateIntegrationUrl(id,url);
 const data:Configuration={id,enabled:false,encryptedUrl:sealIntegrationUrl(normalized),secret:randomBytes(32).toString('hex')};
 await db.workspaceRecord.upsert({where:key(ownerId,id),create:{userId:ownerId,kind:'integration',id,data},update:{data,version:{increment:1}}});
 return {id,configured:true,enabled:false,...(id==='webhooks'?{signingSecret:data.secret}:{})};
}
type IntegrationEvent={id:string;type:string;occurredAt:string;resource:string};
type Transport=(url:string,body:unknown,headers:Record<string,string>)=>Promise<{status:number}>;
const transport:Transport=async(url,body,headers)=>postAI(url,body,headers);
export async function deliverIntegration(ownerId:string,id:IntegrationId,event:IntegrationEvent,test=false,db:any=prisma,send:Transport=transport){
 const row=await db.workspaceRecord.findUnique({where:key(ownerId,id)});if(!row)return {delivered:false};
 const config=row.data as Configuration;if(!test&&!config.enabled)return {delivered:false};
 const attemptedAt=new Date().toISOString();
 const payload=id==='slack'?{text:`SmartInvoice: ${event.type} (${event.resource}) at ${event.occurredAt}`}:{...event,source:'smartinvoice'};
 const body=JSON.stringify(payload);
 const signature=createHmac('sha256',config.secret).update(body).digest('hex');
 let delivered=false;
 try{
  const url=validateIntegrationUrl(id,openIntegrationUrl(config.encryptedUrl));
  const response=await send(url,payload,{'Content-Type':'application/json','X-SmartInvoice-Event':event.type,'X-SmartInvoice-Delivery':event.id,'X-SmartInvoice-Signature':`sha256=${signature}`});
  delivered=response.status>=200&&response.status<300;
 }catch{/* Never log URLs containing webhook secrets. Ambiguous deliveries are not retried. */}
 const data={...config,enabled:test?delivered:config.enabled,lastStatus:delivered?'ok':'failed',lastAttemptAt:attemptedAt,...(delivered?{lastDeliveredAt:attemptedAt}:{})};
 await db.workspaceRecord.updateMany({where:{userId:ownerId,kind:'integration',id,version:row.version},data:{data,version:{increment:1}}});
 return {delivered};
}
export async function testIntegration(ownerId:string,id:IntegrationId,db:any=prisma,send:Transport=transport){
 return deliverIntegration(ownerId,id,{id:randomUUID(),type:'connection.test',resource:'integration',occurredAt:new Date().toISOString()},true,db,send);
}
export async function disconnectIntegration(ownerId:string,id:IntegrationId,db:any=prisma){
 const row=await db.workspaceRecord.findUnique({where:key(ownerId,id)});if(!row)return;
 await db.workspaceRecord.updateMany({where:{userId:ownerId,kind:'integration',id,version:row.version},data:{data:{...row.data,enabled:false},version:{increment:1}}});
}
export async function publishWorkspaceMutation(ownerId:string,method:string,path:string){
 const parts=path.split('/').filter(Boolean);
 if(parts.length>3||['preview','scan','export','summary'].includes(parts[2]))return;
 const resource=path.split('/').filter(Boolean)[1];
 if(!['invoices','clients','projects','tasks','time','expenses','proposals','products','quotes'].includes(resource))return;
 const event={id:randomUUID(),type:`${resource}.${method==='POST'?'created':method==='DELETE'?'deleted':'updated'}`,resource,occurredAt:new Date().toISOString()};
 const configured=await prisma.workspaceRecord.findMany({where:{userId:ownerId,kind:'integration'}});
 await Promise.allSettled(configured.filter(row=>(row.data as any)?.enabled&&INTEGRATION_IDS.includes(row.id as IntegrationId)).map(row=>deliverIntegration(ownerId,row.id as IntegrationId,event)));
}
