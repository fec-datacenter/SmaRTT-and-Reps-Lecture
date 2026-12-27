import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative addresses, so the built site works under any path and from a local copy.
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
  build: {
    rolldownOptions: { input: { root: 'index.html', check: 'check/index.html', prep: 'prep/index.html', class: 'class/index.html', teach: 'teach/index.html' } },
  },
  test: { include: ['tests/{unit,agreement}/**/*.test.ts'], testTimeout: 60_000 },
});
