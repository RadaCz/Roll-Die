import { expect, test } from '@playwright/test';
import {
  assertBottomNavVisible,
  assertComposerAboveBottomNav,
  assertNoHorizontalOverflow,
} from './mobile-helpers.ts';
import {
  completeWizardFighter,
  HOME_HEADING,
  HOME_NAV,
  mockTelegramWebApp,
  signedTelegramInitData,
} from './telegram.ts';
import { CAMPAIGN_PLAY_TAB } from './nav-tab-patterns.ts';

const MOBILE_VIEWPORTS = [
  { width: 320, height: 568, label: '320x568' },
  { width: 360, height: 800, label: '360x800' },
  { width: 375, height: 812, label: '375x812' },
  { width: 390, height: 844, label: '390x844' },
  { width: 430, height: 932, label: '430x932' },
] as const;

test.describe.configure({ mode: 'serial' });

MOBILE_VIEWPORTS.forEach((viewport, index) => {
  test(`layout smoke at ${viewport.label}`, async ({ page }, testInfo) => {
    const telegramId = 750_000_000 + testInfo.workerIndex * 100 + index;
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
    await page.goto('/');
    await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
    await completeWizardFighter(page, `Viewport ${viewport.label}`);

    await assertNoHorizontalOverflow(page);
    await assertBottomNavVisible(page);

    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await nav.getByRole('button', { name: HOME_NAV }).click();
    await assertNoHorizontalOverflow(page);
    await nav.getByRole('button', { name: /^Character$/i }).click();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId('bottom-nav-tools').click();
    await expect(page.getByRole('heading', { name: /^More$/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await nav.getByRole('button', { name: CAMPAIGN_PLAY_TAB }).click();
    await assertNoHorizontalOverflow(page);
    await assertComposerAboveBottomNav(page);
  });
});
