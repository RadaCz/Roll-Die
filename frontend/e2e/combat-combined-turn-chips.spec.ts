import { expect, test } from '@playwright/test';
import {
  clickCombatActionIdAwaitState,
  ensureCombatDeckTab,
  fetchCharacterEvents,
  fetchCharacterState,
  flattenResolutionBeats,
  settleCombatEconomyForMainAction,
  startCellarCombatViaComposer,
  syncPlayScreen,
  waitForPlayerCombatTurn,
} from './chapter-one-e2e-helpers.ts';
import {
  apiTelegramToken,
  completeCharacterWizard,
  mockTelegramWebApp,
  reloadAndSyncTelegramToken,
  signedTelegramInitData,
  waitForAdventureComposerReady,
  waitForGameScreenIdle,
} from './telegram.ts';
import { E2E_TELEGRAM_ID } from './test-config.ts';
import { clickOverviewResume } from './chapter-one-complete-ui-helpers.ts';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

type CombinedTurnCase = {
  label: string;
  telegramOffset: number;
  hero: {
    name: string;
    race: 'Human' | 'Halfling';
    characterClass: 'Fighter' | 'Wizard';
    background: 'Folk Hero' | 'Sage';
  };
};

const CASES: CombinedTurnCase[] = [
  {
    label: 'fighter',
    telegramOffset: 1900,
    hero: {
      name: 'Combined chips Fighter',
      race: 'Human',
      characterClass: 'Fighter',
      background: 'Folk Hero',
    },
  },
  {
    label: 'wizard',
    telegramOffset: 1910,
    hero: {
      name: 'Combined chips Wizard',
      race: 'Human',
      characterClass: 'Wizard',
      background: 'Sage',
    },
  },
];

for (const spec of CASES) {
  test(`combined turn (${spec.label}) shows hero and foe chips via composer at 430×560`, async ({
    page,
    request,
  }, testInfo) => {
    await page.setViewportSize({ width: 430, height: 560 });
    const telegramId = E2E_TELEGRAM_ID.classIdentity + spec.telegramOffset + testInfo.workerIndex;
    const initData = signedTelegramInitData(telegramId);
    await mockTelegramWebApp(page, initData);
    await page.goto('/');
    const token = await apiTelegramToken(request, initData);

    await completeCharacterWizard(page, spec.hero);
    await waitForAdventureComposerReady(page);
    await expect.poll(
      () => page.evaluate(() => localStorage.getItem('active_character_id')),
      { message: 'UI wizard must persist active_character_id on app origin' },
    ).not.toBeNull();
    const characterId = await page.evaluate(() => localStorage.getItem('active_character_id'));
    expect(characterId).toBeTruthy();

    // Goblin scout can die in one fighter hit and exit combat before CombatMoment chips mount.
    await startCellarCombatViaComposer(page, request, token, characterId!, 'skeleton');
    await syncPlayScreen(page);

    const combat = page.locator('.combat-screen.combat-v2');
    await expect(combat).toBeVisible({ timeout: 30_000 });
    await waitForPlayerCombatTurn(request, token, characterId!);
    let state = await fetchCharacterState(request, token, characterId!);
    state = await settleCombatEconomyForMainAction(page, request, token, characterId!);
    await ensureCombatDeckTab(page, 'weapons');
    const deck = page.getByRole('group', { name: /combat actions|bojové akce/i });
    const attackBtn = deck.locator('[data-combat-action-id^="attack"]').first();
    if (!(await attackBtn.isEnabled().catch(() => false))
      && await page.locator('[data-combat-action-id="advance"]').isEnabled().catch(() => false)) {
      await clickCombatActionIdAwaitState(page, 'advance', {
        request,
        token,
        characterId: characterId!,
        state,
        label: 'advance',
      });
      state = await fetchCharacterState(request, token, characterId!);
      await syncPlayScreen(page);
    }
    await expect(attackBtn).toBeEnabled({ timeout: 15_000 });
    const attackId = (await attackBtn.getAttribute('data-combat-action-id')) ?? 'attack';
    await clickCombatActionIdAwaitState(page, attackId, {
      request,
      token,
      characterId: characterId!,
      state,
      label: attackId,
    });
    await waitForGameScreenIdle(page);
    await syncPlayScreen(page);
    const continueVictory = page.getByRole('button', { name: /Continue adventure|Pokračovat/i });
    if (await continueVictory.isVisible().catch(() => false)) {
      throw new Error(
        'Foe died in one hit — CombatMoment chips never mounted. Use a tougher cellar foe for combined-turn proof.',
      );
    }
    await expect(combat).toBeVisible({ timeout: 15_000 });

    const events = await fetchCharacterEvents(request, token, characterId!, 30);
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
    await expect(heroChips).toBeVisible({ timeout: 30_000 });
    const heroChip = heroChips.locator('.combat-result-chip').first();
    await expect(heroChip).toBeVisible({ timeout: 30_000 });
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
}