/**
 * Harness wizard: Chill Touch surviving hit surfaces the healing-block chip.
 * MVP creation spell swap is not required — fighter API + DB grant + cellar goblin fixture.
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
  seedCellarGoblinCombat,
  settleCombatEconomyForMainAction,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import { dismissTurnMomentIfPresent } from './chapter-one-complete-ui-helpers.ts';
import { apiTelegramToken, mockTelegramWebApp, signedTelegramInitData } from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const WIZARD_NAME = 'Fenn Chill';

function patchE2EWizardChillTouch(characterId: string) {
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
      'Chill Touch',
      '--distance-ft',
      '5',
    ],
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
}

test('Wizard Chill Touch shows healing block chip on a surviving hit', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.wizardChillTouch);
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

  await seedCellarGoblinCombat(request, token, characterId);
  patchE2EWizardChillTouch(characterId);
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
  expect(state.known_spells ?? []).toContain('Chill Touch');
  expect(await combatActionIdEnabled(page, 'spell-Chill Touch')).toBe(true);

  await clickCombatActionIdAwaitState(page, 'spell-Chill Touch', {
    request,
    token,
    characterId,
    state: ready,
    label: 'cast_chill_touch',
  });
  await syncPlayScreen(page);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  const attackBeat = flattenResolutionBeats(events).find(
    beat => beat.kind === 'attack' && /chill touch/i.test(String(beat.spell_name ?? '')),
  );
  expect(attackBeat?.outcome, 'Chill Touch must resolve an attack beat').toBe('hit');
  expect(attackBeat?.chill_touch_healing_blocked, 'Surviving hit should carry healing block').toBe(true);
  await expect(
    page.locator('.combat-result-chip', {
      hasText: /cannot regain HP until your next turn|nezíská HP do tvého příštího tahu/i,
    }),
  ).toBeVisible({ timeout: 15_000 });
});