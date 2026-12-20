/**
 * Mobile Play IA — post-9e7d8f86 gaps (320–430px).
 * Playwright Chromium ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  ACTION_TEXTBOX,
  SEND_ACTION_BTN,
  completeWizardFighter,
  ensureTelegramHome,
  mockTelegramWebApp,
  signedTelegramInitData,
  waitForAdventureComposerIdle,
} from './telegram.ts';

const WIDTHS = [320, 390] as const;

test.describe.configure({ mode: 'parallel' });

for (const width of WIDTHS) {
  test(`play peek exposes share on latest beat @ ${width}px`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const telegramId = 890_000_000 + width + testInfo.workerIndex;
    await page.setViewportSize({ width, height: 844 });
    await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
    await page.goto('/');
    await ensureTelegramHome(page);
    await completeWizardFighter(page, `Mobile IA ${width}`);

    const input = page.getByRole('textbox', { name: ACTION_TEXTBOX });
    for (const action of ['listen for movement', 'inspect the stonework']) {
      await expect(input).toBeEnabled({ timeout: 90_000 });
      await input.fill(action);
      await page.getByRole('button', { name: SEND_ACTION_BTN }).click();
      await waitForAdventureComposerIdle(page);
    }

    const earlier = page.getByTestId('play-earlier-beats-fold');
    await expect(earlier).toBeVisible({ timeout: 30_000 });
    const share = page.getByTestId('play-latest-beat-share').getByRole('button', { name: /Share this beat|Sdílet tento zápis/i });
    await expect(share).toBeVisible();
    const box = await share.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });

  test(`character sheet folds combat jargon @ ${width}px`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const telegramId = 891_000_000 + width + testInfo.workerIndex;
    await page.setViewportSize({ width, height: 844 });
    await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
    await page.goto('/');
    await ensureTelegramHome(page);
    await completeWizardFighter(page, `Mobile Char ${width}`);

    const nav = page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i });
    await nav.getByRole('button', { name: /^More$|^Více$/i }).click();
    await page.getByRole('button', { name: /Character|Postava/i }).click();
    await expect(page.getByTestId('character-fantasy-screen')).toBeVisible();

    const fold = page.getByTestId('char-combat-basics-fold');
    await expect(fold).toBeVisible();
    await expect(fold.locator('summary')).toContainText(/Combat basics|Základy boje/i);
    await expect(page.getByText('Experience (XP)')).toHaveCount(0);
    await expect(page.getByText(/^XP$|^ZK$/)).toBeVisible();
  });

  test(`play top bar honors telegram safe inset @ ${width}px`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const telegramId = 892_000_000 + width + testInfo.workerIndex;
    await page.setViewportSize({ width, height: 844 });
    await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
    await page.goto('/');
    await ensureTelegramHome(page);
    await completeWizardFighter(page, `Mobile Safe ${width}`);

    await page.evaluate(() => {
      document.documentElement.style.setProperty('--app-safe-top', '28px');
    });
    const padTop = await page.locator('.play-adventure-top-bar').evaluate(
      el => parseFloat(getComputedStyle(el).paddingTop),
    );
    const safeTop = await page.evaluate(() => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--app-safe-top').trim();
      return raw.endsWith('px') ? parseFloat(raw) : 0;
    });
    // Matches play.css: calc(3px + var(--app-safe-top)) on ≤430px adventure top bar.
    expect(padTop).toBeGreaterThanOrEqual(safeTop + 3);
  });
}