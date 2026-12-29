import {test,expect} from '@playwright/test';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomUUID,randomBytes} from 'node:crypto';
import dotenv from 'dotenv';
import {readFile} from 'node:fs/promises';

test('workspace trial, plan selection and expired workspace flow',async({page})=>{
 test.skip(!process.env.RUN_WORKSPACE_UI_TESTS,'Requires a local workspace database');
 test.setTimeout(300000);
 dotenv.config({path:'.env.local'});dotenv.config();
 const db=new PrismaClient(),id=randomUUID(),email='plans-'+id+'@example.invalid',password='Ui!'+randomBytes(18).toString('hex');
 try{
  await db.user.create({data:{id,email,password:await bcrypt.hash(password,12),name:'Plans check',createdAt:new Date().toISOString()}});
  await page.goto('/auth/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/dashboard');
  await page.goto('/dashboard/upgrade');
  await expect(page.getByText('Full workspace access',{exact:false})).toBeVisible({timeout:30000});
  await expect(page.getByRole('heading',{name:'Solo',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Team',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Choose plan'}).first().click();
  await expect(page.getByRole('dialog')).toContainText('Solo plan');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Choose plan'}).last().click();
  await expect(page.getByRole('dialog')).toContainText('Team plan');
  await page.keyboard.press('Escape');
  const trial=await db.workspaceRecord.findUnique({where:{userId_kind_id:{userId:id,kind:'preferences',id:'plan-trial'}}});
  expect(trial).toBeTruthy();
  await db.workspaceRecord.update({where:{userId_kind_id:{userId:id,kind:'preferences',id:'plan-trial'}},data:{createdAt:new Date(Date.now()-8*86400000)}});
  await page.goto('/dashboard/projects');
  await expect(page).toHaveURL(/\/dashboard\/upgrade/,{timeout:30000});
  await expect(page.getByText('Trial ended',{exact:true})).toBeVisible();
  const downloadPromise=page.waitForEvent('download',{timeout:60000});
  await page.getByRole('button',{name:'Download workspace data'}).click();
  const download=await downloadPromise;
  const file=await download.path();
  expect(file).toBeTruthy();
  const exported=JSON.parse(await readFile(file!,'utf8'));
  expect(exported.format).toBe('smartinvoice-workspace');
  expect(exported.collections.invoices).toEqual(expect.any(Array));
  await page.goto('/dashboard/create');
  await expect(page.getByLabel('Document title').first()).toBeVisible();
 }finally{await db.user.deleteMany({where:{id,email}});await db.$disconnect();}
});
