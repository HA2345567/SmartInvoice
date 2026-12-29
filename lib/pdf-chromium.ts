// lib/pdf-chromium.ts
// Sandboxed Playwright Chromium renderer for print-quality PDFs and visual screenshots.
// Security: disables JS execution, aborts all external/internal/file network requests,
// and enforces a hard timeout.

import { chromium, type Browser, type LaunchOptions } from 'playwright-core';
import { existsSync } from 'node:fs';
import { InvoiceSnapshot } from './invoice-snapshot';
import { getTemplateDefinition } from './templates/catalog';
import { renderInvoiceHtml } from './templates/renderer';
import { BrandSettings } from './templates/schema';

export interface RenderPdfOptions {
  snapshot: InvoiceSnapshot;
  brand?: BrandSettings;
  timeoutMs?: number;
}

let sharedBrowser: Browser | null = null;
let launchingBrowser: Promise<Browser> | null = null;

function browserExecutable(): string | undefined {
  const configured = process.env.PDF_CHROMIUM_EXECUTABLE_PATH;
  if (configured) {
    if (!existsSync(configured)) throw new Error('PDF_CHROMIUM_EXECUTABLE_PATH does not point to an installed browser.');
    return configured;
  }
  if (existsSync(chromium.executablePath())) return undefined;
  if (process.platform === 'win32') {
    const installed = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
    const found = installed.find(path => existsSync(path));
    if (found) return found;
  }
  throw new Error('PDF browser is not installed. Run npx playwright install chromium or configure PDF_CHROMIUM_EXECUTABLE_PATH.');
}

async function launchPdfBrowser(): Promise<Browser> {
  let options: LaunchOptions = {headless:true, timeout:30_000};
  if (process.platform === 'linux' && (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) && !process.env.PDF_CHROMIUM_EXECUTABLE_PATH) {
    const {default: serverlessChromium} = await import('@sparticuz/chromium');
    options = {...options, args:serverlessChromium.args, executablePath:await serverlessChromium.executablePath()};
  } else {
    options.executablePath = browserExecutable();
  }
  return chromium.launch(options);
}

async function getSandboxedBrowser(): Promise<Browser> {
  if (sharedBrowser && sharedBrowser.isConnected()) {
    return sharedBrowser;
  }
  if (!launchingBrowser) {
    launchingBrowser = launchPdfBrowser();
  }
  try {
    sharedBrowser = await launchingBrowser;
    return sharedBrowser;
  } finally {
    launchingBrowser = null;
  }
}

export async function closeSandboxedBrowser(): Promise<void> {
  if (sharedBrowser) {
    const browser = sharedBrowser;
    sharedBrowser = null;
    await Promise.race([
      browser.close().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }
}

async function withSandboxedPage<T>(
  html: string,
  timeoutMs: number,
  paperSize: 'A4' | 'Letter',
  fn: (page: import('playwright-core').Page) => Promise<T>
): Promise<T> {
  const browser = await getSandboxedBrowser();
  const viewport = paperSize === 'Letter' ? { width: 816, height: 1056 } : { width: 794, height: 1123 };
  const context = await browser.newContext({
    javaScriptEnabled: false,
    offline: true,
    viewport,
  });

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    // Block all network and file:// requests inside the PDF sandbox
    await page.route('**/*', (route) => route.abort());
    await page.setContent(html, { waitUntil: 'load', timeout: timeoutMs });
    let timer:ReturnType<typeof setTimeout>|undefined;
    try{return await Promise.race([fn(page),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Invoice rendering timed out. Please retry.')),timeoutMs);})]);}
    finally{if(timer)clearTimeout(timer);}
  } finally {
    await context.close();
  }
}

/** Only call with application-generated, escaped HTML and embedded assets. Network and JS stay disabled. */
export async function renderTrustedInvoiceHtmlPdf(html:string,branding=true):Promise<Buffer>{
 return withSandboxedPage(html,20_000,'A4',async page=>{
  await page.evaluate(()=>document.fonts.ready);
  // Bound raster cover resolution to its printed size; keep vector covers intact.
  await page.evaluate(async()=>{
   for(const image of Array.from(document.querySelectorAll<HTMLImageElement>('img.cover'))){
    if(image.src.startsWith('data:image/svg+xml'))continue;
    await image.decode();
    const box=image.getBoundingClientRect(),width=Math.ceil(box.width*2),height=Math.ceil(box.height*2);
    if(!width||!height||!image.naturalWidth)continue;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');if(!context)continue;
    const ratio=Math.max(width/image.naturalWidth,height/image.naturalHeight);
    const sourceWidth=width/ratio,sourceHeight=height/ratio;
    const position=Number.parseFloat(getComputedStyle(image).objectPosition.split(/\s+/)[1]||'50');
    const vertical=Number.isFinite(position)?Math.max(0,Math.min(100,position))/100:.5;
    context.fillStyle=getComputedStyle(document.documentElement).backgroundColor;context.fillRect(0,0,width,height);
    context.drawImage(image,(image.naturalWidth-sourceWidth)/2,(image.naturalHeight-sourceHeight)*vertical,sourceWidth,sourceHeight,0,0,width,height);
    image.src=canvas.toDataURL('image/jpeg',.92);image.style.objectPosition='50% 50%';await image.decode();
   }
  });
  const options={printBackground:true,preferCSSPageSize:true,tagged:true};
  const first=await page.pdf(options);
  const count=(Buffer.from(new Uint8Array(first)).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  if(count<=1&&!branding)return Buffer.from(new Uint8Array(first));
  const title=(await page.title()).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
  const footerColor=await page.evaluate(()=>{
   const foreground=getComputedStyle(document.body).color.match(/[\d.]+/g)?.map(Number)||[170,170,170];
   const background=getComputedStyle(document.documentElement).backgroundColor.match(/[\d.]+/g)?.map(Number)||[0,0,0];
   return `rgb(${foreground.slice(0,3).map((value,index)=>Math.round(value*.76+background[index]*.24)).join(',')})`;
  });
  return Buffer.from(new Uint8Array(await page.pdf({...options,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:`<div style="width:100%;padding:0 32px;display:flex;justify-content:space-between;font:8px Arial;color:${footerColor}"><span>${count>1?title:''}</span><span>${branding?'Generated with SmartInvoice':''}</span><span>${count>1?'Page <span class="pageNumber"></span> of <span class="totalPages"></span>':''}</span></div>`})));
 });
}

export async function renderInvoicePdfBuffer(opts: RenderPdfOptions): Promise<Buffer> {
  const template = getTemplateDefinition(opts.snapshot.templateId);
  const paperSize = opts.brand?.paperSize || 'A4';
  const html = renderInvoiceHtml(opts.snapshot, template, opts.brand);
  const timeoutMs = opts.timeoutMs ?? 15_000;

  return withSandboxedPage(html, timeoutMs, paperSize, async (page) => {
    const pdfUint8 = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
    });
    return Buffer.from(new Uint8Array(pdfUint8));
  });
}

export async function renderInvoiceScreenshotBuffer(
  opts: RenderPdfOptions & { fullPage?: boolean }
): Promise<Buffer> {
  const template = getTemplateDefinition(opts.snapshot.templateId);
  const paperSize = opts.brand?.paperSize || 'A4';
  const html = renderInvoiceHtml(opts.snapshot, template, opts.brand);
  const timeoutMs = opts.timeoutMs ?? 15_000;

  return withSandboxedPage(html, timeoutMs, paperSize, async (page) => {
    const pngUint8 = await page.screenshot({
      type: 'png',
      animations: 'disabled',
      fullPage: opts.fullPage ?? true,
    });
    return Buffer.from(new Uint8Array(pngUint8));
  });
}
