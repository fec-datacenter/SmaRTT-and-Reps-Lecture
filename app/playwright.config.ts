import { defineConfig, devices } from '@playwright/test';

// The published site lives under the repository's name, so the tests use the same kind of address.
export const BASE = 'http://localhost:4173/SmaRTT-and-Reps-Lecture/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: BASE, trace: 'off', viewport: { width: 1280, height: 650 } },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 650 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 650 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 650 } } },
  ],
  webServer: { command: 'npx vite preview --base /SmaRTT-and-Reps-Lecture/ --port 4173 --strictPort', url: `${BASE}check/`, reuseExistingServer: !process.env.CI },
});
