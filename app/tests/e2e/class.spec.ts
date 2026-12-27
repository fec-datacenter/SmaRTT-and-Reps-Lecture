import type { Page } from '@playwright/test';
import { BLOCK_WORDS } from '../../src/data/words';
import { expect, expectAccessible, test } from './support';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
async function say(page: Page, word: string) {
  await page.getByLabel('Next word:').fill(word);
  await page.getByLabel('Next word:').press('Enter');
}

test('session 1 from start to finish', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('class/');
  await tap(page, 'A');
  await expect(page.getByText('The job ends when the slowest flow ends.')).toBeVisible();
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.case);
  await expect(page.getByRole('img', { name: /60 returning couriers/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('335 µs')).toBeHidden(); // nothing before the vote
  await tap(page, /^Move/);
  await expect(page.getByText('335 µs')).toBeVisible();
  await tap(page, /We compared/);
  await expect(heading(page)).toHaveText('Same news, opposite answers');
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.roads);
  await tap(page, 'All about equally');
  await expect(page.getByText('1969 µs')).toBeVisible({ timeout: 20_000 });
  await tap(page, 'Next question');
  await tap(page, 'About half');
  await expect(page.getByText('667 µs')).toBeVisible({ timeout: 20_000 });
  await tap(page, 'Next question');
  await expect(page.getByText('973 µs')).toBeHidden();
  await tap(page, 'Less than before');
  await expect(page.getByText('921 µs')).toBeVisible({ timeout: 20_000 });
  await tap(page, 'Show the answer');
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.beReps);
  expect(await page.locator('body').innerHTML()).not.toContain('REPS'); // the name comes after their own rule
  const rule = page.getByLabel(/Write your rule/);
  for (let i = 0; i < 70 && !(await rule.isVisible()); i++) {
    const clean = page.getByRole('button', { name: /came back clean/ });
    await ((await clean.count()) ? clean.last() : page.getByRole('button', { name: /draw new/ })).click();
  }
  await rule.fill('Send the clean ones again.');
  await expectAccessible(page);
  await tap(page, "That's my rule");
  await expect(heading(page)).toHaveText('Your rule has a name: REPS');
  await tap(page, 'Watch the machine play your game');
  await expect(page.getByText(/^Machine: \d+ returns/)).toBeVisible({ timeout: 30_000 });

  await say(page, BLOCK_WORDS.silence);
  await tap(page, 'Stop sending');
  await expect(page.getByText('1557 µs')).toBeVisible();
  await tap(page, 'Stop guessing');
  await expect(page.getByText('1047 µs')).toBeVisible({ timeout: 20_000 });
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.cliffhanger);
  await tap(page, 'Start the incast');
  await tap(page, 'Switch rate control off');
  await expect(page.getByText(/14\.8 resent per packet/)).toBeVisible({ timeout: 30_000 });
  await expectAccessible(page);
  await tap(page, 'One question for the break');
  await expect(heading(page)).toHaveText('You have the best path selection there is. What now?');
});

test('session 2 from start to finish, joining late', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('class/');
  await say(page, BLOCK_WORDS.recall);
  await expect(heading(page)).toContainText('marked card');

  await say(page, BLOCK_WORDS.clocks);
  await expect(page.getByText('not found yet')).toHaveCount(3);
  await page.getByLabel('Time', { exact: true }).focus();
  await page.keyboard.press('End');
  await expect(page.getByText('not found yet')).toHaveCount(0);
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.cases);
  await page.getByLabel('No mark, delay low').selectOption('Grow');
  await page.getByLabel('No mark, delay high').selectOption('Cut');
  await page.getByLabel('Mark, delay low', { exact: true }).selectOption('Leave it alone');
  await page.getByLabel('Mark, delay high', { exact: true }).selectOption('Grow gently');
  await tap(page, 'Compare with SMaRTT');
  await expectAccessible(page);
  await tap(page, 'Why leave it alone?');
  await expectAccessible(page);
  await tap(page, 'Try the vote');
  await tap(page, '3');
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.getByText('So who shrank the window?')).toBeVisible();
  await page.getByRole('slider').press('End');
  await expect(page.getByText('72%').first()).toBeVisible();
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.nets);
  await page.getByRole('switch', { name: 'Trim cut' }).click();
  await expect(page.getByText('729 µs')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('switch', { name: 'QuickAdapt' }).click();
  await page.getByRole('switch', { name: 'Trim cut' }).click();
  await tap(page, 'Keep it');
  await expect(page.getByText('673 µs')).toBeVisible();
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.reopen);
  await expect(page.getByRole('img', { name: /14 rows mostly clean, 2 rows mostly marked or empty, 0 rows silent/ })).toBeVisible({ timeout: 30_000 });
  await expectAccessible(page);
  await tap(page, 'Slow down');
  await expect(heading(page)).toHaveText('Some roads complain');
  await page.getByRole('button', { name: 'Day 2' }).last().click();
  await expect(page.getByRole('img', { name: /14 rows mostly clean, 0 rows mostly marked or empty, 2 rows silent/ })).toBeVisible({ timeout: 30_000 });
  await tap(page, 'Stop guessing');
  await expect(page.getByText('8719 µs')).toBeVisible();
  await page.getByRole('button', { name: 'Day 3' }).last().click();
  await expect(page.getByRole('img', { name: /1[56] rows mostly marked or empty/ })).toBeVisible({ timeout: 30_000 });
  await tap(page, 'Slow down');
  await expect(page.getByText('Silent → stop guessing.')).toBeVisible();
  await expectAccessible(page);

  await say(page, BLOCK_WORDS.exit);
  await page.getByLabel(/What is happening/).fill('A broken path.');
  await tap(page, 'Compare with ours');
  await expect(page.getByRole('heading', { name: 'Our answer' })).toBeVisible();
  await expectAccessible(page);
});

test('words: wrong twice, then open anyway; right with odd spelling', async ({ page }) => {
  await page.goto('class/');
  await say(page, 'banana');
  await expect(page.getByText('That is not the word.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open anyway' })).toBeHidden();
  await say(page, 'apple');
  await tap(page, 'Open anyway');
  await expect(heading(page)).toHaveText('Your couriers are coming back with bad news');
  await say(page, `  ${BLOCK_WORDS.roads.toUpperCase()} `);
  await expect(heading(page)).toHaveText('Each flow gets one road');
});

test('the word list gives nothing away early', async ({ page }) => {
  await page.goto('class/');
  await tap(page, 'Words');
  await expect(page.getByRole('dialog')).toContainText('Entropy value');
  await expect(page.getByRole('dialog')).not.toContainText(/REPS|SMaRTT|Freezing/);
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await say(page, BLOCK_WORDS.nets);
  await tap(page, 'Words');
  await expect(page.getByRole('dialog')).toContainText('QuickAdapt');
});

test('loading again in the middle keeps the place and the answers', async ({ page }) => {
  await page.goto('class/');
  await tap(page, 'B');
  await say(page, BLOCK_WORDS.roads);
  await tap(page, 'Some crowded, some idle');
  await page.reload();
  await expect(heading(page)).toHaveText('Each flow gets one road');
  await expect(page.getByText('Seat B')).toBeVisible();
  await expect(page.getByText('1991 µs')).toBeVisible();
});

test('works when the browser blocks saving', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  await page.goto('class/');
  await tap(page, 'A');
  await say(page, BLOCK_WORDS.case);
  await tap(page, /^Slow down/);
  await expect(page.getByText('997 µs')).toBeVisible();
  await tap(page, 'Back');
  await tap(page, /^Next/);
  await expect(page.getByText('997 µs')).toBeVisible();
});

test('works with the network off once loaded', async ({ page, context }) => {
  await page.goto('class/', { waitUntil: 'networkidle' });
  await context.setOffline(true);
  await say(page, BLOCK_WORDS.reopen);
  await expect(page.getByRole('img', { name: /2 rows mostly marked/ })).toBeVisible({ timeout: 30_000 });
});

test('says so if the model stops, and offers a way on', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { value: class { onerror?: (e: { message: string }) => void; postMessage() { setTimeout(() => this.onerror?.({ message: 'broken on purpose' })); } } });
  });
  await page.goto('class/');
  await say(page, BLOCK_WORDS.roads);
  await tap(page, 'All about equally');
  await expect(page.getByRole('alert')).toContainText('The network model stopped: broken on purpose');
  await expect(page.getByText('1991 µs')).toBeVisible();
});

test('the teacher view opens every block and shows the next word', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('teach/');
  await expect(page.getByText(BLOCK_WORDS.case)).toBeVisible();
  await tap(page, 'Start session 1');
  await expect(page.getByText(/^0:0[1-9]$/)).toBeVisible();
  for (let i = 0; i < 11; i++) {
    await expectAccessible(page);
    await tap(page, /^Next:/);
  }
  await expect(heading(page)).toHaveText('One last case, on your own');
  await tap(page, 'All words and hard questions');
  await expect(page.getByRole('dialog')).toContainText(BLOCK_WORDS.exit);
});

test("students' pages never link to the teacher view", async ({ page }) => {
  await page.goto('class/');
  expect(await page.locator('a').count()).toBe(0);
  expect(await page.content()).not.toMatch(/teach\//);
});
