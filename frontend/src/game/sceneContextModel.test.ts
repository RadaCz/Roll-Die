import { describe, expect, it } from 'vitest';
import { characterStub } from '../test/characterStub';
import type { ScenePackage } from '../types';
import { buildSceneContextView } from './sceneContextModel';

function fullPkg(location: string, overrides: Partial<ScenePackage> = {}): ScenePackage {
  return {
    schema_version: 1,
    content_version: 'chapter_one_v1',
    scene_id: `${location}.default`,
    location_id: location,
    description_facts: ['Damp stone breathes cold air.'],
    campaign_recall: [],
    npcs_present: [],
    objects: [],
    interactions: [],
    clues: [],
    quest_context: { main_quest_step_id: 'bell_quest_accepted', active_side_quests: [], completed_flags: [] },
    risks: [],
    ui_suggestions: [
      {
        interaction_id: 'explore.survey',
        label_key: 'Survey the area',
        action: `search ${location}`,
        priority: 10,
      },
    ],
    ...overrides,
  };
}

describe('buildSceneContextView', () => {
  it('uses the shared XP first hop while the Bell Warden level gate is active', () => {
    const underleveled = characterStub({
      id: 'level-gate-first-hop',
      name: 'Hero',
      character_class: 'fighter',
      level: 2,
      location: 'The Sunken Corridor',
      quest_flags: {
        bell_quest_accepted: true,
        bell_acquired: true,
        bell_quest_complete: true,
        vault_hint_given: true,
        vault_unlocked: true,
      },
      scene_package: fullPkg('The Sunken Corridor', {
        quest_context: {
          main_quest_step_id: 'chapter_one_complete',
          active_side_quests: [],
          completed_flags: [],
          objective_label: 'Defeat the Bell Warden',
          objective_hint: 'Enter the Bell Warden\'s Pit when you are ready.',
          objective_location: "The Bell Warden's Pit",
        },
      }),
    });

    const objective = buildSceneContextView(underleveled)?.objective;
    expect(objective?.label).toBe('Reach level 3 before the Bell Warden');
    expect(objective?.location).toBe('The Vault of Echoes');
    expect(objective?.hint).toMatch(/Vault of Echoes|level 3/i);
  });

  it('shows the wounded-runner choice and both authored consequences at camp arrival', () => {
    const camp = characterStub({
      id: 'bandit-arrival',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Bandit Camp',
      quest_flags: {},
      scene_package: fullPkg('The Bandit Camp', {
        description_facts: [
          'A wounded bandit runner watches from the shadows and begs for a healing potion.',
        ],
        objects: [
          {
            object_id: 'bandit_wounded_runner',
            label: 'Wounded bandit runner',
            state: 'bleeding',
            inspectable: false,
          },
        ],
        interactions: [
          {
            interaction_id: 'bandit.help_wounded',
            label: 'Help the wounded bandit',
            category: 'manipulate',
            suggested_action_text: 'help the bandit',
            outcomes_summary: 'Give one healing potion; he points you toward Nib\'s fence board.',
          },
          {
            interaction_id: 'bandit.refuse_wounded',
            label: 'Refuse the wounded bandit',
            category: 'manipulate',
            suggested_action_text: 'ignore the wounded bandit',
            outcomes_summary: 'The camp becomes alert and a bloodstained IOU remains for Nib.',
          },
        ],
        ui_suggestions: [
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the bandit', priority: 112 },
          { interaction_id: 'bandit.refuse_wounded', label_key: 'Refuse the wounded bandit', action: 'ignore the wounded bandit', priority: 111 },
        ],
      }),
    });

    const view = buildSceneContextView(camp);
    expect(view?.objects[0]?.label).toBe('Wounded bandit runner');
    expect(view?.approaches.map(approach => approach.interactionId)).toEqual([
      'bandit.help_wounded',
      'bandit.refuse_wounded',
    ]);
    expect(view?.approaches.map(approach => approach.summary).join(' ')).toMatch(/potion|IOU/i);
  });

  it('shows only current Goblin Market bell choices with their authored costs', () => {
    const market = characterStub({
      id: 'market-bell-approaches',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Goblin Market',
      scene_package: fullPkg('The Goblin Market', {
        interactions: [
          {
            interaction_id: 'market.ask_nib_bell',
            label: 'Persuade Nib',
            category: 'quest',
            suggested_action_text: 'ask Nib about the shrine bell; persuade',
            outcomes_summary: 'Persuasion vs DC 12; one attempt. Failure leaves the bell here, but proof and other approaches remain.',
          },
          {
            interaction_id: 'market.bluff_nib_bell',
            label: 'Bluff Nib',
            category: 'talk',
            suggested_action_text: 'ask Nib about the shrine bell; bluff',
            outcomes_summary: 'Deception vs DC 12; one attempt. A failed bluff costs any later ledger bargain with Nib.',
          },
          {
            interaction_id: 'market.intimidate_nib_bell',
            label: 'Threaten Nib',
            category: 'talk',
            suggested_action_text: 'ask Nib about the shrine bell; threaten',
            outcomes_summary: 'Intimidation vs DC 12; one attempt. The threat closes any later ledger bargain, even if Nib resists.',
          },
          {
            interaction_id: 'market.ledger_trade_bell',
            label: 'Trade the bandit ledger for the shrine bell',
            category: 'talk',
            suggested_action_text: 'trade the Shrine goods ledger to Nib for the shrine bell',
            outcomes_summary: 'No roll: Nib gives you the bell, but keeps the ledger Caldus could study for Bell Chorus preparation.',
          },
          {
            interaction_id: 'market.press_brass_moon_token',
            label: 'Confront Nib with the broken-moon token',
            category: 'talk',
            suggested_action_text: 'confront Nib with the broken-moon brass token',
            outcomes_summary: 'Use the corridor broken-moon brass token — Nib admits the shrine-goods fence route.',
          },
          {
            interaction_id: 'market.claim_pilgrim_favor',
            label: 'Claim pilgrim favor',
            category: 'talk',
            suggested_action_text: 'claim the pilgrim favor',
            outcomes_summary: 'Receive a separate reward.',
          },
          {
            interaction_id: 'market.leave',
            label: 'Travel to the shrine',
            category: 'travel',
            suggested_action_text: 'travel to the shrine',
            outcomes_summary: 'Leave for the shrine.',
          },
        ],
      }),
    });

    expect(buildSceneContextView(market)?.approaches).toEqual([
      {
        interactionId: 'market.ask_nib_bell',
        label: 'Persuade Nib',
        summary: 'Persuasion vs DC 12; one attempt. Failure leaves the bell here, but proof and other approaches remain.',
        action: 'ask Nib about the shrine bell; persuade',
      },
      {
        interactionId: 'market.bluff_nib_bell',
        label: 'Bluff Nib',
        summary: 'Deception vs DC 12; one attempt. A failed bluff costs any later ledger bargain with Nib.',
        action: 'ask Nib about the shrine bell; bluff',
      },
      {
        interactionId: 'market.intimidate_nib_bell',
        label: 'Threaten Nib',
        summary: 'Intimidation vs DC 12; one attempt. The threat closes any later ledger bargain, even if Nib resists.',
        action: 'ask Nib about the shrine bell; threaten',
      },
      {
        interactionId: 'market.ledger_trade_bell',
        label: 'Trade the bandit ledger for the shrine bell',
        summary: 'No roll: Nib gives you the bell, but keeps the ledger Caldus could study for Bell Chorus preparation.',
        action: 'trade the Shrine goods ledger to Nib for the shrine bell',
      },
      {
        interactionId: 'market.press_brass_moon_token',
        label: 'Confront Nib with the broken-moon token',
        summary: 'Use the corridor broken-moon brass token — Nib admits the shrine-goods fence route.',
        action: 'confront Nib with the broken-moon brass token',
      },
    ]);
  });

  it('shows the broken-moon evidence route in Corridor context', () => {
    const corridor = characterStub({
      id: 'corridor-brass-route',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Sunken Corridor',
      scene_package: fullPkg('The Sunken Corridor', {
        interactions: [
          {
            interaction_id: 'corridor.ask_mara_brass_token',
            label: 'Ask Mara about the brass token',
            category: 'talk',
            suggested_action_text: 'ask Mara about the brass token',
            outcomes_summary: 'Mara names the broken moon as a Goblin Market fence stamp.',
          },
          {
            interaction_id: 'corridor.follow_brass_token_to_market',
            label: 'Follow the broken-moon mark toward the Market',
            category: 'travel',
            suggested_action_text: 'travel to The Shrine of the Forgotten',
            outcomes_summary: 'The silt token points through the shrine road toward Nib\'s stalls.',
          },
        ],
      }),
    });

    expect(buildSceneContextView(corridor)?.approaches).toEqual([
      {
        interactionId: 'corridor.ask_mara_brass_token',
        label: 'Ask Mara about the brass token',
        summary: 'Mara names the broken moon as a Goblin Market fence stamp.',
        action: 'ask Mara about the brass token',
      },
      {
        interactionId: 'corridor.follow_brass_token_to_market',
        label: 'Follow the broken-moon mark toward the Market',
        summary: 'The silt token points through the shrine road toward Nib\'s stalls.',
        action: 'travel to The Shrine of the Forgotten',
      },
    ]);
  });

  it('surfaces the post-Echo Mara and pilgrim-watch choices in Corridor context', () => {
    const corridor = characterStub({
      id: 'corridor-waterway-continuation',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Sunken Corridor',
      quest_flags: {
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        waterway_river_ledger_closed: true,
        waterway_pilgrim_watch_named: true,
        waterway_brass_invent_scheme_done: true,
        waterway_market_gossip_sealed: true,
        waterway_silt_breach_complete: true,
        waterway_ferry_quiet_standing_acknowledged: true,
        waterway_ferry_rumormonger_stung: true,
      },
      scene_package: fullPkg('The Sunken Corridor', {
        interactions: [
          {
            interaction_id: 'corridor.pilgrim_watch_patrol',
            label: 'Walk the pilgrim watch',
            category: 'explore',
            suggested_action_text: 'walk the pilgrim watch in the corridor',
            outcomes_summary: 'Survival reads wet chalk and runner gossip — story XP and scrap gold; bind-path heroes may still ask Mara about the pier.',
          },
          {
            interaction_id: 'corridor.ask_mara_pilgrim_pier',
            label: 'Ask Mara about the pilgrim pier',
            category: 'talk',
            suggested_action_text: 'ask Mara about the pilgrim pier',
            outcomes_summary: 'Mara names the low chalk ferry approach — softer Athletics on the river chain.',
          },
          {
            interaction_id: 'corridor.ask_mara_pilgrims_fear',
            label: 'Ask Mara what pilgrims still fear',
            category: 'talk',
            suggested_action_text: 'ask Mara what pilgrims still fear on the shrine road',
            outcomes_summary: 'Class skill (Religion / Insight / Persuasion / Arcana) names pilgrim fear — success sets campaign recall and eases post-coda river scout DC by 1.',
          },
          {
            interaction_id: 'corridor.mara_brief_silt_breach',
            label: 'Ask Mara about the ferry claws',
            category: 'talk',
            suggested_action_text: 'ask Mara about the kobold claws on the ferry chain',
            outcomes_summary: 'Marks the tunnel mouth on your river scout.',
          },
          {
            interaction_id: 'corridor.travel_underground_river',
            label: 'Travel to the Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary: 'Meet the brass scavengers in the silt crate.',
          },
          {
            interaction_id: 'corridor.follow_tracks_to_shrine',
            label: 'Follow the wet tracks to the shrine',
            category: 'travel',
            suggested_action_text: 'travel to The Shrine of the Forgotten',
            outcomes_summary: 'The logged footprints climb under the shrine doors.',
          },
          {
            interaction_id: 'corridor.follow_waterway',
            label: 'Follow the waterway to the Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary: "Follow Mara's warning downstream to the broken ferry.",
          },
        ],
      }),
    });

    const view = buildSceneContextView(corridor);
    expect(view?.approaches.map(approach => approach.interactionId)).toEqual([
      'corridor.pilgrim_watch_patrol',
      'corridor.ask_mara_pilgrim_pier',
      'corridor.ask_mara_pilgrims_fear',
      'corridor.mara_brief_silt_breach',
      'corridor.travel_underground_river',
      'corridor.follow_tracks_to_shrine',
      'corridor.follow_waterway',
    ]);
    expect(view?.approaches.map(approach => approach.summary).join(' ')).toMatch(
      /wet chalk|low chalk ferry|pilgrim fear|tunnel mouth|brass scavengers|broken ferry/i,
    );
  });

  it('shows post-war market brass invent costs from the scene package', () => {
    const wizard = characterStub({
      id: 'market-invent',
      name: 'Sage',
      character_class: 'wizard',
      location: 'The Goblin Market',
      scene_package: fullPkg('The Goblin Market', {
        interactions: [
          {
            interaction_id: 'market.invent_brass_scheme',
            label: 'Invent a scheme against the brass smugglers',
            category: 'talk',
            suggested_action_text: 'trace the brass chalk smugglers at Nib fence with arcane study',
            outcomes_summary: 'Investigation DC 14 — tie smears to repeat runners; success closes the one-shot invent beat.',
          },
          {
            interaction_id: 'market.leave',
            label: 'Travel to the shrine',
            category: 'travel',
            suggested_action_text: 'travel to the shrine',
            outcomes_summary: 'Leave for the shrine.',
          },
        ],
      }),
    });
  const view = buildSceneContextView(wizard);
  expect(view?.approaches).toEqual([
    {
      interactionId: 'market.invent_brass_scheme',
      label: 'Invent a scheme against the brass smugglers',
      summary: 'Investigation DC 14 — tie smears to repeat runners; success closes the one-shot invent beat.',
      action: 'trace the brass chalk smugglers at Nib fence with arcane study',
    },
  ]);
  });

  it('shows North Brass Yard Vex choices with authored costs', () => {
    const yard = characterStub({
      id: 'brass-yard',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The North Brass Yard',
      scene_package: fullPkg('The North Brass Yard', {
        interactions: [
          {
            interaction_id: 'brass_yard.persuade_vex',
            label: 'Negotiate with Vex',
            category: 'talk',
            suggested_action_text: 'persuade Vex to stop the brass wagons',
            outcomes_summary: 'DC drops with named fence / safe passage; rises with heat or abandon.',
          },
          {
            interaction_id: 'brass_yard.ask_hush_price',
            label: 'Ask Vex the hush price',
            category: 'talk',
            suggested_action_text: 'ask Vex the hush price',
            outcomes_summary: 'Learn the authoritative hush price without spending gold.',
          },
          {
            interaction_id: 'brass_yard.fight_vex',
            label: "Attack Vex's enforcers",
            category: 'combat',
            suggested_action_text: 'attack Vex',
            outcomes_summary: 'Fight the hobgoblin fence; victory ends the racket with cache gold.',
          },
          {
            interaction_id: 'brass_yard.travel_soft_ledger',
            label: 'Return to the Soft Ledger Cut',
            category: 'travel',
            suggested_action_text: 'travel to The Soft Ledger Cut',
            outcomes_summary: 'Leave for the ledger cut.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(yard)?.approaches).toEqual([
      {
        interactionId: 'brass_yard.persuade_vex',
        label: 'Negotiate with Vex',
        summary: 'DC drops with named fence / safe passage; rises with heat or abandon.',
        action: 'persuade Vex to stop the brass wagons',
      },
      {
        interactionId: 'brass_yard.ask_hush_price',
        label: 'Ask Vex the hush price',
        summary: 'Learn the authoritative hush price without spending gold.',
        action: 'ask Vex the hush price',
      },
      {
        interactionId: 'brass_yard.fight_vex',
        label: "Attack Vex's enforcers",
        summary: 'Fight the hobgoblin fence; victory ends the racket with cache gold.',
        action: 'attack Vex',
      },
      {
        interactionId: 'brass_yard.travel_soft_ledger',
        label: 'Return to the Soft Ledger Cut',
        summary: 'Leave for the ledger cut.',
        action: 'travel to The Soft Ledger Cut',
      },
    ]);
  });

  it('shows Broken Moon Wharf Sera choices with authored costs', () => {
    const wharf = characterStub({
      id: 'wharf',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Broken Moon Wharf',
      scene_package: fullPkg('The Broken Moon Wharf', {
        interactions: [
          {
            interaction_id: 'wharf.ask_crate_hush_price',
            label: 'Ask Sera the crate hush price',
            category: 'talk',
            suggested_action_text: 'ask about crate hush price',
            outcomes_summary: 'Learn crate hush gold and negotiation DC without paying.',
          },
          {
            interaction_id: 'wharf.investigate',
            label: 'Investigate crate seals',
            category: 'inspect',
            suggested_action_text: 'investigate the crate seals',
            outcomes_summary: 'Copy seals for Caldus — Vex manifests soften the DC.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(wharf)?.approaches).toHaveLength(2);
    expect(buildSceneContextView(wharf)?.approaches[0]?.interactionId).toBe('wharf.ask_crate_hush_price');
  });

  it('shows the authored Bandit Camp continuation from the Wharf', () => {
    const wharf = characterStub({
      id: 'wharf-camp-handoff',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Broken Moon Wharf',
      scene_package: fullPkg('The Broken Moon Wharf', {
        interactions: [
          {
            interaction_id: 'wharf.travel_bandit_camp_fallout',
            label: 'Travel to the Bandit Camp via the Goblin Market',
            category: 'travel',
            suggested_action_text: 'travel to The Goblin Market',
            outcomes_summary: 'Follow the quiet pier route to the camp that moved Green Hand brass.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(wharf)?.approaches).toEqual([
      expect.objectContaining({
        interactionId: 'wharf.travel_bandit_camp_fallout',
        action: 'travel to The Goblin Market',
      }),
    ]);
  });

  it('shows Echo Ward crypt choices with authored costs', () => {
    const crypt = characterStub({
      id: 'crypt-echo',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Forgotten Crypt',
      scene_package: fullPkg('The Forgotten Crypt', {
        interactions: [
          {
            interaction_id: 'crypt.study_echo_ward',
            label: 'Study the Echo Ward',
            category: 'inspect',
            suggested_action_text: 'study the Echo Ward',
            outcomes_summary: 'Investigation or Arcana skill check (proficiency softens DC) — one attempt.',
          },
          {
            interaction_id: 'crypt.bind_echo_ward',
            label: 'Bind the echo (keep the warning)',
            category: 'talk',
            suggested_action_text: 'bind the Echo Ward',
            outcomes_summary: 'Legacy default uses History; choose Religion explicitly when that is your method.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(crypt)?.approaches).toHaveLength(2);
  });

  it('shows the authored crypt-to-river handoff after the Echo Ward', () => {
    const crypt = characterStub({
      id: 'crypt-after-echo',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Forgotten Crypt',
      scene_package: fullPkg('The Forgotten Crypt', {
        interactions: [
          {
            interaction_id: 'travel.to_underground_river',
            label: 'Travel to Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary: 'Leave for The Underground River.',
          },
          {
            interaction_id: 'crypt.follow_deeper_pulse_to_river',
            label: 'Follow the deeper pulse to the Underground River',
            category: 'travel',
            suggested_action_text: 'travel to The Underground River',
            outcomes_summary:
              'Leave the spent crypt for the Underground River — return through the river tunnel to the Sunken Corridor, where Mara can name the deeper silt-heart pulse.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(crypt)?.approaches).toEqual([
      {
        interactionId: 'crypt.follow_deeper_pulse_to_river',
        label: 'Follow the deeper pulse to the Underground River',
        summary:
          'Leave the spent crypt for the Underground River — return through the river tunnel to the Sunken Corridor, where Mara can name the deeper silt-heart pulse.',
        action: 'travel to The Underground River',
      },
    ]);
  });

  it('shows shrine Green Hand / Echo aftermath approaches', () => {
    const shrine = characterStub({
      id: 'shrine-gh',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      scene_package: fullPkg('The Shrine of the Forgotten', {
        interactions: [
          {
            interaction_id: 'shrine.close_green_hand_war',
            label: 'Close the Green Hand war with Caldus',
            category: 'talk',
            suggested_action_text: 'talk to Caldus about ending the Green Hand brass war',
            outcomes_summary: 'Lasting quiet/steel standing, bounty, pilgrim draught — then Echo Ward offer.',
          },
          {
            interaction_id: 'shrine.ask_echo_ward',
            label: 'Ask Caldus about the Echo Ward',
            category: 'talk',
            suggested_action_text: 'talk to Caldus about the Echo Ward',
            outcomes_summary: 'Opens a magic/crypt conflict — not another brass smuggler beat.',
          },
        ],
      }),
    });
    const approaches = buildSceneContextView(shrine)?.approaches ?? [];
    expect(approaches.map(a => a.interactionId)).toEqual([
      'shrine.close_green_hand_war',
      'shrine.ask_echo_ward',
    ]);
  });

  it('shows shrine gossip seal payoff in Scene approaches', () => {
    const shrine = characterStub({
      id: 'shrine-seal',
      name: 'Vela',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      scene_package: fullPkg('The Shrine of the Forgotten', {
        interactions: [
          {
            interaction_id: 'shrine.seal_waterway_gossip',
            label: 'Seal the market gossip with Caldus',
            category: 'talk',
            suggested_action_text: 'tell Caldus to seal the market gossip with the wet brass chalk',
            outcomes_summary: 'Caldus burns the rumor line in the shrine ledger and pays coffer gold — the post-war fence chalk dies here.',
          },
        ],
      }),
    });
    expect(buildSceneContextView(shrine)?.approaches[0]?.interactionId).toBe('shrine.seal_waterway_gossip');
  });

  it('returns null outside Chapter One ScenePackage locations', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'Somewhere Else',
      scene_package: fullPkg('Somewhere Else'),
    });
    expect(buildSceneContextView(character)).toBeNull();
  });

  it('returns null during combat', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      in_combat: true,
      scene_package: fullPkg('The Whispering Cellar'),
    });
    expect(buildSceneContextView(character)).toBeNull();
  });

  it('preserves pit stakes during combat without scene action wiring', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: "The Bell Warden's Pit",
      in_combat: true,
      scene_package: fullPkg("The Bell Warden's Pit", {
        description_facts: ['Chalk scrapes mark a frantic exit along the pit rim.'],
        objects: [
          {
            object_id: 'pit_scribe_chalk_rim',
            label: 'Scribe chalk at the rim',
            inspectable: true,
            state: 'fresh',
          },
        ],
        interactions: [
          {
            interaction_id: 'pit.inspect_scribe_chalk_rim',
            label: 'Study the chalk scraps',
            category: 'inspect',
            suggested_action_text: 'inspect the scribe chalk at the pit rim',
          },
        ],
        risks: [
          {
            risk_id: 'pit_bell_warden_fight',
            summary: 'The Bell Warden tolls when you step too close.',
          },
        ],
      }),
    });
    const view = buildSceneContextView(character, { includeDuringCombat: true });
    expect(view?.risks[0]?.riskId).toBe('pit_bell_warden_fight');
    expect(view?.objects[0]?.inspectAction).toBeNull();
  });

  it('maps cellar atmosphere, panel object, and risk from ScenePackage', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      quest_flags: { cellar_panel_marked: true },
      scene_package: fullPkg('The Whispering Cellar', {
        description_facts: [
          'Damp stone breathes cold air.',
          'Scratches ring a heavy stone panel set into the wall.',
        ],
        objects: [
          {
            object_id: 'cellar_stone_panel',
            label: 'Stone panel',
            inspectable: true,
            state: 'sealed',
          },
        ],
        interactions: [
          {
            interaction_id: 'cellar.inspect_panel',
            label: 'Inspect the stone panel',
            category: 'inspect',
            suggested_action_text: 'inspect the stone panel',
          },
        ],
        risks: [
          {
            risk_id: 'cellar_panel_force_noise',
            summary: 'Forcing the panel may alert nearby threats on your next explore.',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.locationId).toBe('The Whispering Cellar');
    expect(view?.atmosphere).toContain('Damp stone');
    expect(view?.extraFacts[0]).toContain('stone panel');
    expect(view?.objects[0]).toMatchObject({
      label: 'Stone panel',
      state: 'sealed',
      inspectAction: 'inspect the stone panel',
      actionVerb: 'inspect',
    });
    expect(view?.risks[0]?.riskId).toBe('cellar_panel_force_noise');
    expect(view?.objective?.label).toBe('Explore the Whispering Cellar');
    expect(view?.objective?.hint).toMatch(/stone panel|underground/i);
  });

  it('wires shrine bowl and market stall inspect actions from package objects', () => {
    const shrine = characterStub({
      id: '2',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Shrine of the Forgotten',
      scene_package: fullPkg('The Shrine of the Forgotten', {
        objects: [
          {
            object_id: 'shrine_offering_bowl',
            label: 'Offering bowl',
            inspectable: true,
            state: 'full',
          },
        ],
        interactions: [
          {
            interaction_id: 'shrine.inspect_bowl',
            label: 'Inspect the offering bowl',
            category: 'inspect',
            suggested_action_text: 'inspect the offering bowl',
          },
        ],
      }),
    });
    expect(buildSceneContextView(shrine)?.objects[0]?.inspectAction).toBe(
      'inspect the offering bowl',
    );

    const market = characterStub({
      id: '3',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Goblin Market',
      scene_package: fullPkg('The Goblin Market', {
        objects: [
          {
            object_id: 'market_nib_stall',
            label: "Nib's stall",
            inspectable: true,
            state: 'open',
          },
        ],
        interactions: [
          {
            interaction_id: 'market.inspect_stall',
            label: "Inspect Nib's stall",
            category: 'inspect',
            suggested_action_text: "inspect Nib's stall",
          },
        ],
      }),
    });
    expect(buildSceneContextView(market)?.objects[0]?.inspectAction).toBe("inspect Nib's stall");
  });

  it('shows a shrine objective once the hero has left the cellar', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      visited_locations: ['The Whispering Cellar', 'The Sunken Corridor', 'The Shrine of the Forgotten'],
      quest_flags: {},
      scene_package: fullPkg('The Shrine of the Forgotten', {
        quest_context: {
          main_quest_step_id: 'bell_quest_accepted',
          active_side_quests: [],
          completed_flags: [],
          objective_label: 'Ask about the stolen shrine bell',
          objective_hint: 'You reached the shrine. Ask what happened to the bell.',
          objective_location: 'The Shrine of the Forgotten',
        },
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective?.label).toBe('Ask about the stolen shrine bell');
    expect(view?.objective?.hint).not.toMatch(/explore the cellar/i);
  });

  it('uses catalog objective copy when engine objective targets another location', () => {
    const character = characterStub({
      id: 'corridor-after-shrine',
      name: 'Bran',
      character_class: 'fighter',
      location: 'The Sunken Corridor',
      visited_locations: ['The Whispering Cellar', 'The Sunken Corridor', 'The Shrine of the Forgotten'],
      quest_flags: { bell_quest_accepted: true },
      scene_package: fullPkg('The Sunken Corridor', {
        quest_context: {
          main_quest_step_id: 'bell_quest_accepted',
          active_side_quests: [],
          completed_flags: [],
          objective_label: 'Ask about the stolen shrine bell',
          objective_hint: 'You reached the shrine. Ask what happened to the bell.',
          objective_location: 'The Shrine of the Forgotten',
        },
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective?.label).toBe('Recover the stolen shrine bell');
    expect(view?.objective?.hint).toMatch(/Shrine of the Forgotten/i);
    expect(view?.objective?.hint).not.toMatch(/You reached the shrine/i);
  });

  it('keeps Play on the live next step when a continuation scene package is stale', () => {
    const character = characterStub({
      id: 'stale-continuation-objective',
      name: 'Hero',
      character_class: 'fighter',
      level: 3,
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
      },
      scene_package: fullPkg('The Shrine of the Forgotten', {
        quest_context: {
          main_quest_step_id: 'green_hand_quest_accepted',
          active_side_quests: [],
          completed_flags: [],
          objective_label: 'Take the Green Hand toll quest',
          objective_hint: 'After reporting the Warden, ask Caldus what still stirs — he names false tolls at the Moonbroken Landing.',
          objective_location: 'The Shrine of the Forgotten',
        },
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective).toMatchObject({
      id: 'green_hand_quest_complete',
      label: 'Silence the false tolls',
      location: 'The Moonbroken Landing',
    });
  });

  it('keeps Play on the yard beat when ledger flags advanced under stale courier copy', () => {
    const character = characterStub({
      id: 'stale-gh-ledger-objective',
      name: 'Hero',
      character_class: 'fighter',
      level: 3,
      location: 'The North Brass Yard',
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
      },
      scene_package: fullPkg('The North Brass Yard', {
        quest_context: {
          main_quest_step_id: 'green_hand_north_yard_known',
          active_side_quests: [],
          completed_flags: [],
          objective_label: 'Find the Green Hand courier',
          objective_hint:
            'Return to the Goblin Market and seek the Green Hand courier — honest words, a frightened brand, a courier lie, coin, or steel each change the welcome.',
          objective_location: 'The Goblin Market',
        },
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective?.id).toBe('green_hand_adventure_complete');
    expect(view?.objective?.label).toMatch(/End Vex|brass racket/i);
    expect(view?.objective?.location).toBe('The North Brass Yard');
  });

  it('surfaces post-Echo optional lead on scene objective when engine timeline is idle', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Forgotten Crypt',
      inventory: ['Muted brass dust'],
      quest_flags: {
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
        river_brass_scavenge_complete: true,
        green_hand_coda_ready: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
        echo_ward_complete: true,
        echo_ward_silenced: true,
      },
      scene_package: fullPkg('The Forgotten Crypt', {
        quest_context: {
          main_quest_step_id: null,
          completed_step_ids: ['chapter_one_complete', 'echo_ward_complete'],
        },
        description_facts: [
          'The niche is empty — claw marks and river routes still pull you onward.',
        ],
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective?.label).toMatch(/Muted brass dust|Echo Ward silence|pilgrim river epilogue/i);
    expect(view?.objective?.hint).toMatch(/muted brass dust|Caldus|shrine|silt-heart|pilgrim watch/i);
  });

  it('surfaces GH-to-Echo coaching on adventure objective without Quests tab', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
      },
      scene_package: fullPkg('The Shrine of the Forgotten', {
        quest_context: {
          main_quest_step_id: 'echo_ward_quest_accepted',
          active_side_quests: [],
          completed_flags: ['green_hand_campaign_complete'],
        },
      }),
    });
    const view = buildSceneContextView(character);
    expect(view?.objective?.label).toMatch(/Ask Caldus about the Echo Ward/i);
    expect(view?.objective?.hint).toMatch(/hums wrong/i);
  });

  it('surfaces campaign_recall summaries as scene facts without duplicating description_facts', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Underground River',
      quest_flags: { mara_warned: true },
      scene_package: fullPkg('The Underground River', {
        description_facts: [
          "Mara's warning still hangs in the damp air: something tracks this flooded path.",
        ],
        campaign_recall: [
          {
            fact_id: 'warning:mara:waterway_danger',
            summary: 'Mara already warned you about something stalking the waterway.',
          },
          {
            fact_id: 'challenge:river:ferry_chain_secured',
            summary: 'You secured the Underground River ferry chain — Mara knows the crossing holds.',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.atmosphere).toMatch(/Mara's warning/i);
    // Near-duplicate Mara warning recall is skipped; distinct ferry payoff still surfaces.
    expect(view?.extraFacts.join(' ')).not.toMatch(/already warned you/i);
    expect(view?.extraFacts.join(' ')).toMatch(/ferry chain/i);
    expect(view?.echoLine).toMatch(/Mara already warned|stalking the waterway/i);
  });

  it('maps shrine Caldus talk from ScenePackage NPC + interaction', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      quest_flags: {},
      scene_package: fullPkg('The Shrine of the Forgotten', {
        description_facts: ['Caldus waits by the cracked altar.'],
        npcs_present: [
          {
            npc_id: 'caldus',
            display_name: 'Caldus',
            role: 'caretaker',
            talk_available: true,
            talk_action_hint: 'talk to Caldus about the shrine bell',
          },
        ],
        interactions: [
          {
            interaction_id: 'shrine.talk_caldus_bell',
            label: 'Talk to Caldus about the bell',
            category: 'quest',
            suggested_action_text: 'talk to Caldus about the shrine bell',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.npcs[0]).toMatchObject({
      name: 'Caldus',
      role: 'caretaker',
      talkAction: 'talk to Caldus about the shrine bell',
    });
  });

  it('maps Goblin Market Nib presence without inventing actions', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      quest_flags: { bell_quest_accepted: true },
      scene_package: fullPkg('The Goblin Market', {
        description_facts: ['Stall lanterns spit green sparks over mismatched charms.'],
        npcs_present: [
          {
            npc_id: 'nib',
            display_name: 'Nib',
            role: 'trader',
            talk_available: true,
            talk_action_hint: 'ask Nib about the shrine bell; persuade',
          },
        ],
        interactions: [
          {
            interaction_id: 'market.ask_nib_bell',
            label: 'Ask Nib about the shrine bell',
            category: 'quest',
            suggested_action_text: 'ask Nib about the shrine bell; persuade',
          },
        ],
        quest_context: {
          main_quest_step_id: 'bell_acquired',
          active_side_quests: ['crypt_relic'],
          completed_flags: ['bell_quest_accepted'],
        },
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.npcs[0]?.talkAction).toBe('ask Nib about the shrine bell; persuade');
    expect(view?.objective?.id).toBe('bell_acquired');
  });

  it('surfaces bandit-mercy market continuity facts for Scene Context', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      quest_flags: { mc_helped_bandit: true, mc_bandit_owed: true },
      scene_package: fullPkg('The Goblin Market', {
        description_facts: [
          'Word of your mercy at the bandit camp reached Nib — healing potions cost more while that rumor lives.',
          "The wounded runner's tip marks a loose fence board behind Nib's stall — search it before the trail cools.",
        ],
        campaign_recall: [
          {
            fact_id: 'moral:bandit_camp:helped_wounded_bandit',
            summary:
              'You helped a wounded bandit at the camp — word of that mercy reaches Nib and Caldus.',
          },
        ],
        npcs_present: [
          {
            npc_id: 'nib',
            display_name: 'Nib',
            role: 'trader',
            talk_available: true,
            talk_action_hint: 'talk to Nib',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.atmosphere).toMatch(/mercy|Nib|fence/i);
    // Near-duplicate recall of the same mercy beat should not double the atmosphere line.
    expect(view?.extraFacts.join(' ')).not.toMatch(/helped a wounded bandit/i);
    // Collapsed Play still gets a distinct NPC/moral echo callback.
    expect(view?.echoLine).toMatch(/helped a wounded bandit|mercy reaches Nib/i);
  });

  it('prioritizes Echo Ward outcome recall over older moral beats at the shrine', () => {
    const character = characterStub({
      id: 'echo-shrine',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Shrine of the Forgotten',
      scene_package: fullPkg('The Shrine of the Forgotten', {
        description_facts: [
          'Caldus keeps the returned bell near the altar — a faint brass hum still warns pilgrims that shrine metal must not be fenced.',
        ],
        campaign_recall: [
          {
            fact_id: 'moral:vault:freed_chained_scribe',
            summary: 'You freed the chained vault scribe — chalk arrows still mark that quiet mercy.',
          },
          {
            fact_id: 'story:hero:echo_ward_fought',
            summary:
              'You shattered the Echo Ward haunt in steel — muted brass dust marks the blade-work; Caldus feels the missing warning, and Nib smells scavenger luck.',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.echoLine).toMatch(/shattered the Echo Ward|muted brass dust/i);
    expect(view?.echoLine).not.toMatch(/freed the chained vault scribe/i);
  });

  it('surfaces bandit-refuse market aftermath facts for Scene Context', () => {
    const character = characterStub({
      id: '2',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      quest_flags: {
        mc_refused_bandit: true,
        mc_bandit_refuse_scrap_taken: true,
      },
      scene_package: fullPkg('The Goblin Market', {
        description_facts: [
          'A bloodstained IOU from the refused bandit still burns a hole toward Nib\'s stall.',
        ],
        campaign_recall: [
          {
            fact_id: 'moral:bandit_camp:refused_wounded_bandit',
            summary:
              'You refused a wounded bandit — the camp went on alert and a bloodstained IOU remained.',
          },
        ],
        npcs_present: [
          {
            npc_id: 'nib',
            display_name: 'Nib',
            role: 'trader',
            talk_available: true,
            talk_action_hint: 'talk to Nib',
          },
        ],
      }),
    });

    const view = buildSceneContextView(character);
    expect(view?.atmosphere).toMatch(/IOU|refus|Nib|blood/i);
  });

  it('updates when location_id on package mismatches character (rejected by scenePackageForCharacter)', () => {
    const character = characterStub({
      id: '1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Goblin Market',
      scene_package: fullPkg('The Whispering Cellar'),
    });
    expect(buildSceneContextView(character)).toBeNull();
  });

  it('labels market fence Search into the runner-cache action', () => {
    const market = characterStub({
      id: '6',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Goblin Market',
      scene_package: fullPkg('The Goblin Market', {
        objects: [
          {
            object_id: 'market_fence_board',
            label: 'Loose fence board behind the stall',
            inspectable: true,
            state: 'loose',
          },
        ],
        interactions: [
          {
            interaction_id: 'market.search_runner_cache',
            label: "Force open the fence board behind Nib's stall",
            category: 'manipulate',
            suggested_action_text: "force open the fence board behind Nib's stall",
          },
        ],
      }),
    });
    const view = buildSceneContextView(market);
    expect(view?.objects[0]?.actionVerb).toBe('search');
    expect(view?.objects[0]?.inspectAction).toBe(
      "force open the fence board behind Nib's stall",
    );
  });

  it('surfaces Defeat the Bell Warden on Play when engine overlay is empty at the pit', () => {
    const pit = characterStub({
      id: 'pit-obj',
      name: 'Hero',
      character_class: 'fighter',
      level: 3,
      location: "The Bell Warden's Pit",
      quest_flags: {
        bell_quest_accepted: true,
        bell_acquired: true,
        bell_quest_complete: true,
        vault_hint_given: true,
        vault_unlocked: true,
        vault_first_descent_story_awarded: true,
      },
      scene_package: fullPkg("The Bell Warden's Pit", {
        quest_context: {
          main_quest_step_id: 'chapter_one_complete',
          active_side_quests: [],
          completed_flags: [],
          completed_step_ids: [
            'bell_quest_accepted',
            'bell_acquired',
            'bell_quest_complete',
            'vault_hint_given',
            'vault_first_descent',
          ],
        },
      }),
    });
    const view = buildSceneContextView(pit);
    expect(view?.objective?.label).toMatch(/Defeat the Bell Warden/i);
    expect(view?.objective?.hint).toMatch(/Warden|toll carving/i);
  });

  it('wires pit toll carving and corridor brass token Inspect actions for mobile scene context', () => {
    const pit = characterStub({
      id: '4',
      name: 'Hero',
      character_class: 'fighter',
      location: "The Bell Warden's Pit",
      scene_package: fullPkg("The Bell Warden's Pit", {
        objects: [
          {
            object_id: 'pit_warden_toll_carving',
            label: 'Wall carving: Warden keeps tolls',
            inspectable: true,
            state: 'carved',
          },
        ],
        interactions: [
          {
            interaction_id: 'pit.inspect_toll_carving',
            label: 'Study the toll carving on the wall',
            category: 'inspect',
            suggested_action_text: 'inspect the toll carving on the wall',
          },
        ],
      }),
    });
    expect(buildSceneContextView(pit)?.objects[0]?.inspectAction).toBe(
      'inspect the toll carving on the wall',
    );

    const corridor = characterStub({
      id: '5',
      name: 'Hero',
      character_class: 'rogue',
      location: 'The Sunken Corridor',
      scene_package: fullPkg('The Sunken Corridor', {
        objects: [
          {
            object_id: 'corridor_broken_moon_brass_token',
            label: 'Brass token stamped with a broken moon',
            inspectable: true,
            state: 'silt',
          },
        ],
        interactions: [
          {
            interaction_id: 'corridor.inspect_brass_token',
            label: 'Study the brass token in the silt',
            category: 'inspect',
            suggested_action_text: 'inspect the brass token in the silt',
          },
        ],
      }),
    });
    expect(buildSceneContextView(corridor)?.objects[0]?.inspectAction).toBe(
      'inspect the brass token in the silt',
    );
  });
});


describe('safe scene object actions', () => {
  it('does not turn Inspect into taking an offering or attacking a boss', () => {
    const shrine = characterStub({
      id: 'safe-scene-1',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      scene_package: fullPkg('The Shrine of the Forgotten', {
        objects: [{ object_id: 'shrine_offering_bowl', label: 'Offering bowl', inspectable: true, state: 'full' }],
        interactions: [
          { interaction_id: 'shrine.altar_take', label: 'Take altar gold', category: 'manipulate', suggested_action_text: 'take the altar gold' },
          { interaction_id: 'shrine.inspect_bowl', label: 'Inspect the offering bowl', category: 'inspect', suggested_action_text: 'inspect the offering bowl' },
        ],
      }),
    });
    expect(buildSceneContextView(shrine)?.objects[0]?.inspectAction).toBe('inspect the offering bowl');
    const pit = characterStub({
      id: 'safe-scene-2',
      name: 'Hero',
      character_class: 'fighter',
      location: "The Bell Warden's Pit",
      scene_package: fullPkg("The Bell Warden's Pit", {
        objects: [{ object_id: 'pit_bell_warden', label: 'Bell Warden', inspectable: true, state: 'hostile' }],
        interactions: [{ interaction_id: 'pit.attack_warden', label: 'Attack Bell Warden', category: 'combat', suggested_action_text: 'attack Bell Warden' }],
      }),
    });
    expect(buildSceneContextView(pit)?.objects[0]?.inspectAction).toBeNull();
  });

  it('does not turn a ferry inspection into a risky crossing', () => {
    const river = characterStub({
      id: 'safe-scene-3',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Underground River',
      scene_package: fullPkg('The Underground River', {
        objects: [{ object_id: 'river_ferry_chain', label: 'Ferry chain', inspectable: true, state: 'broken' }],
        interactions: [{ interaction_id: 'river.secure_chain', label: 'Secure the ferry chain', category: 'investigate', suggested_action_text: 'secure the ferry chain' }],
      }),
    });
    expect(buildSceneContextView(river)?.objects[0]?.inspectAction).toBeNull();
  });

  it('keeps only available, authored approach summaries for the current scene', () => {
    const river = characterStub({
      id: 'river-approaches',
      name: 'Hero',
      character_class: 'cleric',
      location: 'The Underground River',
      scene_package: fullPkg('The Underground River', {
        interactions: [
          {
            interaction_id: 'river.secure_chain',
            label: 'Secure the ferry chain',
            category: 'investigate',
            suggested_action_text: 'secure the ferry chain',
            outcomes_summary: 'An unassisted miss costs no HP; one retry with Guidance remains. A guided miss spends Athletics.',
          },
          {
            interaction_id: 'river.balance_chain',
            label: 'Carefully balance along the chain',
            category: 'investigate',
            suggested_action_text: 'carefully balance along the chain',
            outcomes_summary: 'A slip deals 1d6 damage; you may try this approach again.',
          },
          {
            interaction_id: 'river.travel_crypt',
            label: 'Travel toward the Forgotten Crypt',
            category: 'travel',
            suggested_action_text: 'travel to the crypt',
            outcomes_summary: 'Leave for the crypt.',
          },
          {
            interaction_id: 'explore.survey',
            label: 'Survey the area',
            category: 'explore_survey',
            suggested_action_text: 'search the river',
            outcomes_summary: 'Exploration roll for tracks, clues, hazards, or moral prompts.',
          },
        ],
      }),
    });

    expect(buildSceneContextView(river)?.approaches).toEqual([
      {
        interactionId: 'river.secure_chain',
        label: 'Secure the ferry chain',
        summary: 'An unassisted miss costs no HP; one retry with Guidance remains. A guided miss spends Athletics.',
        action: 'secure the ferry chain',
      },
      {
        interactionId: 'river.balance_chain',
        label: 'Carefully balance along the chain',
        summary: 'A slip deals 1d6 damage; you may try this approach again.',
        action: 'carefully balance along the chain',
      },
    ]);
  });

  it.each([
    ['The Shrine of the Forgotten', 'shrine.travel_echo_ward_corridor'],
    ['The Goblin Market', 'market.travel_soft_ledger_cut'],
    ['The Forgotten Crypt', 'crypt.follow_deeper_pulse_to_river'],
    ['The Underground River', 'river.travel_crypt_echo_ward'],
    ['The Underground River', 'river.follow_deeper_pulse_to_corridor'],
    ['The Soft Ledger Cut', 'soft_ledger.travel_brass_yard'],
    ['The North Brass Yard', 'brass_yard.report_caldus'],
    ['The Broken Moon Wharf', 'wharf.report_caldus'],
    ['The Moonbroken Landing', 'landing.travel_broken_moon_wharf'],
  ] as const)('keeps the next authored handoff visible at %s', (location, interactionId) => {
    const character = characterStub({
      id: `route-${interactionId}`,
      name: 'Hero',
      character_class: 'fighter',
      location,
      scene_package: fullPkg(location, {
        interactions: [
          {
            interaction_id: interactionId,
            label: 'Next authored route',
            category: 'travel',
            suggested_action_text: 'travel onward',
            outcomes_summary: 'This route carries the current consequence forward.',
          },
        ],
      }),
    });

    expect(buildSceneContextView(character)?.approaches).toEqual([
      {
        interactionId,
        label: 'Next authored route',
        summary: 'This route carries the current consequence forward.',
        action: 'travel onward',
      },
    ]);
  });

  it('exposes reviewed cellar approach costs and ignores unrelated interaction summaries', () => {
    const cellar = characterStub({
      id: 'cellar-unreviewed-approaches',
      name: 'Hero',
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      scene_package: fullPkg('The Whispering Cellar', {
        interactions: [
          {
            interaction_id: 'cellar.panel_force',
            label: 'Force the panel',
            category: 'manipulate',
            suggested_action_text: 'force open the stone panel',
            outcomes_summary: 'Athletics DC 14. A miss spends this approach; forcing it may attract a threat on your next explore.',
          },
          {
            interaction_id: 'cellar.panel_dex',
            label: 'Work the panel mechanism',
            category: 'manipulate',
            suggested_action_text: 'work the panel mechanism',
            outcomes_summary: 'Dexterity DC 12. A miss spends this approach; success opens the panel quietly.',
          },
          {
            interaction_id: 'cellar.panel_recall',
            label: 'Use the tracks to open the panel',
            category: 'investigate',
            suggested_action_text: 'use the tracks to open the panel',
            outcomes_summary: 'Recall how the tracks line up — no roll required.',
          },
          {
            interaction_id: 'cellar.inspect_panel',
            label: 'Inspect the panel',
            category: 'inspect',
            suggested_action_text: 'inspect the stone panel',
            outcomes_summary: 'Optional study; no attempt is spent.',
          },
          {
            interaction_id: 'cellar.passage_to_corridor',
            label: 'Travel to the corridor',
            category: 'travel',
            suggested_action_text: 'travel to The Sunken Corridor',
            outcomes_summary: 'Leave for the corridor.',
          },
        ],
      }),
    });

    expect(buildSceneContextView(cellar)?.approaches).toEqual([
      {
        interactionId: 'cellar.panel_force',
        label: 'Force the panel',
        summary: 'Athletics DC 14. A miss spends this approach; forcing it may attract a threat on your next explore.',
        action: 'force open the stone panel',
      },
      {
        interactionId: 'cellar.panel_dex',
        label: 'Work the panel mechanism',
        summary: 'Dexterity DC 12. A miss spends this approach; success opens the panel quietly.',
        action: 'work the panel mechanism',
      },
      {
        interactionId: 'cellar.panel_recall',
        label: 'Use the tracks to open the panel',
        summary: 'Recall how the tracks line up — no roll required.',
        action: 'use the tracks to open the panel',
      },
    ]);
  });
});
