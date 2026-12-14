import {it,expect} from 'bun:test';
import {createHash,createHmac} from 'node:crypto';
import {NextRequest} from 'next/server';
import {GET} from '../../app/api/auth/altcha-challenge/route';

it('issues a solvable, signed ALTCHA v1 challenge with an expiry',async()=>{
 const previous=process.env.ALTCHA_API_SECRET;process.env.ALTCHA_API_SECRET='unit-test-secret';
 try {
  const response=await GET(new NextRequest('http://localhost/api/auth/altcha-challenge',{headers:{'x-forwarded-for':'203.0.113.42'}}));
  expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('no-store');
  const body=await response.json();
  expect(body.signature).toBe(createHmac('sha256','unit-test-secret').update(body.challenge).digest('hex'));
  const expires=Number(body.salt.split('?expires=')[1]);expect(expires).toBeGreaterThan(Date.now()/1000);
  let found=false;for(let n=0;n<=body.maxnumber;n++){if(createHash('sha256').update(body.salt+n).digest('hex')===body.challenge){found=true;break;}}
  expect(found).toBe(true);
 }finally{if(previous===undefined)delete process.env.ALTCHA_API_SECRET;else process.env.ALTCHA_API_SECRET=previous;}
});
