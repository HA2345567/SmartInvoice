const {chromium}=require('playwright');
const fs=require('fs');
const path=require('path');
(async()=>{
 const out=path.resolve('artifacts/pdf-verification');fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({headless:true});const p=await b.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 await p.goto('http://localhost:3000/dashboard/create',{waitUntil:'domcontentloaded',timeout:90000});await p.locator('[data-invoice-paper]').waitFor({timeout:60000});
 await p.waitForTimeout(4000);
 const report=[];
 for(const [id,name] of [['modern','Modern'],['classic','Classic'],['apple','Apple-inspired Minimal'],['floral','Floral'],['meadow','Meadow'],['midnight','Midnight'],['editorial','Editorial']]){
  if(process.env.PDF_DESIGN&&process.env.PDF_DESIGN!==id)continue;
  await p.getByRole('button',{name:/Change invoice template/}).click();
  if(!await p.locator('.invoice-design-choice').first().isVisible()){
   await p.waitForTimeout(2000);
   await p.getByRole('button',{name:/Change invoice template/}).click();
  }
  await p.locator('.invoice-design-choice').filter({hasText:name}).first().click();
  await p.getByRole('button',{name:'Close invoice panel'}).click();
  for(const [label,value] of [['Business name','Northwind Design Studio'],['Business email','billing@northwind.example'],['Client name','Helios Robotics Inc.'],['Client email','accounts@helios.example'],['Business address','440 Terry Ave N\nSeattle, WA 98109'],['Client address','2150 Shattuck Ave\nBerkeley, CA 94704'],['Item 1 description','Website design and development'],['Item 1 quantity','2'],['Item 1 price','500']]){
   const f=p.getByLabel(label,{exact:true});if(await f.count())await f.fill(value);
  }
  const images=await p.locator('.design-cover img').evaluateAll(es=>es.map(e=>({src:e.getAttribute('src'),loaded:e.complete&&e.naturalWidth>0})));
  await p.locator('[data-invoice-paper]').screenshot({path:path.join(out,id+'-editor.png')});
  const download=p.waitForEvent('download',{timeout:60000});await p.getByRole('button',{name:'Download PDF',exact:true}).first().click();
  try{await (await download).saveAs(path.join(out,id+'.pdf'));report.push({id,images,result:'exported'});}catch(e){report.push({id,images,result:e.message});}
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.at(-1)));
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
