import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import puppeteer from 'puppeteer';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {jsPDF} from 'jspdf';
import {prisma} from '../lib/prisma';
import assert from 'node:assert/strict';
async function main(){
 const browser=await puppeteer.launch({headless:true,executablePath:['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)});let session='';
 try{
  const page=await browser.newPage();page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);
  const seen=page.waitForResponse(response=>response.url().endsWith('/api/events')&&response.status()===204);
  await page.goto('http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});await seen;
  session=await page.evaluate(()=>sessionStorage.getItem('smartinvoice-product-session')||'');assert.ok(session);
  assert.ok(await prisma.productEvent.count({where:{sessionId:session,name:'page_view',userId:null}}));
  assert.ok(await prisma.productEvent.count({where:{sessionId:session,name:'heartbeat',userId:null}}));
  const pdf=new jsPDF();pdf.text('Usage tracking test. No payment required.',15,20);const bytes=Buffer.from(pdf.output('arraybuffer'));
  await page.setRequestInterception(true);page.on('request',request=>{if(new URL(request.url()).pathname==='/api/invoices/preview')void request.respond({status:200,contentType:'application/pdf',body:bytes});else void request.continue();});
  mkdirSync('artifacts/owner-crm/downloads',{recursive:true});const cdp=await page.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:path.resolve('artifacts/owner-crm/downloads')});
  await page.goto('http://127.0.0.1:3000/dashboard/create',{waitUntil:'domcontentloaded'});await page.waitForSelector('[aria-label="Client name"]');
  await page.type('[aria-label="Client name"]','Tracking check');await page.type('[aria-label="Client email"]','tracking@example.invalid');await page.type('[aria-label="Item 1 description"]','Test only');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(button=>button.textContent?.includes('Download PDF')&&!button.disabled));
  const downloaded=page.waitForResponse(response=>response.url().endsWith('/api/events')&&response.request().postData()?.includes('pdf_download')===true&&response.status()===204);
  const button=await page.evaluateHandle(()=>Array.from(document.querySelectorAll('button')).find(button=>button.textContent?.includes('Download PDF')));await (button as import('puppeteer').ElementHandle<HTMLButtonElement>).click();await downloaded;
  assert.equal(await prisma.productEvent.count({where:{sessionId:session,name:'pdf_download',source:'editor',userId:null}}),1);
  const report={passed:true,checks:['Guest page views persist','Visible session heartbeat persists','Invoice download button records one guest PDF download'],pdf:'Renderer response stubbed with a valid test PDF to isolate client tracking; event API and database are real'};
  writeFileSync('artifacts/owner-crm/tracking-browser.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();if(session)await prisma.productEvent.deleteMany({where:{sessionId:session}});await prisma.$disconnect();}
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
