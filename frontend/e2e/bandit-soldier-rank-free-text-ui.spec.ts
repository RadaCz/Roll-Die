/**
 * Bandit Camp — soldier background via Czech free text (not chip label, not class social).
 * Seeded travel to camp; Mini App composer proves DM routes to background_feature engine.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterState,
  refreshAdventureUiAfterFixtureMutation,
  postGameAction,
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

const CZECH_RANK_PHRASE = 'Uplatním vojenskou hodnost u velitele.';

test('Bandit Camp: soldier Czech free text invokes military rank — layout flag persists', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.banditSoldierRankFreeText + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Hektor',
      race: 'human',
      character_class: 'fighter',
      background: 'soldier',
      class_skills: ['Perception', 'Survival'],
      abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 12, charisma: 10 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await travelToLocation(request, token, characterId, 'The Shrine of the Forgotten');
  await travelToLocation(request, token, characterId, 'The Goblin Market');
  await travelToLocation(request, token, characterId, 'The Bandit Camp');
  await postGameAction(request, token, characterId, 'inspect the bounty notice');

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await setPlayLanguage(page, 'cs');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Bandit Camp|Tábor banditů/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await submitAdventureAction(page, CZECH_RANK_PHRASE);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(snap.quest_flags?.bg_soldier_rank_used && snap.quest_flags?.soldier_bandit_layout);
  }, { timeout: 60_000 }).toBe(true);

  const beat = page.locator('.journal-beat').last();
  await expect(beat.locator('.journal-narration')).toContainText(/hodnost|insignia|salut/i, {
    timeout: 15_000,
  });
});