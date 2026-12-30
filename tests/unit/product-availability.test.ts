import {it,expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {middleware} from '../../middleware';
it('current release blocks AI endpoints before any provider is called',async()=>{
 for(const path of ['/api/ai/enhance','/api/ai/chat','/api/agent/scan','/api/agent/execute','/api/expenses/scan']){
  const response=await middleware(new NextRequest('https://smartinvoice.dev'+path,{method:'POST'}));
  expect(response.status).toBe(503);expect((await response.json()).code).toBe('FEATURE_COMING_SOON');
 }
});
