import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
export default defineConfig({
  testDir: './web-tests',
  outputDir: './dist/test-results',
  use: { baseURL, viewport: { width: 900, height: 650 } },
  webServer: {
    command: `serve -s dist/web -l tcp://127.0.0.1:4173`,
    url: baseURL,
  },
});
