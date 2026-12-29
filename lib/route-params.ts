import type {NextRequest} from 'next/server';
/** Resolve App Router context at the framework boundary, preserving existing services. */
export function withRouteParams(handler:(request:NextRequest,context:any)=>Promise<Response>){
 return async(request:NextRequest,context:{params:Promise<any>})=>handler(request,{...context,params:await context.params});
}
