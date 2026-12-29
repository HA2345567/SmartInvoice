import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' }); dotenv.config();
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import puppeteer, { type Page, type ElementHandle } from 'puppeteer';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
import { trackApplicationRequests } from './ui-audit-helpers';

const base = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3020';
const db = new PrismaClient({ log: [] }), id = randomUUID();
const output = 'artifacts/dashboard-workflows';
let phase = 'setup';
const passed: string[] = [];
async function click(page: Page, text: string) {
  await page.waitForFunction(value => Array.from(document.querySelectorAll('button')).some(button => button.getClientRects().length && !button.disabled && (button.textContent?.trim() === value || button.getAttribute('aria-label') === value)), {}, text);
  const button = await page.evaluateHandle(value => {const matches=Array.from(document.querySelectorAll('button')).filter(button => button.getClientRects().length && !button.disabled && (button.textContent?.trim() === value || button.getAttribute('aria-label') === value));return matches.find(button=>button.closest('[role="dialog"],form'))||matches[0];}, text);
  await (button as ElementHandle<HTMLButtonElement>).click(); await button.dispose();
}
async function fill(page: Page, selector: string, value: string) {
  await page.waitForSelector(selector); await page.click(selector, { count:3 });
  await page.focus(selector);
  await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type(selector, value);
}
async function label(page: Page, text: string, value: string, select = false) {
  const selector = await page.evaluate(({ text }) => {
    const control = Array.from(document.querySelectorAll('label')).find(label => label.textContent?.trim().startsWith(text))?.querySelector('input,textarea,select');
    if (!control) throw Error('Missing field ' + text);
    control.setAttribute('data-audit-field', text); return `[data-audit-field="${text}"]`;
  }, { text });
  if (select) await page.select(selector, value); else await fill(page, selector, value);
}
async function main() {
  mkdirSync(output, { recursive: true });
  const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
  const browser = await puppeteer.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage(); page.setDefaultTimeout(90000); page.setDefaultNavigationTimeout(120000);
  const settle = trackApplicationRequests(page);
  await page.setViewport({ width: 1440, height: 900 });
  const record = () => { passed.push(phase); console.log('PASS ' + phase); };
  const go = async (route: string) => {
    await page.goto(base + '/dashboard/' + route, { waitUntil: 'networkidle2' });
    await page.waitForSelector(route==='create'?'[aria-label="Document title"]':'main h1'); await settle();
    assert.equal(new URL(page.url()).pathname, '/dashboard/' + route);
  };
  try {
    await db.user.create({ data: { id, email: `ui-workflows-${id}@example.invalid`, name: 'Workflow Audit', company: 'Audit Studio', password: 'unused-disposable-identity' } });
    await page.setCookie({ name: 'auth-token', value: jwt.sign({ userId: id }, process.env.JWT_SECRET!, { algorithm: 'HS256', expiresIn: '1h' }), url: base, httpOnly: true, sameSite: 'Lax' });

    if(!process.env.INVOICE_ONLY){
    phase = 'customer create and persistence'; await go('clients'); await click(page, 'New Customer');
    await fill(page, '#name', 'Workflow Customer'); await fill(page, '#email', 'workflow-customer@example.invalid');
    await fill(page, '#company', 'Workflow Company'); await click(page, 'New Customer');
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    const customer = await db.client.findFirstOrThrow({ where: { userId: id } }); assert.equal(customer.name, 'Workflow Customer');
    await go('clients'); await page.waitForFunction(() => document.querySelector('main')?.textContent?.includes('workflow-customer@example.invalid')); record();

    phase = 'additional customer contacts save to backend';
    await page.click('[title="Edit Client"]'); await settle(); await click(page, 'Add contact');
    await label(page, 'Full name', 'Workflow Billing');
    await fill(page, 'fieldset input[type="email"]', 'billing@example.invalid'); await click(page, 'Save contacts');
    await page.waitForFunction(() => document.body.textContent?.includes('Contacts saved to this workspace.'));
    const contactRecord = await db.workspaceRecord.findFirstOrThrow({ where: { userId: id, kind: 'client-contacts', id: customer.id } });
    assert.equal((contactRecord.data as any).contacts[0].name, 'Workflow Billing'); await click(page, 'Cancel'); record();

    phase = 'project create and persisted customer association'; await go('projects'); await click(page, 'New project');
    await label(page, 'Project name', 'Workflow Project'); await label(page, 'Client', customer.id, true);
    await click(page, 'Create project'); await page.waitForFunction(() => !document.querySelector('form'));
    const project = await db.project.findFirstOrThrow({ where: { userId: id } }); assert.equal(project.clientId, customer.id); record();

    phase = 'project notes save to backend'; await click(page, 'Open project'); await settle();
    await fill(page, '[role="dialog"] textarea', 'Workflow project context'); await click(page, 'Save workspace'); await settle();
    const projectRecord = await db.workspaceRecord.findFirstOrThrow({ where: { userId: id, kind: 'project-workspace', id: project.id } });
    assert.equal((projectRecord.data as any).notes, 'Workflow project context'); await page.keyboard.press('Escape'); record();

    phase = 'task create and completion'; await go('tasks'); await click(page, 'New task');
    await fill(page, 'input[placeholder="Prepare first design review"]', 'Workflow Task'); await label(page, 'Project', project.id, true);
    await click(page, 'Create task'); await page.waitForSelector('[aria-label="Status for Workflow Task"]');
    await page.click('[aria-label="Status for Workflow Task"]');
    await page.waitForSelector('[role="menuitem"]');
    const doneItem=await page.evaluateHandle(()=>Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(item=>item.textContent?.trim()==='Done'));
    await (doneItem as ElementHandle<HTMLElement>).click();await doneItem.dispose();await settle();
    assert.equal((await db.task.findFirstOrThrow({ where: { userId: id } })).status, 'done'); record();

    phase = 'timer start stop and persistence'; await go('time'); await label(page, 'Project', project.id, true);
    await label(page, 'What are you working on?', 'Workflow tracked work'); await label(page, 'Hourly rate', '125');
    await click(page, 'Start timer'); await click(page, 'Stop timer'); await settle();
    const entry = await db.timeEntry.findFirstOrThrow({ where: { userId: id } }); assert.ok(entry.stoppedAt); assert.equal(Number(entry.hourlyRate), 125); record();

    phase = 'product create favorite duplicate and persistence'; await go('products'); await click(page, 'New Product');
    await fill(page, 'input[placeholder="Product or service name"]', 'Workflow Service'); await label(page, 'PRICE', '125');
    await click(page, 'Save'); await page.waitForSelector('[aria-label="Favorite Workflow Service"]');
    await page.click('[aria-label="Favorite Workflow Service"]'); await settle();
    await page.click('[aria-label="Duplicate Workflow Service"]'); await settle();
    const products = await db.workspaceRecord.findMany({ where: { userId: id, kind: 'products' } });
    assert.equal(products.length, 2); assert.ok(products.some(row => (row.data as any).favorite)); record();

    phase = 'page create and reload'; await go('pages'); await click(page, 'New Page');
    await fill(page, '[aria-label="Page title"]', 'Workflow Brief'); await fill(page, '[aria-label="text block"]', 'Persisted project brief.');
    await click(page, 'Save page'); await click(page, 'Back to pages'); await go('pages');
    await page.waitForFunction(() => document.querySelector('main')?.textContent?.includes('Workflow Brief'));
    assert.equal(await db.workspaceRecord.count({ where: { userId: id, kind: 'pages' } }), 1); record();

    phase = 'quote create and authoritative total'; await go('quotes'); await click(page, 'New Quote');
    await label(page, 'Customer', 'Workflow Customer'); await label(page, 'Email', 'workflow-customer@example.invalid');
    await fill(page, '[aria-label="Line description"]', 'Workflow consulting'); await fill(page, '[aria-label="quantity"]', '2'); await fill(page, '[aria-label="rate"]', '125');
    await click(page, 'Save quote'); await page.waitForFunction(() => document.body.textContent?.includes('Saved to your account.'));
    const quote = await db.workspaceRecord.findFirstOrThrow({ where: { userId: id, kind: 'quotes' } }); assert.equal((quote.data as any).total, 250); record();

    phase = 'business settings save and reload'; await go('settings/business'); await label(page, 'Business Name', 'Workflow Business Final');
    await click(page, 'Save Changes'); await page.waitForFunction(() => document.body.textContent?.includes('Changes saved to this workspace.'));
    await go('settings/business'); assert.equal(await page.$eval('label.settings-field input', node => (node as HTMLInputElement).value), 'Workflow Business Final'); record();
    }else{await db.client.create({data:{userId:id,name:'Workflow Customer',email:'workflow-customer@example.invalid'}});}

    phase = 'invoice save reload and PDF'; await go('create');
    await page.waitForSelector('datalist#design-invoice-clients option',{visible:false});
    await fill(page, 'input[aria-label="Client name"]', 'Workflow Customer');
    await page.waitForFunction(()=>document.querySelector<HTMLInputElement>('input[aria-label="Client email"]')?.value==='workflow-customer@example.invalid');
    await fill(page, '[aria-label="Item 1 description"]', 'Workflow delivery'); await fill(page, '[aria-label="Item 1 quantity"]', '2'); await fill(page, '[aria-label="Item 1 price"]', '125');
    await click(page, 'Save'); await page.waitForFunction(() => location.pathname === '/dashboard/invoices');
    const invoice = await db.invoice.findFirstOrThrow({ where: { userId: id } }); assert.equal(Number(invoice.amount), 250);
    await page.goto(base + '/dashboard/create?edit=' + invoice.id, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('input[aria-label="Client name"]');
    await page.waitForFunction(() => document.querySelector<HTMLInputElement>('input[aria-label="Client name"]')?.value === 'Workflow Customer');
    const pdf = await page.evaluate(async invoiceId => { const response = await fetch(`/api/invoices/${invoiceId}/pdf`); const bytes = new Uint8Array(await response.arrayBuffer()); return { status: response.status, prefix: String.fromCharCode(...Array.from(bytes.slice(0, 5))) }; }, invoice.id);
    assert.equal(pdf.status, 200); assert.equal(pdf.prefix, '%PDF-'); record();
    for(const kind of ['Quote','Proposal']){
      phase=kind.toLowerCase()+' from shared document editor';
      await page.click('[aria-label="Document type and title"]');
      await page.waitForSelector('[role="menuitem"]');
      const option=await page.evaluateHandle(label=>Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(item=>item.textContent?.trim()===label),kind);
      await (option as ElementHandle<HTMLElement>).click();await option.dispose();
      await click(page,'Save draft');await settle();
      if(kind==='Quote')assert.equal(await db.workspaceRecord.count({where:{userId:id,kind:'quotes'}}),process.env.INVOICE_ONLY?1:2);
      else assert.equal(await db.proposal.count({where:{userId:id}}),1);
      assert.equal(await db.invoice.count({where:{userId:id}}),1);record();
    }
    await page.screenshot({ path: output + '/invoice-desktop.png', fullPage: true });
    await page.setViewport({ width: 360, height: 800 }); await page.screenshot({ path: output + '/invoice-mobile.png', fullPage: true });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    writeFileSync(output + '/results.json', JSON.stringify({ passed, outbound: 'No emails or provider actions' }, null, 2));
  } catch (error) {
    await page.screenshot({ path: output + '/failure.png', fullPage: true }).catch(() => {});
    writeFileSync(output + '/results.json', JSON.stringify({ passed, phase, failure: String(error) }, null, 2)); throw error;
  } finally { await browser.close(); await db.user.deleteMany({ where: { id, email: `ui-workflows-${id}@example.invalid` } }); await db.$disconnect(); }
}
main().catch(error => { console.error(phase, error); process.exitCode = 1; });
