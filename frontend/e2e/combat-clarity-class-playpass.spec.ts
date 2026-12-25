/**
 * Phase 1 combat player-clarity P1 proof — one UI playpass per MVP class.
 * New hero, cellar combat entry, signature ability from visible deck, CombatMoment chips,
 * foe counter when engine emits enemy beat, reload parity, journal resolution beat, continue fight.
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  closeCombatTurnIfStalled,
  COMBAT_HIDE_BEAT_MATCH,
  ensureCombatDeckTab,
  ensureHpBelowHalfMax,
  ensureLevelAtLeast,
  fetchCharacterEvents,
  fetchCharacterState,
  FIRE_BOLT_BEAT_MATCH,
  journalHasResolutionBeat,
  leaveCombatIfNeeded,
  PRESERVE_LIFE_BEAT_MATCH,
  postGameAction,
  resolvePendingReactionForE2E,
  SECOND_WIND_HEALING_BEAT_MATCH,
  startCellarCombat,
  startCellarCombatViaComposer,
  syncPlayScreen,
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
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

type ClassPlaypassCase = {
  name: string;
  telegramOffset: number;
  createBody: Record<string, unknown>;
  prepare?: (request: APIRequestContext, token: string, id: string) => Promise<void>;
  signatureActionId: string;
  chipPattern: RegExp;
  beatMatch: (beat: ResolutionBeat) => boolean;
  deckTab?: 'weapons' | 'spells' | 'items' | 'abilities';
};

/** Player turn with a main action available (API — avoids UI end-turn stalls after spent turns). */
async function waitForMainActionPlayerTurn(
  request: APIRequestContext,
  token: string,
  characterId: string,
): Promise<CharacterSnapshot> {
  for (let guard = 0; guard < 32; guard += 1) {
    await resolvePendingReactionForE2E(request, token, characterId);
    const state = await fetchCharacterState(request, token, characterId);
    if (!state.in_combat) return state;
    if (state.combat_turn === 'player' && !state.combat_flags?.action_used) return state;
    if (state.combat_turn === 'player') {
      await postGameAction(request, token, characterId, 'end turn');
      await closeCombatTurnIfStalled(request, token, characterId);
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
      await postGameAction(request, token, characterId, 'end turn');
      await closeCombatTurnIfStalled(request, token, characterId);
      continue;
    }
    await closeCombatTurnIfStalled(request, token, characterId);
  }
  await waitForPlayerCombatTurn(request, token, characterId);
  return fetchCharacterState(request, token, characterId);
}

async function runClassCombatClarityPlaypass(
  page: Page,
  request: APIRequestContext,
  initData: string,
  characterId: string,
  token: string,
  spec: ClassPlaypassCase,
) {
  if (spec.prepare) {
    await spec.prepare(request, token, characterId);
  }
  await startCellarCombatViaComposer(page, request, token, characterId, 'goblin scout');
  await waitFreshPlayerTurn(page, request, token, characterId);

  await syncPlayScreen(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });

  if (spec.deckTab) {
    await ensureCombatDeckTab(page, spec.deckTab);
  }

  let state = await fetchCharacterState(request, token, characterId);
  await clickCombatActionIdAwaitState(page, spec.signatureActionId, {
    request,
    token,
    characterId,
    state,
    label: spec.signatureActionId,
  });
  await syncPlayScreen(page);

  const heroChips = page.getByTestId('combat-hero-outcome-chips');
  const heroChip = heroChips.locator('.combat-result-chip').first();
  await expect(heroChip).toBeVisible({ timeout: 20_000 });
  const chipText = (await heroChip.textContent())?.trim() ?? '';
  expect(chipText, 'CombatMoment hero chip must describe signature action').toMatch(spec.chipPattern);
  expect(chipText).not.toMatch(/vs OČ/i);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  expect(
    journalHasResolutionBeat(events, spec.beatMatch),
    'journal/chronicle must persist matching resolution beat',
  ).toBe(true);

  const lastWithResolution = [...events].reverse().find((e) => {
    const beats = (e.resolution as { beats?: unknown[] } | undefined)?.beats;
    return Array.isArray(beats) && beats.length > 0;
  });
  const resolution = lastWithResolution?.resolution as {
    combat_beat_focus?: { last_enemy_beat_index?: number };
    beats?: { actor?: string }[];
  } | undefined;
  const enemyIndex = resolution?.combat_beat_focus?.last_enemy_beat_index;
  if (enemyIndex != null && resolution?.beats?.[enemyIndex]?.actor === 'enemy') {
    await expect(page.getByTestId('combat-foe-counter')).toBeVisible({ timeout: 12_000 });
  }

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
  await expect(heroChips.locator('.combat-result-chip').first()).toContainText(chipText.slice(0, 14));

  const reloadedEvents = await fetchCharacterEvents(request, token, characterId, 40);
  expect(journalHasResolutionBeat(reloadedEvents, spec.beatMatch)).toBe(true);

  state = await fetchCharacterState(request, token, characterId);
  if (!state.in_combat) {
    await startCellarCombatViaComposer(page, request, token, characterId, 'goblin scout');
    await syncPlayScreen(page);
    await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
  }
  state = await waitForMainActionPlayerTurn(request, token, characterId);
  if (!state.in_combat) {
    await startCellarCombatViaComposer(page, request, token, characterId, 'goblin scout');
    await syncPlayScreen(page);
    await expect(page.locator('.combat-screen.combat-v2')).toBeVisible({ timeout: 30_000 });
    state = await waitForMainActionPlayerTurn(request, token, characterId);
  }
  await syncPlayScreen(page);
  await ensureCombatDeckTab(page, 'weapons');
  const attackBtn = page.getByRole('group', { name: /combat actions|bojové akce/i })
    .locator('[data-combat-action-id^="attack"]').first();
  if (!(await attackBtn.isEnabled().catch(() => false)) && await page.locator('[data-combat-action-id="advance"]').isEnabled().catch(() => false)) {
    await clickCombatActionIdAwaitState(page, 'advance', { request, token, characterId, state, label: 'advance' });
    state = await fetchCharacterState(request, token, characterId);
    await syncPlayScreen(page);
  }
  await expect(attackBtn).toBeEnabled({ timeout: 12_000 });
  await clickCombatActionIdAwaitState(page, await attackBtn.getAttribute('data-combat-action-id') ?? 'attack', {
    request,
    token,
    characterId,
    state,
    label: 'attack',
  });
  const afterAttack = await fetchCharacterState(request, token, characterId);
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
    prepare: async (request, token, id) => {
      await ensureLevelAtLeast(request, token, id, 2, 48);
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
    prepare: async (request, token, id) => {
      await ensureLevelAtLeast(request, token, id, 2, 48);
      await startCellarCombat(request, token, id, 'goblin scout');
      await ensureHpBelowHalfMax(request, token, id, 40);
      await leaveCombatForPrep(request, token, id);
    },
    signatureActionId: 'preserve_life',
    chipPattern: /Preserve Life|Zachovat život|\+.*HP|\+.*ŽP/i,
    beatMatch: PRESERVE_LIFE_BEAT_MATCH,
    deckTab: 'abilities',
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
  },
];

async function leaveCombatForPrep(
  request: APIRequestContext,
  token: string,
  characterId: string,
) {
  await leaveCombatIfNeeded(request, token, characterId, 40);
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
    const token = await apiTelegramToken(request, initData);

    await completeCharacterWizard(page, wizardOptionsFromCreateBody(spec.createBody));
    const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
    expect(characterId).toBeTruthy();

    await runClassCombatClarityPlaypass(page, request, initData, characterId!, token, spec);
  });
}