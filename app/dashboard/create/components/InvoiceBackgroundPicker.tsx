'use client';

import {useId} from 'react';
import {Check,ImageOff} from 'lucide-react';

type Choice={name:string;value:string};

/** Native radios keep the visual gallery usable with Tab and arrow keys. */
export function InvoiceBackgroundPicker({choices,value,onChange}:{choices:Choice[];value:string;onChange:(index:string)=>void}){
 const name=useId();
 const current=choices.findIndex(choice=>choice.value===value);
 const options=current<0?[...choices,{name:'Your background',value}]:choices;
 return <fieldset className="customize-background-picker"><legend>Workspace background</legend><div className="customize-background-grid">
  {options.map((choice,index)=>{
   const selected=choice.value===value;
   const source=choice.value.startsWith('url(')&&choice.value.endsWith(')')?choice.value.slice(4,-1).replace(/^['"]|['"]$/g,''):null;
   return <label key={choice.value||'none'} className="customize-background-choice" data-selected={selected}>
    <input type="radio" name={name} aria-label={choice.name} value={String(index)} checked={selected} onChange={()=>{if(index<choices.length)onChange(String(index));}}/>
    <span className={`customize-background-picture${!choice.value?' customize-background-none':''}`} style={!source&&choice.value?{backgroundImage:choice.value}:undefined}>
     {source?<img src={source} alt="" loading="lazy" decoding="async"/>:!choice.value?<ImageOff size={22} aria-hidden="true"/>:null}
     {selected&&<span className="customize-background-check" aria-hidden="true"><Check size={13}/></span>}
    </span>
    <span className="customize-background-caption">{choice.name}</span>
   </label>;
  })}
 </div></fieldset>;
}
