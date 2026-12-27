import type { Page } from '@playwright/test';
import { expect, expectAccessible, test } from './support';

const open = async (page: Page, word: string) => {
  await page.locator('#word').fill(word);
  await page.keyboard.press('Enter');
};

test('the finale shows in 3D where the laptop can, and always leaves a picture', async ({ page }) => {
  await page.goto('class/');
  await open(page, 'forest');
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  const toggle = page.getByRole('button', { name: '3D', exact: true });
  if (await toggle.count()) {
    await toggle.click();
    await page.getByRole('button', { name: 'Turn left' }).click();
    await expect(page.getByRole('img', { name: /Shown in 3D/ })).toBeVisible();
    // Losing the graphics card must bring back the 2D picture.
    await page.locator('.three canvas').evaluate((c: HTMLCanvasElement) => c.dispatchEvent(new Event('webglcontextlost')));
  }
  await expect(page.locator('.three')).toHaveCount(0);
  await expect(page.locator('canvas.network')).toBeVisible();
});

for (const look of ['desk', 'signs'])
  test(`the ${look} look is readable`, async ({ page }) => {
    await page.goto(`class/?look=${look}`);
    await expectAccessible(page);
    for (const word of ['river', 'candle', 'silver', 'garden', 'rocket', 'pepper', 'castle', 'orange', 'winter', 'forest', 'button']) {
      await open(page, word);
      await expectAccessible(page);
    }
    await page.goto(`prep/?look=${look}`);
    await expectAccessible(page);
  });
