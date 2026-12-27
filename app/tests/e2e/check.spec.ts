import { expect, expectAccessible, test } from './support';

test('the laptop check gives the same answer as everyone', async ({ page }) => {
  await page.goto('check/');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Start the check' }).press('Enter');
  await expect(page.getByTestId('same')).toHaveText('yes', { timeout: 45_000 });
  await expectAccessible(page);

  await page.getByRole('button', { name: 'One road per flow' }).click();
  await expect(page.getByText('Slowest flow: 1969 µs')).toBeVisible();
  await page.getByLabel('Time').press('End');
  await expect(page.getByText('1969 µs', { exact: true })).toBeVisible();
});

test('the laptop check works with the network off once loaded', async ({ page, context }) => {
  await page.goto('check/', { waitUntil: 'networkidle' });
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Start the check' }).click();
  await expect(page.getByTestId('same')).toHaveText('yes', { timeout: 45_000 });
});

test('the model is part of the page, so a network that drops early cannot take it away', async ({ page }) => {
  await page.route(/worker/, (route) => route.abort());
  await page.goto('check/');
  await page.getByRole('button', { name: 'Start the check' }).click();
  await expect(page.getByTestId('same')).toHaveText('yes', { timeout: 45_000 });
});

test('the front page gives nothing away', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading')).toHaveText('Datacenter networks');
  expect(await page.locator('a').count()).toBe(0);
});
