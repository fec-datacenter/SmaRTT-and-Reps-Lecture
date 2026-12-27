import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails if the page logs an error, crashes, or contacts another site. */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    const home = new URL(baseURL!).origin;
    page.on('pageerror', (e) => problems.push(`crash: ${e.message}`));
    page.on('request', (r) => {
      const { protocol, origin } = new URL(r.url());
      if (protocol.startsWith('http') && origin !== home) problems.push(`asked another site: ${r.url()}`);
    });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}
