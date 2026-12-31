/**
 * Shared Mini App spine: Shrine Green Hand evidence-first path → river seals → coda → Echo Ward accept.
 * Mirrors pytest `run_green_hand_evidence_spine_from_shrine`, `run_green_hand_coda_and_echo_offer`.
 * Pay hush/toll chips remain available in product; this helper prefers proof/deal when surfaced.
 */
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import {
  clearStaleCombatViaUi,
  fetchCharacterState,
  resolveAbilityChoiceIfPresent,
} from './chapter-one-e2e-helpers.ts';
import { clickSuggestedChip, pinNextE2eSkillSuccess } from './echo-ward-ui-helpers.ts';
import { playStreamResponse, waitForAdventureComposerReady } from './telegram.ts';

/** Natural pass window before harness pin+retry (avoids burning full timeout on failed rolls). */
const FIRST_NATURAL_SKILL_POLL_MS = 25_000;

/** One chip click with a short natural poll; pin and retry only if the beat never lands. */
async function clickSkillChipPreferNaturalPass(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
  chipPattern: RegExp,
  success: () => Promise<boolean>,
  timeoutMs = 90_000,
) {
  await clickSuggestedChip(page, chipPattern);
  const firstPassMs = Math.min(FIRST_NATURAL_SKILL_POLL_MS, timeoutMs);
  try {
    await expect.poll(success, { timeout: firstPassMs }).toBe(true);
    return;
  } catch {
    await pinNextE2eSkillSuccess(request, token, characterId);
    await clickSuggestedChip(page, chipPattern);
    await expect.poll(success, { timeout: timeoutMs }).toBe(true);
  }
}

/** Engine one-shot persuade/deal beats — pin before the only click; a natural fail burns the chip. */
async function clickOneShotSkillChip(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
  chipPattern: RegExp,
  success: () => Promise<boolean>,
  timeoutMs = 90_000,
) {
  await pinNextE2eSkillSuccess(request, token, characterId);
  await clickSuggestedChip(page, chipPattern);
  await expect.poll(success, { timeout: timeoutMs }).toBe(true);
}

export async function travelToGoblinMarket(page: Page) {
  await resolveAbilityChoiceIfPresent(page);
  // A level-up overlay can hydrate a few frames after the streamed action has
  // completed. Do not send travel into a still-pending growth choice.
  const growthOverlay = page.locator('.turn-moment-overlay').first();
  if (await growthOverlay.isVisible().catch(() => false)) {
    await resolveAbilityChoiceIfPresent(page);
  } else {
    await growthOverlay.waitFor({ state: 'visible', timeout: 1_500 }).catch(() => undefined);
    if (await growthOverlay.isVisible().catch(() => false)) {
      await resolveAbilityChoiceIfPresent(page);
    }
  }
  const returnChip = page.locator('button.suggested-chip').filter({
    hasText: /Goblin Market|Gobliní trh/i,
  });
  if (await returnChip.first().isVisible().catch(() => false)) {
    await clickSuggestedChip(page, /Goblin Market|Gobliní trh/i);
    return;
  }
  const stream = playStreamResponse(page);
  await page.getByRole('textbox').fill('travel to The Goblin Market');
  await page.getByRole('textbox').press('Enter');
  await stream;
  await waitForAdventureComposerReady(page);
  await expect.poll(async () => {
    const heading = await page.getByRole('heading', { level: 1 }).textContent();
    return heading ?? '';
  }, { timeout: 90_000 }).toMatch(/Goblin Market|Gobliní/i);
}

export async function travelToShrineViaComposer(page: Page) {
  const stream = playStreamResponse(page);
  await page.getByRole('textbox').fill('travel to The Shrine of the Forgotten');
  await page.getByRole('textbox').press('Enter');
  await stream;
  await waitForAdventureComposerReady(page);
  await expect.poll(async () => {
    const heading = await page.getByRole('heading', { level: 1 }).textContent();
    return heading ?? '';
  }, { timeout: 90_000 }).toMatch(/Shrine of the Forgotten|Svatyn/i);
}

/** Play GH campaign from shrine through `echo_ward_quest_accepted` (caller seeds natural Ch1 or post-coda). */
export async function playGreenHandCampaignSpineToEchoAccept(
  page: Page,
  request: APIRequestContext,
  token: string,
  characterId: string,
  options: { natural?: boolean } = {},
) {
  const natural = options.natural === true;
  const bootstrap = await fetchCharacterState(request, token, characterId);
  // Cleric natural-closure seed 2 fails GH Investigation surveys without pin — each miss
  // used to wait the full skill poll twice (~3×90s per campaign spec on journey-cleric).
  const pinSkillChecksFirst =
    !natural && String(bootstrap.character_class ?? '').toLowerCase() === 'cleric';
  const submitNaturalAction = async (text: string) => {
    const stream = playStreamResponse(page);
    await page.getByRole('textbox').fill(text);
    await page.getByRole('textbox').press('Enter');
    await stream;
    await waitForAdventureComposerReady(page);
  };
  const clickSkillChipHarness = async (
    pattern: RegExp,
    success: () => Promise<boolean>,
    timeoutMs = 90_000,
  ) => {
    if (pinSkillChecksFirst) {
      await clickOneShotSkillChip(page, request, token, characterId, pattern, success, timeoutMs);
      return;
    }
    await clickSkillChipPreferNaturalPass(
      page,
      request,
      token,
      characterId,
      pattern,
      success,
      timeoutMs,
    );
  };

  const clickChallenge = async (
    pattern: RegExp,
    success: () => Promise<boolean>,
    failure?: () => Promise<boolean>,
    timeoutMs = 90_000,
  ) => {
    if (!natural) {
      await clickSkillChipHarness(pattern, success, timeoutMs);
      return true;
    }
    await clickSuggestedChip(page, pattern);
    await expect.poll(async () => Boolean(await success()) || Boolean(await failure?.()), {
      timeout: timeoutMs,
    }).toBe(true);
    return await success();
  };
  const clickOneShot = async (
    pattern: RegExp,
    success: () => Promise<boolean>,
    failure?: () => Promise<boolean>,
    timeoutMs = 90_000,
  ) => {
    if (!natural) {
      await clickOneShotSkillChip(page, request, token, characterId, pattern, success, timeoutMs);
      return true;
    }
    await clickSuggestedChip(page, pattern);
    await expect.poll(async () => Boolean(await success()) || Boolean(await failure?.()), {
      timeout: timeoutMs,
    }).toBe(true);
    return await success();
  };

  let state = await fetchCharacterState(request, token, characterId);
  if (!state.quest_flags?.green_hand_quest_accepted) {
    await clickSuggestedChip(page, /Ask Caldus about the Green Hand|Zelen(é|e) ruk|green hand toll/i);
  }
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

  await clickChallenge(
    /Survey the Moonbroken|Survey|Prohlédni|prozkoumej/i,
    async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.moonbroken_landing_surveyed);
    },
  );
  const tollPersuaded = await clickOneShot(
    /Talk Rell down|Persuade Rell|přesvědč|persuade Rell/i,
    async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(
        s.quest_flags?.green_hand_quest_complete
          && (s.quest_flags?.green_hand_toll_persuaded || s.quest_flags?.green_hand_toll_paid),
      );
    },
    async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_toll_persuade_failed);
    },
  );
  if (natural && !tollPersuaded) {
    await submitNaturalAction('pay the green hand toll');
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_quest_complete);
    }, { timeout: 90_000 }).toBe(true);
  }

  await travelToGoblinMarket(page);
  await clickSuggestedChip(page, /Green Hand courier|kurýr|kuryr|courier/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.green_hand_courier_met);
  }, { timeout: 90_000 }).toBe(true);

  await clickSuggestedChip(page, /Soft Ledger|měkké účetní|Ledger Cut/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Soft Ledger/i);

  await clickSuggestedChip(page, /Read the soft|Přečti|soft-bound|soft ledger/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.green_hand_north_yard_known);
  }, { timeout: 90_000 }).toBe(true);

  await clickSuggestedChip(page, /North Brass Yard|mosazný dvůr|Brass Yard/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/North Brass Yard|mosazn/i);
  await resolveAbilityChoiceIfPresent(page);
  let yardState = await fetchCharacterState(request, token, characterId);
  if (yardState.in_combat) {
    await clearStaleCombatViaUi(page, request, token, characterId, 10, { exitStrategy: 'leave' });
    yardState = await fetchCharacterState(request, token, characterId);
    if (yardState.in_combat) {
      await clearStaleCombatViaUi(page, request, token, characterId, 14);
    }
  }

  const clickInvestigateChip = async (pinSkill = false) => {
    if (pinSkill) {
      await pinNextE2eSkillSuccess(request, token, characterId);
    }
    const selector = '[data-interaction-id="brass_yard.investigate"]';
    const primary = page.locator(`button.suggested-chip${selector}`);
    if (await primary.first().isVisible().catch(() => false)) {
      const stream = playStreamResponse(page);
      await primary.first().scrollIntoViewIfNeeded().catch(() => undefined);
      await primary.first().click();
      await stream;
      await waitForAdventureComposerReady(page);
      return;
    }
    const more = page.getByTestId('suggested-actions-more');
    if (await more.isVisible().catch(() => false)) {
      await more.click();
      const dialog = page.getByRole('dialog', { name: /More actions|Další akce/i });
      const overflow = dialog.locator(`button${selector}`);
      await expect(overflow.first()).toBeVisible({ timeout: 45_000 });
      const stream = playStreamResponse(page);
      await overflow.first().click();
      await stream;
      await waitForAdventureComposerReady(page);
      return;
    }
    const stream = playStreamResponse(page);
    await page.getByRole('textbox').fill('investigate the brass manifests');
    await page.getByRole('textbox').press('Enter');
    await stream;
    await waitForAdventureComposerReady(page);
  };

  const investigateReady = async () => {
    const s = await fetchCharacterState(request, token, characterId);
    if (s.in_combat) return false;
    const chip = page.locator('button.suggested-chip[data-interaction-id="brass_yard.investigate"]');
    return chip.first().isVisible().catch(() => false);
  };

  if (natural) {
    await expect.poll(investigateReady, { timeout: 120_000 }).toBe(true);
    await clickInvestigateChip(false);
  } else {
    await expect.poll(investigateReady, { timeout: 120_000 }).toBe(true);
    await clickInvestigateChip(true);
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_vex_exposed);
    }, { timeout: 120_000 }).toBe(true);
  }
  state = await fetchCharacterState(request, token, characterId);
  if (natural && !state.quest_flags?.green_hand_vex_exposed) {
    await submitNaturalAction('pay Vex hush gold');
  }

  // Investigation evidence needs a shrine report, while the natural fallback
  // (pay Vex hush gold after a failed investigation) closes the yard branch in
  // place. Do not wait for a report chip that the valid paid branch cannot
  // expose.
  state = await fetchCharacterState(request, token, characterId);
  if (!state.quest_flags?.green_hand_adventure_complete) {
    await travelToGoblinMarket(page);
    await travelToShrineViaComposer(page);
    await clickSuggestedChip(page, /Show Caldus the brass manifests|brass manifests|Caldus.*manifest/i);
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_adventure_complete);
    }, { timeout: 120_000 }).toBe(true);
  }

  await travelToGoblinMarket(page);
  await clickSuggestedChip(page, /Broken Moon Wharf|Rozbit/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Broken Moon Wharf|Rozbit/i);

  const crateSealsExposed = async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.broken_moon_sera_exposed);
  };
  if (natural) {
    await clickChallenge(
      /Investigate crate|Investigate|Vyšetři|crate seals/i,
      crateSealsExposed,
    );
    state = await fetchCharacterState(request, token, characterId);
    if (!state.quest_flags?.broken_moon_sera_exposed && !state.quest_flags?.broken_moon_wharf_complete) {
      await submitNaturalAction('investigate the crate seals');
      try {
        await expect.poll(crateSealsExposed, { timeout: FIRST_NATURAL_SKILL_POLL_MS }).toBe(true);
      } catch {
        // Natural retries exhausted — coin path closes the pier without a shrine report leg.
      }
    }
    state = await fetchCharacterState(request, token, characterId);
    if (!state.quest_flags?.broken_moon_sera_exposed && !state.quest_flags?.broken_moon_wharf_complete) {
      await submitNaturalAction('pay Sera crate hush gold');
    }
  } else {
    await clickSkillChipHarness(
      /Investigate crate|Investigate|Vyšetři|crate seals/i,
      crateSealsExposed,
      120_000,
    );
  }

  state = await fetchCharacterState(request, token, characterId);
  if (state.quest_flags?.broken_moon_sera_exposed && !state.quest_flags?.broken_moon_wharf_complete) {
    await travelToGoblinMarket(page);
    await travelToShrineViaComposer(page);
    await clickSuggestedChip(page, /Show Caldus the broken-moon crate|crate seals|Caldus.*crate/i);
  }
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(
      s.quest_flags?.broken_moon_wharf_complete && s.quest_flags?.green_hand_camp_fallout_known,
    );
  }, { timeout: 90_000 }).toBe(true);

  await travelToGoblinMarket(page);
  const banditTravelChip = page.locator('button.suggested-chip').filter({
    hasText: /Bandit Camp fallout|táboř|taboř|fallout/i,
  });
  if (await banditTravelChip.first().isVisible().catch(() => false)) {
    await clickSuggestedChip(page, /Bandit Camp fallout|táboř|taboř|fallout/i);
  } else {
    const streamBandit = playStreamResponse(page);
    await page.getByRole('textbox').fill('travel to The Bandit Camp');
    await page.getByRole('textbox').press('Enter');
    await streamBandit;
    await waitForAdventureComposerReady(page);
  }
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Bandit Camp|Bandit/i);

  const campDeal = await clickOneShot(
    /Cut a Green Hand brass deal|brass deal|Vyjedná.*deal|fallout deal/i,
    async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(
        s.quest_flags?.green_hand_camp_fallout_complete && s.quest_flags?.river_brass_scavenge_known,
      );
    },
    async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_camp_fallout_deal_failed);
    },
  );
  if (natural && !campDeal) {
    await submitNaturalAction('pay camp heat gold');
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.green_hand_camp_fallout_complete);
    }, { timeout: 90_000 }).toBe(true);
  }

  await travelToGoblinMarket(page);
  await resolveAbilityChoiceIfPresent(page);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return /Goblin Market|Gobliní/i.test(s.location ?? '');
  }, { timeout: 90_000 }).toBe(true);
  const riverViaShrineChip = page.locator('button.suggested-chip').filter({
    hasText: /Underground River via the shrine|Reach the Underground River|shrine.*river|řeka.*svatyn/i,
  });
  if (await riverViaShrineChip.first().isVisible().catch(() => false)) {
    await clickSuggestedChip(
      page,
      /Underground River via the shrine|Reach the Underground River|shrine.*river|řeka.*svatyn/i,
    );
  } else {
    const snap = await fetchCharacterState(request, token, characterId);
    expect(
      snap.quest_flags?.river_brass_scavenge_known,
      'River objective should open after Bandit Camp fallout settles',
    ).toBeTruthy();
    await travelToShrineViaComposer(page);
  }
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Shrine of the Forgotten|Svatyn/i);

  await clickSuggestedChip(page, /Travel toward the Underground River|toward the Underground River|Sunken Corridor|Potopen/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Sunken Corridor|Potopen/i);

  await clickSuggestedChip(page, /Travel to the Underground River|Underground River|Podzem/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Underground River|Podzem/i);

  const river = await fetchCharacterState(request, token, characterId);
  expect(river.quest_flags?.river_brass_scavenge_known).toBeTruthy();

  if (natural) {
    await clickSuggestedChip(page, /Recover silt seals|recover the river seals|Recover|Obnov|seals for Caldus/i);
  } else {
    await clickSkillChipHarness(
      /Recover silt seals|recover the river seals|Recover|Obnov|seals for Caldus/i,
      async () => {
        const s = await fetchCharacterState(request, token, characterId);
        return Boolean(s.quest_flags?.river_brass_scavenge_recovered);
      },
    );
  }
  state = await fetchCharacterState(request, token, characterId);
  if (natural && !state.quest_flags?.river_brass_scavenge_recovered) {
    await submitNaturalAction('pay the scavengers off with gold');
    await expect.poll(async () => {
      const s = await fetchCharacterState(request, token, characterId);
      return Boolean(s.quest_flags?.river_brass_scavenge_complete);
    }, { timeout: 90_000 }).toBe(true);
  }

  const streamCorridor = playStreamResponse(page);
  await page.getByRole('textbox').fill('travel to The Sunken Corridor');
  await page.getByRole('textbox').press('Enter');
  await streamCorridor;
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return s.location ?? '';
  }, { timeout: 90_000 }).toMatch(/Sunken Corridor|Potopen/i);

  await travelToShrineViaComposer(page);
  state = await fetchCharacterState(request, token, characterId);
  if (
    state.quest_flags?.river_brass_scavenge_recovered
    && !state.quest_flags?.river_brass_scavenge_complete
  ) {
    await clickSuggestedChip(
      page,
      /Show Caldus the river silt seals|river silt seals|Show Caldus the river seals|river seals|report.*seals/i,
    );
  }
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(
      s.quest_flags?.river_brass_scavenge_complete && s.quest_flags?.green_hand_coda_ready,
    );
  }, { timeout: 90_000 }).toBe(true);

  await clickSuggestedChip(page, /Close the Green Hand war|ending the Green Hand brass war|Ukonči.*Zelen/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(
      s.quest_flags?.green_hand_campaign_complete && s.quest_flags?.echo_ward_quest_offered,
    );
  }, { timeout: 90_000 }).toBe(true);

  await clickSuggestedChip(page, /Ask Caldus about the Echo Ward|Echo Ward|ozvěn/i);
  await expect.poll(async () => {
    const s = await fetchCharacterState(request, token, characterId);
    return Boolean(s.quest_flags?.echo_ward_quest_accepted);
  }, { timeout: 90_000 }).toBe(true);
}
