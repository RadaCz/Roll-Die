/**
 * Harness wizard: Acid Splash with an adjacent foe surfaces the secondary splash chip.
 * Fighter API + DB grant + hobgoblin/adjacent-goblin fixture.
 * Auth/state reads only. Playwright ≠ Telegram WebView.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  combatActionIdEnabled,
  fetchCharacterEvents,
  fetchCharacterState,
  flattenResolutionBeats,
  refreshCombatUiAfterFixtureMutation,
  resolvePendingReactionForE2E,
  seedCellarHobgoblinAcidSplashCombat,
  settleCombatEconomyForMainAction,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import { dismissTurnMomentIfPresent } from './chapter-one-complete-ui-helpers.ts';
import { pinNextE2eMonsterSaveFail } from './echo-ward-ui-helpers.ts';
import { apiTelegramToken, mockTelegramWebApp, signedTelegramInitData } from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const WIZARD_NAME = 'Sera Acid';

function patchE2EWizardAcidSplash(characterId: string) {
  const dbDir = process.env.E2E_DATABASE_DIRECTORY;
  const e2ePython = process.env.E2E_PYTHON;
  if (!dbDir || !e2ePython) {
    throw new Error('E2E_DATABASE_DIRECTORY and E2E_PYTHON must be set');
  }
  const dbPath = path.join(dbDir, 'e2e.db');
  const grantScript = path.join(REPO_ROOT, 'frontend/e2e/support/grant-character-spells.py');
  execFileSync(
    e2ePython,
    [
      grantScript,
      dbPath,
      characterId,
      '--character-class',
      'wizard',
      'Acid Splash',
      '--distance-ft',
      '30',
    ],
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
}

test('Wizard Acid Splash shows adjacent foe splash chip', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.wizardAcidSplash);
  const token = await apiTelegramToken(request, initData);
  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: WIZARD_NAME,
      race: 'human',
      character_class: 'fighter',
      abilities: {
        strength: 10,
        dexterity: 12,
        constitution: 13,
        intelligence: 18,
        wisdom: 10,
        charisma: 8,
      },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await seedCellarHobgoblinAcidSplashCombat(request, token, characterId);
  patchE2EWizardAcidSplash(characterId);
  await waitForPlayerCombatTurn(request, token, characterId);
  await resolvePendingReactionForE2E(request, token, characterId);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.evaluate((id) => localStorage.setItem('active_character_id', id), characterId);
  await refreshCombatUiAfterFixtureMutation(page, request, token, characterId);
  await dismissTurnMomentIfPresent(page);

  const ready = await settleCombatEconomyForMainAction(page, request, token, characterId);
  const state = await fetchCharacterState(request, token, characterId);
  expect(state.character_class).toBe('wizard');
  expect(state.name).toBe(WIZARD_NAME);
  expect(state.known_spells ?? []).toContain('Acid Splash');
  expect(state.combat_adjacent_enemy?.template_key).toBe('goblin');
  expect(/hobgoblin/i.test(state.combatant?.name ?? '')).toBe(true);
  expect(await combatActionIdEnabled(page, 'spell-Acid Splash')).toBe(true);

  await pinNextE2eMonsterSaveFail(request, token, characterId);
  await pinNextE2eMonsterSaveFail(request, token, characterId);
  await clickCombatActionIdAwaitState(page, 'spell-Acid Splash', {
    request,
    token,
    characterId,
    state: ready,
    label: 'cast_acid_splash',
  });
  await syncPlayScreen(page);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  const splashBeat = flattenResolutionBeats(events).find(
    beat =>
      /acid splash/i.test(String(beat.spell_name ?? '')) && beat.splash_secondary === true,
  );
  expect(splashBeat, 'Acid Splash must record adjacent splash on a save beat').toBeTruthy();
  await expect(
    page.locator('.combat-result-chip', {
      hasText: /Acid splashes an adjacent foe|Kyselina zasáhla i sousedního protivníka/i,
    }),
  ).toBeVisible({ timeout: 15_000 });
});