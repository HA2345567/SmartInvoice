'use client';

import {useEffect, useRef} from 'react';

/** Consume the sidebar's create shortcut once, including same-page navigation. */
export function useQuickCreate(pathname:string, open:(mode:'new'|'receipt')=>void) {
  const callback=useRef(open);
  callback.current=open;
  useEffect(()=>{
    const consume=()=>{
      const mode=window.location.hash==='#receipt'?'receipt':'new';
      if(window.location.pathname!==pathname || !['#new','#receipt'].includes(window.location.hash))return;
      window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
      callback.current(mode);
    };
    consume();
    window.addEventListener('hashchange',consume);
    return ()=>window.removeEventListener('hashchange',consume);
  },[pathname]);
}
