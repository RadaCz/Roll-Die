import { describe, expect, it } from 'vitest';
import {
  campaignOverviewEyebrow,
  campaignSpineProgress,
  chapterOneQuestProgress,
  visibleQuestTimeline,
} from './questProgress';

describe('chapterOneQuestProgress', () => {
  it('starts with the Caldus quest', () => {
    const { next } = chapterOneQuestProgress({});
    expect(next?.id).toBe('bell_quest_accepted');
  });

  it('treats bell_found as acquired', () => {
    const { next } = chapterOneQuestProgress({
      bell_quest_accepted: true,
      bell_found: true,
    });
    expect(next?.id).toBe('bell_quest_complete');
  });

  it('keeps the Caldus report open after the Warden falls', () => {
    const { next, steps } = chapterOneQuestProgress({ chapter_one_complete: true });
    expect(next?.id).toBe('caldus_warden_victory_reported');
    expect(next?.label).toMatch(/Tell Caldus/i);
    const chapterCoreDone = steps.filter(
      step => !step.id.startsWith('green_hand_')
        && !step.id.startsWith('broken_moon_')
        && !step.id.startsWith('river_brass_')
        && !step.id.startsWith('echo_ward_')
        && !step.id.startsWith('chapter_two_'),
    );
    expect(
      chapterCoreDone
        .filter(step => step.id !== 'caldus_warden_victory_reported')
        .every(step => step.status === 'done'),
    ).toBe(true);
  });

  it('opens the Green Hand quest after reporting the Warden fall to Caldus', () => {
    const { next } = chapterOneQuestProgress({
      chapter_one_complete: true,
      caldus_warden_victory_reported: true,
    });
    expect(next?.id).toBe('green_hand_quest_accepted');
  });
});

describe('campaignOverviewEyebrow', () => {
  it('stays on Chapter One until the bell spine completes', () => {
    expect(campaignOverviewEyebrow({})).toBe('CHAPTER ONE');
    expect(campaignOverviewEyebrow({ bell_quest_accepted: true })).toBe('CHAPTER ONE');
  });

  it('keeps the Warden handoff in Chapter One until Caldus hears the report', () => {
    expect(campaignOverviewEyebrow({ chapter_one_complete: true })).toBe('CHAPTER ONE');
    expect(campaignOverviewEyebrow({
      chapter_one_complete: true,
      green_hand_lore: true,
    })).toBe('CHAPTER ONE');
    expect(campaignOverviewEyebrow({ caldus_warden_victory_reported: true })).toBe('YOUR NEXT CHAPTER');
    expect(campaignOverviewEyebrow({ green_hand_quest_accepted: true })).toBe('YOUR NEXT CHAPTER');
  });

  it('does not close the Warden report on a pre-report Green Hand clue', () => {
    const { next } = chapterOneQuestProgress({
      chapter_one_complete: true,
      green_hand_lore: true,
    });
    expect(next?.id).toBe('caldus_warden_victory_reported');
  });

  it('recognizes every continuation flag family instead of a short allowlist', () => {
    expect(campaignOverviewEyebrow({ green_hand_courier_met: true })).toBe('YOUR NEXT CHAPTER');
    expect(campaignOverviewEyebrow({ soft_ledger_silt_market_hush_collected: true })).toBe('YOUR NEXT CHAPTER');
    expect(campaignOverviewEyebrow({ mara_pilgrim_pier_tip: true })).toBe('YOUR NEXT CHAPTER');
  });
});

describe('campaignSpineProgress', () => {
  it('starts in Bell and vault phase with zero completed spine steps', () => {
    const progress = campaignSpineProgress({});
    expect(progress.phaseKey).toBe('Spine phase: Bell and vault');
    expect(progress.phaseLabelKey).toBe('Campaign phase: Bell and vault');
    expect(progress.done).toBe(0);
    expect(progress.total).toBeGreaterThan(10);
  });

  it('keeps the cellar opening phase free of the stolen-bell spoiler', () => {
    const cellar = campaignSpineProgress({}, undefined, undefined, {
      location: 'The Whispering Cellar',
      visitedLocations: ['The Whispering Cellar'],
    });
    expect(cellar.phaseKey).toBe('Spine phase: Bell and vault');
    expect(cellar.phaseLabelKey).toBe('Campaign phase: Whispering Cellar');

    const corridor = campaignSpineProgress({}, undefined, undefined, {
      location: 'The Sunken Corridor',
      visitedLocations: ['The Whispering Cellar', 'The Sunken Corridor'],
    });
    expect(corridor.phaseLabelKey).toBe('Campaign phase: Toward the shrine');

    const shrine = campaignSpineProgress({}, undefined, undefined, {
      location: 'The Shrine of the Forgotten',
      visitedLocations: ['The Whispering Cellar', 'The Sunken Corridor', 'The Shrine of the Forgotten'],
    });
    expect(shrine.phaseLabelKey).toBe('Campaign phase: The stolen bell');
  });

  it('moves to Green Hand phase after the Warden report', () => {
    const progress = campaignSpineProgress({
      chapter_one_complete: true,
      caldus_warden_victory_reported: true,
    });
    expect(progress.phaseKey).toBe('Spine phase: Green Hand war');
    expect(progress.phaseLabelKey).toBe('Campaign phase: Green Hand war');
  });

  it('shows the Caldus handoff phase after the Warden falls but before the report', () => {
    const progress = campaignSpineProgress({ chapter_one_complete: true });
    expect(progress.phaseKey).toBe('Spine phase: Return to Caldus');
    expect(progress.phaseLabelKey).toBe('Campaign phase: Return to Caldus');
  });
});

describe('visibleQuestTimeline', () => {
  it('hides Nib/Caldus spoilers before the quest is accepted', () => {
    const { active, done, teaser } = visibleQuestTimeline({});
    expect(done).toHaveLength(0);
    expect(active?.label).toBe('Explore the Whispering Cellar');
    expect(active?.label).not.toMatch(/Nib|Caldus|bell/i);
    expect(active?.hint).toMatch(/stone panel|underground/i);
    expect(active?.location).toBe('The Whispering Cellar');
    expect(teaser).toBeTruthy();
  });

  it('replaces the cellar survey once the hero has reached the shrine', () => {
    const { active } = visibleQuestTimeline({}, undefined, {
      location: 'The Shrine of the Forgotten',
      visitedLocations: ['The Whispering Cellar', 'The Shrine of the Forgotten'],
    });
    expect(active?.label).toBe('Ask about the stolen shrine bell');
    expect(active?.hint).toMatch(/reached the shrine/i);
    expect(active?.hint).not.toMatch(/explore the cellar/i);
    expect(active?.location).toBe('The Shrine of the Forgotten');
  });

  it('points to the hidden passage after the panel opens', () => {
    const { active } = visibleQuestTimeline(
      { cellar_panel_opened: true },
      undefined,
      {
        location: 'The Whispering Cellar',
        visitedLocations: ['The Whispering Cellar'],
        objective_label: 'Explore the Whispering Cellar',
        objective_hint: 'Inspect the stone panel and follow clues deeper underground.',
        objective_location: 'The Whispering Cellar',
      },
    );
    expect(active?.label).toBe('Take the hidden passage to the corridor');
    expect(active?.hint).toMatch(/panel is open|hidden passage/i);
    expect(active?.location).toBe('The Whispering Cellar');
  });

  it('keeps the fail-forward track objective visible before the engine package arrives', () => {
    const { active } = visibleQuestTimeline(
      { disc_track_whispering_cellar: true },
      undefined,
      {
        location: 'The Whispering Cellar',
        visitedLocations: ['The Whispering Cellar'],
      },
    );
    expect(active?.label).toBe('Use the hidden tracks');
    expect(active?.hint).toMatch(/without another roll|hidden tracks/i);
    expect(active?.location).toBe('The Whispering Cellar');
  });

  it('keeps marked-panel guidance visible before the engine package arrives', () => {
    const { active } = visibleQuestTimeline(
      { cellar_panel_marked: true, cellar_panel_force_spent: true },
      undefined,
      {
        location: 'The Whispering Cellar',
        visitedLocations: ['The Whispering Cellar'],
      },
    );
    expect(active?.label).toBe('Open the stone panel');
    expect(active?.hint).toMatch(/remaining approach|survey/i);
    expect(active?.location).toBe('The Whispering Cellar');
  });

  it('points onward after leaving the cellar and before the shrine', () => {
    const { active } = visibleQuestTimeline({}, undefined, {
      location: 'The Sunken Corridor',
      visitedLocations: ['The Whispering Cellar', 'The Sunken Corridor'],
    });
    expect(active?.hint).toMatch(/behind you/i);
    expect(active?.hint).not.toMatch(/explore the cellar/i);
  });

  it('uses catalog travel hint when engine objective targets another location', () => {
    const { active } = visibleQuestTimeline(
      { bell_quest_accepted: true },
      undefined,
      {
        location: 'The Sunken Corridor',
        visitedLocations: ['The Whispering Cellar', 'The Sunken Corridor', 'The Shrine of the Forgotten'],
        main_quest_step_id: 'bell_quest_accepted',
        objective_label: 'Ask about the stolen shrine bell',
        objective_hint: 'You reached the shrine. Ask what happened to the bell.',
        objective_location: 'The Shrine of the Forgotten',
      },
    );
    expect(active?.label).toBe('Recover the stolen shrine bell');
    expect(active?.hint).toMatch(/Shrine of the Forgotten/i);
    expect(active?.hint).not.toMatch(/You reached the shrine/i);
  });

  it('prefers engine silt-heart objective over stale Caldus Warden coda on Overview', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        silt_heart_echo_settled: true,
      },
      undefined,
      {
        main_quest_step_id: 'caldus_warden_victory_reported',
        objective_label: 'Tell Caldus the silt-heart stilled',
        objective_hint:
          'Return to the Shrine of the Forgotten — Caldus closes the river ledger.',
        objective_location: 'The Shrine of the Forgotten',
      },
    );
    expect(active?.label).toMatch(/silt-heart stilled/i);
    expect(active?.label).not.toMatch(/Warden fell/i);
  });

  it('prefers Mara silt-heart overlay over the generic pilgrim epilogue after Echo is fought', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_complete: true,
        green_hand_camp_fallout_complete: true,
        river_brass_scavenge_complete: true,
        green_hand_coda_ready: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
        echo_ward_complete: true,
        echo_ward_fought: true,
      },
      undefined,
      {
        main_quest_step_id: 'chapter_two_pilgrim_epilogue',
        objective_label: 'Ask Mara about the deeper pulse',
        objective_hint:
          'In the Sunken Corridor, ask Mara about the deeper pulse — she names the silt-heart where Green Hand brass still washes.',
        objective_location: 'The Sunken Corridor',
      },
    );
    expect(active?.label).toMatch(/Ask Mara about the deeper pulse/i);
    expect(active?.location).toBe('The Sunken Corridor');
    expect(active?.label).not.toMatch(/pilgrim river epilogue/i);
  });

  it('shows packaged objective after the continuation spine is terminal', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_complete: true,
        green_hand_camp_fallout_complete: true,
        river_brass_scavenge_complete: true,
        green_hand_coda_ready: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
        echo_ward_complete: true,
        silt_heart_echo_settled: true,
        waterway_river_ledger_closed: true,
        waterway_pilgrim_watch_complete: true,
        soft_ledger_silt_crossing_hush: true,
        waterway_market_gossip_sealed: true,
        waterway_silt_breach_complete: true,
        waterway_ferry_quiet_standing_acknowledged: true,
        waterway_ferry_rumormonger_stung: true,
        waterway_brass_invent_scheme_done: true,
        waterway_pilgrim_fear_named: true,
        waterway_post_brass_fence_cased: true,
        waterway_post_brass_buyers_read: true,
        waterway_ferry_lantern_hung: true,
      },
      undefined,
      {
        objective_label: "Collect the Soft Ledger hush at Nib's stall",
        objective_hint: 'Talk to Nib at the Goblin Market.',
        objective_location: 'The Goblin Market',
      },
    );
    expect(active?.label).toMatch(/Soft Ledger hush/i);
    expect(active?.hint).toMatch(/Nib/i);
  });

  it('keeps the river continuation open after the ledger until the lantern choice', () => {
    const { steps, next } = chapterOneQuestProgress({
      chapter_one_complete: true,
      caldus_warden_victory_reported: true,
      green_hand_campaign_complete: true,
      echo_ward_complete: true,
      silt_heart_echo_settled: true,
      waterway_river_ledger_closed: true,
    });
    const epilogue = steps.find(step => step.id === 'chapter_two_pilgrim_epilogue');
    expect(epilogue?.status).toBe('open');
    expect(next?.id).toBe('chapter_two_pilgrim_epilogue');
  });

  it('closes the river continuation only after the lantern decision', () => {
    const { steps, next } = chapterOneQuestProgress({
      chapter_one_complete: true,
      caldus_warden_victory_reported: true,
      green_hand_campaign_complete: true,
      echo_ward_complete: true,
      silt_heart_echo_settled: true,
      waterway_river_ledger_closed: true,
      waterway_market_gossip_sealed: true,
      waterway_silt_breach_complete: true,
      waterway_ferry_quiet_standing_acknowledged: true,
      waterway_ferry_rumormonger_stung: true,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_fence_cased: true,
      waterway_post_brass_buyers_read: true,
      waterway_ferry_lantern_refused: true,
    });
    const epilogue = steps.find(step => step.id === 'chapter_two_pilgrim_epilogue');
    expect(epilogue?.status).toBe('done');
    expect(next).toBeNull();
  });

  it('does not resurrect the opening bell objective for a post-bell save', () => {
    const { active } = visibleQuestTimeline(
      {
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        waterway_river_ledger_closed: true,
      },
      undefined,
      {
        main_quest_step_id: 'bell_quest_accepted',
        objective_label: 'Find out what happened to the shrine bell',
        objective_hint: 'The cellar is behind you. Continue toward the shrine.',
        objective_location: 'The Shrine of the Forgotten',
      },
    );
    expect(active?.id).toBe('chapter_two_pilgrim_epilogue');
    expect(active?.label).not.toMatch(/shrine bell|cellar|warden fell/i);
  });

  it('prefers ScenePackage objective copy over the cellar fallback', () => {
    const { active } = visibleQuestTimeline({}, undefined, {
      location: 'The Shrine of the Forgotten',
      objective_label: 'Ask about the stolen shrine bell',
      objective_hint: 'You reached the shrine. Ask what happened to the bell.',
      objective_location: 'The Shrine of the Forgotten',
    });
    expect(active?.label).toBe('Ask about the stolen shrine bell');
    expect(active?.hint).not.toMatch(/explore the cellar/i);
  });

  it('prefers engine yard objective over stale JSON when Vex persuade failed', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
        green_hand_brass_yard_arrived: true,
        green_hand_vex_persuade_failed: true,
        green_hand_customer_rate: true,
      },
      undefined,
      {
        main_quest_step_id: 'green_hand_adventure_complete',
        objective_label: "End Vex's brass racket",
        objective_hint:
          'Vex already refused persuasion at the North Brass Yard. Pay 12 gp hush, investigate the manifests, or fight — words will not work again.',
        objective_location: 'The North Brass Yard',
      },
    );
    expect(active?.hint).toMatch(/refused persuasion/i);
    expect(active?.hint).not.toMatch(/travel to the north brass yard/i);
    expect(active?.hint).not.toMatch(/negotiate/i);
  });

  it('hands every recovered brass proof back to Caldus without a stale bargain prompt', () => {
    const cases: Array<{ flags: Record<string, boolean>; id: string; label: string }> = [
      {
        flags: {
          chapter_one_complete: true,
          caldus_warden_victory_reported: true,
          green_hand_quest_accepted: true,
          green_hand_quest_complete: true,
          green_hand_courier_met: true,
          green_hand_north_yard_known: true,
          green_hand_vex_exposed: true,
        },
        id: 'green_hand_adventure_complete',
        label: 'Bring brass proof to Caldus',
      },
      {
        flags: {
          chapter_one_complete: true,
          caldus_warden_victory_reported: true,
          green_hand_quest_accepted: true,
          green_hand_quest_complete: true,
          green_hand_courier_met: true,
          green_hand_north_yard_known: true,
          green_hand_adventure_complete: true,
          broken_moon_wharf_known: true,
          broken_moon_sera_exposed: true,
        },
        id: 'broken_moon_wharf_complete',
        label: 'Bring crate seals to Caldus',
      },
      {
        flags: {
          chapter_one_complete: true,
          caldus_warden_victory_reported: true,
          green_hand_quest_accepted: true,
          green_hand_quest_complete: true,
          green_hand_courier_met: true,
          green_hand_north_yard_known: true,
          green_hand_adventure_complete: true,
          broken_moon_wharf_known: true,
          broken_moon_wharf_complete: true,
          green_hand_camp_fallout_known: true,
          green_hand_camp_fallout_complete: true,
          river_brass_scavenge_known: true,
          river_brass_scavenge_recovered: true,
        },
        id: 'river_brass_scavenge_complete',
        label: 'Bring river seals to Caldus',
      },
    ];

    for (const scenario of cases) {
      const { active } = visibleQuestTimeline(scenario.flags);
      expect(active?.id).toBe(scenario.id);
      expect(active?.label).toBe(scenario.label);
      expect(active?.hint).toMatch(/report to Caldus/i);
      expect(active?.location).toBe('The Shrine of the Forgotten');
      expect(active?.hint).not.toMatch(/negotiate|pay|fight|bargain/i);
    }
  });

  it('uses the packaged Nib proof handoff in the core bell objective', () => {
    const { active } = visibleQuestTimeline(
      { bell_quest_accepted: true },
      undefined,
      {
        main_quest_step_id: 'bell_acquired',
        objective_label: 'Ask Nib to honor the proof',
        objective_hint: 'Nib has seen your proof. Ask him to hand over the stolen shrine bell — no roll needed.',
        objective_location: 'The Goblin Market',
      },
    );
    expect(active?.label).toBe('Ask Nib to honor the proof');
    expect(active?.hint).toMatch(/no roll needed/i);
    expect(active?.location).toBe('The Goblin Market');
  });

  it('shows vault descent after vault is unlocked', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
      vault_hint_given: true,
      vault_unlocked: true,
    }, undefined, null, 3);
    expect(active?.id).toBe('vault_first_descent');
    expect(active?.location).toBe('The Vault of Echoes');
    expect(active?.hint).toMatch(/from the shrine/i);
    expect(active?.hint).toMatch(/level 3/i);
  });

  it('uses the packaged level-three Vault descent objective without stale leveling copy', () => {
    const { active } = visibleQuestTimeline(
      {
        bell_quest_accepted: true,
        bell_acquired: true,
        bell_quest_complete: true,
        vault_hint_given: true,
        vault_unlocked: true,
      },
      undefined,
      {
        main_quest_step_id: 'vault_first_descent',
        objective_label: 'Brave the Vault of Echoes',
        objective_hint: 'Descend into the Vault of Echoes and survive its first descent before the Bell Warden.',
        objective_location: 'The Vault of Echoes',
      },
      3,
    );
    expect(active?.label).toBe('Brave the Vault of Echoes');
    expect(active?.hint).toMatch(/survive its first descent/i);
    expect(active?.hint).not.toMatch(/grow strong enough|level 3/i);
  });

  it('uses the packaged Bell Warden objective after the level gate is cleared', () => {
    const { active } = visibleQuestTimeline(
      {
        bell_quest_accepted: true,
        bell_acquired: true,
        bell_quest_complete: true,
        vault_hint_given: true,
        vault_unlocked: true,
        vault_first_descent_story_awarded: true,
      },
      undefined,
      {
        main_quest_step_id: 'chapter_one_complete',
        objective_label: 'Defeat the Bell Warden',
        objective_hint: "Travel to the Bell Warden's Pit when you are ready — study the toll carving for a clue before you face the Warden.",
        objective_location: "The Bell Warden's Pit",
      },
      3,
    );
    expect(active?.label).toBe('Defeat the Bell Warden');
    expect(active?.hint).toMatch(/study the toll carving/i);
    expect(active?.location).toBe("The Bell Warden's Pit");
  });

  it('keeps the Caldus report actionable when a stale package offers Green Hand early', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        caldus_warden_victory_reported: false,
      },
      undefined,
      {
        main_quest_step_id: 'caldus_warden_victory_reported',
        objective_label: 'Take the Green Hand toll quest',
        objective_hint: 'Ask Caldus what still stirs — he names false Green Hand tolls at the Moonbroken Landing beyond the Goblin Market.',
        objective_location: 'The Shrine of the Forgotten',
      },
      3,
    );
    expect(active?.id).toBe('caldus_warden_victory_reported');
    expect(active?.label).toMatch(/Tell Caldus/i);
    expect(active?.hint).toMatch(/report the Bell Warden's fall/i);
    expect(active?.location).toBe('The Shrine of the Forgotten');
  });

  it('does not reopen a completed continuation step from a stale scene package', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
      },
      undefined,
      {
        main_quest_step_id: 'green_hand_quest_accepted',
        objective_label: 'Take the Green Hand toll quest',
        objective_hint: 'After reporting the Warden, ask Caldus what still stirs — he names false tolls at the Moonbroken Landing.',
        objective_location: 'The Shrine of the Forgotten',
      },
      3,
    );
    expect(active?.id).toBe('green_hand_quest_complete');
    expect(active?.label).toBe('Silence the false tolls');
    expect(active?.location).toBe('The Moonbroken Landing');
  });

  it('advances past Soft Ledger when flags moved on but package still shows courier copy', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
      },
      undefined,
      {
        main_quest_step_id: 'green_hand_north_yard_known',
        objective_label: 'Find the Green Hand courier',
        objective_hint:
          'Return to the Goblin Market and seek the Green Hand courier — honest words, a frightened brand, a courier lie, coin, or steel each change the welcome.',
        objective_location: 'The Goblin Market',
      },
      3,
    );
    expect(active?.id).toBe('green_hand_adventure_complete');
    expect(active?.label).toMatch(/End Vex|brass racket/i);
  });

  it('under level 3 right after vault unlock points Overview at crypt prep, not descend-only', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
      vault_hint_given: true,
      vault_unlocked: true,
    }, undefined, { location: 'The Shrine of the Forgotten' }, 1);
    expect(active?.label).toMatch(/Reach level 3/i);
    expect(active?.hint).toMatch(/crypt relic|Forgotten Crypt/i);
    expect(active?.hint).not.toMatch(/^Descend into the Vault of Echoes for the first descent/i);
  });

  it('rewrites the Warden objective under level 3 to name XP paths', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
      vault_hint_given: true,
      vault_unlocked: true,
      vault_first_descent_story_awarded: true,
    }, undefined, { location: 'The Vault of Echoes' }, 2);
    expect(active?.id).toBe('chapter_one_complete');
    expect(active?.label).toMatch(/Reach level 3/i);
    expect(active?.location).toBe('The Forgotten Crypt');
    expect(active?.hint).toMatch(/crypt relic|Forgotten Crypt/i);
  });

  it('under level 3 from the shrine aims Map/Quests at the Vault first hop toward the crypt', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
      vault_hint_given: true,
      vault_unlocked: true,
      vault_first_descent_story_awarded: true,
    }, undefined, { location: 'The Shrine of the Forgotten' }, 2);
    expect(active?.location).toBe('The Vault of Echoes');
    expect(active?.hint).toMatch(/Vault of Echoes|crypt relic/i);
    expect(active?.location).not.toBe('The Forgotten Crypt');
  });

  it('under level 3 from the shrine aims bandit prep at the Market first hop', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
      vault_hint_given: true,
      vault_unlocked: true,
      vault_first_descent_story_awarded: true,
      crypt_relic_claimed: true,
    }, undefined, { location: 'The Shrine of the Forgotten' }, 2);
    expect(active?.location).toBe('The Goblin Market');
    expect(active?.hint).toMatch(/Goblin Market|Bandit Camp/i);
  });

  it('mirrors chronicle coaching after Green Hand brass war closes', () => {
    const { active } = visibleQuestTimeline({
      chapter_one_complete: true,
      green_hand_campaign_complete: true,
    });
    expect(active?.label).toMatch(/Green Hand brass war closed/i);
    expect(active?.hint).toMatch(/Echo Ward/i);
  });

  it('does not reopen the Green Hand toll quest after the brass war is closed', () => {
    const { next, active } = {
      ...chapterOneQuestProgress({
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
      }),
      ...visibleQuestTimeline({
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
      }),
    };
    expect(next?.id).toBe('echo_ward_complete');
    expect(active?.label).toMatch(/Face the Echo Ward/i);
    expect(active?.location).toBe('The Forgotten Crypt');
  });

  it('names Echo Ward offer on Play after GH complete', () => {
    const { active } = visibleQuestTimeline({
      chapter_one_complete: true,
      green_hand_campaign_complete: true,
      echo_ward_quest_offered: true,
    });
    expect(active?.label).toMatch(/Ask Caldus about the Echo Ward/i);
    expect(active?.hint).toMatch(/Ask Caldus about the Echo Ward/i);
  });

  it('does not tell the player to travel when already in the Forgotten Crypt', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
      },
      undefined,
      { location: 'The Forgotten Crypt' },
    );
    expect(active?.label).toMatch(/Face the Echo Ward/i);
    expect(active?.hint).toMatch(/Study it|Study the Echo Ward/i);
    expect(active?.hint).not.toMatch(/Travel to the Forgotten Crypt/i);
  });

  it('explains that a failed glyph disarm woke the shadow instead of claiming the trap is handled', () => {
    const { active } = visibleQuestTimeline(
      {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
        echo_ward_trap_triggered: true,
      },
      undefined,
      { location: 'The Forgotten Crypt' },
    );
    expect(active?.hint).toMatch(/glyph flared|brass shadow/i);
    expect(active?.hint).toMatch(/Finish the fight/i);
    expect(active?.hint).not.toMatch(/trap is handled/i);
  });

  it('points to Caldus for the vault step after the bell is returned', () => {
    const { active } = visibleQuestTimeline({
      bell_quest_accepted: true,
      bell_acquired: true,
      bell_quest_complete: true,
    });
    expect(active?.id).toBe('vault_hint_given');
    expect(active?.location).toBe('The Shrine of the Forgotten');
    expect(active?.hint).toMatch(/Caldus/i);
    expect(active?.hint).not.toMatch(/Sunken Corridor/i);
  });
});
