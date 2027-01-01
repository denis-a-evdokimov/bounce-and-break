import { defineConfig } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 90_000,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${port}`, browserName: 'chromium' },
  webServer: {
    command: 'node e2e/serve.js',
    env: { PORT: String(port) },
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
