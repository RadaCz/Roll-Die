/**
 * Phase 1 #3 — lethal cellar goblin scout (7 HP) via composer wizard Poison Spray save-fail:
 * `combat-hero-outcome-chips` shows save-fail / damage facts and foe 0/7 before victory dismiss.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  combatActionIdEnabled,
  ensureCombatDeckTab,
  fetchCharacterEvents,
  fetchCharacterState,
  flattenResolutionBeats,
  resolvePendingReactionForE2E,
  settleCombatEconomyForMainAction,
  startCellarCombatViaComposer,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import { clickOverviewResume } from './chapter-one-complete-ui-helpers.ts';
import { pinNextE2eMonsterSaveFail } from './echo-ward-ui-helpers.ts';
import {
  CELLAR_HEADING,
  ENTER_ADVENTURE_BTN,
  MEET_ADVENTURER_HEADING,
  STEP_BY_STEP_WIZARD_BTN,
  WIZARD_CONTINUE_BTN,
  apiTelegramToken,
  mockTelegramWebApp,
  openCharacterCreation,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';

const WIZARD_NAME = 'Lethal Spray Sage';

async function completeWizardWithPoisonSpray(page: import('@playwright/test').Page): Promise<void> {
  await openCharacterCreation(page);
  await page.getByRole('button', { name: STEP_BY_STEP_WIZARD_BTN }).click();
  await page.getByRole('button', { name: /^Human\b|^Člověk\b/i }).click();
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByRole('button', { name: /^Wizard\b|^Čaroděj\b/i }).click();
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByRole('button', { name: /^Sage\b|^Mudrc\b/i }).click();
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await expect(page.getByRole('heading', { name: /Assign the standard array|Rozděl standardní pole hodnot/i })).toBeVisible();

  const assignAbility = async (ability: RegExp, score: number) => {
    const card = page.locator('.selection-grid .selection-card').filter({ hasText: ability });
    await expect(card).toHaveCount(1);
    await card.getByRole('button', { name: String(score), exact: true }).click();
  };
  await assignAbility(/^(Intelligence|Inteligence)/i, 15);
  await assignAbility(/^(Constitution|Odolnost)/i, 14);
  await assignAbility(/^(Dexterity|Obratnost)/i, 13);
  await assignAbility(/^(Wisdom|Moudrost)/i, 12);
  await assignAbility(/^(Strength|Síla)/i, 10);
  await assignAbility(/^Charisma/i, 8);
  for (let index = 0; index < 3; index += 1) {
    await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  }

  const spellStep = page.getByRole('heading', { name: /Cantrips and level-1|Kouzla a magie/i });
  await expect(spellStep).toBeVisible({ timeout: 20_000 });
  const poisonSpray = page.getByRole('button', { name: /^Poison Spray\b|^Jedovatý sprej\b/i });
  const fireBolt = page.getByRole('button', { name: /^Fire Bolt\b|^Ohnivá střela\b/i });
  const poisonCls = (await poisonSpray.getAttribute('class')) ?? '';
  if (!poisonCls.includes('selected')) {
    const fireCls = (await fireBolt.getAttribute('class')) ?? '';
    if (fireCls.includes('selected')) {
      await fireBolt.click();
    }
    await poisonSpray.click();
  }
  await expect(poisonSpray).toHaveClass(/selected/);

  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await page.getByLabel(/character name|jméno postavy/i).fill(WIZARD_NAME);
  await page.getByRole('button', { name: WIZARD_CONTINUE_BTN }).click();
  await expect(page.getByRole('heading', { name: MEET_ADVENTURER_HEADING })).toBeVisible();
  await page.getByRole('button', { name: ENTER_ADVENTURE_BTN }).click();
  await expect(page.getByRole('heading', { name: CELLAR_HEADING })).toBeVisible({ timeout: 20_000 });
}

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

test('lethal goblin scout Poison Spray save-fail shows chips and 0/7 before victory dismiss', async ({
  page,
  request,
}, testInfo) => {
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 1960 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  await page.goto('/');

  await completeWizardWithPoisonSpray(page);
  await waitForAdventureComposerReady(page);
  const token = await apiTelegramToken(request, initData);
  const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
  expect(characterId).toBeTruthy();

  let state = await fetchCharacterState(request, token, characterId!);
  expect(state.character_class).toBe('wizard');
  expect(state.known_spells ?? []).toContain('Poison Spray');
  expect(state.abilities?.intelligence ?? 0).toBeGreaterThanOrEqual(14);

  await startCellarCombatViaComposer(page, request, token, characterId!, 'goblin scout');
  await syncPlayScreen(page);
  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  await resolvePendingReactionForE2E(request, token, characterId!);
  await waitForPlayerCombatTurn(request, token, characterId!);
  state = await settleCombatEconomyForMainAction(page, request, token, characterId!);
  expect(state.combatant?.name ?? '').toMatch(/goblin scout/i);
  expect(state.combatant?.max_hp ?? 0).toBe(7);

  for (let step = 0; step < 6 && !(await combatActionIdEnabled(page, 'spell-Poison Spray')); step += 1) {
    if (!(await combatActionIdEnabled(page, 'advance'))) break;
    await clickCombatActionIdAwaitState(page, 'advance', {
      request,
      token,
      characterId: characterId!,
      state,
      label: 'advance_for_range',
    });
    state = await fetchCharacterState(request, token, characterId!);
    await syncPlayScreen(page);
  }
  for (let cast = 0; cast < 10; cast += 1) {
    state = await fetchCharacterState(request, token, characterId!);
    if (!state.in_combat) break;
    if (state.combat_turn !== 'player') {
      await waitForPlayerCombatTurn(request, token, characterId!);
      state = await fetchCharacterState(request, token, characterId!);
    }
    state = await settleCombatEconomyForMainAction(page, request, token, characterId!);
    await ensureCombatDeckTab(page, 'spells');
    if (!(await combatActionIdEnabled(page, 'spell-Poison Spray'))) {
      if (await combatActionIdEnabled(page, 'advance')) {
        await clickCombatActionIdAwaitState(page, 'advance', {
          request,
          token,
          characterId: characterId!,
          state,
          label: 'advance_for_range',
        });
        await syncPlayScreen(page);
        continue;
      }
      if (await combatActionIdEnabled(page, 'end_turn')) {
        await clickCombatActionIdAwaitState(page, 'end_turn', {
          request,
          token,
          characterId: characterId!,
          state,
          label: 'end_turn_between_sprays',
        });
        await waitForPlayerCombatTurn(request, token, characterId!);
        continue;
      }
    }
    expect(await combatActionIdEnabled(page, 'spell-Poison Spray')).toBe(true);
    await pinNextE2eMonsterSaveFail(request, token, characterId!);
    await clickCombatActionIdAwaitState(page, 'spell-Poison Spray', {
      request,
      token,
      characterId: characterId!,
      state,
      label: `cast_poison_spray_lethal_${cast}`,
    });
    await waitForGameScreenIdle(page);
    await syncPlayScreen(page);
  }

  const postCast = await fetchCharacterState(request, token, characterId!);
  expect(postCast.in_combat, 'goblin scout should be defeated by Poison Spray save-fail path').toBe(false);

  const events = await fetchCharacterEvents(request, token, characterId!, 40);
  const sprayBeats = flattenResolutionBeats(events).filter(
    beat =>
      beat.kind === 'spell_damage'
      && /poison spray/i.test(String(beat.spell_name ?? '')),
  );
  const sprayBeat = [...sprayBeats].reverse().find(
    beat => (beat.enemy as { hp_current?: number } | undefined)?.hp_current === 0,
  ) ?? sprayBeats[sprayBeats.length - 1];
  expect(sprayBeat, 'Poison Spray must record a save damage beat').toBeTruthy();
  expect(sprayBeat?.success, 'pinned save must fail for lethal spray proof').toBe(false);
  const foeOnBeat = sprayBeat?.enemy as { hp_current?: number; hp_max?: number } | undefined;
  expect(foeOnBeat?.hp_current).toBe(0);
  expect(foeOnBeat?.hp_max).toBe(7);

  await expect(combat, 'retain combat surface through lethal spell victory for chips').toBeVisible({ timeout: 15_000 });
  const heroChips = page.getByTestId('combat-hero-outcome-chips');
  await expect(heroChips, 'CombatMoment chips must render on lethal spell victory').toBeVisible({ timeout: 20_000 });
  await expect(heroChips.locator('.combat-result-chip').first()).toContainText(
    /Poison Spray|Jedovatý sprej|Constitution|Odolnost|fail|neusp|damage|poškození|save|zách/i,
  );
  await expect(heroChips).toContainText(/0\s*\/\s*7|0\/7/);

  const victoryOverlay = page.locator('.victory-moment-card');
  await expect(victoryOverlay).toBeVisible({ timeout: 15_000 });
  await clickOverviewResume(page);
  await expect(victoryOverlay).toHaveCount(0);
  await expect(combat).toHaveCount(0);
  await waitForAdventureComposerReady(page);
  await expect(page.getByRole('textbox', { name: /Your action|Tvoje akce/i })).toBeVisible();
});