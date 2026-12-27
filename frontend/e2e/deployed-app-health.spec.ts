/**
 * Live Railway smoke (Playwright) — parallel tier to mockTelegramWebApp matrix.
 *
 * Playwright ≠ Telegram WebView. This spec hits the real deployed HTTPS origin:
 * public /health, /ready, and the static Mini App shell. It deliberately does NOT
 * inject window.Telegram.WebApp; bare browser should show the Telegram sign-in gate.
 *
 * Prefer `node ../../tools/smoke_railway_live.mjs` in CI (no local servers required).
 */

import { test, expect } from '@playwright/test';

const baseURL = (
  process.env.RAILWAY_PUBLIC_BASE_URL
  || process.env.RAILWAY_PUBLIC_URL
  || process.env.INVITE_BASE_URL
  || ''
).replace(/\/$/, '');

test.describe('deployed app health', () => {
  test.skip(!baseURL, 'Set RAILWAY_PUBLIC_BASE_URL (or RAILWAY_PUBLIC_URL) for live Railway smoke');

  test('public health and readiness', async ({ request }) => {
    let health = await request.get(`${baseURL}/health`);
    if (!health.ok()) {
      health = await request.get(`${baseURL}/api/health`);
    }
    await expect(health).toBeOK();
    const healthBody = await health.json() as { status?: string };
    expect(healthBody.status).toBe('healthy');

    const ready = await request.get(`${baseURL}/ready`);
    await expect(ready).toBeOK();
    const readyBody = await ready.json() as { status?: string };
    expect(readyBody.status).toBe('ready');
  });

  test('deployed Mini App shell without Telegram mock shows sign-in gate', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 30_000 });
    const gate = page.getByRole('alert').filter({
      hasText: /open this app from telegram|otevři tuto aplikaci v telegramu/i,
    });
    await expect(gate).toBeVisible({ timeout: 15_000 });
  });
});