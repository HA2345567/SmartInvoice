import {test,expect} from '@playwright/test';
import {invoiceAppearancePreset} from '../../lib/invoice-appearance';
import {invoiceHeaderCover} from '../../lib/invoice-header-cover';

test('all invoice designs apply their palette and cover while retaining entered details',async({page})=>{
 await page.goto('/dashboard/create');
 await page.getByRole('button',{name:'Invoice templates',exact:true}).waitFor();
 await page.getByLabel('Client name',{exact:true}).fill('Design regression customer');
 await page.getByLabel('Item 1 description',{exact:true}).fill('Design service');
 await page.getByLabel('Item 1 quantity',{exact:true}).fill('2');
 await page.getByLabel('Item 1 price',{exact:true}).fill('125.50');
 const paper=page.locator('[data-invoice-paper]');
 for(const [id,name] of [['midnight','Midnight'],['floral','Floral'],['meadow','Meadow'],['classic','Classic'],['editorial','Editorial'],['apple','Apple-inspired Minimal'],['modern','Modern']]){
  await page.getByRole('button',{name:'Invoice templates',exact:true}).click();
  await page.getByRole('textbox',{name:'Search invoice templates',exact:true}).fill(id==='midnight'?'black':name);
  const option=page.locator('.invoice-design-choice').filter({hasText:name});
  await option.click();await expect(option).toHaveAttribute('aria-pressed','true');
  await expect(paper).toHaveAttribute('data-template',id);
  await expect(paper).toHaveCSS('background-color',id==='midnight'?'rgb(0, 0, 0)':'rgb(255, 255, 255)');
  await expect(paper.locator('.invoice-header-cover img')).toHaveAttribute('src',invoiceHeaderCover(invoiceAppearancePreset(id))!);
  await expect(page.getByLabel('Client name',{exact:true})).toHaveValue('Design regression customer');
  await expect(page.getByLabel('Item 1 quantity',{exact:true})).toHaveValue('2');
  await expect(page.getByLabel('Item 1 price',{exact:true})).toHaveValue('125.50');
  await page.getByRole('button',{name:'Close invoice panel',exact:true}).click();
 }
});

test('the visible mobile Design control supports choosing black and keyboard navigation',async({page})=>{
 await page.setViewportSize({width:320,height:700});await page.goto('/dashboard/create');
 const trigger=page.getByRole('button',{name:'Invoice templates',exact:true});
 await expect(trigger).toBeVisible();await trigger.click();
 await page.getByRole('textbox',{name:'Search invoice templates',exact:true}).fill('black');
 await page.locator('.invoice-design-choice').filter({hasText:'Midnight'}).click();
 await page.getByRole('button',{name:'Close invoice panel',exact:true}).click();
 await expect(page.locator('[data-invoice-paper]')).toHaveCSS('background-color','rgb(0, 0, 0)');
 await trigger.focus();await page.keyboard.press('Enter');await expect(page.locator('.invoice-reference-panel')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('.invoice-reference-panel')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('a landing sample can be used directly as the matching invoice design',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Preview Midnight invoice PDF',exact:true}).click();
 await page.getByRole('link',{name:'Use this design',exact:true}).click();
 await expect(page).toHaveURL(/\/dashboard\/create\?design=midnight$/);
 await expect(page.locator('[data-invoice-paper]')).toHaveAttribute('data-template','midnight');
 await expect(page.locator('[data-invoice-paper]')).toHaveCSS('background-color','rgb(0, 0, 0)');
});
