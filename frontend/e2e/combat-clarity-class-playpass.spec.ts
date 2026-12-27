/**
 * Phase 1 combat player-clarity P1 proof — one UI playpass per MVP class.
 * New hero, cellar combat entry, signature ability from visible deck, CombatMoment chips,
 * foe counter when engine emits enemy beat, reload parity, journal resolution beat, continue fight.
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  clickCombatDeckButtonAwaitState,
  closeCombatTurnIfStalled,
  combatActionIdEnabled,
  combatActionRequiresMainAction,
  COMBAT_HIDE_BEAT_MATCH,
  dismissTurnMomentIfPresent,
  resolveAbilityChoiceIfPresent,
  ensureCombatDeckTab,
  ensureLevelAtLeast,
  fetchCharacterEvents,
  fetchCharacterState,
  FIRE_BOLT_BEAT_MATCH,
  journalHasResolutionBeat,
  clearStaleCombatViaUi,
  PRESERVE_LIFE_BEAT_MATCH,
  resolvePendingReactionForE2E,
  refreshAdventureUiAfterFixtureMutation,
  refreshCombatUiAfterFixtureMutation,
  SECOND_WIND_HEALING_BEAT_MATCH,
  settleCombatEconomyForMainAction,
  startCellarCombatViaComposer,
  syncPlayScreen,
  waitForCombatDeckReady,
  waitForPlayerCombatTurn,
  type CharacterSnapshot,
  type ResolutionBeat,
} from './chapter-one-e2e-helpers.ts';
import { clickOverviewResume } from './chapter-one-complete-ui-helpers.ts';
import {
  apiTelegramToken,
  completeCharacterWizard,
  mockTelegramWebApp,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

type ClassPlaypassCase = {
  name: string;
  telegramOffset: number;
  createBody: Record<string, unknown>;
  prepare?: (page: Page, request: APIRequestContext, token: string, id: string) => Promise<void>;
  signatureActionId: string;
  chipPattern: RegExp;
  beatMatch: (beat: ResolutionBeat) => boolean;
  deckTab?: 'weapons' | 'spells' | 'items' | 'abilities';
  /** Default attack — use advance when a level-2 cleric would one-shot the cellar scout after signature. */
  followUpMainActionId?: string;
  /** Phase 1 #4 — battlefield rail + tactic badges must match engine tactics payload. */
  proveTacticalRail?: boolean;
};

/** Player turn with a main action available — end spent turns via combat deck, not API. */
async function waitForMainActionPlayerTurn(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
): Promise<CharacterSnapshot> {
  const endTurnLabel = /^End turn\b|^Konec tahu\b/i;
  for (let guard = 0; guard < 32; guard += 1) {
    await resolvePendingReactionForE2E(request, token, characterId);
    const state = await fetchCharacterState(request, token, characterId);
    if (!state.in_combat) return state;
    if (state.combat_turn === 'player' && !state.combat_flags?.action_used) return state;
    if (state.combat_turn === 'player') {
      await syncPlayScreen(page);
      if (await combatActionIdEnabled(page, 'end_turn')) {
        await clickCombatActionIdAwaitState(page, 'end_turn', {
          request,
          token,
          characterId,
          state,
          label: 'end_turn_spent',
        });
      } else {
        await clickCombatDeckButtonAwaitState(page, request, token, characterId, endTurnLabel, 'end_turn');
      }
      await waitForPlayerCombatTurn(request, token, characterId);
      await syncPlayScreen(page);
      continue;
    }
    await closeCombatTurnIfStalled(request, token, characterId);
  }
  await waitForPlayerCombatTurn(request, token, characterId);
  return fetchCharacterState(request, token, characterId);
}

async function waitFreshPlayerTurn(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
): Promise<CharacterSnapshot> {
  for (let guard = 0; guard < 28; guard += 1) {
    await resolvePendingReactionForE2E(request, token, characterId);
    const state = await fetchCharacterState(request, token, characterId);
    if (!state.in_combat) {
      await startCellarCombatViaComposer(page, request, token, characterId, 'goblin scout');
      continue;
    }
    if (state.combat_turn === 'player' && !state.combat_flags?.bonus_action_used && !state.combat_flags?.action_used) {
      return state;
    }
    if (state.combat_turn === 'player' && state.combat_flags?.action_used && !state.combat_flags?.bonus_action_used) {
      return state;
    }
    if (state.combat_turn === 'player') {
      await syncPlayScreen(page);
      if (await combatActionIdEnabled(page, 'end_turn')) {
        await clickCombatActionIdAwaitState(page, 'end_turn', {
          request,
          token,
          characterId,
          state,
          label: 'end_turn_spent',
        });
      } else {
        await clickCombatDeckButtonAwaitState(
          page,
          request,
          token,
          characterId,
          /^End turn\b|^Konec tahu\b/i,
          'end_turn',
        );
      }
      await waitForPlayerCombatTurn(request, token, characterId);
      await syncPlayScreen(page);
      continue;
    }
    await closeCombatTurnIfStalled(request, token, characterId);
  }
  await waitForPlayerCombatTurn(request, token, characterId);
  return fetchCharacterState(request, token, characterId);
}

async function restartCellarCombatInUi(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
) {
  await startCellarCombatViaComposer(page, request, token, characterId, 'goblin scout');
  await syncPlayScreen(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
}

/** Engine → GET /characters → React combat vitals (Preserve Life gates on damaged HP). */
async function expectCombatHeroHpMatchesApi(page: Page, state: CharacterSnapshot) {
  const hp = state.hp ?? 0;
  const maxHp = state.max_hp ?? 0;
  await expect(
    page.getByTestId('combat-hero-hp'),
    'Combat hero HP must match authoritative character payload',
  ).toHaveText(new RegExp(`^${hp}\\s*/\\s*${maxHp}$`));
}

/** Engine `combat_tactics` → battlefield track + step-back OA badge (no SQLite distance patch). */
async function expectTacticalRailMatchesEngine(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
) {
  const combat = page.locator('.combat-screen.combat-v2');
  const battlefieldTrack = combat.getByTestId('combat-battlefield-track');
  await expect(battlefieldTrack).toBeVisible();
  const state = await fetchCharacterState(request, token, characterId);
  const distFt = state.combat_tactics?.distance_ft ?? state.combat_distance_ft ?? 0;
  const inMelee = distFt <= 5;
  await expect(battlefieldTrack).toHaveAttribute('data-distance-ft', String(distFt));
  await expect(battlefieldTrack).toHaveAttribute('data-in-melee', inMelee ? 'true' : 'false');

  const engineOaRisk = state.combat_tactics?.foe_opportunity_attack_risk;
  const oaRiskAttr = await battlefieldTrack.getAttribute('data-oa-risk');
  if (engineOaRisk === true || engineOaRisk === false) {
    expect(oaRiskAttr).toBe(engineOaRisk ? 'true' : 'false');
  }
  if (engineOaRisk === true) {
    await expect(combat.getByTestId('combat-battlefield-oa-hint')).toBeVisible();
    await ensureCombatDeckTab(page, 'abilities');
    const deckOa = page.getByRole('group', { name: /combat actions|bojové akce/i });
    const stepBackOa = deckOa.locator('[data-combat-action-id="step_back"]');
    await expect(stepBackOa.getByTestId('combat-tactic-oa-badge')).toBeVisible();
    await expect(stepBackOa).toHaveAttribute('data-oa-risk', 'true');
  } else if (engineOaRisk === false && inMelee) {
    await expect(combat.getByTestId('combat-battlefield-oa-hint')).toHaveCount(0);
  }
}

/** Player-path disengage → engine clears OA risk; rail + tactic badges match (no SQLite distance patch). */
async function proveDisengageSafeWhenOaRisk(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
) {
  const meleeReach = 5;
  await expect.poll(async () => {
    let state = await fetchCharacterState(request, token, characterId);
    const distFt = state.combat_tactics?.distance_ft ?? state.combat_distance_ft ?? 0;
    const movement = state.combat_tactics?.movement_remaining_ft ?? 0;
    if (state.combat_tactics?.foe_opportunity_attack_risk === true) {
      return true;
    }
    if (
      distFt > meleeReach
      && state.combat_turn === 'player'
      && !state.combat_flags?.action_used
      && movement > 0
    ) {
      await ensureCombatDeckTab(page, 'abilities');
      await clickCombatActionIdAwaitState(page, 'advance', {
        request,
        token,
        characterId,
        state,
        label: 'advance_for_melee',
      });
      await syncPlayScreen(page);
      state = await fetchCharacterState(request, token, characterId);
      return state.combat_tactics?.foe_opportunity_attack_risk === true;
    }
    return false;
  }, {
    timeout: 30_000,
    message:
      'Composer cellar engage must reach melee with movement so engine foe_opportunity_attack_risk is true before disengage proof (no silent skip)',
  }).toBe(true);

  const state = await fetchCharacterState(request, token, characterId);
  expect(state.combat_tactics?.foe_opportunity_attack_risk, 'OA risk must be true before disengage').toBe(true);

  await ensureCombatDeckTab(page, 'abilities');
  await clickCombatActionIdAwaitState(page, 'disengage', {
    request,
    token,
    characterId,
    state,
    label: 'disengage_composer_path',
  });
  await syncPlayScreen(page);

  const combat = page.locator('.combat-screen.combat-v2');
  const battlefieldTrack = combat.getByTestId('combat-battlefield-track');

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return snap.combat_flags?.disengaged === true
      && snap.combat_tactics?.foe_opportunity_attack_risk === false;
  }).toBe(true);

  await expect.poll(() => battlefieldTrack.getAttribute('data-oa-risk')).toBe('false');
  await expect(combat.getByTestId('combat-battlefield-oa-hint')).toHaveCount(0);
  await expect(combat.getByTestId('combat-battlefield-oa-safe')).toBeVisible();

  const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
  const disengageCard = deck.locator('[data-combat-action-id="disengage"]');
  await expect(disengageCard).toHaveAttribute('data-disengage-active', 'true');
  await expect(disengageCard.getByTestId('combat-tactic-disengage-badge')).toBeVisible();
  await expectTacticalRailMatchesEngine(page, request, token, characterId);
}

async function runClassCombatClarityPlaypass(
  page: Page,
  request: APIRequestContext,
  initData: string,
  characterId: string,
  token: string,
  spec: ClassPlaypassCase,
) {
  let bearerToken = token;
  if (spec.prepare) {
    await spec.prepare(page, request, bearerToken, characterId);
    const tokenRef = { current: bearerToken };
    await refreshAdventureUiAfterFixtureMutation(page, request, bearerToken, characterId, {
      initData,
      tokenRef,
    });
    bearerToken = tokenRef.current;
    await dismissTurnMomentIfPresent(page);
    const afterPrep = await fetchCharacterState(request, bearerToken, characterId);
    if (spec.signatureActionId !== 'preserve_life') {
      await expect(
        afterPrep.in_combat,
        'Wound prep must finish out of combat before player-path re-engage',
      ).toBeFalsy();
      expect((afterPrep.hp ?? 0)).toBeLessThan(afterPrep.max_hp ?? 1);
    }
    await startCellarCombatViaComposer(page, request, bearerToken, characterId, 'goblin scout');
    await syncPlayScreen(page);
    await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
  } else {
    await startCellarCombatViaComposer(page, request, bearerToken, characterId, 'goblin scout');
  }
  if (combatActionRequiresMainAction(spec.signatureActionId) || spec.signatureActionId.startsWith('spell-')) {
    await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
  } else {
    await waitFreshPlayerTurn(page, request, bearerToken, characterId);
  }

  await syncPlayScreen(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
  await dismissTurnMomentIfPresent(page);
  await syncPlayScreen(page);

  if (spec.proveTacticalRail) {
    await expectTacticalRailMatchesEngine(page, request, bearerToken, characterId);
    await proveDisengageSafeWhenOaRisk(page, request, bearerToken, characterId);
  }

  if (spec.deckTab) {
    await ensureCombatDeckTab(page, spec.deckTab);
  }

  let state = await fetchCharacterState(request, bearerToken, characterId);
  if (!state.in_combat) {
    await restartCellarCombatInUi(page, request, bearerToken, characterId);
    if (combatActionRequiresMainAction(spec.signatureActionId) || spec.signatureActionId.startsWith('spell-')) {
      await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
    } else {
      await waitFreshPlayerTurn(page, request, bearerToken, characterId);
    }
    await dismissTurnMomentIfPresent(page);
    if (spec.deckTab) {
      await ensureCombatDeckTab(page, spec.deckTab);
    }
    state = await fetchCharacterState(request, bearerToken, characterId);
  }
  if (!state.in_combat) {
    await restartCellarCombatInUi(page, request, bearerToken, characterId);
    if (combatActionRequiresMainAction(spec.signatureActionId) || spec.signatureActionId.startsWith('spell-')) {
      await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
    } else {
      await waitFreshPlayerTurn(page, request, bearerToken, characterId);
    }
    if (spec.deckTab) {
      await ensureCombatDeckTab(page, spec.deckTab);
    }
    state = await fetchCharacterState(request, bearerToken, characterId);
  }
  if (spec.signatureActionId === 'preserve_life') {
    state = await fetchCharacterState(request, bearerToken, characterId);
    await waitForCombatDeckReady(page);
    const halfCap = Math.max(1, Math.floor((state.max_hp ?? 20) / 2));
    for (let woundRound = 0; woundRound < 56; woundRound += 1) {
      state = await fetchCharacterState(request, bearerToken, characterId);
      if ((state.hp ?? state.max_hp ?? 20) < halfCap) break;
      if (!state.in_combat) {
        await restartCellarCombatInUi(page, request, bearerToken, characterId);
        await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
        continue;
      }
      await resolvePendingReactionForE2E(request, bearerToken, characterId);
      if (state.combat_turn !== 'player') {
        await waitForPlayerCombatTurn(request, bearerToken, characterId);
        continue;
      }
      if (await combatActionIdEnabled(page, 'defend')) {
        await clickCombatActionIdAwaitState(page, 'defend', {
          request,
          token: bearerToken,
          characterId,
          state,
          label: 'defend_wound_prep',
        });
        continue;
      }
      if (await combatActionIdEnabled(page, 'end_turn')) {
        await clickCombatActionIdAwaitState(page, 'end_turn', {
          request,
          token: bearerToken,
          characterId,
          state,
          label: 'end_turn_wound_prep',
        });
      }
    }
    state = await fetchCharacterState(request, bearerToken, characterId);
    expect((state.hp ?? 0)).toBeLessThan(halfCap);
    if (spec.deckTab) {
      await ensureCombatDeckTab(page, spec.deckTab);
    }
    await expect.poll(
      async () => {
        const api = await fetchCharacterState(request, bearerToken, characterId);
        if ((api.hp ?? 0) >= (api.max_hp ?? 1)) return false;
        await expectCombatHeroHpMatchesApi(page, api);
        return combatActionIdEnabled(page, spec.signatureActionId);
      },
      { timeout: 30_000, message: `${spec.signatureActionId} must be legal on the combat deck` },
    ).toBe(true);
  } else if (combatActionRequiresMainAction(spec.signatureActionId) || spec.signatureActionId.startsWith('spell-')) {
    state = await settleCombatEconomyForMainAction(page, request, bearerToken, characterId);
    if (spec.deckTab) {
      await ensureCombatDeckTab(page, spec.deckTab);
    }
    await expect.poll(
      async () => combatActionIdEnabled(page, spec.signatureActionId),
      { timeout: 30_000, message: `${spec.signatureActionId} must be legal on the combat deck` },
    ).toBe(true);
  }
  state = await fetchCharacterState(request, bearerToken, characterId);
  await clickCombatActionIdAwaitState(page, spec.signatureActionId, {
    request,
    token: bearerToken,
    characterId,
    state,
    label: spec.signatureActionId,
  });
  await syncPlayScreen(page);

  state = await fetchCharacterState(request, bearerToken, characterId);
  if (spec.signatureActionId === 'second_wind' || spec.signatureActionId === 'preserve_life') {
    await expectCombatHeroHpMatchesApi(page, state);
  }
  if (spec.proveTacticalRail) {
    await expectTacticalRailMatchesEngine(page, request, bearerToken, characterId);
  }

  const heroChips = page.getByTestId('combat-hero-outcome-chips');
  await expect(heroChips).toBeVisible({ timeout: 20_000 });
  const signatureChip = heroChips.locator('.combat-result-chip').filter({ hasText: spec.chipPattern }).first();
  await expect(
    signatureChip,
    'CombatMoment hero chip must describe signature action',
  ).toBeVisible({ timeout: 20_000 });
  const chipText = (await signatureChip.textContent())?.trim() ?? '';
  expect(chipText, 'CombatMoment hero chip must describe signature action').toMatch(spec.chipPattern);
  expect(chipText).not.toMatch(/vs OČ/i);

  const events = await fetchCharacterEvents(request, bearerToken, characterId, 40);
  expect(
    journalHasResolutionBeat(events, spec.beatMatch),
    'journal/chronicle must persist matching resolution beat',
  ).toBe(true);

  const lastWithResolution = [...events].reverse().find((e) => {
    const beats = (e.resolution as { beats?: unknown[] } | undefined)?.beats;
    return Array.isArray(beats) && beats.length > 0;
  });
  const resolution = lastWithResolution?.resolution as {
    combat_beat_focus?: { last_enemy_beat_index?: number; last_hero_beat_index?: number };
    beats?: { actor?: string; enemy?: { hp_current?: number; hp_max?: number; name?: string } }[];
  } | undefined;

  const heroBeatIndex = resolution?.combat_beat_focus?.last_hero_beat_index;
  const heroBeat = heroBeatIndex != null ? resolution?.beats?.[heroBeatIndex] : undefined;
  const foeHpOnBeat = heroBeat?.enemy;
  if (foeHpOnBeat?.hp_current != null && foeHpOnBeat.hp_max != null) {
    await expect(heroChips).toContainText(`${foeHpOnBeat.hp_current}/${foeHpOnBeat.hp_max}`);
    await expect(
      page.getByTestId('combat-outcome-enemy-hp'),
      'engine foe HP on chips must not duplicate live combatant vitals',
    ).toHaveCount(0);
  }
  const enemyIndex = resolution?.combat_beat_focus?.last_enemy_beat_index;
  if (enemyIndex != null && resolution?.beats?.[enemyIndex]?.actor === 'enemy') {
    await expect(page.getByTestId('combat-foe-counter')).toBeVisible({ timeout: 12_000 });
  }

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  bearerToken = await apiTelegramToken(request, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
  await expect(
    heroChips.locator('.combat-result-chip').filter({ hasText: spec.chipPattern }).first(),
  ).toContainText(chipText.slice(0, 14));

  const reloadedEvents = await fetchCharacterEvents(request, bearerToken, characterId, 40);
  expect(journalHasResolutionBeat(reloadedEvents, spec.beatMatch)).toBe(true);

  state = await fetchCharacterState(request, bearerToken, characterId);
  if (!state.in_combat) {
    await restartCellarCombatInUi(page, request, bearerToken, characterId);
  }
  state = await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
  if (!state.in_combat) {
    await restartCellarCombatInUi(page, request, bearerToken, characterId);
    state = await waitForMainActionPlayerTurn(page, request, bearerToken, characterId);
  }
  state = await settleCombatEconomyForMainAction(page, request, bearerToken, characterId);
  await syncPlayScreen(page);
  const followUpId = spec.followUpMainActionId ?? 'attack';
  if (followUpId === 'attack') {
    await ensureCombatDeckTab(page, 'weapons');
    const attackBtn = page.getByRole('group', { name: /combat actions|bojové akce/i })
      .locator('[data-combat-action-id^="attack"]').first();
    if (!(await attackBtn.isEnabled().catch(() => false)) && await page.locator('[data-combat-action-id="advance"]').isEnabled().catch(() => false)) {
      await clickCombatActionIdAwaitState(page, 'advance', { request, token: bearerToken, characterId, state, label: 'advance' });
      state = await fetchCharacterState(request, bearerToken, characterId);
      await syncPlayScreen(page);
    }
    await expect(attackBtn).toBeEnabled({ timeout: 12_000 });
    await clickCombatActionIdAwaitState(page, await attackBtn.getAttribute('data-combat-action-id') ?? 'attack', {
      request,
      token: bearerToken,
      characterId,
      state,
      label: 'attack',
    });
  } else {
    const followUpBtn = page.locator(`[data-combat-action-id="${followUpId}"]`);
    await expect(followUpBtn).toBeEnabled({ timeout: 12_000 });
    await clickCombatActionIdAwaitState(page, followUpId, {
      request,
      token: bearerToken,
      characterId,
      state,
      label: followUpId,
    });
  }
  const afterAttack = await fetchCharacterState(request, bearerToken, characterId);
  expect(afterAttack.in_combat, 'fight must continue after signature + attack').toBe(true);
}

const PLAYPASS_CASES: ClassPlaypassCase[] = [
  {
    name: 'fighter',
    telegramOffset: 2100,
    createBody: {
      name: 'Clarity Fighter',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
    signatureActionId: 'second_wind',
    chipPattern: /Second Wind|Druhý dech|\+.*HP|\+.*ŽP/i,
    beatMatch: SECOND_WIND_HEALING_BEAT_MATCH,
    deckTab: 'abilities',
    proveTacticalRail: true,
  },
  {
    name: 'rogue',
    telegramOffset: 2200,
    createBody: {
      name: 'Clarity Rogue',
      race: 'halfling',
      character_class: 'rogue',
      background: 'criminal',
      class_skills: ['Acrobatics', 'Perception', 'Sleight of Hand', 'Investigation'],
      expertise_skills: ['Stealth', 'Acrobatics'],
      abilities: { strength: 8, dexterity: 16, constitution: 14, intelligence: 12, wisdom: 10, charisma: 13 },
    },
    prepare: async (page, request, token, id) => {
      await ensureLevelAtLeast(request, token, id, 2, 48);
      await leaveCombatForPrep(page, request, token, id);
    },
    signatureActionId: 'hide',
    chipPattern: /Hide|Skrýt|Stealth|Lstivá akce/i,
    beatMatch: COMBAT_HIDE_BEAT_MATCH,
    deckTab: 'abilities',
  },
  {
    name: 'cleric',
    telegramOffset: 2300,
    createBody: {
      name: 'Clarity Cleric',
      race: 'dwarf',
      character_class: 'cleric',
      divine_domain: 'life',
      cantrips: ['Guidance', 'Sacred Flame', 'Spare the Dying'],
      level_one_spells: ['Cure Wounds', 'Healing Word', 'Shield of Faith', 'Bless'],
      abilities: { strength: 14, dexterity: 10, constitution: 13, intelligence: 8, wisdom: 16, charisma: 12 },
    },
    prepare: async (page, request, token, id) => {
      await ensureLevelAtLeast(request, token, id, 2, 48);
      await refreshAdventureUiAfterFixtureMutation(page, request, token, id);
      await resolveAbilityChoiceIfPresent(page);
    },
    signatureActionId: 'preserve_life',
    chipPattern: /Preserve Life|Zachovat život|\+.*HP|\+.*ŽP/i,
    beatMatch: PRESERVE_LIFE_BEAT_MATCH,
    deckTab: 'abilities',
    followUpMainActionId: 'advance',
  },
  {
    name: 'wizard',
    telegramOffset: 2400,
    createBody: {
      name: 'Clarity Wizard',
      race: 'human',
      character_class: 'wizard',
      cantrips: ['Fire Bolt', 'Mage Hand', 'Light'],
      level_one_spells: ['Magic Missile', 'Mage Armor', 'Shield', 'Burning Hands'],
      abilities: { strength: 8, dexterity: 10, constitution: 12, intelligence: 15, wisdom: 10, charisma: 8 },
    },
    signatureActionId: 'spell-Fire Bolt',
    chipPattern: /Fire Bolt|Ohnivý paprsek|damage|poškození|zásah|hit/i,
    beatMatch: FIRE_BOLT_BEAT_MATCH,
    deckTab: 'spells',
    followUpMainActionId: 'advance',
  },
];

async function leaveCombatForPrep(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
) {
  const state = await fetchCharacterState(request, token, characterId);
  if (!state.in_combat) return;
  await clearStaleCombatViaUi(page, request, token, characterId, 40, { exitStrategy: 'leave' });
}

function wizardOptionsFromCreateBody(body: Record<string, unknown>): {
  name: string;
  race: string;
  characterClass: string;
  background: string;
} {
  const raceKey = String(body.race ?? 'human').toLowerCase();
  const classKey = String(body.character_class ?? 'fighter').toLowerCase();
  const race = ({ human: 'Human', halfling: 'Halfling', dwarf: 'Dwarf' } as const)[raceKey] ?? 'Human';
  const characterClass = ({
    fighter: 'Fighter',
    rogue: 'Rogue',
    cleric: 'Cleric',
    wizard: 'Wizard',
  } as const)[classKey] ?? 'Fighter';
  const bg = String(body.background ?? '').toLowerCase();
  const background = bg === 'criminal'
    ? 'Criminal'
    : bg === 'acolyte' || classKey === 'cleric'
      ? 'Acolyte'
      : classKey === 'wizard'
        ? 'Sage'
        : 'Folk Hero';
  return {
    name: String(body.name ?? 'Clarity Hero'),
    race,
    characterClass,
    background,
  };
}

for (const spec of PLAYPASS_CASES) {
  test(`Combat clarity UI playpass — ${spec.name}`, async ({ page, request }, testInfo) => {
    const telegramId = E2E_TELEGRAM_ID.classIdentity + spec.telegramOffset + testInfo.workerIndex;
    const initData = signedTelegramInitData(telegramId);
    await mockTelegramWebApp(page, initData);
    await page.goto('/');
    const token = await apiTelegramToken(request, initData);

    await completeCharacterWizard(page, wizardOptionsFromCreateBody(spec.createBody));
    await waitForAdventureComposerReady(page);
    await expect.poll(
      () => page.evaluate(() => localStorage.getItem('active_character_id')),
      { message: 'UI wizard must persist active_character_id on app origin' },
    ).not.toBeNull();
    const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
    expect(characterId).toBeTruthy();

    await runClassCombatClarityPlaypass(page, request, initData, characterId!, token, spec);
  });
}