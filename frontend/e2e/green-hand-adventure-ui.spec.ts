/**
 * Green Hand adventure UI playpass (post–Chapter One coda seed).
 * Chips + composer: evidence-first GH spine (persuade → manifests → seals → deals) →
 * Echo accept → crypt bind → Mara pier
 * → Forgotten Crypt → study → disarm → bind → shrine charm residue → Mara pilgrim pier.
 * Reload mid-path proves persistence. Auth + read-only verify; seed only for coda entry.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterEvents,
  fetchCharacterState,
  refreshAdventureUiAfterFixtureMutation,
  resolveAbilityChoiceIfPresent,
} from './chapter-one-e2e-helpers.ts';
import {
  assertEchoWarningCharmResiduePayoff,
  bindEchoWardPreserveWarning,
  clickSuggestedChip,
  countInventoryItem,
  disarmEchoGlyphTrap,
  travelEchoWardGraphToShrine,
} from './echo-ward-ui-helpers.ts';
import {
  apiTelegramToken,
  completeWizardWizardCaster,
  mockTelegramWebApp,
  playStreamResponse,
  signedTelegramInitData,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';
import { playGreenHandCampaignSpineToEchoAccept } from './campaign-ch1-green-hand-spine-ui-helpers.ts';

test('Green Hand: UI chips through Echo bind to Mara pilgrim pier', async ({ page, request }, testInfo) => {
  test.setTimeout(600_000);
  const telegramId = E2E_TELEGRAM_ID.greenHandAdventure + testInfo.workerIndex;
  let token = await apiTelegramToken(request, signedTelegramInitData(telegramId));

  await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
  await page.goto('/');
  await completeWizardWizardCaster(page, 'Green Hand UI');

  const createResponse = await request.get(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const characters = (await createResponse.json()) as Array<{ id: string }>;
  const characterId = characters[0]?.id;
  expect(characterId).toBeTruthy();

  const seed = await request.post(
    `${E2E_API_BASE}/characters/${characterId}/__e2e/green-hand-post-coda`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  expect(seed.ok(), await seed.text()).toBeTruthy();

  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Shrine of the Forgotten|Svatyn/i,
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await waitForAdventureComposerReady(page);

  await playGreenHandCampaignSpineToEchoAccept(page, request, token, characterId);

  const ghDone = await fetchCharacterState(request, token, characterId);
  expect(ghDone.quest_flags?.echo_ward_quest_accepted).toBeTruthy();
  expect(ghDone.quest_flags?.green_hand_toll_persuaded || ghDone.quest_flags?.green_hand_vex_exposed).toBeTruthy();

  await clickSuggestedChip(page, /Set out for the Echo Ward|Echo Ward.*corridor|corridor.*Echo Ward/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Sunken Corridor|Potopen/i);

  await clickSuggestedChip(page, /Take the river route toward the Echo Ward|river route.*Echo/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Underground River|Podzem/i);

  await clickSuggestedChip(page, /Cross to the Forgotten Crypt|Forgotten Crypt/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Forgotten Crypt|Zapomenut/i);

  const streamRest = playStreamResponse(page);
  await page.getByRole('textbox').fill('take a short rest');
  await page.getByRole('textbox').press('Enter');
  await streamRest;
  await waitForAdventureComposerReady(page);

  const studyById = page.locator('button.suggested-chip[data-interaction-id="crypt.study_echo_ward"]');
  if (await studyById.first().isVisible().catch(() => false)) {
    await clickSuggestedChip(page, /Study the Echo Ward|study the Echo/i);
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.echo_ward_studied || s.quest_flags?.echo_ward_study_failed);
    }, { timeout: 90_000 }).toBe(true);
  }

  await resolveAbilityChoiceIfPresent(page);
  await disarmEchoGlyphTrap(page, request, token, characterId);

  await bindEchoWardPreserveWarning(page, request, token, characterId);

  const bound = await fetchCharacterState(request, token, characterId);
  expect(bound.quest_flags?.echo_ward_bound || bound.quest_flags?.echo_ward_complete).toBeTruthy();
  expect(countInventoryItem(bound.inventory, 'Echo warning charm')).toBeGreaterThanOrEqual(1);

  await travelEchoWardGraphToShrine(request, token, characterId);
  const shrineReloadInit = signedTelegramInitData(telegramId);
  const shrineTokenRef = { current: token };
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Shrine of the Forgotten|Svatyn/i,
    initData: shrineReloadInit,
    tokenRef: shrineTokenRef,
  });
  await assertEchoWarningCharmResiduePayoff(page, request, shrineTokenRef.current, characterId);
});

test('Green Hand landing: mobile agency, price ask, conditional pay', async ({ page, request }, testInfo) => {
  test.setTimeout(240_000);
  const telegramId = E2E_TELEGRAM_ID.greenHandAdventure + 40 + testInfo.workerIndex;
  let token = await apiTelegramToken(request, signedTelegramInitData(telegramId));

  await mockTelegramWebApp(page, signedTelegramInitData(telegramId));
  await page.goto('/');
  await completeWizardWizardCaster(page, 'Landing Agency UI');

  const createResponse = await request.get(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const characters = (await createResponse.json()) as Array<{ id: string }>;
  const characterId = characters[0]?.id;
  expect(characterId).toBeTruthy();

  // Post-coda seed is the existing GH entry harness; this path is not unseeded Ch1 proof.
  const seed = await request.post(
    `${E2E_API_BASE}/characters/${characterId}/__e2e/green-hand-post-coda`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  expect(seed.ok(), await seed.text()).toBeTruthy();

  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Shrine of the Forgotten|Svatyn/i,
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await waitForAdventureComposerReady(page);

  await clickSuggestedChip(page, /Ask Caldus about the Green Hand|Zelen(é|e) ruk|green hand toll/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.green_hand_quest_accepted);
  }, { timeout: 90_000 }).toBe(true);

  const streamMarket = playStreamResponse(page);
  await page.getByRole('textbox').fill('travel to The Goblin Market');
  await page.getByRole('textbox').press('Enter');
  await streamMarket;
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Goblin Market/i);

  await clickSuggestedChip(page, /Moonbroken Landing|Přístavišt/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Moonbroken Landing|Přístavišt/i);

  const streamSurvey = playStreamResponse(page);
  await page.getByRole('textbox').fill('survey the landing for false toll marks');
  await page.getByRole('textbox').press('Enter');
  await streamSurvey;
  await waitForAdventureComposerReady(page);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.moonbroken_landing_surveyed);
  }, { timeout: 90_000 }).toBe(true);

  await expect(page.getByRole('textbox')).toBeVisible();
  await expect(page.locator('button.suggested-chip[data-interaction-id="landing.ask_toll_price"]')).toBeVisible();
  await expect(page.locator('button.suggested-chip[data-interaction-id="landing.persuade_rell"]')).toBeVisible();
  await expect(page.locator('button.suggested-chip[data-interaction-id="landing.pay_toll"]')).toBeVisible();
  await expect(page.getByTestId('play-scene-illustration')).toBeVisible();
  const scene = page.getByTestId('adventure-scene-context');
  await expect(scene.getByTestId('play-situation-title')).toContainText(/cracked shrine bells/i);
  await expect(scene.getByTestId('play-situation-npc')).toContainText('Rell');
  await expect(scene.getByTestId('play-situation-risk')).toContainText(/false toll bars the pier/i);
  const illustration = page.getByTestId('play-scene-illustration');
  await illustration.scrollIntoViewIfNeeded();
  await expect(illustration).toBeVisible();
  const illustrationBox = await illustration.boundingBox();
  expect(illustrationBox?.height ?? 0).toBeGreaterThanOrEqual(96);

  const goldBefore = (await fetchCharacterState(request, token, characterId)).gold ?? 0;
  const streamAsk = playStreamResponse(page);
  await page.getByRole('textbox').fill('how much does the toll cost at the pier');
  await page.getByRole('textbox').press('Enter');
  await streamAsk;
  await waitForAdventureComposerReady(page);
  const afterAsk = await fetchCharacterState(request, token, characterId);
  expect(afterAsk.gold).toBe(goldBefore);
  expect(afterAsk.quest_flags?.green_hand_toll_paid).toBeFalsy();
  const askEvents = await fetchCharacterEvents(request, token, characterId, 12);
  expect(askEvents.map(row => row.result).join('\n')).toMatch(/\d+\s*gp/i);
  await expect(page.locator('.journal-scene').first()).toBeVisible();

  const streamCond = playStreamResponse(page);
  await page.getByRole('textbox').fill('I will pay Rell\'s toll if he drops the rope first');
  await page.getByRole('textbox').press('Enter');
  await streamCond;
  await waitForAdventureComposerReady(page);
  const afterCond = await fetchCharacterState(request, token, characterId);
  expect(afterCond.gold).toBe(goldBefore);
  expect(afterCond.quest_flags?.green_hand_toll_paid).toBeFalsy();
  const condPanel = page.getByTestId('action-outcome-panel');
  const condVisible = await condPanel.isVisible().catch(() => false);
  if (!condVisible) {
    const condEvents = await fetchCharacterEvents(request, token, characterId, 12);
    expect(condEvents.map(row => row.result).join('\n')).toMatch(/not yet a payment|conditional|negotiate/i);
  }

  const reloadInit = signedTelegramInitData(telegramId);
  const tokenRef = { current: token };
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Moonbroken Landing|Přístavišt/i,
    initData: reloadInit,
    tokenRef,
  });
  const reloaded = await fetchCharacterState(request, tokenRef.current, characterId);
  expect(reloaded.quest_flags?.moonbroken_landing_surveyed).toBeTruthy();
  expect(reloaded.gold).toBe(goldBefore);
});
