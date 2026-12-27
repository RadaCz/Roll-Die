import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clickCombatActionIdAwaitState,
  ensureCombatDeckTab,
  fetchCharacterState,
  startCellarCombat,
  syncPlayScreen,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  HOME_HEADING,
  mockTelegramWebApp,
  playStreamResponse,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForGameScreenIdle,
} from './telegram.ts';
import { CS_METRE, csMetres } from './combat-metres-locale.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';
import {
  clickOverviewResume,
} from './chapter-one-complete-ui-helpers.ts';

const API = 'http://127.0.0.1:8001';
const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
function patchE2ECombatDistance(characterId: string, distanceFt: number, movementFt?: number) {
  const dbDir = process.env.E2E_DATABASE_DIRECTORY;
  const e2ePython = process.env.E2E_PYTHON;
  if (!dbDir || !e2ePython) {
    throw new Error('E2E_DATABASE_DIRECTORY and E2E_PYTHON must be set');
  }
  const dbPath = path.join(dbDir, 'e2e.db');
  const grantScript = path.join(REPO_ROOT, 'frontend/e2e/support/grant-character-spells.py');
  const args = [grantScript, dbPath, characterId, '--distance-ft', String(distanceFt)];
  if (movementFt != null) {
    args.push('--movement-ft', String(movementFt));
  }
  execFileSync(e2ePython, args, {
    cwd: REPO_ROOT,
    stdio: 'pipe',
  });
}

test.describe.configure({ mode: 'serial' });

test('cs combat rail shows OA hint when engine reports retreat risk in melee', async ({ page, request }, testInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 430, height: 560 });
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 41_000 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId, { language_code: 'cs' });
  await mockTelegramWebApp(page, initData);
  await page.addInitScript(() => {
    try {
      localStorage.setItem('app_locale', 'cs');
    } catch {
      /* ignore */
    }
  });
  const token = await apiTelegramToken(request, initData);
  const created = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Melee OA rail',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  const fighter = await created.json() as { id: string };
  await startCellarCombat(request, token, fighter.id, 'goblin scout');
  patchE2ECombatDistance(fighter.id, 5, 25);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const battlefieldTrack = combat.getByTestId('combat-battlefield-track');
  await expect(battlefieldTrack).toHaveAttribute('data-distance-ft', '5');
  await expect(battlefieldTrack).toHaveAttribute('data-in-melee', 'true');

  const state = await fetchCharacterState(request, token, fighter.id);
  expect(state.combat_tactics?.foe_opportunity_attack_risk).toBe(true);
  await expect(battlefieldTrack).toHaveAttribute('data-oa-risk', 'true');
  await expect(combat.getByTestId('combat-battlefield-oa-hint')).toBeVisible();
  await ensureCombatDeckTab(page, 'abilities');
  const deckOa = page.getByRole('group', { name: /combat actions|bojové akce/i });
  const stepBackOa = deckOa.locator('[data-combat-action-id="step_back"]');
  await expect(stepBackOa.getByTestId('combat-tactic-oa-badge')).toBeVisible();
});

test('combat rail shows disengage-safe badge when engine sets disengaged', async ({ page, request }, testInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 430, height: 560 });
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 42_000 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  const token = await apiTelegramToken(request, initData);
  const created = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Disengage rail',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  const fighter = await created.json() as { id: string };
  await startCellarCombat(request, token, fighter.id, 'goblin scout');
  patchE2ECombatDistance(fighter.id, 5, 25);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const battlefieldTrack = combat.getByTestId('combat-battlefield-track');
  await expect(battlefieldTrack).toHaveAttribute('data-oa-risk', 'true');
  await expect(combat.getByTestId('combat-battlefield-oa-hint')).toBeVisible();

  await clickCombatActionIdAwaitState(page, 'disengage', {
    request,
    token,
    characterId: fighter.id,
    label: 'disengage_rail',
  });
  await waitForGameScreenIdle(page);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, fighter.id);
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
  await ensureCombatDeckTab(page, 'abilities');
  const stepBack = deck.locator('[data-combat-action-id="step_back"]');
  await expect(stepBack).toBeEnabled();
  const stepTitle = (await stepBack.getAttribute('title')) ?? '';
  expect(stepTitle.toLowerCase()).not.toContain('opportunity attack');
  const tacticIds = await deck.locator('[data-combat-action-id]').evaluateAll(nodes =>
    nodes.map(n => n.getAttribute('data-combat-action-id')).filter(Boolean),
  );
  const movementOrder = tacticIds.filter(id =>
  ['advance', 'disengage', 'step_back', 'sprint', 'defend'].includes(id ?? ''),
  );
  const disengageIdx = movementOrder.indexOf('disengage');
  const stepBackIdx = movementOrder.indexOf('step_back');
  expect(disengageIdx).toBeGreaterThan(-1);
  expect(stepBackIdx).toBeGreaterThan(-1);
  expect(disengageIdx).toBeGreaterThan(stepBackIdx);
});

test('cs combat UI shows kobold at 18 m and updates after Advance', async ({ page, request }, testInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 430, height: 560 });
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 40_000 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId, { language_code: 'cs' });
  await mockTelegramWebApp(page, initData);
  await page.addInitScript(() => {
    try {
      localStorage.setItem('app_locale', 'cs');
    } catch {
      /* ignore */
    }
  });
  const token = await apiTelegramToken(request, initData);
  const created = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Metres kobold',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  const fighter = await created.json() as { id: string };
  await startCellarCombat(request, token, fighter.id, 'goblin scout');
  patchE2ECombatDistance(fighter.id, 60);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await syncPlayScreen(page);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const battlefieldTrack = combat.getByTestId('combat-battlefield-track');
  await expect(battlefieldTrack).toBeVisible();
  await expect(battlefieldTrack).toHaveAttribute('data-distance-ft', '60');
  await expect(battlefieldTrack).toHaveAttribute('data-in-melee', 'false');
  await expect(combat.getByTestId('combat-battlefield-move-band')).toBeVisible();
  const targetContext = combat.getByTestId('combat-action-target-context');
  await expect(targetContext).toContainText(csMetres('18'));
  await expect(combat.locator('.combat-battlefield-caption')).toContainText(csMetres('18'));

  const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
  await ensureCombatDeckTab(page, 'abilities');
  const advance = deck.locator('[data-combat-action-id="advance"]');
  await expect(advance).toBeEnabled();
  await expect(advance.getByTestId('combat-tactic-range-badge')).toBeVisible();
  await ensureCombatDeckTab(page, 'weapons');
  const attack = deck.locator('[data-combat-action-id="attack"]');
  await expect(attack.getByTestId('combat-tactic-range-badge')).toBeVisible();
  await ensureCombatDeckTab(page, 'abilities');
  const stream = playStreamResponse(page);
  await advance.click();
  await stream;
  await waitForGameScreenIdle(page);

  const state = await fetchCharacterState(request, token, fighter.id);
  const distFt = state.combat_tactics?.distance_ft ?? state.combat_distance_ft ?? 0;
  const moveRemainingFt =
    state.combat_tactics?.movement_remaining_ft ?? state.combat_movement_remaining_ft ?? 0;
  expect(distFt).toBeLessThan(50);
  expect(distFt).toBeGreaterThan(5);
  expect(moveRemainingFt).toBeGreaterThan(0);
  expect(moveRemainingFt).toBeLessThan(30);
  await expect(battlefieldTrack).toHaveAttribute('data-distance-ft', String(distFt));
  const inMeleeAfterAdvance = distFt <= 5;
  await expect(battlefieldTrack).toHaveAttribute('data-in-melee', inMeleeAfterAdvance ? 'true' : 'false');
  if (inMeleeAfterAdvance && moveRemainingFt > 0) {
    const engineOaRisk = state.combat_tactics?.foe_opportunity_attack_risk;
    const oaRiskAttr = await battlefieldTrack.getAttribute('data-oa-risk');
    if (engineOaRisk === true || engineOaRisk === false) {
      expect(oaRiskAttr).toBe(engineOaRisk ? 'true' : 'false');
    } else {
      expect(oaRiskAttr === 'true' || oaRiskAttr === 'false').toBe(true);
    }
    if (oaRiskAttr === 'true') {
      await expect(combat.getByTestId('combat-battlefield-oa-hint')).toBeVisible();
    }
  }
  const moveBand = combat.getByTestId('combat-battlefield-move-band');
  await expect(moveBand).toBeVisible();
  await expect(targetContext).toContainText(new RegExp(`13,5${CS_METRE}|12${CS_METRE}|10,5${CS_METRE}`));
  const battlefieldCaption = combat.locator('.combat-battlefield-caption');
  const distanceLabel = battlefieldCaption.locator('.combat-battlefield-distance strong').first();
  const distanceText = (await distanceLabel.textContent())?.trim() ?? '';
  expect(distanceText.length).toBeGreaterThan(0);
  const tacticsStrip = combat.locator('.combat-tactics-strip');
  const movementLine = tacticsStrip.locator('.combat-tactics-line').filter({ hasText: /Zbývá pohybu/i });
  await expect(movementLine).toBeVisible();
  const movementStrong = movementLine.locator('strong');
  const movementText = (await movementStrong.textContent())?.trim() ?? '';
  expect(movementText.length).toBeGreaterThan(0);
  const battlefieldMovement = combat.getByTestId('combat-battlefield-movement');
  await expect(battlefieldMovement).toBeVisible();
  const battlefieldMovementStrong = battlefieldMovement.locator('strong');
  await expect(battlefieldMovementStrong).toHaveText(movementText);

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const reloaded = await fetchCharacterState(request, token, fighter.id);
  const distAfterReload = reloaded.combat_tactics?.distance_ft ?? reloaded.combat_distance_ft ?? 0;
  const moveAfterReload =
    reloaded.combat_tactics?.movement_remaining_ft ?? reloaded.combat_movement_remaining_ft ?? 0;
  expect(distAfterReload).toBe(distFt);
  expect(moveAfterReload).toBe(moveRemainingFt);
  await expect(distanceLabel).toHaveText(distanceText);
  await expect(movementStrong).toHaveText(movementText);
  await expect(combat.getByTestId('combat-battlefield-movement').locator('strong')).toHaveText(movementText);
  await expect(battlefieldTrack).toHaveAttribute('data-distance-ft', String(distAfterReload));
  await expect(targetContext).toContainText(new RegExp(`13,5${CS_METRE}|12${CS_METRE}|10,5${CS_METRE}`));
});
