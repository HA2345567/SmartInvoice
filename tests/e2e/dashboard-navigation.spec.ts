import {test,expect} from '@playwright/test';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomUUID,randomBytes} from 'node:crypto';
import dotenv from 'dotenv';

test('mobile sidebar groups creation shortcuts and dismisses with Escape',async({page})=>{
 await page.setViewportSize({width:660,height:544});
 await page.goto('/dashboard/create');
 await page.getByRole('button',{name:'Open navigation'}).click();
 const nav=page.getByRole('complementary',{name:'Workspace navigation'});
 await expect(nav.getByRole('link',{name:'Reports',exact:true})).toBeVisible();
 for(const name of ['Analytics','AI Agent','Help','Create Invoice'])await expect(nav.getByRole('link',{name,exact:true})).toHaveCount(0);
 await nav.getByRole('button',{name:'New',exact:true}).click();
 for(const name of ['Invoice','Quote','Receipt','Proposal','Expense','Customer','Project','Product','Page'])await expect(nav.getByRole('link',{name,exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(nav.getByRole('button',{name:'New',exact:true})).toBeFocused();
 await expect(nav.getByRole('link',{name:'Invoice',exact:true})).toHaveCount(0);
});

test('signed-in creation shortcuts open the existing editors',async({page})=>{
 test.skip(!process.env.RUN_WORKSPACE_UI_TESTS,'Requires a local workspace database');
 test.setTimeout(300000);
 dotenv.config({path:'.env.local'});dotenv.config();
 const db=new PrismaClient(),id=randomUUID(),email=`nav-check-${id}@example.invalid`,password='Ui!'+randomBytes(18).toString('hex');
 try{
  await db.user.create({data:{id,email,password:await bcrypt.hash(password,12),name:'Navigation check',createdAt:new Date().toISOString()}});
  await page.setViewportSize({width:660,height:544});
  await page.goto('/auth/login');
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill(password);
  await page.locator('button[type=submit]').click();await page.waitForURL('**/dashboard');
  const choices=[['Invoice','/dashboard/create','[aria-label="Document title"]'],['Quote','/dashboard/quotes','[aria-label="Quote number"]'],['Receipt','/dashboard/expenses','[role="dialog"]'],['Proposal','/dashboard/proposals','[role="dialog"]'],['Expense','/dashboard/expenses','[role="dialog"]'],['Customer','/dashboard/clients','[role="dialog"]'],['Project','/dashboard/projects','[role="dialog"]'],['Product','/dashboard/products','input[placeholder="Product or service name"]'],['Page','/dashboard/pages','[aria-label="Back to pages"]']];
  for(const [name,path,selector] of choices){await test.step(`Create ${name}`,async()=>{
   await page.getByRole('button',{name:'Open navigation'}).click();
   await page.getByRole('button',{name:'New',exact:true}).click();
   await page.getByRole('link',{name,exact:true}).click();
   await page.waitForURL(url=>url.pathname===path);
   await expect(page.locator(selector).first()).toBeVisible({timeout:30000});
   if(selector==='[role="dialog"]'){
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
   }
  });}
 }finally{await db.user.deleteMany({where:{id,email}});await db.$disconnect();}
});
