const { test, expect } = require('@playwright/test');

test('functiegebruik toont alle functies en ververst het geopende account', async ({ page }) => {
  const email = 'voorbeeld@example.invalid';
  await page.route('**/account.js', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.goto('/');
  await page.evaluate(async email => {
    const client = {
      async rpc(name, args) {
        const trainer = args?.account_group === 'trainer';
        const uses = trainer ? 4 : args?.days === 1 ? 2 : 8;
        if (name === 'stride_usage_allowed') return { data: true };
        if (name === 'stride_usage_report') return { data: [{ feature: 'plan', uses, people: 1, accounts: 2 }] };
        if (name === 'stride_account_dashboard') return { data: [{ email: trainer ? 'trainer@example.invalid' : email, registered: '2026-12-01', opens: 2, features: { plan: uses } }] };
        return { data: null };
      }
    };
    await window.strideUsage.accountChanged({ id: 'test' }, client, 'today');
    document.querySelector('#usageButton').click();
  }, email);
  const dialog = page.locator('#usageDialog');
  const summary = dialog.locator('.usage-breakdown tbody tr');
  await expect(summary).toHaveCount(15);
  await expect(summary.first().locator('td')).toHaveText(['Planning', '8', '1', '1']);
  await dialog.getByRole('button', { name: 'Bekijk functies' }).click();
  const bars = dialog.locator('.usage-account-chart .usage-line');
  await expect(bars).toHaveCount(15);
  await expect(bars.first()).toHaveText('Planning8 ×');
  await expect(bars.last()).toContainText('0 ×');
  await dialog.locator('select').selectOption('1');
  await expect(bars.first()).toHaveText('Planning2 ×');
  await expect(summary.first().locator('td')).toHaveText(['Planning', '2', '1', '1']);
  await dialog.getByRole('tab', { name: 'Trainers' }).click();
  await expect(dialog.locator('select')).toHaveValue('1');
  await expect(dialog.locator('.usage-table')).toContainText('trainer@example.invalid');
  await expect(summary.first().locator('td')).toHaveText(['Planning', '4', '1', '1']);
  await expect(bars).toHaveCount(0);
  await dialog.getByRole('tab', { name: 'Atleten' }).click();
  await expect(dialog.locator('.usage-table')).toContainText(email);
  await expect(summary.first().locator('td')).toHaveText(['Planning', '2', '1', '1']);
});
