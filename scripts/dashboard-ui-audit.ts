import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' }); dotenv.config();
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { trackApplicationRequests } from './ui-audit-helpers';

// All writes belong to a disposable identity, removed even when an assertion fails.
const base = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3020';
const db = new PrismaClient({ log: [] });
const id = randomUUID(), email = `dashboard-audit-${id}@example.invalid`;
const password = 'Audit!' + randomBytes(16).toString('hex');
const output = process.env.DASHBOARD_AUDIT_OUTPUT || 'artifacts/dashboard-audit';
const results: unknown[] = [];
const errors: string[] = [];
const configurationNotices: string[] = [];
const collector = process.env.DESIGN_QA_COLLECTOR ? readFileSync(process.env.DESIGN_QA_COLLECTOR, 'utf8') : '';
async function main() {
  mkdirSync(output, { recursive: true });
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].find(existsSync);
  const browser = await puppeteer.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  try {
    await db.user.create({ data: { id, email, password: await bcrypt.hash(password, 12), name: 'Dashboard Audit', company: 'Audit Studio' } });
    const page = await browser.newPage();
    page.on('dialog', dialog => dialog.type() === 'beforeunload' ? dialog.accept() : dialog.dismiss());
    const settle = trackApplicationRequests(page);
    const protocol = await page.createCDPSession();
    await protocol.send('Runtime.enable');
    protocol.on('Runtime.exceptionThrown', event => console.log(JSON.stringify({ exception: event.exceptionDetails })));
    page.setDefaultTimeout(60000); page.setDefaultNavigationTimeout(120000);
    await page.setViewport({ width: 1440, height: 900 });
    page.on('pageerror', error => { const detail = error instanceof Error ? error.stack || error.message : String(error); errors.push(detail); console.log(detail); });
    page.on('response', response => {
      if(response.status()===404&&new URL(response.url()).pathname==='/api/preferences/plan-trial')return;
      if(response.status()===503&&response.url().endsWith('/api/auth/altcha-challenge')){configurationNotices.push('Optional ALTCHA secret is not configured in the local production environment.');return;}
      if (response.status() >= 400 && response.url().startsWith(base + '/api/') && !response.url().includes('/auth/me')) errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    });
    if(process.env.DASHBOARD_AUDIT_FIXTURE_AUTH){
      await page.setCookie({name:'auth-token',value:jwt.sign({userId:id},process.env.JWT_SECRET!,{algorithm:'HS256',expiresIn:'1h'}),url:base,httpOnly:true,sameSite:'Lax'});
    }else{
    await page.goto(base + '/dashboard/projects?status=active', { waitUntil: 'networkidle2' });
    assert.equal(new URL(page.url()).pathname, '/auth/login');
    assert.equal(new URL(page.url()).searchParams.get('redirect'), '/dashboard/projects?status=active');
    await page.waitForSelector('#login-email');
    await page.type('#login-email', email);
    await page.type('#login-password', password);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => location.pathname === '/dashboard/projects');
    await settle();
    console.log(JSON.stringify({ phase: 'signed-in', url: page.url(), cookies: (await page.cookies()).map(({name,secure,sameSite,expires}) => ({name,secure,sameSite,expires})) }));
    assert.equal(new URL(page.url()).search, '?status=active');
    results.push({ authentication: 'password UI sign-in preserved protected destination and query' });
    }

    const allRoutes = ['','clients','invoices','create','create/select-type','expenses','projects','tasks','time','products','pages','quotes','proposals','tax','reminders','reports','reports/calendar','reports/time','analytics','agent','help','feedback','upgrade','settings',
      ...['workspace','hourly','branding','business','payments','invoicing','projects','customers','emails','team','integrations','import','app','billing','account'].map(section => `settings/${section}`)];
    const routes=process.env.DASHBOARD_AUDIT_ROUTES?process.env.DASHBOARD_AUDIT_ROUTES.split(',').map(route=>route==='dashboard'?'':route):allRoutes;
    for (const route of routes) {
      const startErrors = errors.length;
      const response = await page.goto(base + '/dashboard' + (route ? '/' + route : ''), { waitUntil: 'networkidle2' });
      await page.waitForFunction(() => !document.body.innerText.includes('Redirecting to sign in...'));
      await page.waitForSelector(route.startsWith('create')
        ? '[aria-label="Document title"]'
        : 'main h1');
      await settle();
      const measurements = [];
      for (const width of [1440, 320, 360]) {
        await page.setViewport({ width, height: 900 });
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        await new Promise(resolve => setTimeout(resolve, 250));
        if(width===320&&collector){await page.evaluate(collector);const snapshot=await page.evaluate(()=>(window as any).designQaSnapshot());writeFileSync(`${output}/${route.replaceAll('/','-')||'dashboard'}-320-snapshot.json`,JSON.stringify(snapshot));}
        measurements.push(await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
          heading: document.querySelector('main h1, h1')?.textContent,
          overflow: Array.from(document.querySelectorAll('body *')).filter(element => { const box=element.getBoundingClientRect(); return box.width > 0 && box.right > innerWidth + 1 && box.left >= 0 && getComputedStyle(element).position !== 'fixed'; }).slice(0,12).map(element => ({tag:element.tagName,classes:element.className,right:element.getBoundingClientRect().right})),
          brokenImages: Array.from(document.images).filter(img => img.complete && img.naturalWidth === 0).map(img => img.getAttribute('src')),
          unnamedButtons: Array.from(document.querySelectorAll('main button')).filter(button => button.getClientRects().length && !button.textContent?.trim() && !button.getAttribute('aria-label') && !button.getAttribute('title') && !button.getAttribute('aria-labelledby')).map(button => button.outerHTML.slice(0, 220)),
        })));
      }
      const result = { route, status: response?.status(), url: new URL(page.url()).pathname, measurements, errors: errors.slice(startErrors) };
      results.push(result); console.log(JSON.stringify({route,status:result.status,url:result.url,widths:measurements.map(({width,scrollWidth})=>({width,scrollWidth})),errors:result.errors}));
      writeFileSync(`${output}/results.json`, JSON.stringify({ results, errors, configurationNotices }, null, 2));
      const redirects:Record<string,string>={'create/select-type':'/dashboard/create',feedback:'/dashboard',agent:'/dashboard',help:'/dashboard',analytics:'/dashboard/reports'};
      assert.equal(result.url, redirects[route] || '/dashboard' + (route ? '/' + route : ''), 'Signed-in route unexpectedly redirected');
      assert.ok([200,304].includes(result.status||0), 'Unexpected page status');
      if (['','projects','settings/business'].includes(route) || response?.status() !== 200 || errors.length > startErrors || measurements.some(m => m.scrollWidth > m.width || m.brokenImages.length)) {
        await page.screenshot({ path: `${output}/${route.replaceAll('/', '-') || 'dashboard'}-mobile.png`, fullPage: true });
      }
    }
    await page.setViewport({ width: 1440, height: 900 });
    await page.click('[aria-label="Open profile menu"]');
    await page.waitForSelector('[role="menuitem"]');
    const logout=await page.evaluateHandle(()=>Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(item=>item.textContent?.trim()==='Log out'));
    await (logout as import('puppeteer').ElementHandle<HTMLElement>).click();await logout.dispose();
    await page.waitForFunction(() => location.pathname === '/auth/login');
    await page.goto(base + '/dashboard/tasks', { waitUntil: 'networkidle2' });
    assert.equal(new URL(page.url()).pathname, '/auth/login');
    results.push({ logout: 'UI sign-out removed protected access' });
    writeFileSync(`${output}/results.json`, JSON.stringify({ results, errors, configurationNotices }, null, 2));
    assert.equal(errors.length, 0, 'Runtime or API failures; see results.json');
    assert.ok(results.every(result => !('measurements' in (result as object)) || (result as {measurements:{scrollWidth:number;width:number;brokenImages:unknown[];unnamedButtons:unknown[]}[]}).measurements.every(item=>item.scrollWidth<=item.width&&!item.brokenImages.length&&!item.unnamedButtons.length)), 'Rendering defects; see results.json');
  } finally { await browser.close(); await db.user.deleteMany({ where: { id, email } }); await db.$disconnect(); }
}
main().catch(error => { writeFileSync(`${output}/results.json`, JSON.stringify({ results, errors, configurationNotices, failure: String(error) }, null, 2)); console.error(error); process.exitCode = 1; });
