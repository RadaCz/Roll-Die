/**
 * Wizard typed Light intent in Sunken Corridor — same stalker path as the visible chip.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test, type Page, type Response } from '@playwright/test';
import {
  fetchCharacterEvents,
  fetchCharacterState,
  postGameAction,
  refreshAdventureUiAfterFixtureMutation,
  travelToLocation,
} from './chapter-one-e2e-helpers.ts';
import { pinNextE2eSkillSuccess } from './echo-ward-ui-helpers.ts';
import {
  ACTION_TEXTBOX,
  SEND_ACTION_BTN,
  apiTelegramToken,
  mockTelegramWebApp,
  playStreamResponse,
  signedTelegramInitData,
  setPlayLanguage,
  waitForAdventureComposerIdle,
  waitForAdventureComposerReady,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const CS_LIGHT_TYPED = 'posvítím Světlem do vody, ať uvidím, co tam číhá';

async function sendComposer(page: Page, text: string): Promise<Response> {
  const composer = page.getByRole('textbox', { name: ACTION_TEXTBOX });
  await expect(composer).toBeVisible({ timeout: 45_000 });
  const stream = playStreamResponse(page);
  await composer.fill(text);
  await page.getByRole('button', { name: SEND_ACTION_BTN }).click();
  const response = await stream;
  await waitForAdventureComposerIdle(page);
  return response;
}

test('Sunken Corridor: wizard typed Czech Light reveals stalker — CS journal, reload', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(180_000);
  const telegramId = E2E_TELEGRAM_ID.corridorClericStalkerLight + 10_000 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  const token = await apiTelegramToken(request, initData);

  const create = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Lyra',
      race: 'elf',
      character_class: 'wizard',
      cantrips: ['Light', 'Mage Hand', 'Prestidigitation'],
      abilities: { strength: 8, dexterity: 14, constitution: 12, intelligence: 16, wisdom: 12, charisma: 10 },
    },
  });
  expect(create.ok(), await create.text()).toBeTruthy();
  const { id: characterId } = (await create.json()) as { id: string };

  await travelToLocation(request, token, characterId, 'The Sunken Corridor');
  await postGameAction(request, token, characterId, 'talk to Mara about the waterway danger');

  await mockTelegramWebApp(page, initData);
  await page.goto('/?dev=1&lite=1');
  await page.setViewportSize({ width: 390, height: 844 });
  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  await waitForAdventureComposerReady(page);
  await setPlayLanguage(page, 'cs');
  await waitForAdventureComposerReady(page);

  await pinNextE2eSkillSuccess(request, token, characterId);
  await sendComposer(page, CS_LIGHT_TYPED);

  await expect.poll(async () => {
    const snap = await fetchCharacterState(request, token, characterId);
    return Boolean(snap.quest_flags?.stalker_trail_found || snap.quest_flags?.corridor_stalker_spooked);
  }, { timeout: 60_000 }).toBe(true);

  const journalText = await page.locator('.journal-action, .journal-narration').allTextContents();
  const joined = journalText.join(' ');
  expect(joined).not.toMatch(/Ruce i pohled patří okamžiku/i);
  expect(joined).not.toMatch(/REVEAL THE WATERWAY STALKER WITH LIGHT/i);
  const mechanicsFold = page.locator('details.journal-mechanics-fold')
    .filter({ hasText: /Test Vnímání|Vnímání.*proti ST/i })
    .first();
  await expect(mechanicsFold).toBeVisible();
  await mechanicsFold.click();
  const mechanics = (await mechanicsFold.locator('p').allTextContents()).join(' ');
  expect(mechanics).toMatch(/Test Vnímání|Vnímání.*proti ST/i);

  await page.reload();
  await mockTelegramWebApp(page, initData);
  // Telegram auth is intentionally re-issued when the WebView boots.  Keep
  // the reload assertion on that fresh bearer instead of probing with the
  // pre-reload token that the auth endpoint has rotated away.
  const reloadedToken = await apiTelegramToken(request, initData);
  await refreshAdventureUiAfterFixtureMutation(page, request, reloadedToken, characterId, {
    expectLocation: /Sunken Corridor|Potopen/i,
    initData,
  });
  const after = await fetchCharacterState(request, reloadedToken, characterId);
  expect(after.quest_flags?.stalker_trail_found || after.quest_flags?.corridor_stalker_spooked).toBeTruthy();
  const eventsAfterReload = await fetchCharacterEvents(request, reloadedToken, characterId, 8);
  const reloadJournal = eventsAfterReload.map(row => `${row.action} ${row.result}`).join('\n');
  expect(reloadJournal.toLowerCase()).toMatch(/perception|vnímání|světlo|light/);
});
