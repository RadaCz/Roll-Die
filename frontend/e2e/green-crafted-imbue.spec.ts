/**
 * Controlled pack, not a Chapter One find.
 * The test places one longsword fused from green shards, and one green shard to pay.
 * The player opens the crafted weapon in the pack and chooses Imbue magic weapon.
 * The green shard is spent. Reload keeps the enchantment. No Echo shard is added or spent.
 * Spark residue is not granted. Five greens are still required to craft the weapon.
 * Playwright ≠ Telegram WebView.
 */
import { expect, test } from '@playwright/test';
import {
  fetchCharacterState,
  refreshAdventureUiAfterFixtureMutation,
} from './chapter-one-e2e-helpers.ts';
import {
  clickOverviewResume,
} from './chapter-one-complete-ui-helpers.ts';
import {
  apiTelegramToken,
  completeCharacterWizard,
  mockTelegramWebApp,
  playStreamResponse,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForCharacterInventoryIdle,
} from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

const HERO_NAME = 'Holt';

type GearRow = {
  name?: string;
  crafted_from_green?: boolean;
  enchantment?: { spell?: string };
};

function countItem(inventory: string[] | undefined, label: string): number {
  const needle = label.toLowerCase();
  return (inventory ?? []).filter(item => item.toLowerCase() === needle).length;
}

function craftedLongsword(state: object): GearRow | undefined {
  const rows = (state as { item_instances?: GearRow[] }).item_instances ?? [];
  return rows.find(row => row.name?.toLowerCase() === 'longsword' && row.crafted_from_green);
}

test('A green-crafted longsword takes magic weapon from the pack', async ({ page, request }) => {
  test.setTimeout(120_000);
  const initData = signedTelegramInitData(E2E_TELEGRAM_ID.greenCraftedImbue);
  await mockTelegramWebApp(page, initData);
  await page.goto('/');
  await completeCharacterWizard(page, {
    name: HERO_NAME,
    race: 'Human',
    characterClass: 'Fighter',
    background: 'Folk Hero',
  });
  await waitForAdventureComposerReady(page);

  const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
  expect(characterId).toBeTruthy();
  const token = await apiTelegramToken(request, initData);
  const placed = await request.post(`${E2E_API_BASE}/characters/${characterId}/__e2e/green-crafted`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(placed.ok()).toBeTruthy();

  let state = await fetchCharacterState(request, token, characterId!);
  expect(countItem(state.inventory, 'longsword')).toBe(1);
  expect(countItem(state.inventory, 'Green shard')).toBe(1);
  expect(countItem(state.inventory, 'spark residue')).toBe(0);
  expect(countItem(state.inventory, 'Echo shard')).toBe(0);
  expect(craftedLongsword(state)?.enchantment).toBeFalsy();

  await refreshAdventureUiAfterFixtureMutation(page, request, token, characterId!);
  const nav = page.getByRole('navigation', { name: /Main navigation|Hlavní navigace/i });
  await nav.getByRole('button', { name: /^Character$|^Postava$/i }).click();
  await waitForCharacterInventoryIdle(page);
  const pack = page.getByTestId('inventory-fantasy-pack');
  await expect(pack.getByRole('button', { name: /Longsword/i })).toBeVisible();
  await expect(pack.getByRole('button', { name: /Green shard/i })).toBeVisible();
  await pack.getByRole('button', { name: /Longsword/i }).click();
  const equipStream = playStreamResponse(page);
  await page.getByRole('button', { name: /^Equip$|^Nasadit$/i }).click();
  await equipStream;
  await waitForCharacterInventoryIdle(page);
  await pack.getByRole('button', { name: /Longsword/i }).click();
  const imbueStream = playStreamResponse(page);
  await page.getByRole('button', { name: /^Imbue magic weapon$|^Očarovat magickou zbraň$/i }).click();
  await imbueStream;
  await waitForCharacterInventoryIdle(page);

  state = await fetchCharacterState(request, token, characterId!);
  expect(countItem(state.inventory, 'Green shard')).toBe(0);
  expect(countItem(state.inventory, 'longsword')).toBe(1);
  expect(countItem(state.inventory, 'Echo shard')).toBe(0);
  expect(craftedLongsword(state)?.enchantment?.spell).toBe('magic weapon');

  await page.reload();
  await clickOverviewResume(page);
  await waitForAdventureComposerReady(page);
  const kept = await fetchCharacterState(
    request,
    await apiTelegramToken(request, initData),
    characterId!,
  );
  expect(kept.name).toBe(HERO_NAME);
  expect(countItem(kept.inventory, 'Green shard')).toBe(0);
  expect(countItem(kept.inventory, 'Echo shard')).toBe(0);
  expect(craftedLongsword(kept)?.enchantment?.spell).toBe('magic weapon');
  expect(await page.evaluate(() => localStorage.getItem('active_character_id'))).toBe(characterId);
});
