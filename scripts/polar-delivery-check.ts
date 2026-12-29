import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {mkdirSync,writeFileSync} from 'node:fs';
import {getPolarClient} from '../lib/polar';
async function main(){
 const polar=getPolarClient(),endpointId='e807950d-17d3-448b-8e8a-1cf0ae768686';
 const deliveries=await polar.webhooks.listWebhookDeliveries({endpoint_id:endpointId,event_type:process.argv.includes('--redeliver')?['checkout.created']:undefined,limit:10});
 const results=deliveries.items.map(item=>({id:item.id,eventId:item.webhook_event.id,createdAt:item.created_at,succeeded:item.succeeded,httpCode:item.http_code}));
 mkdirSync('artifacts/polar',{recursive:true});writeFileSync('artifacts/polar/provider-deliveries.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
 if(process.argv.includes('--redeliver')){const event=deliveries.items[0]?.webhook_event;if(!event)throw new Error('No checkout.created event available.');await polar.webhooks.redeliverWebhookEvent(event.id);console.log('Requested redelivery of checkout.created only; no payment or entitlement change.');}
}
main().catch(error=>{console.error(JSON.stringify({failed:true,status:(error as any)?.statusCode,type:error instanceof Error?error.name:'Unknown'}));process.exitCode=1;});
