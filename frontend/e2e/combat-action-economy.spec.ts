import { expect, test } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  closeCombatTurnIfStalled,
  fetchCharacterState,
  isCombatReactionPending,
  postGameAction,
  refreshCombatUiAfterFixtureMutation,
  SECOND_WIND_HEALING_BEAT_MATCH,
  startCellarCombat,
  syncPlayScreen,
  waitForJournalResolutionBeat,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  HOME_HEADING,
  mockTelegramWebApp,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';
import { clickOverviewResume } from './chapter-one-complete-ui-helpers.ts';

const API = 'http://127.0.0.1:8001';

test.describe.configure({ mode: 'serial' });

test('Sprint 25 — bonus then action economy & reload', async ({ page, request }, testInfo) => {
  test.setTimeout(240_000);
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 50 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  const token = await apiTelegramToken(request, initData);

  const response = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'S25 Fighter',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  expect(response.ok()).toBeTruthy();
  const fighter = await response.json() as { id: string; max_hp: number };

  await startCellarCombat(request, token, fighter.id, 'goblin scout');
  // Opening engage spends the action (B-04). Advance to a fresh player turn for bonus→action.
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, fighter.id);
    return Boolean(s.in_combat);
  }, { timeout: 60_000 }).toBe(true);
  for (let guard = 0; guard < 24; guard += 1) {
    const s = await fetchCharacterState(request, token, fighter.id);
    if (!s.in_combat) {
      await startCellarCombat(request, token, fighter.id, 'goblin scout');
      continue;
    }
    if (s.combat_turn === 'player' && !s.combat_flags?.action_used && !s.combat_flags?.bonus_action_used) {
      break;
    }
    if (s.combat_turn === 'player' && s.combat_flags?.action_used) {
      await postGameAction(request, token, fighter.id, 'end turn');
      await closeCombatTurnIfStalled(request, token, fighter.id);
      continue;
    }
    await closeCombatTurnIfStalled(request, token, fighter.id);
  }
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, fighter.id);
    return Boolean(s.in_combat) && s.combat_turn === 'player' && !s.combat_flags?.action_used;
  }, { timeout: 60_000 }).toBe(true);

  await postGameAction(request, token, fighter.id, 'second wind');
  await waitForJournalResolutionBeat(request, token, fighter.id, SECOND_WIND_HEALING_BEAT_MATCH, 30_000);
  const afterBonus = await fetchCharacterState(request, token, fighter.id);
  expect(afterBonus.combat_flags?.bonus_action_used).toBe(true);
  expect(afterBonus.combat_flags?.action_used).toBeFalsy();
  expect(afterBonus.combat_turn).toBe('player');

  const afterBonusApi = await fetchCharacterState(request, token, fighter.id);
  expect(afterBonusApi.in_combat).toBe(true);
  expect(afterBonusApi.combat_flags?.bonus_action_used).toBe(true);
  expect(afterBonusApi.combat_flags?.action_used).toBeFalsy();
  expect(afterBonusApi.combat_tactics?.economy?.bonus_available).toBe(false);
  expect(afterBonusApi.combat_tactics?.economy?.action_available).toBe(true);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const economyFold = combat.locator('details.combat-economy-fold');
  await economyFold.locator('summary').click();
  const economyStrip = page.getByTestId('combat-action-economy');
  const economyItems = economyStrip.locator('li');
  await expect(economyItems).toHaveCount(3);
  const mainLabel = (await economyItems.nth(0).innerText()).trim();
  const bonusLabel = (await economyItems.nth(1).innerText()).trim();
  const reactionLabel = (await economyItems.nth(2).innerText()).trim();
  expect(mainLabel).toMatch(/Main action$|Hlavní akce$/i);
  expect(bonusLabel).toMatch(/Bonus action — spent|Bonusová akce — použit/i);
  expect(reactionLabel).toMatch(/Reaction$|Reakce$/i);

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(combat).toBeVisible({ timeout: 30_000 });
  await economyFold.locator('summary').click();
  await expect(economyItems.nth(0)).toHaveText(mainLabel);
  await expect(economyItems.nth(1)).toHaveText(bonusLabel);
  await expect(economyItems.nth(2)).toHaveText(reactionLabel);

  const reloaded = await fetchCharacterState(request, token, fighter.id);
  expect(reloaded.in_combat).toBe(true);
  expect(reloaded.combat_flags?.bonus_action_used).toBe(true);
  expect(reloaded.combat_flags?.action_used).toBeFalsy();
  expect(reloaded.combat_tactics?.economy?.bonus_available).toBe(false);
  expect(reloaded.combat_tactics?.economy?.action_available).toBe(true);
});

test('Phase 1 #4 — pending Shield reaction window survives reload', async ({ page, request }, testInfo) => {
  test.setTimeout(240_000);
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 60 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  const token = await apiTelegramToken(request, initData);

  const response = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Reaction Reload Wizard',
      race: 'human',
      character_class: 'wizard',
      cantrips: ['Fire Bolt', 'Mage Hand', 'Light'],
      level_one_spells: ['Magic Missile', 'Mage Armor', 'Shield', 'Burning Hands'],
      abilities: { strength: 8, dexterity: 14, constitution: 12, intelligence: 15, wisdom: 10, charisma: 8 },
    },
  });
  expect(response.ok()).toBeTruthy();
  const wizard = await response.json() as { id: string };

  await startCellarCombat(request, token, wizard.id, 'goblin scout');

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);
  await refreshCombatUiAfterFixtureMutation(page, request, token, wizard.id);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });

  let state = await fetchCharacterState(request, token, wizard.id);
  await clickCombatActionIdAwaitState(page, 'spell-Fire Bolt', {
    request,
    token,
    characterId: wizard.id,
    state,
    label: 'reaction_reload_fire_bolt',
  });
  state = await fetchCharacterState(request, token, wizard.id);
  await clickCombatActionIdAwaitState(page, 'end_turn', {
    request,
    token,
    characterId: wizard.id,
    state,
    label: 'reaction_reload_end_turn',
  });

  await expect.poll(async () => isCombatReactionPending(
    await fetchCharacterState(request, token, wizard.id),
  ), { timeout: 60_000 }).toBe(true);

  state = await fetchCharacterState(request, token, wizard.id);
  expect(state.combat_turn === 'reaction' || isCombatReactionPending(state)).toBe(true);
  const pendingKind = (state.combat_reaction_pending as { kind?: string } | undefined)?.kind;
  expect(pendingKind).toBeTruthy();

  await expect(page.getByTestId('combat-reaction-hint')).toBeVisible({ timeout: 15_000 });
  const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
  const decline = deck.locator('[data-combat-action-id="decline_reaction"]');
  await expect(decline).toBeEnabled();

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(combat).toBeVisible({ timeout: 30_000 });

  const reloaded = await fetchCharacterState(request, token, wizard.id);
  expect(isCombatReactionPending(reloaded)).toBe(true);
  expect((reloaded.combat_reaction_pending as { kind?: string }).kind).toBe(pendingKind);
  expect(reloaded.combat_turn === 'reaction' || isCombatReactionPending(reloaded)).toBe(true);
  await expect(page.getByTestId('combat-reaction-hint')).toBeVisible();
  await expect(decline).toBeEnabled();
});

test('Phase 1 #4 — spent reaction on enemy turn survives reload', async ({ page, request }, testInfo) => {
  test.setTimeout(240_000);
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 70 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  const token = await apiTelegramToken(request, initData);

  const response = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Spent Reaction Fighter',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  expect(response.ok()).toBeTruthy();
  const fighter = await response.json() as { id: string };

  await startCellarCombat(request, token, fighter.id, 'goblin scout');
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, fighter.id);
    return Boolean(s.in_combat);
  }, { timeout: 60_000 }).toBe(true);

  for (let guard = 0; guard < 28; guard += 1) {
    const s = await fetchCharacterState(request, token, fighter.id);
    if (!s.in_combat) {
      await startCellarCombat(request, token, fighter.id, 'goblin scout');
      continue;
    }
    if (s.combat_turn === 'player' && !s.combat_flags?.action_used) {
      break;
    }
    if (s.combat_turn === 'player' && s.combat_flags?.action_used) {
      await postGameAction(request, token, fighter.id, 'end turn');
      await closeCombatTurnIfStalled(request, token, fighter.id);
      continue;
    }
    await closeCombatTurnIfStalled(request, token, fighter.id);
  }

  let state = await fetchCharacterState(request, token, fighter.id);
  const dist = state.combat_tactics?.distance_ft ?? state.combat_distance_ft ?? 60;
  if (dist > 5) {
    const move = Math.min(dist - 5, state.combat_tactics?.movement_remaining_ft ?? state.combat_movement_remaining_ft ?? 30);
    if (move > 0) {
      await postGameAction(request, token, fighter.id, `advance ${move} ft`);
    }
  }
  await postGameAction(request, token, fighter.id, 'attack Goblin');
  await closeCombatTurnIfStalled(request, token, fighter.id);
  state = await fetchCharacterState(request, token, fighter.id);
  expect(state.combat_flags?.action_used).toBe(true);

  await postGameAction(request, token, fighter.id, 'step back 10 ft');
  await expect.poll(async () => isCombatReactionPending(
    await fetchCharacterState(request, token, fighter.id),
  ), { timeout: 30_000 }).toBe(true);

  await postGameAction(request, token, fighter.id, 'decline reaction');
  state = await fetchCharacterState(request, token, fighter.id);
  expect(isCombatReactionPending(state)).toBe(false);
  expect(state.combat_flags?.reaction_used).toBe(true);
  expect(state.combat_tactics?.economy?.reaction_available).toBe(false);

  await postGameAction(request, token, fighter.id, 'end turn');
  await closeCombatTurnIfStalled(request, token, fighter.id);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, fighter.id);
    return s.in_combat && s.combat_turn === 'enemy';
  }, { timeout: 60_000 }).toBe(true);

  state = await fetchCharacterState(request, token, fighter.id);
  expect(state.combat_flags?.reaction_used).toBe(true);
  expect(state.combat_tactics?.economy?.reaction_available).toBe(false);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });

  const reloaded = await fetchCharacterState(request, token, fighter.id);
  expect(reloaded.in_combat).toBe(true);
  expect(reloaded.combat_turn).toBe('enemy');
  expect(reloaded.combat_flags?.reaction_used).toBe(true);
  expect(reloaded.combat_tactics?.economy?.reaction_available).toBe(false);
});
