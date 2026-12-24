/**
 * Standalone Playwright config for live Railway smoke — not part of the local E2E matrix.
 *
 * Run:
 *   RAILWAY_PUBLIC_BASE_URL=https://your-app.up.railway.app \\
 *     npx playwright test -c e2e/railway-live-smoke.config.ts
 *
 * Does not start local API/Vite and does not call mockTelegramWebApp.
 */

import { defineConfig } from '@playwright/test';

const baseURL = (
  process.env.RAILWAY_PUBLIC_BASE_URL
  || process.env.RAILWAY_PUBLIC_URL
  || process.env.INVITE_BASE_URL
  || ''
).replace(/\/$/, '');

export default defineConfig({
  testDir: '.',
  testMatch: ['**/railway-live-smoke.spec.ts'],
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  retries: 0,
  reporter: [['line']],
  use: {
    baseURL: baseURL || 'http://127.0.0.1:1',
    trace: 'off',
  },
});