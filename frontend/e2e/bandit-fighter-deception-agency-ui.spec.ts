/**
 * Bandit Camp agency — fighter with Deception + Intimidation must not be steered by class.
 * Seeded: API hero + legal graph travel + bounty inspect. Playwright ≠ Telegram WebView.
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
const FIGHTER_NAME = 'Bran';

test('Bandit Camp: fighter with Deception gets bluff coaching, not Intimidation default', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.banditFighterDeceptionAgency + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: FIGHTER_NAME,
      race: 'human',
      character_class: 'fighter',
      background: 'criminal',
      class_skills: ['Athletics', 'Intimidation'],
      abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 12 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await travelToLocation(request, token, characterId, 'The Shrine of the Forgotten');
  await travelToLocation(request, token, characterId, 'The Goblin Market');
  await travelToLocation(request, token, characterId, 'The Bandit Camp');
  await postGameAction(request, token, characterId, 'inspect the bounty notice');

  const apiState = await fetchCharacterState(request, token, characterId);
  expect(apiState.character_class?.toLowerCase()).toBe('fighter');
  expect(new Set(apiState.skill_proficiencies ?? []).has('Deception')).toBe(true);
  expect(new Set(apiState.skill_proficiencies ?? []).has('Intimidation')).toBe(true);
  const socialIx = apiState.scene_package?.interactions?.find(
    item => item.interaction_id === 'bandit.bluff_captain',
  );
  expect(socialIx?.suggested_action_text?.toLowerCase()).toContain('bluff');
  expect(socialIx?.suggested_action_text?.toLowerCase()).not.toContain('intimidate');

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Bandit Camp|Tábor banditů/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  const hint = page.getByTestId('play-class-capability-hint');
  await expect(hint).toContainText(/Deception|Oklam/i, { timeout: 30_000 });
  await expect(hint).not.toContainText(/trained Intimidation|zastrašování může u velitele/i);

  const socialChip = page.locator('button.suggested-chip[data-interaction-id="bandit.bluff_captain"]');
  await expect(socialChip.first()).toBeVisible({ timeout: 45_000 });
  const intimidateChip = page.locator('button.suggested-chip').filter({ hasText: /Intimidate|Zastraš/i });
  await expect(intimidateChip).toHaveCount(0);
});

test('Bandit Camp: soldier fighter with Intimidation only gets intimidate coaching, not bluff', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.banditFighterIntimidationAgency + testInfo.workerIndex;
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

  const apiState = await fetchCharacterState(request, token, characterId);
  expect(apiState.character_class?.toLowerCase()).toBe('fighter');
  expect(new Set(apiState.skill_proficiencies ?? []).has('Intimidation')).toBe(true);
  expect(new Set(apiState.skill_proficiencies ?? []).has('Deception')).toBe(false);
  const socialIx = apiState.scene_package?.interactions?.find(
    item => item.interaction_id === 'bandit.bluff_captain',
  );
  expect(socialIx?.suggested_action_text?.toLowerCase()).toContain('intimidate');
  expect(socialIx?.suggested_action_text?.toLowerCase()).not.toContain('bluff');

  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await page.setViewportSize({ width: 375, height: 667 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Bandit Camp|Tábor banditů/i,
    initData,
  });
  await waitForAdventureComposerReady(page);

  const hint = page.getByTestId('play-class-capability-hint');
  await expect(hint).toContainText(/Intimidation|zastrašování/i, { timeout: 30_000 });
  await expect(hint).not.toContainText(/trained Deception|Trénink v oklamání/i);

  await expect(
    page.locator('button.suggested-chip[data-interaction-id="bandit.bluff_captain"]').first(),
  ).toBeVisible({ timeout: 45_000 });

  await expect(
    page.getByRole('button', { name: /Invoke military rank|Uplatnit vojenskou hodnost/i }),
  ).toBeVisible({ timeout: 45_000 });
});