/**
 * Fantasy Combat + Character visual slice — same stone/metal language as Play.
 * Uses static fantasy-chrome-preview.html (real React + live character data).
 * Functional asserts only — whole-UI screenshot dumps removed from CI visual keep set.
 * Playwright Chromium ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';

test.describe('narrow combat and character layout', () => {
  for (const width of [320, 375, 430] as const) {
  test(`combat hierarchy reads at ${width}px preview`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/fantasy-chrome-preview.html?screen=combat');

    await expect(page.getByTestId('fantasy-chrome-preview')).toBeVisible();
    await expect(page.getByTestId('combat-fantasy-screen')).toBeVisible();
    await expect(page.getByTestId('combat-hero-name')).toHaveText('Chulimanga');
    await expect(page.getByTestId('combat-hero-hp')).toHaveText(/18\s*\/\s*22/);
    await expect(page.getByTestId('combat-enemy-name')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Attack$|^Útok$/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i })).toBeVisible();
  });
  }

  for (const width of [320, 375, 430] as const) {
  test(`character sheet hierarchy reads at ${width}px preview`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/fantasy-chrome-preview.html?screen=character');

    await expect(page.getByTestId('fantasy-chrome-preview')).toBeVisible();
    await expect(page.getByTestId('character-fantasy-screen')).toBeVisible();
    await expect(page.getByTestId('character-hero-name')).toHaveText('Chulimanga');
    await expect(page.getByTestId('character-hero-hp')).toHaveText(/18\s*\/\s*22/);
    await expect(page.getByTestId('character-hero-location')).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i })).toBeVisible();
  });
  }
});

/** Layout SOT short phones — see docs/frontend-layout-stacking.md (320×568 baseline). */
const COMBAT_NAV_CLEARANCE_EPS = 3;

const COMBAT_NAV_CLEARANCE_CASES = [
  { width: 320, height: 568 },
  { width: 320, height: 640 },
  { width: 375, height: 568 },
  { width: 375, height: 640 },
  { width: 430, height: 568 },
  { width: 430, height: 640 },
] as const;

for (const { width, height } of COMBAT_NAV_CLEARANCE_CASES) {
  test(`combat deck and End turn sit above bottom nav @ ${width}×${height} (Rada #5a)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/fantasy-chrome-preview.html?screen=combat');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--app-safe-top', '44px');
      document.documentElement.style.setProperty('--app-safe-bottom', '34px');
    });
    await expect(page.getByTestId('combat-hero-hp')).toBeVisible();
    const endTurn = page.getByTestId('combat-end-turn');
    const deck = page.getByTestId('combat-action-deck');
    await endTurn.scrollIntoViewIfNeeded();
    await deck.scrollIntoViewIfNeeded();
    await expect(endTurn).toBeVisible();
    await expect(deck).toBeVisible();

    const layout = await page.evaluate((eps) => {
      const end = document.querySelector('[data-testid="combat-end-turn"]');
      const deck = document.querySelector('[data-testid="combat-action-deck"]');
      const nav = document.querySelector('.bottom-nav');
      const shell = document.querySelector('.app-shell.play-active');
      if (!end || !deck || !nav || !shell) return null;
      const endRect = end.getBoundingClientRect();
      const deckRect = deck.getBoundingClientRect();
      const navTop = nav.getBoundingClientRect().top;
      const deckPadBottom = parseFloat(getComputedStyle(deck).paddingBottom) || 0;
      const deckContentBottom = deckRect.bottom - deckPadBottom;
      const combatDeckSafe = getComputedStyle(shell).getPropertyValue('--combat-deck-safe-bottom').trim();
      const shortViewport = window.matchMedia('(max-height: 700px)').matches;
      return {
        endAboveNav: endRect.bottom <= navTop - eps,
        deckAboveNav: deckContentBottom <= navTop - eps,
        deckPadBottom,
        combatDeckSafe,
        endHeight: endRect.height,
        shortViewport,
      };
    }, COMBAT_NAV_CLEARANCE_EPS);

    expect(layout).toBeTruthy();
    expect(layout!.endAboveNav).toBe(true);
    expect(layout!.deckAboveNav).toBe(true);
    expect(layout!.deckPadBottom).toBeLessThanOrEqual(16);
    expect(layout!.combatDeckSafe).toBe('0px');
    if (layout!.shortViewport) {
      expect(layout!.endHeight).toBeGreaterThanOrEqual(44);
    }
  });
}

const HUB_NAV_CLEARANCE_EPS = 3;

const HUB_NAV_CLEARANCE_CASES = [
  { width: 320, height: 568 },
  { width: 320, height: 640 },
  { width: 375, height: 568 },
  { width: 430, height: 568 },
] as const;

for (const { width, height } of HUB_NAV_CLEARANCE_CASES) {
  test(`overview continue CTA clears bottom nav @ ${width}×${height} (Rada #5b)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/fantasy-chrome-preview.html?screen=home');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--app-safe-top', '44px');
      document.documentElement.style.setProperty('--app-safe-bottom', '34px');
      document.documentElement.style.setProperty('--tg-safe-bottom', '34px');
    });
    await expect(page.getByTestId('overview-fantasy-screen')).toBeVisible();
    const continueBtn = page.locator('.home-fantasy-screen .continue-button');
    await continueBtn.scrollIntoViewIfNeeded();
    await expect(continueBtn).toBeVisible();
    const vitals = page.getByTestId('overview-hero-vitals');
    await vitals.scrollIntoViewIfNeeded();
    await expect(vitals).toBeVisible();

    const layout = await page.evaluate((eps) => {
      const btn = document.querySelector('.home-fantasy-screen .continue-button');
      const vitalsEl = document.querySelector('[data-testid="overview-hero-vitals"]');
      const nav = document.querySelector('.bottom-nav');
      const main = document.querySelector('.main-content');
      if (!btn || !nav || !main || !vitalsEl) return null;
      const btnRect = btn.getBoundingClientRect();
      const navTop = nav.getBoundingClientRect().top;
      const scrollPad = getComputedStyle(main).scrollPaddingBottom;
      const vitalsBeforeContinue = Boolean(
        vitalsEl.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      return {
        ctaAboveNav: btnRect.bottom <= navTop - eps,
        vitalsBeforeContinue,
        ctaMinTap: btnRect.height >= 44,
        scrollPad,
      };
    }, HUB_NAV_CLEARANCE_EPS);

    expect(layout).toBeTruthy();
    expect(layout!.vitalsBeforeContinue).toBe(true);
    expect(layout!.ctaAboveNav).toBe(true);
    expect(layout!.ctaMinTap).toBe(true);
    expect(parseFloat(layout!.scrollPad)).toBeGreaterThan(52);
  });
}