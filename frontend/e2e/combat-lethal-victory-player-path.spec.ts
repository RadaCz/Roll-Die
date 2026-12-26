/**
 * Phase 1 #3 — lethal cellar goblin scout via composer: CombatMoment chips on retained surface,
 * adventure journal, victory overlay dismiss → exploration composer returns.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  ensureCombatDeckTab,
  fetchCharacterState,
  settleCombatEconomyForMainAction,
  startCellarCombatViaComposer,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  completeWizardFighter,
  mockTelegramWebApp,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';
import { clickOverviewResume } from './lib/navigation.ts';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

test('lethal goblin scout shows chips, journal on retain, composer after victory dismiss', async ({
  page,
  request,
}, testInfo) => {
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 1950 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  const token = await apiTelegramToken(request, initData);

  await completeWizardFighter(page, 'Lethal Scout Fighter');
  await waitForAdventureComposerReady(page);
  const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
  expect(characterId).toBeTruthy();

  await startCellarCombatViaComposer(page, request, token, characterId!, 'goblin scout');
  await syncPlayScreen(page);
  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  await waitForPlayerCombatTurn(request, token, characterId!);
  let state = await fetchCharacterState(request, token, characterId!);
  state = await settleCombatEconomyForMainAction(page, request, token, characterId!);
  await ensureCombatDeckTab(page, 'weapons');
  const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
  const attackBtn = deck.locator('[data-combat-action-id^="attack"]').first();
  if (!(await attackBtn.isEnabled().catch(() => false))
    && await page.locator('[data-combat-action-id="advance"]').isEnabled().catch(() => false)) {
    await clickCombatActionIdAwaitState(page, 'advance', {
      request,
      token,
      characterId: characterId!,
      state,
      label: 'advance',
    });
    state = await fetchCharacterState(request, token, characterId!);
    await syncPlayScreen(page);
  }
  for (let swing = 0; swing < 12; swing += 1) {
    state = await fetchCharacterState(request, token, characterId!);
    if (!state.in_combat) break;
    if (state.combat_turn !== 'player') {
      await waitForPlayerCombatTurn(request, token, characterId!);
      state = await fetchCharacterState(request, token, characterId!);
    }
    state = await settleCombatEconomyForMainAction(page, request, token, characterId!);
    await ensureCombatDeckTab(page, 'weapons');
    const liveAttack = deck.locator('[data-combat-action-id^="attack"]').first();
    if (!(await liveAttack.isEnabled().catch(() => false))
      && await page.locator('[data-combat-action-id="advance"]').isEnabled().catch(() => false)) {
      await clickCombatActionIdAwaitState(page, 'advance', {
        request,
        token,
        characterId: characterId!,
        state,
        label: 'advance',
      });
      continue;
    }
    await expect(liveAttack).toBeEnabled({ timeout: 12_000 });
    const attackId = (await liveAttack.getAttribute('data-combat-action-id')) ?? 'attack';
    await clickCombatActionIdAwaitState(page, attackId, {
      request,
      token,
      characterId: characterId!,
      state,
      label: attackId,
    });
    await waitForGameScreenIdle(page);
    await syncPlayScreen(page);
  }

  const postAttack = await fetchCharacterState(request, token, characterId!);
  expect(postAttack.in_combat, 'goblin scout should be defeated in cellar combat').toBe(false);

  await expect(combat, 'retain combat surface through lethal victory for chips').toBeVisible({ timeout: 15_000 });
  const heroChips = page.getByTestId('combat-hero-outcome-chips');
  await expect(heroChips, 'CombatMoment chips must render on lethal victory').toBeVisible({ timeout: 20_000 });
  await expect(heroChips.locator('.combat-result-chip').first()).toContainText(/hit|zásah|damage|poškození|\d+\/\d+/i);

  const journal = page.getByRole('log', { name: /adventure journal|dobrodru[zž]n[yýií]?\s*den[ií]k/i });
  await expect(journal, 'adventure journal on retained victory surface').toBeVisible({ timeout: 15_000 });

  const victoryOverlay = page.locator('.victory-moment-card');
  await expect(victoryOverlay).toBeVisible({ timeout: 15_000 });
  await clickOverviewResume(page);
  await expect(victoryOverlay).toHaveCount(0);
  await expect(combat).toHaveCount(0);
  await waitForAdventureComposerReady(page);
  await expect(page.getByRole('textbox', { name: /Your action|Tvoje akce/i })).toBeVisible();
});