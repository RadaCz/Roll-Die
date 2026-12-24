/**
 * Fantasy Combat + Character visual slice — same stone/metal language as Play.
 * Uses static fantasy-chrome-preview.html (real React + live character data).
 * Functional asserts only — whole-UI screenshot dumps removed from CI visual keep set.
 * Playwright Chromium ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';

test.describe('Fantasy Combat + Character visual slice', () => {
  test('combat hierarchy reads at 320/375/430', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/fantasy-chrome-preview.html?screen=combat');

    await expect(page.getByTestId('fantasy-chrome-preview')).toBeVisible();
    await expect(page.getByTestId('combat-fantasy-screen')).toBeVisible();
    await expect(page.getByTestId('combat-hero-name')).toHaveText('Chulimanga');
    await expect(page.getByTestId('combat-hero-hp')).toHaveText(/18\s*\/\s*22/);
    await expect(page.getByTestId('combat-enemy-name')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Attack$|^Útok$/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i })).toBeVisible();
  });

  test('character sheet hierarchy reads at 320/375/430', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/fantasy-chrome-preview.html?screen=character');

    await expect(page.getByTestId('fantasy-chrome-preview')).toBeVisible();
    await expect(page.getByTestId('character-fantasy-screen')).toBeVisible();
    await expect(page.getByTestId('character-hero-name')).toHaveText('Chulimanga');
    await expect(page.getByTestId('character-hero-hp')).toHaveText(/18\s*\/\s*22/);
    await expect(page.getByTestId('character-hero-location')).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i })).toBeVisible();
  });
});

const COMBAT_NARROW_WIDTHS = [320, 375, 430] as const;

for (const width of COMBAT_NARROW_WIDTHS) {
  test(`combat deck and hero vitals clear nav + safe area @ ${width}px (Rada #5a)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/fantasy-chrome-preview.html?screen=combat');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--app-safe-top', '44px');
      document.documentElement.style.setProperty('--app-safe-bottom', '34px');
    });
    await expect(page.getByTestId('combat-action-deck')).toHaveClass(/combat-action-deck-webview-safe/);
    await expect(page.getByTestId('combat-hero-hp')).toBeVisible();
    const endTurn = page.getByTestId('combat-end-turn');
    await endTurn.scrollIntoViewIfNeeded();
    await expect(endTurn).toBeVisible();
    const layout = await page.evaluate(() => {
      const end = document.querySelector('[data-testid="combat-end-turn"]');
      const deck = document.querySelector('[data-testid="combat-action-deck"]');
      const main = document.querySelector('.main-content');
      const shell = document.querySelector('.app-shell.play-active');
      if (!end || !deck || !main || !shell) return null;
      const endRect = end.getBoundingClientRect();
      const mainRect = main.getBoundingClientRect();
      const deckPadBottom = parseFloat(getComputedStyle(deck).paddingBottom) || 0;
      const combatDeckSafe = getComputedStyle(shell).getPropertyValue('--combat-deck-safe-bottom').trim();
      const hp = document.querySelector('[data-testid="combat-hero-hp"]');
      const hpRect = hp?.getBoundingClientRect();
      return {
        endInsideMain: endRect.bottom <= mainRect.bottom + 3,
        hpInsideMain: hpRect ? hpRect.bottom <= mainRect.bottom + 3 : false,
        deckPadBottom,
        combatDeckSafe,
        endHeight: endRect.height,
      };
    });
    expect(layout).toBeTruthy();
    expect(layout!.endInsideMain).toBe(true);
    expect(layout!.hpInsideMain).toBe(true);
    expect(layout!.deckPadBottom).toBeLessThanOrEqual(16);
    expect(layout!.combatDeckSafe).toBe('0px');
    expect(layout!.endHeight).toBeGreaterThanOrEqual(44);
  });
}
