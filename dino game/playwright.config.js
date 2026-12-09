import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 1440, height: 900 }
  },
  webServer: {
    command: 'npx vite preview --port 4179 --host 127.0.0.1',
    port: 4179,
    reuseExistingServer: false,
    timeout: 15000
  }
});
