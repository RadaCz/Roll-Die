/**
 * Vault of Echoes — sage background via Czech free text (not chip label).
 * Bell quest + vault unlock via API; typed CS research phrase. Playwright ≠ WebView.
 */
import { expect, test } from '@playwright/test';
import {
  completeBellQuestViaEngine,
  fetchCharacterEvents,
  fetchCharacterState,
  leaveCombatIfNeeded,
  refreshAdventureUiAfterFixtureMutation,
  travelToLocation,
  unlockVaultViaCaldusAfterBell,
} from './chapter-one-e2e-helpers.ts';
import { submitAdventureAction } from './chapter-one-complete-ui-helpers.ts';
import {
  apiTelegramToken,
  mockTelegramWebApp,
  signedTelegramInitData,
  setPlayLanguage,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const CZECH_RESEARCH_PHRASE = 'Použiji výzkum z nápisů v kryptě.';

test('Vault of Echoes: sage Czech free text unlocks Warden toll lore', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.vaultSageResearchFreeText + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Eliška',
      race: 'human',
      character_class: 'fighter',
      background: 'sage',
      class_skills: ['Athletics', 'Insight'],
      abilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 14, wisdom: 14, charisma: 10 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await completeBellQuestViaEngine(request, token, characterId);
  await unlockVaultViaCaldusAfterBell(request, token, characterId);
  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await travelToLocation(request, token, characterId, 'The Vault of Echoes');
  await leaveCombatIfNeeded(request, token, characterId, 50);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await setPlayLanguage(page, 'cs');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Vault of Echoes|Krypt echa/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await submitAdventureAction(page, CZECH_RESEARCH_PHRASE);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(snap.quest_flags?.bg_sage_researcher_used && snap.quest_flags?.sage_vault_toll_lore);
  }, { timeout: 60_000 }).toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  expect(
    events.some(row => /warden|toll|výzkum|researcher|krypt/i.test(`${row.action ?? ''} ${row.result ?? ''}`)),
  ).toBeTruthy();

  const beat = page.locator('.journal-beat').last();
  await expect(beat.locator('.journal-narration')).toContainText(/warden|toll|výzkum|researcher|bell chorus/i, {
    timeout: 15_000,
  });
});