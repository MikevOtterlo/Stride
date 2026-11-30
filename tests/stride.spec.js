const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Isolate frontend smoke tests from live user accounts and external services.
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/+esm', route => route.fulfill({
    contentType: 'application/javascript',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: 'export function createClient(){return {auth:{onAuthStateChange(){},async getSession(){return {data:{session:null},error:null}}}}}'
  }));
  await page.goto('/');
  await expect(page.locator('[data-account-open]')).toBeEnabled();
});

test('app starts and navigation works', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const tab of ['plan','scheduleImport','pace','log','settings','today']) {
    await page.locator('nav [data-tab="'+tab+'"]').click();
    await expect(page.locator('nav [data-tab="'+tab+'"]')).toHaveClass(/active/);
    await expect(page.locator('#view')).not.toBeEmpty();
  }
  expect(errors).toEqual([]);
});

test('account screens: login, register, password reset', async ({ page }) => {
  await page.locator('[data-account-open]').click();
  await expect(page.locator('#accountDialog')).toBeVisible();
  await expect(page.locator('#strideEmail')).toBeVisible();
  await expect(page.locator('#stridePassword')).toBeVisible();
  await page.locator('[data-auth-mode=register]').click();
  await expect(page.locator('[data-auth-submit]')).toHaveText('Registreren');
  await page.locator('[data-auth-mode=reset]').click();
  await expect(page.locator('#stridePassword')).toBeHidden();
  await expect(page.locator('[data-auth-submit]')).toHaveText('Stuur herstelmail');
  await page.locator('[data-auth-mode=login]').click();
  await expect(page.locator('#stridePassword')).toBeVisible();
  await page.locator('[data-auth-close]').click();
  await expect(page.locator('#accountDialog')).toBeHidden();
});

test('create and persist a local training', async ({ page }) => {
  await page.locator('#newTop').click();
  await page.locator('#tname').fill('Playwright testtraining');
  await page.locator('#trainingForm button[type=submit]').click();
  await expect(page.locator('#trainingDialog')).toBeHidden();
  await page.locator('[data-tab=plan]').click();
  await expect(page.locator('#view')).toContainText('Playwright testtraining');
  await page.reload();
  await expect(page.locator('[data-account-open]')).toBeEnabled();
  await page.locator('[data-tab=plan]').click();
  await expect(page.locator('#view')).toContainText('Playwright testtraining');
});

test('pace CSV import and automatic recalculation', async ({ page }) => {
  await page.locator('[data-tab=pace]').click();
  await page.locator('#csv').setInputFiles({name:'pace.csv',mimeType:'text/csv',buffer:Buffer.from('Afstand;100%;80%\n200;24;30\n')});
  const base=page.locator('[data-pace-col="100%"]');
  await expect(base).toHaveValue('24');
  await base.fill('28');
  await base.press('Tab');
  await expect(page.locator('[data-pace-col="80%"]')).toHaveValue(/^(35|35[.,]0+)$/);
});

test('no page-width overflow on main views', async ({ page }) => {
  for (const tab of ['today','plan','scheduleImport','pace','log','settings']) {
    await page.locator('[data-tab="'+tab+'"]').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+2)).toBe(true);
  }
});
