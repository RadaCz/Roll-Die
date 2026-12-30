import { describe, expect, it } from 'vitest';
import type { JournalEvent } from '../types';
import {
  questJournalSnippets,
  questLearnedFromFlags,
  questObjectiveWhy,
  questStakesMessage,
} from './questStory';

describe('questStory', () => {
  it('lists learned milestones from flags only', () => {
    const learned = questLearnedFromFlags({ bell_quest_accepted: true, bell_acquired: true });
    expect(learned.length).toBe(2);
    expect(learned[0]).toMatch(/Caldus/);
    expect(learned[1]).toMatch(/Nib/);
  });

  it('changes stakes with progression', () => {
    expect(questStakesMessage({})).toMatch(/cellar/i);
    expect(questStakesMessage({})).not.toMatch(/bell|vault|echo/i);
    expect(questStakesMessage({}, { location: 'The Whispering Cellar' })).toMatch(/cellar/i);
    expect(questStakesMessage({}, {
      location: 'The Shrine of the Forgotten',
      visitedLocations: ['The Shrine of the Forgotten'],
    })).toMatch(/shrine/i);
    expect(questStakesMessage({ bell_quest_accepted: true })).toMatch(/Without the bell/i);
    expect(questStakesMessage({ chapter_one_complete: true })).toMatch(/cellar/i);
  });

  it('keeps the cellar opening why-line free of the stolen bell', () => {
    expect(
      questObjectiveWhy(
        { id: 'bell_quest_accepted', label: 'Explore the Whispering Cellar', hint: 'Inspect the stone panel and follow clues deeper underground.' },
        {},
      ),
    ).toMatch(/stone panel/i);
    expect(
      questObjectiveWhy(
        { id: 'bell_quest_accepted', label: 'Explore the Whispering Cellar', hint: 'Inspect the stone panel and follow clues deeper underground.' },
        {},
      ),
    ).not.toMatch(/bell/i);
  });

  it('names Echo Ward after Green Hand campaign closes', () => {
    expect(
      questStakesMessage({
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
      }),
    ).toMatch(/Echo Ward/i);
  });

  it('differentiates echo fight and silence stakes', () => {
    expect(
      questStakesMessage({
        echo_ward_complete: true,
        echo_ward_fought: true,
      }),
    ).toMatch(/muted brass dust/i);
    expect(
      questStakesMessage({
        echo_ward_complete: true,
        echo_ward_silenced: true,
      }),
    ).toMatch(/mute/i);
    expect(
      questStakesMessage({
        echo_ward_complete: true,
        echo_ward_bound: true,
      }),
    ).toMatch(/warning charm/i);
  });

  it('names intimidation and deception stakes after the toll quest closes', () => {
    expect(
      questStakesMessage({
        green_hand_quest_complete: true,
        green_hand_toll_intimidated: true,
      }),
    ).toMatch(/Fear opened the Moonbroken pier/i);
    expect(
      questStakesMessage({
        green_hand_quest_complete: true,
        green_hand_toll_deceived: true,
      }),
    ).toMatch(/courier lie/i);
  });

  it('turns the campaign stakes into a Caldus report after each proof branch', () => {
    const proofBranches: Record<string, boolean>[] = [
      { green_hand_vex_exposed: true, green_hand_adventure_complete: false },
      { broken_moon_wharf_known: true, broken_moon_sera_exposed: true, broken_moon_wharf_complete: false },
      { river_brass_scavenge_known: true, river_brass_scavenge_recovered: true, river_brass_scavenge_complete: false },
    ];
    for (const flags of proofBranches) {
      expect(questStakesMessage(flags)).toMatch(/return to Caldus/i);
      expect(questStakesMessage(flags)).not.toMatch(/negotiate|pay|fight|bargain/i);
    }
  });

  it('keeps the objective explanation aligned with proof handoff', () => {
    const proofBranches: Array<[
      'green_hand_north_yard_known' | 'broken_moon_wharf_known' | 'river_brass_scavenge_known',
      Record<string, boolean>,
    ]> = [
      ['green_hand_north_yard_known', { green_hand_vex_exposed: true, green_hand_adventure_complete: false }],
      ['broken_moon_wharf_known', { broken_moon_sera_exposed: true, broken_moon_wharf_complete: false }],
      ['river_brass_scavenge_known', { river_brass_scavenge_recovered: true, river_brass_scavenge_complete: false }],
    ];
    for (const [id, flags] of proofBranches) {
      expect(questObjectiveWhy({ id, label: '', hint: '' }, flags)).toMatch(/return to Caldus/i);
    }
  });

  it('moves the pilgrim chain from Soft Ledger to Mara without reopening Caldus', () => {
    const message = questStakesMessage({
      green_hand_campaign_complete: true,
      echo_ward_complete: true,
      echo_ward_bound: true,
      echo_charm_shrine_blessing: true,
      soft_ledger_pilgrim_door: true,
      mara_pilgrim_pier_tip: false,
    });
    expect(message).toMatch(/ask Mara/i);
    expect(message).toMatch(/quieter ferry/i);
    expect(message).not.toMatch(/talk to Caldus/i);
  });

  it('keeps the waterway stakes moving after Mara names the deeper pulse', () => {
    expect(questStakesMessage({ mara_pilgrim_pier_tip: true })).toMatch(/deeper pulse/i);
    expect(questStakesMessage({ waterway_silt_heart_named: true })).toMatch(/clear the Green Hand brass silt/i);
    expect(questStakesMessage({ river_brass_scavenge_complete: true })).toMatch(/answer the silt-heart pulse/i);
    expect(questStakesMessage({ silt_heart_echo_settled: true })).toMatch(/close the river ledger/i);
    expect(questStakesMessage({
      silt_heart_echo_settled: true,
      soft_ledger_silt_crossing_hush: true,
    })).toMatch(/close the river ledger/i);
    expect(questStakesMessage({
      mara_pilgrim_pier_tip: true,
      echo_charm_shrine_blessing: true,
      waterway_river_ledger_closed: true,
    })).toMatch(/warning chain is complete/i);
  });

  it('projects the post-ledger watch and ferry-breach sequence', () => {
    const base = { waterway_river_ledger_closed: true };
    expect(questStakesMessage({ ...base, waterway_pilgrim_watch_named: true })).toMatch(/walk the pilgrim watch/i);
    expect(questStakesMessage({
      ...base,
      waterway_pilgrim_watch_named: true,
      waterway_pilgrim_watch_complete: true,
      soft_ledger_silt_crossing_hush: true,
    })).toMatch(/collect the Soft Ledger hush/i);
    expect(questStakesMessage({
      ...base,
      waterway_pilgrim_watch_complete: true,
    })).toMatch(/hear what Nib/i);
    expect(questStakesMessage({
      ...base,
      waterway_market_fence_line_heard: true,
    })).toMatch(/recover the wet brass chalk/i);
    expect(questStakesMessage({
      ...base,
      waterway_fence_chalk_secured: true,
    })).toMatch(/seal the market gossip/i);
    expect(questStakesMessage({
      ...base,
      waterway_market_gossip_sealed: true,
    })).toMatch(/ask Caldus what woke/i);
    expect(questStakesMessage({
      ...base,
      waterway_silt_breach_known: true,
    })).toMatch(/scout the silt breach/i);
    expect(questStakesMessage({
      ...base,
      waterway_silt_breach_scouted: true,
    })).toMatch(/quell the ferry silt breach/i);
    expect(questStakesMessage({
      ...base,
      waterway_silt_breach_complete: true,
    })).toMatch(/report to Caldus/i);
    expect(questStakesMessage({
      ...base,
      waterway_silt_breach_complete: true,
      waterway_silt_breach_reported_caldus: true,
    })).toMatch(/stand watch/i);
    expect(questStakesMessage({
      ...base,
      waterway_ferry_quiet_standing_acknowledged: true,
    })).toMatch(/sting the hawker/i);
    expect(questStakesMessage({
      ...base,
      waterway_ferry_rumormonger_stung: true,
    })).toMatch(/invent your next move/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
    })).toMatch(/ask Mara what pilgrims still fear/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
    })).toMatch(/search the Underground River/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_buyers_read: true,
    })).toMatch(/case Nib/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_buyers_read: true,
      waterway_post_brass_fence_cased: true,
    })).toMatch(/ask Caldus about the snapped ferry lantern/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_buyers_read: true,
      waterway_post_brass_fence_cased: true,
      waterway_ferry_lantern_asked: true,
      waterway_ferry_lantern_bought: true,
    })).toMatch(/hang it on the snapped hook/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_buyers_read: true,
      waterway_post_brass_fence_cased: true,
      waterway_ferry_lantern_asked: true,
      waterway_ferry_lantern_hung: true,
    })).toMatch(/brass road is closed/i);
    expect(questStakesMessage({
      ...base,
      waterway_brass_invent_scheme_done: true,
      waterway_pilgrim_fear_named: true,
      waterway_post_brass_buyers_read: true,
      waterway_post_brass_fence_cased: true,
      waterway_ferry_lantern_asked: true,
      waterway_ferry_lantern_refused: true,
    })).toMatch(/empty ferry chains/i);
  });

  it('does not let the chapter-two spine explanation reopen an earlier waterway beat', () => {
    const why = questObjectiveWhy(
      { id: 'chapter_two_pilgrim_epilogue', label: 'Ask Mara about the deeper pulse', hint: '' },
      {
        waterway_river_ledger_closed: true,
        waterway_pilgrim_watch_named: true,
        waterway_pilgrim_watch_complete: true,
      },
    );
    expect(why).toMatch(/hear what Nib/i);
    expect(why).not.toMatch(/close the river ledger/i);
  });

  it('records Green Hand toll milestones for quest journal', () => {
    const learned = questLearnedFromFlags({
      green_hand_quest_accepted: true,
      green_hand_toll_paid: true,
      green_hand_quest_complete: true,
    });
    expect(learned.some(line => /Moonbroken Landing/i.test(line))).toBe(true);
    expect(learned.some(line => /paid Rell/i.test(line))).toBe(true);
  });

  it('explains Green Hand quest objectives for Quest Chronicle', () => {
    expect(
      questObjectiveWhy(
        { id: 'green_hand_quest_accepted', label: 'Take the Green Hand toll quest', hint: '' },
        {},
      ),
    ).toMatch(/Caldus/i);
    expect(
      questObjectiveWhy(
        { id: 'green_hand_quest_complete', label: 'Silence the false tolls', hint: '' },
        { green_hand_toll_persuade_failed: true },
      ),
    ).toMatch(/steel or gold/i);
    expect(
      questObjectiveWhy(
        { id: 'green_hand_north_yard_known', label: 'Read the Soft Ledger Cut', hint: '' },
        {},
      ),
    ).toMatch(/Vex/i);
  });

  it('links recent quest journal beats', () => {
    const events: JournalEvent[] = [
      { id: 1, character_id: 'c', action: 'search', result: 'Dust.', created_at: '2026-01-01T10:00:00Z' },
      { id: 2, character_id: 'c', action: 'talk to Caldus', result: 'Caldus asks about the bell.', created_at: '2026-01-01T11:00:00Z' },
    ];
    const snippets = questJournalSnippets(events, ['quest', 'talk'], 2);
    expect(snippets).toHaveLength(1);
    expect(snippets[0].id).toBe(2);
  });
});
