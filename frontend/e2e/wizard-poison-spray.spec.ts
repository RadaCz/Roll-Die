/**
 * Harness wizard: Poison Spray save beat surfaces the Constitution range rider chip.
 * Fighter API + DB grant + animated armor fixture (survives max save-fail spray).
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
  seedCellarAnimatedArmorCombat,
  settleCombatEconomyForMainAction,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import { dismissTurnMomentIfPresent } from './chapter-one-complete-ui-helpers.ts';
import { pinNextE2eMonsterSaveFail } from './echo-ward-ui-helpers.ts';
import { apiTelegramToken, mockTelegramWebApp, signedTelegramInitData } from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const WIZARD_NAME = 'Vera Poison';

function patchE2EWizardPoisonSpray(characterId: string) {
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
      'Poison Spray',
      '--distance-ft',
      '10',
    ],
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
}

test('Wizard Poison Spray shows constitution save rider chip', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.wizardPoisonSpray);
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

  await seedCellarAnimatedArmorCombat(request, token, characterId);
  patchE2EWizardPoisonSpray(characterId);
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
  expect(state.known_spells ?? []).toContain('Poison Spray');
  expect(/animated armor/i.test(state.combatant?.name ?? '')).toBe(true);
  expect(await combatActionIdEnabled(page, 'spell-Poison Spray')).toBe(true);

  await pinNextE2eMonsterSaveFail(request, token, characterId);
  await clickCombatActionIdAwaitState(page, 'spell-Poison Spray', {
    request,
    token,
    characterId,
    state: ready,
    label: 'cast_poison_spray',
  });
  await syncPlayScreen(page);

  const afterCast = await fetchCharacterState(request, token, characterId);
  expect(afterCast.in_combat, 'Foe must survive so combat chips stay mounted').toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  const saveBeat = flattenResolutionBeats(events).find(
    beat =>
      beat.kind === 'spell_damage' && /poison spray/i.test(String(beat.spell_name ?? '')),
  );
  expect(saveBeat, 'Poison Spray must record a save damage beat').toBeTruthy();
  expect(saveBeat?.poison_spray, 'Save beat should carry poison_spray rider').toBe(true);
  await expect(
    page.locator('.combat-result-chip', {
      hasText: /Constitution save, 10 ft range|záchrana na Odolnost, dosah 10 stop/i,
    }),
  ).toBeVisible({ timeout: 15_000 });
});