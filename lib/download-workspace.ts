const collections=['invoices','clients','projects','tasks','quotes','proposals','pages','products','expenses','time'] as const;

/** Export the workspace collections exposed by the editor as a portable JSON file. */
export async function downloadWorkspace(){
 const entries=await Promise.all(collections.map(async name=>{
  const records:unknown[]=[];
  let cursor='';
  const seen=new Set<string>();
  do{
   const params=new URLSearchParams();
   if(name==='time')params.set('export','1');
   if(cursor)params.set('cursor',cursor);
   const response=await fetch('/api/'+name+(params.size?'?'+params:''),{credentials:'include',cache:'no-store'});
   if(!response.ok)throw new Error('Could not export '+name+'. Please retry.');
   const data=await response.json();
   const rows=Array.isArray(data)?data:data[name];
   if(!Array.isArray(rows))throw new Error('Unexpected export format for '+name+'.');
   records.push(...rows);
   cursor=response.headers.get('X-Next-Cursor')||'';
   if(cursor&&seen.has(cursor))throw new Error('Could not finish exporting '+name+'.');
   if(cursor)seen.add(cursor);
  }while(cursor);
  return [name,records] as const;
 }));
 const exportedAt=new Date().toISOString();
 const blob=new Blob([JSON.stringify({format:'smartinvoice-workspace',version:1,exportedAt,collections:Object.fromEntries(entries)},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;link.download='smartinvoice-workspace-'+exportedAt.slice(0,10)+'.json';
 document.body.appendChild(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
