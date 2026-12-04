import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './e2e', timeout: 45000, use: { baseURL: 'http://127.0.0.1:5173', viewport: { width: 1440, height: 1100 }, screenshot: 'only-on-failure' }, workers: 1, webServer: { command: 'npm run dev', url: 'http://127.0.0.1:5173', reuseExistingServer: !process.env.CI, timeout: 90000 } });
