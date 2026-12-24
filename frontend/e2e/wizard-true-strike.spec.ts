/**
 * Elf wizard swaps Fire Bolt for True Strike in creation, then casts it in a cellar fight.
 * The combat beat names concentration and next-turn attack advantage. Reload keeps combat state.
 * Auth/state reads only. Playwright ≠ Telegram WebView.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  combatActionIdEnabled,
  fetchCharacterState,
  settleCombatEconomyForMainAction,
  syncPlayScreen,
} from './chapter-one-e2e-helpers.ts';
import {
  dismissTurnMomentIfPresent,
  submitAdventureAction,
  tryClickOverviewResume,
} from './chapter-one-complete-ui-helpers.ts';
import {
  CELLAR_HEADING,
  ENTER_ADVENTURE_BTN,
  MEET_ADVENTURER_HEADING,
  STEP_BY_STEP_WIZARD_BTN,
  WIZARD_CONTINUE_BTN,
  apiTelegramToken,
  mockTelegramWebApp,
  openCharacterCreation,
  playStreamResponse,
  signedTelegramInitData,
  waitForAdventureComposerIdle,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';

const WIZARD_NAME = 'Voss True';

async function clickStream(page: Page, target: ReturnType<Page['locator']>) {
  const stream = playStreamResponse(page);
  await target.click();
  await stream;
}

test('Wizard True Strike names next-turn advantage and reload keeps concentration', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.wizardTrueStrike);
  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await openCharacterCreation(page);
  await page.getByRole('button', { name: STEP_BY_STEP_WIZARD_BTN }).click();
  await page.getByRole('button', { name: /^Elf\b/i }).click();
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByRole('button', { name: /^Wizard\b/i }).click();
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByRole('button', { name: /^Sage\b/i }).click();
  for (let index = 0; index < 4; index += 1) {
    await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  }

  const spellStep = page.getByRole('heading', { name: /Cantrips and level-1|Kouzla a magie/i });
  await expect(spellStep).toBeVisible({ timeout: 20_000 });
  const fireBolt = page.getByRole('button', { name: /^Fire Bolt\b|^Ohnivá střela\b/i });
  const trueStrike = page.getByRole('button', { name: /^True Strike\b/i });
  await expect(fireBolt).toHaveClass(/selected/);
  await fireBolt.click();
  await trueStrike.click();
  await expect(fireBolt).not.toHaveClass(/selected/);
  await expect(trueStrike).toHaveClass(/selected/);

  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByLabel(/character name|jméno postavy/i).fill(WIZARD_NAME);
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await expect(page.getByRole('heading', { name: MEET_ADVENTURER_HEADING })).toBeVisible();
  await page.getByRole('button', { name: ENTER_ADVENTURE_BTN }).click();
  await expect(page.getByRole('heading', { name: CELLAR_HEADING })).toBeVisible({ timeout: 20_000 });
  await waitForAdventureComposerReady(page);

  const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
  expect(characterId).toBeTruthy();
  const token = await apiTelegramToken(request, initData);
  let state = await fetchCharacterState(request, token, characterId!);
  expect(state.character_class).toBe('wizard');
  expect(state.name).toBe(WIZARD_NAME);
  expect(state.known_spells ?? []).toContain('True Strike');
  expect(state.known_spells ?? []).not.toContain('Fire Bolt');

  for (let attempt = 0; attempt < 30 && !state.in_combat; attempt += 1) {
    await submitAdventureAction(page, 'look around');
    state = await fetchCharacterState(request, token, characterId!);
    if (state.in_combat) break;
    await waitForAdventureComposerIdle(page);
  }
  expect(state.in_combat, 'Expected a cellar encounter so True Strike can be cast').toBeTruthy();
  await syncPlayScreen(page);
  await dismissTurnMomentIfPresent(page);

  const ready = await settleCombatEconomyForMainAction(page, request, token, characterId!);
  expect(ready.combat_turn).toBe('player');
  expect(ready.combat_flags?.action_used).toBeFalsy();
  for (let step = 0; step < 6 && !(await combatActionIdEnabled(page, 'spell-True Strike')); step += 1) {
    if (!(await combatActionIdEnabled(page, 'advance'))) break;
    await clickCombatActionIdAwaitState(page, 'advance');
    await syncPlayScreen(page);
  }
  expect(await combatActionIdEnabled(page, 'spell-True Strike')).toBe(true);
  expect(await combatActionIdEnabled(page, 'spell-Fire Bolt')).toBe(false);
  await clickCombatActionIdAwaitState(page, 'spell-True Strike', {
    request,
    token,
    characterId: characterId!,
    state: ready,
    label: 'cast_true_strike',
  });
  await syncPlayScreen(page);
  await expect(page.getByRole('region', { name: /Latest combat beat|Poslední bojový moment/i })).toContainText(
    /True Strike: advantage on your first attack against the target next turn|True Strike: výhoda k prvnímu útoku proti cíli příští kolo/i,
    { timeout: 15_000 },
  );

  const cast = await fetchCharacterState(request, token, characterId!);
  expect(cast.concentration_spell).toBe('True Strike');
  expect(cast.in_combat).toBe(true);

  await page.reload();
  await tryClickOverviewResume(page);
  await syncPlayScreen(page);
  const kept = await fetchCharacterState(request, await apiTelegramToken(request, initData), characterId!);
  expect(kept.name).toBe(WIZARD_NAME);
  expect(kept.in_combat).toBe(true);
  expect(kept.concentration_spell).toBe('True Strike');
  expect(kept.known_spells ?? []).toContain('True Strike');
});