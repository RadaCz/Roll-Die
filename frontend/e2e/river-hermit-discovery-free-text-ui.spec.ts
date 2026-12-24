/**
 * Underground River — hermit background via Czech free text (not chip label).
 * Seeded travel; typed CS discovery phrase. Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterEvents,
  fetchCharacterState,
  leaveCombatIfNeeded,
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

const CZECH_DISCOVERY_PHRASE = 'Vzpomenu na poustevnické zjevení.';

test('Underground River: hermit Czech free text unlocks ferry revelation', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(120_000);
  const telegramId = E2E_TELEGRAM_ID.riverHermitDiscoveryFreeText + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Tomáš',
      race: 'human',
      character_class: 'fighter',
      background: 'hermit',
      class_skills: ['Athletics', 'Insight'],
      abilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 16, charisma: 10 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await travelToLocation(request, token, characterId, 'The Underground River');
  await leaveCombatIfNeeded(request, token, characterId, 40);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await setPlayLanguage(page, 'cs');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Underground River|Podzemní/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await submitAdventureAction(page, CZECH_DISCOVERY_PHRASE);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(snap.quest_flags?.bg_hermit_discovery_used && snap.quest_flags?.hermit_river_revelation);
  }, { timeout: 60_000 }).toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 30);
  expect(
    events.some(row => /ferry|poustevn|hermit|řetěz|discovery/i.test(`${row.action ?? ''} ${row.result ?? ''}`)),
  ).toBeTruthy();

  const beat = page.locator('.journal-beat').last();
  await expect(beat.locator('.journal-narration')).toContainText(/ferry|poustevn|hermit|řetěz|discovery/i, {
    timeout: 15_000,
  });
});