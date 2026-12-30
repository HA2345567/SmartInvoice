'use client';
import {useCallback,useEffect,useState} from 'react';
import {ArrowUpRight,Check,ExternalLink,Loader2,Unplug,Webhook} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {workspaceRequest} from '@/hooks/useSharedWorkspaces';

const providers=[
 {id:'webhooks',name:'Webhooks',description:'Send workspace event notifications to your HTTPS endpoint.',available:true,docs:'https://smartinvoice.dev'},
 {id:'slack',name:'Slack',description:'Post workspace event notifications to a channel using an incoming webhook.',available:true,docs:'https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/'},
 {id:'zapier',name:'Zapier',description:'Start a Zap from workspace events using a Catch Hook.',available:true,docs:'https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks'},
 {id:'figma',name:'Figma',description:'Design file previews. Provider authorization setup is still required.',available:false,docs:'https://developers.figma.com/docs/rest-api/authentication/'},
 {id:'notion',name:'Notion',description:'Workspace synchronization. Provider authorization setup is still required.',available:false,docs:'https://developers.notion.com/docs/authorization'},
 {id:'stripe',name:'Stripe',description:'Online invoice payments are outside the current integration release.',available:false,docs:'https://docs.stripe.com/connect'},
 {id:'paypal',name:'PayPal',description:'Online invoice payments are outside the current integration release.',available:false,docs:'https://developer.paypal.com/api/rest/'},
] as const;
type Provider=typeof providers[number];
type Connection={id:string;configured:boolean;enabled:boolean;hostname:string|null;lastStatus:'ok'|'failed'|null;lastAttemptAt:string|null;lastDeliveredAt:string|null};
export function WorkspaceIntegrations(){
 const [connections,setConnections]=useState<Connection[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState('');
 const [selected,setSelected]=useState<Provider|null>(null),[url,setUrl]=useState(''),[signingSecret,setSigningSecret]=useState('');
 const load=useCallback(async()=>{const result=await workspaceRequest<{integrations:Connection[]}>('/api/integrations');setConnections(result.integrations);},[]);
 useEffect(()=>{let alive=true;load().catch(e=>{if(alive)setError(e instanceof Error?e.message:'Unable to load integrations.');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[load]);
 async function perform(id:string,action:()=>Promise<void>){if(busy)return;setBusy(id);setError('');setNotice('');try{await action();await load();}catch(e){setError(e instanceof Error?e.message:'Unable to update integration.');}finally{setBusy('');}}
 function open(provider:Provider){setSelected(provider);setUrl('');setSigningSecret('');setError('');}
 async function connect(){if(!selected||!url.trim())return;await perform(selected.id,async()=>{
  const saved=await workspaceRequest<{signingSecret?:string}>('/api/integrations','POST',{id:selected.id,action:'save',url:url.trim()});
  setSigningSecret(saved.signingSecret||'');
  await workspaceRequest('/api/integrations','POST',{id:selected.id,action:'test'});
  setNotice(`${selected.name} confirmed the test notification. This integration is active.`);setUrl('');
 });}
 return <section className="settings-reference-card" aria-labelledby="integration-list-title">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="integration-list-title">Your integrations</h2><p className="settings-muted mt-2 max-w-xl">Connect notification endpoints, check delivery and manage connections for this workspace.</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{connections.filter(item=>item.enabled).length} active</span></div>
  <p className="settings-muted mt-4">Only the workspace owner can configure integrations. Notifications contain the event name, resource type and time; customer names, email addresses, invoice amounts and document contents are not sent.</p>
  {loading&&<p role="status" className="settings-muted mt-5">Loading integrations…</p>}
  {error&&<p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">{error}</p>}
  {notice&&<p role="status" className="mt-4 flex gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-100"><Check size={16} className="shrink-0"/>{notice}</p>}
  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
   {providers.map(provider=>{const connection=connections.find(item=>item.id===provider.id);return <article key={provider.id} className="flex min-w-0 flex-col rounded-2xl border border-white/[.08] bg-[#111213] p-5">
    <div className="flex items-start justify-between gap-2"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-2.5">{provider.id==='webhooks'?<Webhook className="h-7 w-7 text-zinc-900" aria-hidden="true"/>:<img src={`/integrations/${provider.id}.svg`} width="28" height="28" alt="" className="h-7 w-7 object-contain"/>}</span><span className={`rounded-full border px-2.5 py-1 text-[11px] ${connection?.enabled?'border-emerald-400/20 text-emerald-300':'border-white/10 text-zinc-400'}`}>{connection?.enabled?'Connected':provider.available?connection?.configured?'Needs test':'Not connected':'Coming soon'}</span></div>
    <h3 className="mt-4 text-sm font-semibold">{provider.name}</h3><p className="settings-muted mt-2 flex-1 leading-5">{provider.description}</p>
    {connection?.hostname&&<p className="mt-3 truncate text-xs text-zinc-400">{connection.hostname}</p>}
    {connection?.lastStatus&&<p className={`mt-2 text-xs ${connection.lastStatus==='failed'?'text-amber-300':'text-zinc-400'}`}>Last delivery: {connection.lastStatus==='ok'?'confirmed':'not confirmed'}</p>}
    <div className="mt-5 flex flex-wrap gap-2">{provider.available?<><button type="button" disabled={loading||Boolean(busy)||Boolean(error&&!connections.length)} onClick={()=>open(provider)} className="runey-primary text-xs">{connection?.configured?'Configure':'Connect'}<ArrowUpRight size={13}/></button>{connection?.configured&&<button type="button" disabled={Boolean(busy)} onClick={()=>void perform(provider.id,async()=>{await workspaceRequest('/api/integrations','POST',{id:provider.id,action:'test'});setNotice('Test delivery confirmed.');})} className="runey-secondary text-xs">Test</button>}{connection?.enabled&&<button type="button" disabled={Boolean(busy)} aria-label={`Disconnect ${provider.name}`} onClick={()=>void perform(provider.id,async()=>{await workspaceRequest('/api/integrations','POST',{id:provider.id,action:'disconnect'});setNotice(`${provider.name} disconnected. No further notifications will be sent.`);})} className="settings-icon-button"><Unplug size={15}/></button>}</>:<button type="button" onClick={()=>open(provider)} className="runey-secondary text-xs">View details<ArrowUpRight size={13}/></button>}</div>
   </article>;})}
  </div>
  <Dialog open={Boolean(selected)} onOpenChange={open=>{if(!open&&!busy){setSelected(null);setSigningSecret('');}}}><DialogContent className="max-h-[85vh] overflow-y-auto rounded-2xl border-white/10 bg-[#171819] text-white"><DialogHeader><DialogTitle>{selected?.name}</DialogTitle><DialogDescription className="text-zinc-400">{selected?.available?'Connect a webhook endpoint for this workspace.':'This connection is not available in the current release.'}</DialogDescription></DialogHeader>
   {selected?.available?<form className="space-y-4" onSubmit={event=>{event.preventDefault();void connect();}}><p className="text-sm leading-6 text-zinc-400">Saving sends one test notification to the URL below. The connection activates only after the endpoint confirms delivery. Business events are then delivered in the background without automatic retries.</p><label className="settings-field">{selected.name} webhook URL<input type="password" required autoFocus autoComplete="off" aria-label={`${selected.name} webhook URL`} placeholder="https://…" value={url} onChange={event=>setUrl(event.target.value)} disabled={Boolean(busy)}/></label>{error&&<p role="alert" className="text-sm text-red-300">{error}</p>}{notice&&<p role="status" className="text-sm text-emerald-300">{notice}</p>}{signingSecret&&<label className="settings-field">Signing secret — copy before closing<input type="text" readOnly value={signingSecret} onFocus={event=>event.currentTarget.select()} autoComplete="off"/><span className="text-xs text-zinc-400">Webhooks include an HMAC-SHA256 signature of the JSON body in X-SmartInvoice-Signature.</span></label>}<button type="submit" disabled={!url.trim()||Boolean(busy)} className="runey-primary">{busy?<Loader2 size={15} className="animate-spin"/>:null}Save &amp; send test</button></form>:<p className="text-sm leading-6 text-zinc-400">{selected?.id==='stripe'||selected?.id==='paypal'?'Payment integrations are excluded from this release.':`${selected?.name} needs a registered provider application, OAuth credentials and a verified authorization callback before accounts can connect. No account has been connected or synchronized.`}</p>}
   {selected&&selected.id!=='webhooks'&&<a href={selected.docs} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 text-xs text-zinc-300 underline underline-offset-4">Provider setup guide<ExternalLink size={13}/></a>}
  </DialogContent></Dialog>
 </section>;
}
