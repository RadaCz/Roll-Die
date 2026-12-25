import { expect, test } from '@playwright/test';
import {
  fetchCharacterEvents,
  flattenResolutionBeats,
  startCellarCombat,
  syncPlayScreen,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  HOME_HEADING,
  mockTelegramWebApp,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';
import { clickOverviewResume } from './chapter-one-complete-ui-helpers.ts';

const API = 'http://127.0.0.1:8001';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

test('combined turn shows hero and foe outcome chips at 430×560', async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 430, height: 560 });
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 1900 + testInfo.workerIndex;
  const initData = signedTelegramInitData(telegramId);
  await mockTelegramWebApp(page, initData);
  const token = await apiTelegramToken(request, initData);

  const response = await request.post(`${API}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Combined chips',
      race: 'human',
      character_class: 'fighter',
      abilities: { strength: 16, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 },
    },
  });
  expect(response.ok()).toBeTruthy();
  const fighter = await response.json() as { id: string };

  await startCellarCombat(request, token, fighter.id, 'goblin scout');

  await page.goto('/');
  await expect(page.getByRole('heading', { name: HOME_HEADING })).toBeVisible({ timeout: 25_000 });
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);

  const combat = page.locator('.combat-screen.combat-v2');
  await expect(combat).toBeVisible({ timeout: 30_000 });
  const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
  const attackBtn = deck.locator('[data-combat-action-id^="attack"]').first();
  await expect(attackBtn).toBeEnabled({ timeout: 15_000 });
  const streamDone = page.waitForResponse(
    response => response.url().includes('/actions/stream')
      && response.request().method() === 'POST'
      && response.status() === 200,
    { timeout: 60_000 },
  );
  await attackBtn.click();
  await streamDone;
  await syncPlayScreen(page);

  const events = await fetchCharacterEvents(request, token, fighter.id, 30);
  const latestAttack = [...events].reverse().find(event => {
    if (!/^attack/i.test(event.action)) return false;
    const beats = (event.resolution as { beats?: unknown[] } | undefined)?.beats;
    return Array.isArray(beats) && beats.length > 0;
  });
  const resolution = latestAttack?.resolution as {
    beats?: { actor?: string }[];
    combat_beat_focus?: { last_hero_beat_index?: number; last_enemy_beat_index?: number };
  } | undefined;
  expect(resolution?.combat_beat_focus?.last_hero_beat_index, 'engine must pin hero beat').not.toBeUndefined();

  const heroChips = page.getByTestId('combat-hero-outcome-chips');
  const heroChip = heroChips.locator('.combat-result-chip').first();
  await expect(heroChip).toBeVisible({ timeout: 20_000 });
  const heroChipText = (await heroChip.textContent())?.trim() ?? '';
  expect(heroChipText.length).toBeGreaterThan(0);
  expect(heroChipText).toMatch(/roll|hod|vs|AC|OČ|hit|zásah|miss|minutí/i);

  const heroBeatIndex = resolution?.combat_beat_focus?.last_hero_beat_index;
  const heroBeat = heroBeatIndex != null ? resolution?.beats?.[heroBeatIndex] : undefined;
  const foeHpOnBeat = heroBeat && typeof heroBeat === 'object'
    ? (heroBeat as { enemy?: { hp_current?: number; hp_max?: number; name?: string } }).enemy
    : undefined;
  if (foeHpOnBeat?.hp_current != null && foeHpOnBeat.hp_max != null) {
    await expect(heroChips).toContainText(`${foeHpOnBeat.hp_current}/${foeHpOnBeat.hp_max}`);
    await expect(page.getByTestId('combat-outcome-enemy-hp')).toHaveCount(0);
  }

  const enemyIndex = resolution?.combat_beat_focus?.last_enemy_beat_index;
  let foeChipText = '';
  if (enemyIndex != null) {
    const enemyBeat = resolution?.beats?.[enemyIndex];
    expect(enemyBeat?.actor).toBe('enemy');
    const foeCounter = page.getByTestId('combat-foe-counter');
    await expect(foeCounter).toBeVisible({ timeout: 10_000 });
    const foeBeat = flattenResolutionBeats(events).find(
      beat => beat.kind === 'attack' && beat.actor === 'enemy',
    );
    if (foeBeat?.weapon) {
      await expect(foeCounter).toContainText(new RegExp(String(foeBeat.weapon), 'i'));
    }
    foeChipText = (await foeCounter.locator('.combat-result-chip').first().textContent())?.trim() ?? '';
  }

  await page.reload();
  await reloadAndSyncTelegramToken(page, initData);
  await clickOverviewResume(page);
  await waitForGameScreenIdle(page);
  await expect(combat).toBeVisible({ timeout: 30_000 });
  await expect(heroChips.locator('.combat-result-chip').first()).toContainText(heroChipText.slice(0, 12));
  if (foeChipText.length > 0) {
    await expect(page.getByTestId('combat-foe-counter')).toContainText(foeChipText.slice(0, 12));
  }
});