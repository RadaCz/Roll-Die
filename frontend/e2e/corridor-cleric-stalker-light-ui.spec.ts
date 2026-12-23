/**
 * Sunken Corridor waterway stalker — mechanical Light + Perception path via Mini App chip.
 * Seeded: API cleric + Mara warning; UI click resolves stalker (trail or spook), persists on reload.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  CORRIDOR_STALKER_OUTCOME_BEAT_MATCH,
  fetchCharacterEvents,
  fetchCharacterState,
  flattenResolutionBeats,
  journalHasResolutionBeat,
  refreshAdventureUiAfterFixtureMutation,
  postGameAction,
  travelToLocation,
} from './chapter-one-e2e-helpers.ts';
import { pinNextE2eSkillSuccess } from './echo-ward-ui-helpers.ts';
import {
  apiTelegramToken,
  mockTelegramWebApp,
  playStreamResponse,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForAdventureComposerIdle,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

test('Sunken Corridor: cleric casts Light on stalker via chip — trail, journal, reload', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.corridorClericStalkerLight + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  let token = await apiTelegramToken(request, initData);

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

  let apiState = await fetchCharacterState(request, token, characterId);
  expect(apiState.quest_flags?.mara_warned || apiState.quest_flags?.heard_waterway_danger).toBeTruthy();
  expect(
    [
      ...(apiState.scene_package?.interactions ?? []),
      ...(apiState.scene_package?.ui_suggestions ?? []),
    ].some(row => row.interaction_id === 'corridor.face_stalker_light'),
  ).toBe(true);

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  await pinNextE2eSkillSuccess(request, token, characterId);
  const lightChip = page.locator(
    'button.suggested-chip[data-interaction-id="corridor.face_stalker_light"]',
  ).first();
  await expect(lightChip).toBeVisible({ timeout: 45_000 });
  const stream = playStreamResponse(page);
  await lightChip.click();
  await stream;
  await waitForAdventureComposerIdle(page);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(
      snap.quest_flags?.stalker_trail_found || snap.quest_flags?.corridor_stalker_spooked,
    );
  }, { timeout: 60_000 }).toBe(true);

  apiState = await fetchCharacterState(request, token, characterId);
  expect(apiState.quest_flags?.stalker_trail_found, 'pinned Perception should mark shrine trail').toBe(true);
  expect(apiState.quest_flags?.shrine_trail_noted).toBe(true);

  const events = await fetchCharacterEvents(request, token, characterId, 40);
  expect(journalHasResolutionBeat(events, CORRIDOR_STALKER_OUTCOME_BEAT_MATCH)).toBe(true);
  const beats = flattenResolutionBeats(events);
  const stalkerBeat = beats.find(b => CORRIDOR_STALKER_OUTCOME_BEAT_MATCH(b));
  expect(stalkerBeat?.success).toBe(true);

  const lastBeat = page.locator('.journal-beat').last();
  await expect(lastBeat.locator('.journal-narration')).toContainText(
    /Light|bright light|shrine|světlo|svatyn/i,
    { timeout: 15_000 },
  );

  await reloadAndSyncTelegramToken(page, initData);
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  await waitForAdventureComposerReady(page);
  const afterReload = await fetchCharacterState(request, token, characterId);
  expect(afterReload.quest_flags?.stalker_trail_found).toBe(true);

  const interactionIds = new Set(
    [
      ...(afterReload.scene_package?.interactions ?? []),
      ...(afterReload.scene_package?.ui_suggestions ?? []),
    ].map(row => row.interaction_id),
  );
  expect(
    interactionIds.has('corridor.follow_stalker_trail'),
    'success should expose follow-trail travel without removing player choice',
  ).toBe(true);
  expect(interactionIds.has('corridor.face_stalker_light')).toBe(false);
});