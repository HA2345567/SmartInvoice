/** Legacy rows belong to the owner; new shared rows identify the actual tracker. */
export function isActorsTimeEntry(entry:{userId:string;trackedBy?:string|null},actorId?:string){
 if(!actorId)return false;
 return entry.trackedBy!=null?entry.trackedBy===actorId:entry.userId===actorId;
}
