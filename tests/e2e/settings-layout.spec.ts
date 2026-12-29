import {test,expect} from '@playwright/test';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomUUID,randomBytes} from 'node:crypto';
import dotenv from 'dotenv';

test('settings has one navigation and each category opens',async({page})=>{
 test.skip(!process.env.RUN_WORKSPACE_UI_TESTS,'Requires a local workspace database');
 test.setTimeout(300000);
 dotenv.config({path:'.env.local'});dotenv.config();
 const db=new PrismaClient(),id=randomUUID(),email='settings-'+id+'@example.invalid',password='Ui!'+randomBytes(18).toString('hex');
 try{
  await db.user.create({data:{id,email,password:await bcrypt.hash(password,12),name:'Settings check',createdAt:new Date().toISOString()}});
  await page.setViewportSize({width:1105,height:544});
  await page.goto('/auth/login');
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill(password);
  await page.getByRole('button',{name:'Sign In'}).click();await page.waitForURL('**/dashboard');
  await page.goto('/dashboard/settings#account');
  const nav=page.getByRole('complementary',{name:'Settings categories'});
  await expect(nav).toBeVisible({timeout:60000});
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(nav.getByRole('link',{name:'App',exact:true})).toHaveCount(0);
  for(const name of ['Account','Workspace','Hourly Rate','Branding','Business Info','Payments','Invoicing','Projects','Customers','Emails','Team','Integrations','Import','Billing','AI settings']){
   await nav.getByRole('link',{name,exact:true}).click();
   await expect(page.getByRole('heading',{name,exact:true}).first()).toBeVisible({timeout:30000});
   await expect(nav.getByRole('link',{name,exact:true})).toHaveAttribute('aria-current','page');
  }
  await page.setViewportSize({width:375,height:560});
  await nav.getByRole('link',{name:'Account',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Account',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Open profile menu'}).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByRole('menuitem',{name:'Log out'}).scrollIntoViewIfNeeded();
  await expect(page.getByRole('menuitem',{name:'Log out'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
 }finally{await db.user.deleteMany({where:{id,email}});await db.$disconnect();}
});
