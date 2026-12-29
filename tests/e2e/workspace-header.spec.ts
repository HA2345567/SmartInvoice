import {test,expect} from '@playwright/test';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomUUID,randomBytes} from 'node:crypto';
import dotenv from 'dotenv';

test('login video and form remain reachable on a small screen',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:375,height:560});
 await page.goto('/auth/login');
 await expect(page.getByRole('heading',{name:'Log in to SmartInvoice'})).toBeVisible({timeout:60000});
 await page.locator('#login-password').scrollIntoViewIfNeeded();
 await expect(page.getByRole('button',{name:'Sign In'})).toBeVisible();
 const media=await page.request.get('/auth/login-background.mp4');
 expect(media.ok()).toBeTruthy();
});

test('workspace profile, notifications and reminders',async({page})=>{
 test.skip(!process.env.RUN_WORKSPACE_UI_TESTS,'Requires a local workspace database');
 test.setTimeout(300000);
 dotenv.config({path:'.env.local'});dotenv.config();
 const db=new PrismaClient(),id=randomUUID(),email='header-'+id+'@example.invalid',password='Ui!'+randomBytes(18).toString('hex');
 try{
  await db.user.create({data:{id,email,password:await bcrypt.hash(password,12),name:'Header check',createdAt:new Date().toISOString()}});
  await page.setViewportSize({width:660,height:544});
  await page.goto('/auth/login');
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill(password);
  await page.getByRole('button',{name:'Sign In'}).click();await page.waitForURL('**/dashboard');
  await page.getByRole('button',{name:'Open profile menu'}).click();
  await expect(page.getByRole('menuitem',{name:'Account',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Notifications/}).click();
  await expect(page.getByText('Welcome, Header')).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Mark all as read'}).click();
  await page.getByRole('link',{name:'Open Smart Reminders'}).click();
  await expect(page.getByRole('heading',{name:'Smart Reminders'})).toBeVisible({timeout:60000});
  await expect(page.getByRole('heading',{name:'Reminder queue'})).toBeVisible({timeout:30000});
 }finally{await db.user.deleteMany({where:{id,email}});await db.$disconnect();}
});
