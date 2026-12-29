'use client';
import {useEffect,useRef,useState} from 'react';
import {INVOICE_VIDEO_BACKGROUNDS} from '@/lib/invoice-customize-config';
export function InvoiceWorkspaceBackground({data}:{data:Record<string,any>}){
 const media=useRef<HTMLVideoElement>(null),[playing,setPlaying]=useState(false);
 const source=String(data.pageBackgroundVideo||''),background=String(data.pageBackground||'');
 const effects=Boolean(source||background.startsWith('url(')||background.startsWith('linear-gradient'));
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{const query=matchMedia('(prefers-reduced-motion: reduce)'),sync=()=>setReduced(query.matches);sync();query.addEventListener('change',sync);return()=>query.removeEventListener('change',sync);},[]);
 useEffect(()=>{const video=media.current;if(!video)return;video.load();if(reduced){video.pause();setPlaying(false);}else video.play().catch(()=>setPlaying(false));},[source,reduced]);
 if(!source&&!background)return null;
 const poster=INVOICE_VIDEO_BACKGROUNDS.find(v=>v.source===source)?.poster;
 return <><div className="invoice-workspace-background" aria-hidden="true"><div className="invoice-workspace-media" style={{backgroundColor:background.startsWith('#')?background:undefined,backgroundImage:background.startsWith('#')?undefined:background||undefined,filter:`blur(${Math.max(0,Math.min(24,effects?Number(data.pageBackgroundBlur)||0:0))}px)`}}>{source&&<video ref={media} src={source} poster={poster} muted loop playsInline preload="auto" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>}</div><div className="invoice-workspace-shade" style={{backgroundColor:`rgba(0,0,0,${Math.max(0,Math.min(80,effects?Number(data.pageBackgroundDarken)||0:0))/100})`}}/></div>{source&&<button type="button" className="invoice-background-playback" onClick={()=>{if(playing)media.current?.pause();else media.current?.play().catch(()=>setPlaying(false));}}>{playing?'Pause background':'Play background'}</button>}</>;
}
