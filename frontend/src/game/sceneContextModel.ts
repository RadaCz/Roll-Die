import type {
  Character,
  ScenePackage,
  ScenePackageInteraction,
  ScenePackageNpc,
  ScenePackageObject,
  ScenePackageRisk,
} from '../types';
import {
  ENGINE_CHAPTER_ONE_QUEST_STEPS,
  greenHandEchoTransitionCoaching,
  questObjectiveSource,
  visibleQuestTimelineForCharacter,
  type QuestStep,
} from '../questProgress';
import { firstActionablePlayLead } from '../quests/playAftermathCoaching';
import { QUEST_RESUME_RECALL_PRIORITY } from '../i18n/campaignRecallDisplay';
import { scenePackageForCharacter } from './scenePackage';

const CAMPAIGN_ECHO_FACT_PREFIX = /^(moral|warning|promise|debt|favor|story:hero):/;

export interface SceneContextNpcView {
  npcId: string;
  name: string;
  role: string;
  talkAction: string | null;
  talkInteractionId: string | null;
}

export interface SceneContextObjectView {
  objectId: string;
  label: string;
  state: string;
  inspectAction: string | null;
  inspectInteractionId: string | null;
  /** Scene Context button verb — matches living OPTIONS, not a generic Inspect. */
  actionVerb: 'inspect' | 'free' | 'help' | 'search' | 'study';
}

export interface SceneContextApproachView {
  interactionId: string;
  label: string;
  summary: string;
  action: string | null;
}

const OBJECT_ACTION_VERBS: Record<string, SceneContextObjectView['actionVerb']> = {
  vault_captive: 'free',
  bandit_wounded_runner: 'help',
  market_fence_board: 'search',
  vault_scribe_chalk_trail: 'study',
  pit_scribe_chalk_rim: 'study',
  corridor_scribe_chalk_marks: 'study',
  crypt_sarcophagus: 'study',
  crypt_echo_ward: 'study',
  soft_ledger_book: 'study',
};

export interface SceneContextView {
  locationId: string;
  atmosphere: string;
  extraFacts: string[];
  /** Moral / NPC memory line promoted for collapsed Play (consequence). */
  echoLine: string | null;
  npcs: SceneContextNpcView[];
  objects: SceneContextObjectView[];
  risks: Array<{ riskId: string; summary: string }>;
  /** Current ScenePackage choices with engine-authored consequences, for informed decisions. */
  approaches: SceneContextApproachView[];
  objective: QuestStep | null;
}

// Explicit scene actions only. A matching word in a travel, attack, or moral
// choice must never turn an Inspect button into an unrelated commitment.
const OBJECT_ACTION_IDS: Record<string, string[]> = {
  cellar_stone_panel: ['cellar.inspect_panel'],
  shrine_offering_bowl: ['shrine.inspect_bowl'],
  market_nib_stall: ['market.inspect_stall'],
  market_fence_board: [
    'market.search_runner_cache',
    'market.search_waterway_fence_chalk',
    'market.invent_brass_scheme',
  ],
  bandit_bounty_notice: ['bandit.read_bounty'],
  bandit_wounded_runner: ['bandit.help_wounded'],
  bandit_captain_stash: ['bandit.search_captain_stash'],
  corridor_wet_tracks: ['corridor.inspect_tracks'],
  corridor_broken_moon_brass_token: ['corridor.inspect_brass_token'],
  corridor_scribe_chalk_marks: ['corridor.follow_scribe_chalk'],
  corridor_answering_chain_echo: ['corridor.inspect_answering_echo'],
  vault_shrine_tag_keyring: ['vault.inspect_shrine_tag'],
  pit_warden_toll_carving: ['pit.inspect_toll_carving'],
  pit_scribe_chalk_rim: ['pit.inspect_scribe_chalk_rim'],
  pit_answering_chains: ['pit.inspect_answering_chains'],
  river_ferry_chain: ['river.inspect_chain'],
  vault_captive: ['vault.free_prisoner'],
  vault_scribe_chalk_trail: ['vault.study_scribe_chalk'],
  crypt_sarcophagus: ['crypt.inspect_sarcophagus', 'crypt.inspect_claw_marks', 'crypt.investigate_relic'],
  crypt_echo_ward: ['crypt.study_echo_ward', 'crypt.detect_magic_echo_ward'],
  landing_false_toll_rope: ['landing.inspect_toll_rope'],
  soft_ledger_book: ['soft_ledger.read'],
  wharf_broken_moon_crate: ['wharf.investigate'],
};

const MARKET_BELL_APPROACH_IDS = new Set([
  'market.ask_nib_bell',
  'market.bluff_nib_bell',
  'market.intimidate_nib_bell',
  'market.ledger_trade_bell',
  'market.press_brass_moon_token',
  'market.press_camp_bounty',
  'market.press_green_hand_brand',
]);

/** Post-war waterway / brass beats — engine-authored class skills and DCs in outcomes_summary. */
const MARKET_WATERWAY_APPROACH_IDS = new Set([
  'market.waterway_fence_line',
  'market.search_waterway_fence_chalk',
  'market.search_runner_cache',
  'market.invent_brass_scheme',
  'market.sting_ferry_rumormonger',
]);

const MARKET_SCENE_APPROACH_IDS = new Set([
  ...MARKET_BELL_APPROACH_IDS,
  ...MARKET_WATERWAY_APPROACH_IDS,
]);

// Travel is part of the authored situation, not a separate map-only concern.
// Keep only consequential handoffs here so the scene tells the player what the
// current evidence unlocks without turning every return trip into a wall of
// duplicate buttons.
const MARKET_SCENE_TRAVEL_IDS = new Set([
  'market.travel_moonbroken_landing',
  'market.travel_soft_ledger_cut',
  'market.travel_broken_moon_wharf',
  'market.travel_bandit_camp_fallout',
  'market.travel_shrine_for_river',
]);

/** Bandit Camp — the wounded runner's immediate moral fork and its honest costs. */
const BANDIT_CAMP_SCENE_APPROACH_IDS = new Set([
  'bandit.help_wounded',
  'bandit.refuse_wounded',
]);

/** Sunken Corridor — evidence and the authored route it unlocks. */
const CORRIDOR_SCENE_APPROACH_IDS = new Set([
  'corridor.inspect_brass_token',
  'corridor.ask_mara_brass_token',
  'corridor.follow_brass_token_to_market',
  'corridor.inspect_tracks',
  'corridor.ask_mara_tracks',
  'corridor.follow_tracks_to_shrine',
  // Post–Echo waterway continuation: keep Mara's briefings, the pilgrim
  // watch, and the stalker read visible in the same scene context as their
  // composer chips. These are authored choices with real consequences, not
  // generic conversation filler.
  'corridor.ask_mara_deeper_pulse',
  'corridor.ask_mara_pilgrim_pier',
  'corridor.pilgrim_watch_patrol',
  'corridor.ask_mara_pilgrims_fear',
  'corridor.mara_brief_silt_breach',
  'corridor.face_stalker',
  'corridor.face_stalker_light',
  // Keep the authored next routes visible after the player has learned them;
  // these are the same travel interactions the composer already sends to the
  // engine, not a second navigation model.
  'corridor.travel_underground_river',
  'corridor.travel_river_for_echo_ward',
  'corridor.follow_tracks_to_shrine',
  'corridor.follow_stalker_trail',
  'corridor.follow_waterway',
]);

const CORRIDOR_SCENE_TRAVEL_IDS = new Set([
  'corridor.follow_brass_token_to_market',
  'corridor.travel_underground_river',
  'corridor.travel_river_for_echo_ward',
  'corridor.follow_tracks_to_shrine',
  'corridor.follow_stalker_trail',
  'corridor.follow_waterway',
]);

/** Shrine — Green Hand / Echo Ward aftermath and Caldus quest beats with costs. */
const SHRINE_GREEN_HAND_ECHO_APPROACH_IDS = new Set([
  'shrine.accept_green_hand_toll',
  'shrine.close_green_hand_war',
  'shrine.ask_echo_ward',
  'shrine.report_brass_manifests',
  'shrine.ask_remaining_green_hand_brass',
  'shrine.report_crate_seals',
  'shrine.report_silt_heart_stilled',
  'shrine.report_silt_breach_quelled',
  'shrine.ask_silt_breach_threat',
  'shrine.invent_brass_scheme',
  'shrine.present_echo_warning_charm',
  'shrine.report_river_seals',
]);

/** Shrine talk/study beats with readable costs (not generic travel). */
const SHRINE_SCENE_APPROACH_IDS = new Set([
  'shrine.talk_caldus_bell',
  'shrine.seal_waterway_gossip',
  'shrine.study_map_fragment',
  'shrine.collect_pilgrim_favor',
  'shrine.altar_take',
  'shrine.altar_respect',
  ...SHRINE_GREEN_HAND_ECHO_APPROACH_IDS,
]);

const SHRINE_SCENE_TRAVEL_IDS = new Set([
  'shrine.follow_vault_tag_to_market',
  'shrine.follow_green_hand_to_market',
  'shrine.travel_broken_moon_wharf',
  'shrine.travel_echo_ward_corridor',
  'shrine.travel_underground_river',
  'shrine.travel_moonbroken_landing',
]);

/** Moonbroken toll — social and steel choices with engine-authored costs. */
const LANDING_SCENE_APPROACH_IDS = new Set([
  'landing.persuade_rell',
  'landing.ask_toll_price',
  'landing.pay_toll',
  'landing.cut_toll_rope',
  'landing.inspect_toll_rope',
]);

/** Soft Ledger culvert — read ledger before the brass yard. */
const SOFT_LEDGER_SCENE_APPROACH_IDS = new Set([
  'soft_ledger.read',
]);

const SOFT_LEDGER_SCENE_TRAVEL_IDS = new Set([
  'soft_ledger.travel_brass_yard',
]);

/** North Brass Yard — Vex fence beat with engine-authored costs. */
const BRASS_YARD_SCENE_APPROACH_IDS = new Set([
  'brass_yard.disable_alarm',
  'brass_yard.persuade_vex',
  'brass_yard.ask_hush_price',
  'brass_yard.buy_hush',
  'brass_yard.investigate',
  'brass_yard.fight_vex',
]);

const BRASS_YARD_SCENE_TRAVEL_IDS = new Set([
  'brass_yard.report_caldus',
  'brass_yard.travel_soft_ledger',
  'brass_yard.travel_broken_moon_wharf',
]);

/** Broken Moon Wharf — Sera pier crate with engine-authored costs. */
const WHARF_SCENE_APPROACH_IDS = new Set([
  'wharf.persuade_sera',
  'wharf.ask_crate_hush_price',
  'wharf.buy_hush',
  'wharf.investigate',
  'wharf.fight_sera',
]);

const WHARF_SCENE_TRAVEL_IDS = new Set([
  'wharf.report_caldus',
  'wharf.travel_landing',
  'wharf.travel_market',
  'wharf.travel_bandit_camp_fallout',
]);

const LANDING_SCENE_TRAVEL_IDS = new Set([
  'landing.travel_broken_moon_wharf',
]);

const RIVER_SCENE_TRAVEL_IDS = new Set([
  'river.follow_deeper_pulse_to_corridor',
  'river.travel_shrine_after_pulse',
  'river.travel_market_ledger_hush',
  'river.travel_crypt_echo_ward',
  'river.travel_shrine_breach_report',
]);

/** Forgotten Crypt — Echo Ward haunt and its authored continuation handoff. */
const CRYPT_ECHO_SCENE_APPROACH_IDS = new Set([
  'crypt.study_echo_ward',
  'crypt.detect_magic_echo_ward',
  'crypt.disarm_echo_glyph',
  'crypt.pick_echo_glyph_tools',
  'crypt.mage_hand_echo_glyph',
  'crypt.bind_echo_ward',
  'crypt.bind_echo_religion',
  'crypt.bind_echo_history',
  'crypt.silence_echo_ward',
  'crypt.silence_echo_arcana',
  'crypt.silence_echo_intimidation',
  'crypt.fight_echo_ward',
  'crypt.revisit_claw_marks_after_echo',
  'crypt.follow_deeper_pulse_to_river',
]);

const CRYPT_ECHO_SCENE_TRAVEL_IDS = new Set([
  'crypt.follow_deeper_pulse_to_river',
]);

function buildSceneApproaches(
  interactions: ScenePackageInteraction[],
  allowedIds: Set<string>,
  includeTravelIds: Set<string> = new Set(),
): SceneContextApproachView[] {
  return interactions
    .filter(
      interaction => (allowedIds.has(interaction.interaction_id)
        || includeTravelIds.has(interaction.interaction_id))
        && Boolean(interaction.outcomes_summary?.trim())
        && (interaction.category !== 'travel' || includeTravelIds.has(interaction.interaction_id))
        && interaction.category !== 'explore_survey',
    )
    .map(interaction => ({
      interactionId: interaction.interaction_id,
      label: interaction.label,
      summary: interaction.outcomes_summary!.trim(),
      action: interaction.suggested_action_text?.trim() || null,
    }));
}

function talkActionForNpc(npc: ScenePackageNpc, interactions: ScenePackageInteraction[]): string | null {
  if (!npc.talk_available) return null;
  const hint = (npc.talk_action_hint || '').trim();
  if (hint) {
    const match = interactions.find(
      ix => (ix.suggested_action_text || '').toLowerCase() === hint.toLowerCase(),
    );
    if (match?.suggested_action_text) return match.suggested_action_text;
    // Hint is authored against engine talk intents — safe when talk_available.
    return hint;
  }
  const byNpc = interactions.find(ix => {
    const action = (ix.suggested_action_text || '').toLowerCase();
    const name = npc.display_name.toLowerCase();
    return (
      (ix.category === 'talk' || ix.category === 'quest' || action.includes('talk') || action.includes('ask'))
      && action.includes(name)
    );
  });
  return byNpc?.suggested_action_text ?? null;
}

function talkInteractionIdForNpc(npc: ScenePackageNpc, interactions: ScenePackageInteraction[]): string | null {
  if (!npc.talk_available) return null;
  const hint = (npc.talk_action_hint || '').trim().toLowerCase();
  const match = hint
    ? interactions.find(ix => (ix.suggested_action_text || '').toLowerCase() === hint)
    : interactions.find(ix => {
      const action = (ix.suggested_action_text || '').toLowerCase();
      const name = npc.display_name.toLowerCase();
      return (
        (ix.category === 'talk' || ix.category === 'quest' || action.includes('talk') || action.includes('ask'))
        && action.includes(name)
      );
    });
  return match?.interaction_id ?? null;
}

function inspectActionForObject(
  object: ScenePackageObject,
  interactions: ScenePackageInteraction[],
): string | null {
  if (!object.inspectable) return null;
  for (const id of OBJECT_ACTION_IDS[object.object_id] ?? []) {
    const match = interactions.find(ix => ix.interaction_id === id);
    if (match?.suggested_action_text) return match.suggested_action_text;
  }
  return null;
}

function inspectInteractionIdForObject(
  object: ScenePackageObject,
  interactions: ScenePackageInteraction[],
): string | null {
  if (!object.inspectable) return null;
  for (const id of OBJECT_ACTION_IDS[object.object_id] ?? []) {
    if (interactions.some(ix => ix.interaction_id === id && Boolean(ix.suggested_action_text))) return id;
  }
  return null;
}

function objectiveFromPackage(character: Character, pkg: ScenePackage): QuestStep | null {
  const stepId = pkg.quest_context?.main_quest_step_id;
  const engineObjective = questObjectiveSource(character);
  // The authored ScenePackage can lag behind the living quest planner while a
  // hero is below the Bell Warden's level gate.  In that state, Play must use
  // the same first XP hop as Map and Quests; otherwise the three surfaces can
  // send the player to different places (or back to an already-spent source).
  const { active: plannedObjective } = visibleQuestTimelineForCharacter(character);
  if (
    plannedObjective?.label === 'Reach level 3 before the Bell Warden'
    && character.level < 3
  ) {
    return {
      ...plannedObjective,
      id: stepId ?? plannedObjective.id,
    };
  }
  const packagedStep = stepId
    ? ENGINE_CHAPTER_ONE_QUEST_STEPS.find(step => step.id === stepId)
    : undefined;
  if (packagedStep && plannedObjective && plannedObjective.id !== stepId) {
    return plannedObjective;
  }
  const engineLabel = engineObjective.objective_label?.trim();
  const engineHint = engineObjective.objective_hint?.trim();
  const packagedPlace = engineObjective.objective_location?.trim();
  const heroPlace = character.location?.trim();
  const objectiveAwayFromHero = Boolean(
    engineLabel
    && engineHint
    && packagedPlace
    && heroPlace
    && packagedPlace !== heroPlace,
  );
  if (objectiveAwayFromHero && plannedObjective) {
    return {
      id: stepId ?? plannedObjective.id,
      label: plannedObjective.label,
      hint: plannedObjective.hint,
      location: plannedObjective.location,
    };
  }
  if (engineLabel && engineHint) {
    return {
      id: stepId ?? engineObjective.main_quest_step_id ?? 'engine_objective',
      label: engineLabel,
      hint: engineHint,
      location: packagedPlace || undefined,
    };
  }
  const echoCoach = greenHandEchoTransitionCoaching(
    character.quest_flags ?? {},
    character.location,
  );
  if (echoCoach) {
    return {
      id: stepId ?? 'echo_ward_transition',
      ...echoCoach,
    };
  }
  const { active } = visibleQuestTimelineForCharacter(character);
  if (active) {
    return active;
  }
  const playLead = firstActionablePlayLead(character);
  if (playLead) {
    return {
      id: stepId ?? 'optional_play_lead',
      label: playLead.label,
      hint: playLead.hint,
    };
  }
  return null;
}

export interface BuildSceneContextOptions {
  /** When true, build read-only pit/adventure context while `in_combat` (no talk/inspect actions). */
  includeDuringCombat?: boolean;
}

/** Compact player-facing scene model derived solely from ScenePackage (+ quest timeline). */
export function buildSceneContextView(
  character: Character,
  options?: BuildSceneContextOptions,
): SceneContextView | null {
  const combatScene = Boolean(character.in_combat);
  if (combatScene && !options?.includeDuringCombat) return null;
  const pkg = scenePackageForCharacter(character);
  if (!pkg) return null;

  const facts = (pkg.description_facts ?? []).map(f => f.trim()).filter(Boolean);
  const seen = new Set(facts.map(f => f.toLowerCase()));
  const significantTokens = (text: string) => new Set(
    text.toLowerCase().split(/\W+/).filter(token => token.length > 3),
  );
  const roughlyDuplicates = (a: string, b: string) => {
    const left = significantTokens(a);
    const right = significantTokens(b);
    let overlap = 0;
    for (const token of left) {
      if (right.has(token)) overlap += 1;
      if (overlap >= 2) return true;
    }
    return false;
  };
  const recallRows = pkg.campaign_recall ?? [];
  const recallById = new Map(
    recallRows
      .map(row => [String(row.fact_id || '').trim(), row] as const)
      .filter(([id]) => id.length > 0),
  );
  let echoLine: string | null = null;
  for (const factId of QUEST_RESUME_RECALL_PRIORITY) {
    const row = recallById.get(factId);
    const summary = String(row?.summary || '').trim();
    if (summary) {
      echoLine = summary;
      break;
    }
  }
  for (const row of recallRows) {
    const summary = String(row.summary || '').trim();
    if (!summary) continue;
    const factId = String(row.fact_id || '').toLowerCase();
    const isEcho = CAMPAIGN_ECHO_FACT_PREFIX.test(factId)
      || /mercy|refused|warned|altar|helped|nib|caldus|mara|echo ward|muted brass/i.test(summary);
    if (isEcho && !echoLine) {
      echoLine = summary;
    }
    const key = summary.toLowerCase();
    if (seen.has(key)) continue;
    // Skip paraphrases of beats already present in description_facts.
    if ([...seen].some(existing => roughlyDuplicates(existing, key))) {
      continue;
    }
    seen.add(key);
    facts.push(summary);
  }
  // Prefer a distinct recall echo even when description_facts already paraphrase it.
  if (!echoLine) {
    for (const row of recallRows) {
      const summary = String(row.summary || '').trim();
      const factId = String(row.fact_id || '').toLowerCase();
      if (!summary) continue;
      if (CAMPAIGN_ECHO_FACT_PREFIX.test(factId)) {
        echoLine = summary;
        break;
      }
    }
  }
  const interactions = pkg.interactions ?? [];
  const npcs = (pkg.npcs_present ?? [])
    .filter(npc => npc.talk_available || Boolean(npc.display_name))
    .map(npc => ({
      npcId: npc.npc_id,
      name: npc.display_name,
      role: npc.role,
      talkAction: combatScene ? null : talkActionForNpc(npc, interactions),
      talkInteractionId: combatScene ? null : talkInteractionIdForNpc(npc, interactions),
    }));

  const objects = (pkg.objects ?? []).map(object => ({
    objectId: object.object_id,
    label: object.label,
    state: object.state,
    inspectAction: combatScene ? null : inspectActionForObject(object, interactions),
    inspectInteractionId: combatScene ? null : inspectInteractionIdForObject(object, interactions),
    actionVerb: object.object_id === 'crypt_sarcophagus' && object.state !== 'warded'
      ? 'inspect'
      : OBJECT_ACTION_VERBS[object.object_id] ?? 'inspect',
  }));

  const risks = (pkg.risks ?? []).map((risk: ScenePackageRisk) => ({
    riskId: risk.risk_id,
    summary: risk.summary,
  }));
  // River crossing and cellar panel summaries disclose their authored costs before the player acts.
  const approaches = pkg.location_id === 'The Underground River'
    ? interactions
      .filter(interaction => {
        const summary = interaction.outcomes_summary?.trim();
        return Boolean(summary)
          && (interaction.category !== 'travel' || RIVER_SCENE_TRAVEL_IDS.has(interaction.interaction_id))
          && interaction.category !== 'explore_survey';
      })
      .map(interaction => ({
        interactionId: interaction.interaction_id,
        label: interaction.label,
        summary: interaction.outcomes_summary!.trim(),
        action: interaction.suggested_action_text?.trim() || null,
      }))
    : pkg.location_id === 'The Whispering Cellar'
      ? interactions
        .filter(interaction => (
          interaction.interaction_id.startsWith('cellar.panel_')
          && Boolean(interaction.outcomes_summary?.trim())
        ))
        .map(interaction => ({
          interactionId: interaction.interaction_id,
          label: interaction.label,
          summary: interaction.outcomes_summary!.trim(),
          action: interaction.suggested_action_text?.trim() || null,
        }))
        : pkg.location_id === 'The Goblin Market'
        ? buildSceneApproaches(interactions, MARKET_SCENE_APPROACH_IDS, MARKET_SCENE_TRAVEL_IDS)
        : pkg.location_id === 'The Shrine of the Forgotten'
          ? buildSceneApproaches(interactions, SHRINE_SCENE_APPROACH_IDS, SHRINE_SCENE_TRAVEL_IDS)
          : pkg.location_id === 'The Moonbroken Landing'
            ? buildSceneApproaches(interactions, LANDING_SCENE_APPROACH_IDS, LANDING_SCENE_TRAVEL_IDS)
            : pkg.location_id === 'The Soft Ledger Cut'
              ? buildSceneApproaches(interactions, SOFT_LEDGER_SCENE_APPROACH_IDS, SOFT_LEDGER_SCENE_TRAVEL_IDS)
              : pkg.location_id === 'The North Brass Yard'
                ? buildSceneApproaches(interactions, BRASS_YARD_SCENE_APPROACH_IDS, BRASS_YARD_SCENE_TRAVEL_IDS)
                : pkg.location_id === 'The Broken Moon Wharf'
                  ? buildSceneApproaches(interactions, WHARF_SCENE_APPROACH_IDS, WHARF_SCENE_TRAVEL_IDS)
                  : pkg.location_id === 'The Forgotten Crypt'
                    ? buildSceneApproaches(
                      interactions,
                      CRYPT_ECHO_SCENE_APPROACH_IDS,
                      CRYPT_ECHO_SCENE_TRAVEL_IDS,
                    )
                    : pkg.location_id === 'The Bandit Camp'
                      ? buildSceneApproaches(interactions, BANDIT_CAMP_SCENE_APPROACH_IDS)
                      : pkg.location_id === 'The Sunken Corridor'
                        ? buildSceneApproaches(
                          interactions,
                          CORRIDOR_SCENE_APPROACH_IDS,
                          CORRIDOR_SCENE_TRAVEL_IDS,
                        )
                        : [];

  return {
    locationId: pkg.location_id,
    atmosphere: facts[0] ?? '',
    extraFacts: facts.slice(1, 3),
    echoLine,
    npcs,
    objects,
    risks,
    approaches,
    objective: objectiveFromPackage(character, pkg),
  };
}

export function sceneContextHasDetails(view: SceneContextView): boolean {
  return Boolean(
    view.atmosphere
    || view.extraFacts.length
    || view.echoLine
    || view.npcs.length
    || view.objects.length
    || view.risks.length
    || view.approaches.length > 0
    || view.objective,
  );
}
