/** AI is deliberately outside the current SmartInvoice release. */
export const AI_FEATURES_ENABLED=false;
export function isAiFeaturePath(pathname:string){
 return pathname==='/api/expenses/scan'||pathname==='/api/ai'||pathname.startsWith('/api/ai/')||pathname==='/api/agent'||pathname.startsWith('/api/agent/');
}
