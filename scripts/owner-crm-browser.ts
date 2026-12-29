import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import puppeteer from 'puppeteer';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {prisma} from '../lib/prisma';
import {AuthService} from '../lib/auth';
import assert from 'node:assert/strict';
async function main(){
 const email=(process.env.CRM_OWNER_EMAILS||'curiousharsh03@gmail.com').split(',')[0].trim();
 const user=await prisma.user.findUniqueOrThrow({where:{email}});
 const browser=await puppeteer.launch({headless:true,executablePath:['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);
  await page.setCookie({name:'auth-token',value:AuthService.generateToken(user.id),url:'http://127.0.0.1:3000',httpOnly:true,sameSite:'Lax'});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
  await page.setViewport({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/crm',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.textContent?.includes('Customers and accounts'));
  assert.equal(await page.$('aside'),null,'Owner console must not render the customer sidebar');
  mkdirSync('artifacts/owner-crm',{recursive:true});await page.screenshot({path:'artifacts/owner-crm/desktop.png',fullPage:true});
  await page.select('[aria-label="Metrics period"]','7');
  await page.type('[aria-label="Search accounts"]','no-matching-customer-unique');await page.waitForFunction(()=>document.body.textContent?.includes('No matching accounts.'));
  await page.click('[aria-label="Search accounts"]',{count:3});await page.keyboard.press('Backspace');await page.waitForFunction(()=>!document.body.textContent?.includes('No matching accounts.'));
  await page.setViewport({width:360,height:800});await page.screenshot({path:'artifacts/owner-crm/mobile.png',fullPage:true});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(errors.length,0,errors.join('\n'));
  const guestContext=await browser.createBrowserContext();const guest=await guestContext.newPage();await guest.goto('http://127.0.0.1:3000/crm',{waitUntil:'domcontentloaded',timeout:120000});assert.equal(new URL(guest.url()).pathname,'/auth/login');await guestContext.close();
  const other=await prisma.user.findFirst({where:{email:{not:email}}});
  if(other){const otherContext=await browser.createBrowserContext();const otherPage=await otherContext.newPage();await otherPage.setCookie({name:'auth-token',value:AuthService.generateToken(other.id),url:'http://127.0.0.1:3000',httpOnly:true});const response=await otherPage.goto('http://127.0.0.1:3000/crm',{waitUntil:'domcontentloaded',timeout:120000});assert.equal(response?.status(),404);await otherContext.close();}
  writeFileSync('artifacts/owner-crm/browser.json',JSON.stringify({passed:true,checks:['Separate owner console renders without customer sidebar','Guest redirects to login','Non-owner page access denied','Period selector','Account search and empty state','Mobile document has no horizontal overflow','No browser runtime errors']},null,2));
  console.log('PASS Owner CRM desktop, mobile, period selector, account search, and runtime checks');
 }finally{await browser.close();await prisma.$disconnect();}
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
