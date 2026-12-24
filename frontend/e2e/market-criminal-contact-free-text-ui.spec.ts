/**
 * Goblin Market — criminal background via Czech free text (not chip label).
 * Seeded travel; typed CS contact phrase. Playwright ≠ Telegram WebView.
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

const CZECH_CONTACT_PHRASE = 'Využiji kontakt z podsvětí u stánku.';

test('Goblin Market: criminal Czech free text unlocks bell rumor', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(120_000);
  const telegramId = E2E_TELEGRAM_ID.marketCriminalContactFreeText + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Marek',
      race: 'human',
      character_class: 'fighter',
      background: 'criminal',
      class_skills: ['Athletics', 'Insight'],
      abilities: { strength: 10, dexterity: 16, constitution: 12, intelligence: 10, wisdom: 12, charisma: 14 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await travelToLocation(request, token, characterId, 'The Shrine of the Forgotten');
  await travelToLocation(request, token, characterId, 'The Goblin Market');

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await setPlayLanguage(page, 'cs');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Goblin Market|Gobliní trh/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await submitAdventureAction(page, CZECH_CONTACT_PHRASE);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(snap.quest_flags?.bg_criminal_contact_used && snap.quest_flags?.bell_market_rumor);
  }, { timeout: 60_000 }).toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 30);
  expect(
    events.some(row => /kontakt|contact|nib|zvon/i.test(`${row.action ?? ''} ${row.result ?? ''}`)),
  ).toBeTruthy();

  const beat = page.locator('.journal-beat').last();
  await expect(beat.locator('.journal-narration')).toContainText(/kontakt|contact|nib|podsvět/i, {
    timeout: 15_000,
  });
});