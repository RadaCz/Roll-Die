/**
 * Harness bard: Vicious Mockery failed save surfaces the mockery disadvantage chip.
 * MVP creation has no bard — fighter API + DB grant + cellar combat fixture.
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
  settleCombatEconomyForMainAction,
  startCellarCombat,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import { dismissTurnMomentIfPresent } from './chapter-one-complete-ui-helpers.ts';
import { pinNextE2eMonsterSaveFail } from './echo-ward-ui-helpers.ts';
import { apiTelegramToken, mockTelegramWebApp, signedTelegramInitData } from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const BARD_NAME = 'Lyra Mock';

function patchE2EBardVm(characterId: string) {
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
      'bard',
      'Vicious Mockery',
      '--distance-ft',
      '30',
    ],
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
}

test('Bard Vicious Mockery shows disadvantage chip on a failed save', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.bardViciousMockery);
  const token = await apiTelegramToken(request, initData);
  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: BARD_NAME,
      race: 'human',
      character_class: 'fighter',
      abilities: {
        strength: 14,
        dexterity: 12,
        constitution: 13,
        intelligence: 10,
        wisdom: 10,
        charisma: 16,
      },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await startCellarCombat(request, token, characterId);
  patchE2EBardVm(characterId);
  await waitForPlayerCombatTurn(request, token, characterId);
  await resolvePendingReactionForE2E(request, token, characterId);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.evaluate((id) => localStorage.setItem('active_character_id', id), characterId);
  await refreshCombatUiAfterFixtureMutation(page, request, token, characterId);
  await dismissTurnMomentIfPresent(page);

  const ready = await settleCombatEconomyForMainAction(page, request, token, characterId);
  const state = await fetchCharacterState(request, token, characterId);
  expect(state.character_class).toBe('bard');
  expect(state.name).toBe(BARD_NAME);
  expect(state.known_spells ?? []).toContain('Vicious Mockery');
  expect(await combatActionIdEnabled(page, 'spell-Vicious Mockery')).toBe(true);

  await pinNextE2eMonsterSaveFail(request, token, characterId);
  await clickCombatActionIdAwaitState(page, 'spell-Vicious Mockery', {
    request,
    token,
    characterId,
    state: ready,
    label: 'cast_vicious_mockery',
  });
  await syncPlayScreen(page);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  const saveBeat = flattenResolutionBeats(events).find(
    beat => beat.kind === 'spell_damage' && /vicious mockery/i.test(String(beat.spell_name ?? '')),
  );
  expect(saveBeat?.mockery_disadvantage, 'Failed save should carry mockery_disadvantage').toBe(true);
  await expect(
    page.locator('.combat-result-chip', {
      hasText: /disadvantage on the foe's next attack|nevýhoda k dalšímu útoku protivníka/i,
    }),
  ).toBeVisible({ timeout: 15_000 });
});