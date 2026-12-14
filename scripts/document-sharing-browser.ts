import 'dotenv/config';
import dotenv from 'dotenv';dotenv.config({path:'.env.local',override:true});
import {chromium} from 'playwright';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const origin=process.env.BROWSER_BASE_URL||'http://localhost:3000';
const quote={id:'qa-quote',_version:1,number:'QT-QA',client:'QA Customer',email:'qa@example.test',address:'QA Address',date:'2026-12-14',validUntil:'2026-12-31',currency:'USD',status:'draft',notes:'QA quote',tax:0,discount:0,items:[{id:'qa-item',description:'QA service',quantity:1,rate:100}],total:100};
const document={id:'qa-page',_version:1,title:'QA Brief',customer:'QA Customer',status:'Draft',blocks:[{id:'qa-text',type:'text',text:'QA project brief'}]};
(async()=>{
 const browser=await chromium.launch({headless:true});let checks=0;
 try{for(const kind of ['quotes','pages']){
  const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();let shares=0,sends=0,revokes=0;const fixture=kind==='quotes'?quote:document;
  const token=jwt.sign({userId:'qa-sharing-browser'},process.env.JWT_SECRET!,{expiresIn:'10m'});await context.addCookies([{name:'auth-token',value:token,url:origin}]);
  await page.route('**/api/**',async route=>{
   const url=new URL(route.request().url()),method=route.request().method();let body:any=[];let status=200;
   if(url.pathname==='/api/auth/me')body={user:{id:'qa-sharing-browser',email:'qa@example.test',name:'QA Browser',company:'QA Studio'}};
   else if(url.pathname==='/api/workspaces')body={workspaces:[],activeWorkspaceId:null};
   else if(url.pathname===`/api/${kind}`)body=[fixture];
   else if(url.pathname===`/api/${kind}/${fixture.id}`)body={...fixture,...route.request().postDataJSON(),_version:2};
   else if(url.pathname.endsWith('/share')){if(method==='DELETE'){revokes++;status=204;body=null;}else{shares++;status=201;body={path:`/api/${kind}/public/${'a'.repeat(64)}`,expiresAt:'2026-12-21'};}}
   else if(url.pathname.endsWith('/send')){sends++;body={status:'sent',message:'Document sent.'};}
   await route.fulfill({status,contentType:'application/json',...(status===204?{}:{body:JSON.stringify(body)})});
  });
  await page.goto(`${origin}/dashboard/${kind}`,{waitUntil:'domcontentloaded',timeout:120000});
  if(kind==='quotes')await page.getByRole('button',{name:'Edit QT-QA',exact:true}).click({timeout:60000});
  else await page.getByRole('button').filter({hasText:'QA Brief'}).click({timeout:60000});
  await page.getByRole('button',{name:'Create share link',exact:true}).click();await page.getByLabel('Document share URL',{exact:true}).waitFor();assert((await page.getByLabel('Document share URL').inputValue()).includes(`/api/${kind}/public/`));checks++;
  if(kind==='pages')await page.getByLabel('Page recipient email').fill('qa@example.test');
  await page.getByRole('button',{name:'Send by email',exact:true}).click();await page.getByText('Document sent.',{exact:true}).waitFor();assert.equal(sends,1);checks++;
  await page.getByRole('button',{name:'Revoke links',exact:true}).click();await page.getByText('All public links for this document were revoked.',{exact:true}).waitFor();assert.equal(revokes,1);assert.equal(shares,1);checks++;
  await mkdir('artifacts/backend/document-sharing',{recursive:true});await page.screenshot({path:`artifacts/backend/document-sharing/${kind}-controls.png`,fullPage:true});await context.close();
 }}finally{await browser.close();}
 await writeFile('artifacts/backend/document-sharing/browser.json',JSON.stringify({passed:true,checks,scope:'Controlled authenticated API fixtures; no real messages or records'},null,2));console.log(JSON.stringify({passed:true,checks}));
})().catch(e=>{console.error(e);process.exitCode=1;});
