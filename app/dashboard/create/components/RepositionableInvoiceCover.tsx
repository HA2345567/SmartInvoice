'use client';

import {useEffect,useId,useRef,useState,type ReactNode,type PointerEvent,type KeyboardEvent} from 'react';
import {MoveVertical,Check} from 'lucide-react';
import {invoiceCoverPosition} from '@/lib/invoice-header-cover';

export function RepositionableInvoiceCover({source,position,onChange,children}:{source:string;position:number;onChange:(value:number)=>void;children?:ReactNode}){
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState(position);
 const root=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null),draftRef=useRef(position),original=useRef(position);
 const pointer=useRef<{id:number;y:number;position:number;overflow:number}|null>(null);
 const hint=useId();
 const update=(value:number)=>{const next=invoiceCoverPosition({headerCoverPosition:value});draftRef.current=next;setDraft(next);return next;};
 useEffect(()=>{pointer.current=null;setEditing(false);},[source]);
 useEffect(()=>{if(!pointer.current){draftRef.current=position;setDraft(position);}},[position,source]);
 const finish=()=>{pointer.current=null;onChange(draftRef.current);setEditing(false);requestAnimationFrame(()=>button.current?.focus());};
 const start=(event:PointerEvent<HTMLDivElement>)=>{
  if(!editing||event.button!==0||pointer.current||(event.target as Element).closest('button,input'))return;
  const image=event.currentTarget.querySelector('img'),box=event.currentTarget.getBoundingClientRect();
  if(!image?.naturalWidth)return;
  const scale=Math.max(box.width/image.naturalWidth,box.height/image.naturalHeight);
  const overflow=image.naturalHeight*scale-box.height;
  if(overflow<1)return;
  pointer.current={id:event.pointerId,y:event.clientY,position:draftRef.current,overflow};
  event.currentTarget.setPointerCapture(event.pointerId);event.preventDefault();
 };
 const move=(event:PointerEvent<HTMLDivElement>)=>{
  const current=pointer.current;if(!current||current.id!==event.pointerId)return;
  update(current.position-(event.clientY-current.y)/current.overflow*100);event.preventDefault();
 };
 const end=(event:PointerEvent<HTMLDivElement>)=>{
  if(pointer.current?.id!==event.pointerId)return;pointer.current=null;
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  onChange(draftRef.current);
 };
 const key=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(!editing||event.target!==event.currentTarget)return;
  if(event.key==='ArrowUp'||event.key==='ArrowDown'){
   event.preventDefault();onChange(update(draftRef.current+(event.key==='ArrowUp'?2:-2)));
  }else if(event.key==='Enter'){event.preventDefault();finish();}
  else if(event.key==='Escape'){
   event.preventDefault();pointer.current=null;onChange(update(original.current));setEditing(false);requestAnimationFrame(()=>button.current?.focus());
  }
 };
 return <div ref={root} className={`design-cover invoice-header-cover${editing?' invoice-cover-repositioning':''}`} role="group" aria-label="Invoice cover" aria-describedby={editing?hint:undefined} tabIndex={editing?0:undefined} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={key}>
  <img src={source} alt="Invoice header cover" draggable={false} style={{objectPosition:`50% ${draft}%`}} data-cover-position={draft}/>
  {children}
  <button ref={button} type="button" className="invoice-cover-reposition" aria-label={editing?'Done repositioning cover':'Reposition cover'} aria-pressed={editing} data-pdf-hide onClick={()=>{if(editing)finish();else{original.current=position;setEditing(true);requestAnimationFrame(()=>root.current?.focus());}}}>{editing?<Check size={14}/>:<MoveVertical size={14}/>} {editing?'Done':'Reposition'}</button>
  {editing&&<p id={hint} className="invoice-cover-drag-hint" data-pdf-hide>Drag up/down · Arrow keys · Esc to cancel</p>}
 </div>;
}
