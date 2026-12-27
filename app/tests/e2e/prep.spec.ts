import type { Page } from '@playwright/test';
import { expect, expectAccessible, test } from './support';

const answer = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test('prep from start to finish', async ({ page }) => {
  test.setTimeout(120_000);
  const scripts: Promise<string>[] = [];
  page.on('response', (r) => { if (r.url().endsWith('.js')) scripts.push(r.text()); });
  await page.goto('prep/');

  const check = async (step: number) => {
    await expect(page.getByText(`Step ${step} of 6`)).toBeVisible();
    const words = (await page.locator('main').innerText()).split(/\s+/).filter((w) => /[a-z]{2}/i.test(w)).length;
    expect(words, `words on step ${step}`).toBeLessThanOrEqual(150);
    await expectAccessible(page);
  };
  const next = () => page.getByRole('button', { name: /^Next:/ }).click();

  await check(1);
  await page.getByLabel('Flow 3 takes').press('End');
  await next();

  await check(2);
  for (let i = 0; i < 30 && !(await page.getByText('Bad luck').isVisible()); i++) await page.getByRole('button', { name: 'Roll the hash again' }).click();
  await check(2);
  await next();

  await check(3);
  for (let c = 2; c <= 12 && !(await page.getByRole('button', { name: /^Spray/ }).isVisible()); c++) await page.getByRole('button', { name: `Card ${c}`, exact: true }).click();
  await page.getByRole('button', { name: /^Spray/ }).click();
  await expect(page.getByText('out of order')).toBeVisible();
  await check(3);
  await next();

  await check(4);
  await page.getByRole('button', { name: '4 senders' }).click();
  const step = page.getByRole('button', { name: 'One step' });
  for (let i = 0; i < 8; i++) await step.click();
  await page.getByRole('button', { name: 'Cut the link' }).click();
  for (let i = 0; i < 8; i++) await step.click();
  await expect(page.getByText('You have seen all four.')).toBeVisible();
  await check(4);
  await next();

  await check(5);
  const slider = page.getByRole('slider');
  for (let i = 0; i < 6; i++) await slider.press('ArrowRight');
  await check(5);
  await next();

  await check(6);
  await answer(page, 'After 2000 µs');
  await answer(page, 'Yes, to the idle road');
  await page.getByRole('button', { name: 'Look again: One road' }).click();
  await expect(page.getByText('Step 2 of 6')).toBeVisible();
  await page.getByRole('button', { name: '6. Check yourself' }).click();
  await answer(page, 'It may be a different road');
  await answer(page, 'A queue was full');
  await answer(page, 'Nothing');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('4 of 5 right. You are ready for class');
  await expectAccessible(page);

  // Nothing may give the class away: not on screen, and not in the code either.
  expect(scripts.length).toBeGreaterThan(0);
  const code = (await Promise.all(scripts)).join('') + (await page.content());
  expect(code.replaceAll('SmaRTT-and-Reps-Lecture', '')).not.toMatch(/\bREPS\b|SMaRTT|NSCC|\/class\/|\/teach\//);
  expect(await page.locator('a').count()).toBe(0);
});

test('prep keeps its place', async ({ page }) => {
  await page.goto('prep/');
  await page.getByLabel('Flow 3 takes').press('End');
  await page.getByRole('button', { name: /^Next:/ }).click();
  await page.reload();
  await expect(page.getByText('Step 2 of 6')).toBeVisible();
  await expect(page.getByRole('button', { name: '1. The slowest flow wins, done' })).toBeVisible();
});

test('prep works when the browser blocks saving', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  await page.goto('prep/');
  await page.getByLabel('Flow 3 takes').press('End');
  await page.getByRole('button', { name: /^Next:/ }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Next:/ })).toBeVisible();
});
