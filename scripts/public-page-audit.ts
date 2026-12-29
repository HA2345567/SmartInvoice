import puppeteer from 'puppeteer';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
async function main(){
const browser=await puppeteer.launch({headless:true,executablePath:['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)});
const results:any[]=[];
try{
 const page=await browser.newPage();page.setDefaultNavigationTimeout(120000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
 for(const route of ['/','/auth/login','/auth/signup','/privacy','/terms','/dashboard/create?document=quote','/dashboard/create?document=receipt','/dashboard/create?document=proposal']){
  const response=await page.goto(base+route,{waitUntil:'networkidle2'});
  if(route.includes('/create')){
   await page.waitForSelector('[aria-label="Document title"]');
   const expected=new URL(base+route).searchParams.get('document')!.toUpperCase();
   await page.waitForFunction(title=>document.querySelector<HTMLInputElement>('[aria-label="Document title"]')?.value===title,{},expected);
   await page.click('[aria-label="Document type and title"]');
   await page.waitForSelector('[role="menuitem"]');
   const choices=await page.$$eval('[role="menuitem"]',nodes=>nodes.map(node=>node.textContent));
   if(!['Invoice','Quote','Receipt','Proposal'].every(label=>choices.some(choice=>choice?.includes(label))))throw Error('Missing document type option');
   await page.keyboard.press('Escape');
  }
  const widths=[];
  for(const width of [1440,360]){
   await page.setViewport({width,height:900});await new Promise(resolve=>setTimeout(resolve,250));
   widths.push(await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,brokenImages:Array.from(document.images).filter(image=>image.complete&&!image.naturalWidth).map(image=>image.src)})));
  }
  const result={route,status:response?.status(),widths,errors:[...errors]};results.push(result);console.log(JSON.stringify(result));
 }
 mkdirSync('artifacts/final-audit',{recursive:true});writeFileSync('artifacts/final-audit/public-pages.json',JSON.stringify(results,null,2));
 if(results.some(result=>result.status!==200||result.errors.length||result.widths.some((value:any)=>value.scrollWidth>value.width||value.brokenImages.length)))process.exitCode=1;
}finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
