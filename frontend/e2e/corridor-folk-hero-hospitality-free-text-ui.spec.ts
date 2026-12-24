/**
 * Sunken Corridor — folk hero background via Czech free text (not chip label).
 * Seeded travel; typed CS hospitality phrase. Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterEvents,
  fetchCharacterState,
  refreshAdventureUiAfterFixtureMutation,
  travelToLocation,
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

const CZECH_HOSPITALITY_PHRASE = 'Spolehnu na lidovou pohostinnost.';

test('Sunken Corridor: folk hero Czech free text unlocks Mara warning', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(120_000);
  const telegramId = E2E_TELEGRAM_ID.corridorFolkHeroHospitalityFreeText + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Jana',
      race: 'human',
      character_class: 'fighter',
      background: 'folk_hero',
      class_skills: ['Athletics', 'Insight'],
      abilities: { strength: 14, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 12, charisma: 14 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await setPlayLanguage(page, 'cs');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await submitAdventureAction(page, CZECH_HOSPITALITY_PHRASE);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(
      snap.quest_flags?.bg_folk_hero_hospitality_used && snap.quest_flags?.mara_warned,
    );
  }, { timeout: 60_000 }).toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 30);
  expect(
    events.some(row => /mara|pohostinnost|hospitality|stalker|chodb/i.test(`${row.action ?? ''} ${row.result ?? ''}`)),
  ).toBeTruthy();

  const beat = page.locator('.journal-beat').last();
  await expect(beat.locator('.journal-narration')).toContainText(/mara|pohostinnost|hospitality|stalker/i, {
    timeout: 15_000,
  });
});