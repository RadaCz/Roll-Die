/**
 * Sunken Corridor waterway stalker — Light spell coaching (not class-forced listen).
 * Seeded: API cleric + Mara warning + journal reload. Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterState,
  refreshAdventureUiAfterFixtureMutation,
  postGameAction,
  travelToLocation,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  mockTelegramWebApp,
  signedTelegramInitData,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

test('Sunken Corridor: cleric with Light sees stalker Light coaching after Mara warning', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.corridorClericStalkerLight + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Sister Lumen',
      race: 'human',
      character_class: 'cleric',
      divine_domain: 'life',
      cantrips: ['Light', 'Guidance', 'Sacred Flame'],
      abilities: { strength: 10, dexterity: 10, constitution: 14, intelligence: 10, wisdom: 16, charisma: 12 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await postGameAction(request, token, characterId, 'talk to Mara about the waterway danger');

  const apiState = await fetchCharacterState(request, token, characterId);
  expect(apiState.quest_flags?.mara_warned || apiState.quest_flags?.heard_waterway_danger).toBeTruthy();
  const interactionIds = new Set(
    [
      ...(apiState.scene_package?.interactions ?? []),
      ...(apiState.scene_package?.ui_suggestions ?? []),
    ].map(row => row.interaction_id),
  );
  expect(interactionIds.has('corridor.face_stalker_light')).toBe(true);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  const hint = page.getByTestId('play-class-capability-hint');
  await expect(hint).toContainText(/Light|Světlo/i, { timeout: 30_000 });

  await expect(
    page.locator('button.suggested-chip[data-interaction-id="corridor.face_stalker_light"]').first(),
  ).toBeVisible({ timeout: 45_000 });
});