'use client';
import {useLayoutEffect,useRef,type TextareaHTMLAttributes} from 'react';

/** Keep the entire entered value visible as content or available width changes. */
export function InvoiceTextarea(props:TextareaHTMLAttributes<HTMLTextAreaElement>){
 const ref=useRef<HTMLTextAreaElement>(null);
 useLayoutEffect(()=>{
  const el=ref.current;if(!el)return;let width=-1;
  const resize=()=>{const style=getComputedStyle(el);el.style.height='auto';const border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);el.style.height=Math.max(el.scrollHeight+border,Number(props.rows||1)*(parseFloat(style.lineHeight)||20)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom))+'px';};
  resize();const observer=new ResizeObserver(()=>{const next=el.getBoundingClientRect().width;if(next!==width){width=next;resize();}});observer.observe(el);return()=>observer.disconnect();
 },[props.value,props.rows]);
 return <textarea {...props} ref={ref}/>;
}
