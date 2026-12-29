'use client';

import {useState} from 'react';

export function UserAvatar({name,src,className=''}:{name?:string|null;src?:string|null;className?:string}){
 const [failedSrc,setFailedSrc]=useState<string|null>(null);
 const initial=(name?.trim()||'U').charAt(0).toUpperCase();
 return <span className={'user-avatar '+className} aria-hidden="true">
  <span>{initial}</span>
  {src&&failedSrc!==src&&<img src={src} alt="" referrerPolicy="no-referrer" onError={()=>setFailedSrc(src)}/>}
 </span>;
}
