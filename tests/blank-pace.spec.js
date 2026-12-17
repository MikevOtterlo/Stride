const {test, expect} = require('@playwright/test');

test('een blanco tempotabel bevat alleen de opzet en bewaart de eigen tijden', async ({page}) => {
  await page.goto('/');
  await page.locator('[data-tab="pace"]:visible').first().click();
  const blank = page.getByRole('button',{name:'Start met een blanco tabel'});
  await blank.click();
  await expect(blank).toHaveCount(0);
  const fields = page.locator('[data-pace-row]');
  await expect(fields).toHaveCount(150);
  expect(await fields.evaluateAll(inputs=>inputs.every(input=>input.value===''))).toBe(true);
  const base = page.locator('[data-pace-row="0"][data-pace-col="100%"]');
  await base.fill('9');
  await base.press('Tab');
  const target = page.locator('[data-pace-row="0"][data-pace-col="75%"]');
  expect(parseFloat((await target.inputValue()).replace(',','.'))).toBe(12);
  await page.reload();
  await page.locator('[data-tab="pace"]:visible').first().click();
  await expect(blank).toHaveCount(0);
  expect(parseFloat(await base.inputValue())).toBe(9);
});
