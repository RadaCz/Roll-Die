/**
 * Default cleric in a cellar fight while standing: spell deck disables Spare the Dying
 * with the same denial as resolve; typed cast still names that nothing changes.
 * Auth and character reads only. Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import { fetchCharacterState, postGameAction, syncPlayScreen } from './chapter-one-e2e-helpers.ts';
import {
  clickOverviewResume,
  dismissTurnMomentIfPresent,
  submitAdventureAction,
} from './chapter-one-complete-ui-helpers.ts';
import {
  apiTelegramToken,
  completeWizardCleric,
  mockTelegramWebApp,
  signedTelegramInitData,
  waitForAdventureComposerIdle,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';

const CLERIC_NAME = 'Nia';

test('Spare the Dying names that it does nothing while you are standing', async ({ page, request }) => {
  test.setTimeout(180_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.clericSpareDying);
  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await completeWizardCleric(page, CLERIC_NAME);
  await waitForAdventureComposerReady(page);

  const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
  expect(characterId).toBeTruthy();
  const token = await apiTelegramToken(request, initData);
  let state = await fetchCharacterState(request, token, characterId!);
  expect(state.character_class).toBe('cleric');
  expect(state.name).toBe(CLERIC_NAME);
  expect(state.prepared_spells ?? []).toContain('Spare the Dying');
  const hpBefore = state.hp;

  for (let attempt = 0; attempt < 30 && !state.in_combat; attempt += 1) {
    await submitAdventureAction(page, 'look around');
    state = await fetchCharacterState(request, token, characterId!);
    if (state.in_combat) break;
    await waitForAdventureComposerIdle(page);
  }
  expect(state.in_combat, 'Expected a cellar encounter so Spare the Dying can be cast').toBeTruthy();
  await syncPlayScreen(page);
  await dismissTurnMomentIfPresent(page);

  const hub = page.getByTestId('combat-deck-tab-spells');
  await expect(hub).toBeVisible({ timeout: 15_000 });
  if ((await hub.getAttribute('aria-selected')) !== 'true') {
    await hub.click();
  }
  state = await fetchCharacterState(request, token, characterId!);
  const spell = page.locator('[data-combat-action-id="spell-Spare the Dying"]');
  await expect(spell).toBeDisabled({ timeout: 15_000 });
  const reason = spell.locator('.combat-action-reason');
  await expect(reason).toBeVisible();
  await expect(reason).toHaveText(
    /still standing|Ty stojíš|0 hit points|0 HP/i,
  );

  const spareRow = (state.combat_tactics?.spells ?? []).find(
    row => row.name === 'Spare the Dying',
  );
  expect(spareRow?.can_cast).toBe(false);
  expect(spareRow?.denial ?? '').toMatch(/still standing|stojíš|0 hit points/i);

  await postGameAction(request, token, characterId!, 'cast Spare the Dying');
  const cast = await fetchCharacterState(request, token, characterId!);
  expect(cast.hp).toBe(hpBefore);

  await page.reload();
  await clickOverviewResume(page);
  await syncPlayScreen(page);
  await expect(page.getByRole('region', { name: /Latest combat beat|Poslední bojový moment/i })).toContainText(
    /Spare the Dying: no effect while you are standing|Ušetření umírajícího: dokud stojíš, nic se nemění/i,
    { timeout: 15_000 },
  );

  await page.reload();
  await clickOverviewResume(page);
  await syncPlayScreen(page);
  const kept = await fetchCharacterState(request, await apiTelegramToken(request, initData), characterId!);
  expect(kept.name).toBe(CLERIC_NAME);
  expect(kept.hp).toBe(hpBefore);
  expect(kept.prepared_spells ?? []).toContain('Spare the Dying');
});
