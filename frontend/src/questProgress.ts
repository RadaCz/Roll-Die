import { levelGateXpQuestTarget } from './chapterOneMap';
import chapterOneQuestStepsJson from './game/chapterOneQuestSteps.json';
import { firstActionablePlayLead } from './quests/playAftermathCoaching';
import type { Character, QuestCatalog, ScenePackageQuestContext } from './types';

export type QuestStepId =
  | 'bell_quest_accepted'
  | 'bell_acquired'
  | 'bell_quest_complete'
  | 'vault_hint_given'
  | 'vault_first_descent'
  | 'chapter_one_complete'
  | 'caldus_warden_victory_reported';

export interface QuestStep {
  id: QuestStepId | string;
  label: string;
  hint: string;
  location?: string;
}

/** Engine `/reference` + `chapterOneQuestSteps.json` (pytest-synced to `quest_catalog`). */
export const ENGINE_CHAPTER_ONE_QUEST_STEPS: QuestStep[] = chapterOneQuestStepsJson as QuestStep[];

export function questStepsFromCatalog(questCatalog?: QuestCatalog): QuestStep[] | undefined {
  const campaign = questCatalog?.campaigns?.[0];
  if (!campaign?.steps?.length) return undefined;
  return campaign.steps.map(step => ({
    id: step.id,
    label: step.label,
    hint: step.hint,
    location: step.location ?? undefined,
  }));
}

function resolveStepSource(stepSource?: QuestStep[]): QuestStep[] {
  return stepSource?.length ? stepSource : ENGINE_CHAPTER_ONE_QUEST_STEPS;
}

const CHAPTER_ONE_CORE_LAST = 'caldus_warden_victory_reported';

const OPENING_BELL_STEP_IDS = new Set([
  'bell_quest_accepted',
  'bell_acquired',
  'bell_quest_complete',
  'vault_hint_given',
  'vault_first_descent',
  'chapter_one_complete',
  'caldus_warden_victory_reported',
]);

/** A continuation save proves the opening bell objective is no longer actionable. */
function hasPostBellProgress(flags: Record<string, boolean>): boolean {
  // These are investigation breadcrumbs from Chapter One. They can exist
  // before the Bell Warden falls (the player may study the Green Hand mark
  // while still pursuing the bell), so they must not advance the campaign
  // eyebrow or silently close the Caldus victory report.
  const preReportGreenHandFlags = new Set([
    'green_hand_lore',
    'green_hand_smudged',
    'green_hand_pressed_on_nib',
  ]);
  const continuationPrefixes = [
    'green_hand_',
    'broken_moon_',
    'river_brass_',
    'echo_ward_',
    'waterway_',
    'silt_heart_',
    'soft_ledger_',
    'mara_pilgrim_',
  ];
  return Object.entries(flags).some(
    ([id, value]) => value
      && !preReportGreenHandFlags.has(id)
      && continuationPrefixes.some(prefix => id.startsWith(prefix)),
  );
}

function isStaleOpeningObjective(
  source: QuestObjectiveSource | null | undefined,
  flags: Record<string, boolean>,
): boolean {
  if (!hasPostBellProgress(flags)) return false;
  if (
    source?.main_quest_step_id
    && OPENING_BELL_STEP_IDS.has(source.main_quest_step_id)
    && source.main_quest_step_id !== 'caldus_warden_victory_reported'
  ) {
    return true;
  }
  const copy = `${source?.objective_label ?? ''} ${source?.objective_hint ?? ''}`.toLowerCase();
  return (
    copy.includes('shrine bell')
    || copy.includes('cellar')
    || copy.includes('stolen bell')
    || copy.includes('warden fell')
    || copy.includes('bell warden')
  );
}

/** Mirrors ``quest_step_is_complete`` for post–Chapter One continuation steps. */
function continuationStepDone(id: string, flags: Record<string, boolean>): boolean {
  if (
    flags.green_hand_campaign_complete
    && (
      id.startsWith('green_hand_')
      || id.startsWith('broken_moon_')
      || id.startsWith('river_brass_')
    )
  ) {
    return true;
  }
  switch (id) {
    case 'green_hand_quest_accepted':
      return Boolean(flags.green_hand_quest_accepted || flags.green_hand_quest_complete);
    case 'green_hand_quest_complete':
      return Boolean(flags.green_hand_quest_complete);
    case 'green_hand_courier_met':
      return Boolean(flags.green_hand_courier_met || flags.green_hand_north_yard_known);
    case 'green_hand_north_yard_known':
      return Boolean(flags.green_hand_north_yard_known);
    case 'green_hand_adventure_complete':
      return Boolean(flags.green_hand_adventure_complete);
    case 'broken_moon_wharf_known':
      return Boolean(flags.broken_moon_wharf_known || flags.broken_moon_wharf_complete);
    case 'broken_moon_wharf_complete':
      return Boolean(flags.broken_moon_wharf_complete);
    case 'green_hand_camp_fallout_known':
      return Boolean(flags.green_hand_camp_fallout_known || flags.green_hand_camp_fallout_complete);
    case 'green_hand_camp_fallout_complete':
      return Boolean(flags.green_hand_camp_fallout_complete);
    case 'river_brass_scavenge_known':
      return Boolean(flags.river_brass_scavenge_known || flags.river_brass_scavenge_complete);
    case 'river_brass_scavenge_complete':
      return Boolean(flags.river_brass_scavenge_complete);
    case 'green_hand_coda_ready':
      return Boolean(flags.green_hand_coda_ready || flags.green_hand_campaign_complete);
    case 'green_hand_campaign_complete':
      return Boolean(flags.green_hand_campaign_complete);
    case 'echo_ward_quest_accepted':
      return Boolean(flags.echo_ward_quest_accepted || flags.echo_ward_complete);
    case 'echo_ward_complete':
      return Boolean(flags.echo_ward_complete);
    case 'chapter_two_pilgrim_epilogue':
      return waterwayContinuationComplete(flags);
    default:
      return Boolean(flags[id]);
  }
}

/** Mirrors the engine's terminal predicate for the existing post-Echo river arc. */
function waterwayContinuationComplete(flags: Record<string, boolean>): boolean {
  return Boolean(
    flags.waterway_river_ledger_closed
      && flags.green_hand_campaign_complete
      && flags.echo_ward_complete
      && flags.silt_heart_echo_settled
      && flags.waterway_market_gossip_sealed
      && flags.waterway_silt_breach_complete
      && flags.waterway_ferry_quiet_standing_acknowledged
      && flags.waterway_ferry_rumormonger_stung
      && flags.waterway_brass_invent_scheme_done
      && flags.waterway_pilgrim_fear_named
      && flags.waterway_post_brass_fence_cased
      && flags.waterway_post_brass_buyers_read
      && (
        flags.waterway_ferry_lantern_hung
        || flags.waterway_ferry_lantern_refused
      ),
  );
}

function isContinuationStep(id: string, steps: QuestStep[]): boolean {
  const caldusIndex = steps.findIndex(step => step.id === CHAPTER_ONE_CORE_LAST);
  const selfIndex = steps.findIndex(step => step.id === id);
  return caldusIndex >= 0 && selfIndex > caldusIndex;
}

function stepDone(
  id: QuestStepId | string,
  flags: Record<string, boolean>,
  completedStepIds?: string[] | null,
  steps?: QuestStep[],
) {
  if (completedStepIds?.includes(id)) return true;
  if (hasPostBellProgress(flags) && OPENING_BELL_STEP_IDS.has(id)) {
    return true;
  }
  if (id === 'caldus_warden_victory_reported') {
    return Boolean(flags.caldus_warden_victory_reported || hasPostBellProgress(flags));
  }
  if (id === 'chapter_one_complete' && hasPostBellProgress(flags)) {
    return true;
  }
  if (steps && isContinuationStep(id, steps)) {
    return continuationStepDone(id, flags);
  }
  if (flags.chapter_one_complete && id !== 'caldus_warden_victory_reported') {
    return true;
  }
  if (id === 'bell_acquired') return Boolean(flags.bell_acquired || flags.bell_found);
  if (id === 'vault_hint_given') {
    return Boolean(flags.vault_hint_given || flags.vault_unlocked || flags.chapter_one_complete);
  }
  if (id === 'vault_first_descent') {
    return Boolean(flags.vault_first_descent_story_awarded || flags.chapter_one_complete);
  }
  return Boolean(flags[id]);
}

function findEngineNextStepId(
  flags: Record<string, boolean>,
  steps: QuestStep[],
  completedStepIds?: string[] | null,
): QuestStep | null {
  if (
    flags.chapter_one_complete
    && !flags.caldus_warden_victory_reported
    && !hasPostBellProgress(flags)
  ) {
    return steps.find(step => step.id === 'caldus_warden_victory_reported') ?? null;
  }
  for (const step of steps) {
    if (!stepDone(step.id, flags, completedStepIds, steps)) return step;
  }
  return null;
}

export function chapterOneQuestProgress(
  flags: Record<string, boolean> = {},
  stepSource?: QuestStep[],
  completedStepIds?: string[] | null,
) {
  const source = resolveStepSource(stepSource);
  const steps = source.map(step => ({
    ...step,
    status: stepDone(step.id, flags, completedStepIds, source) ? 'done' as const : 'open' as const,
  }));
  const next = findEngineNextStepId(flags, source, completedStepIds);
  return { steps, next };
}

/** Overview banner eyebrow — Chapter One vs post–Bell Warden continuation (Green Hand / Echo Ward). */
export function campaignOverviewEyebrow(flags: Record<string, boolean> = {}): string {
  if (
    flags.caldus_warden_victory_reported
    || hasPostBellProgress(flags)
  ) {
    return 'YOUR NEXT CHAPTER';
  }
  return 'CHAPTER ONE';
}

const CELLAR = 'The Whispering Cellar';
const SHRINE = 'The Shrine of the Forgotten';
const FORGOTTEN_CRYPT = 'The Forgotten Crypt';

export type CampaignOpeningPlace = {
  location?: string | null;
  visitedLocations?: string[] | null;
};

function openingVisitedPlaces(opening?: CampaignOpeningPlace | null): Set<string> {
  const visited = new Set(opening?.visitedLocations ?? []);
  const place = opening?.location?.trim();
  if (place) visited.add(place);
  return visited;
}

/** Spoiler-safe home/quest phase labels before Caldus names the stolen bell. */
export function openingCampaignPhaseLabel(
  flags: Record<string, boolean> = {},
  opening?: CampaignOpeningPlace | null,
): string | null {
  if (
    flags.bell_quest_accepted
    || flags.bell_quest_complete
    || flags.chapter_one_complete
    || hasPostBellProgress(flags)
  ) {
    return null;
  }
  const place = opening?.location?.trim() ?? '';
  if (!place) return null;
  const visited = openingVisitedPlaces(opening);
  if (visited.has(SHRINE)) return 'Campaign phase: The stolen bell';
  if (place !== CELLAR) return 'Campaign phase: Toward the shrine';
  return 'Campaign phase: Whispering Cellar';
}

/** Short opening quest titles for the Quests main card. */
export function openingQuestTitle(
  flags: Record<string, boolean> = {},
  opening?: CampaignOpeningPlace | null,
): string | null {
  const phase = openingCampaignPhaseLabel(flags, opening);
  if (phase === 'Campaign phase: Whispering Cellar') return 'Whispering Cellar';
  if (phase === 'Campaign phase: Toward the shrine') return 'Toward the shrine';
  if (phase === 'Campaign phase: The stolen bell') return 'The stolen bell';
  return null;
}

/** Player-visible Chapter One spine completion for overview progress (quest catalog steps). */
export function campaignSpineProgress(
  flags: Record<string, boolean> = {},
  stepSource?: QuestStep[],
  completedStepIds?: string[] | null,
  opening?: CampaignOpeningPlace | null,
) {
  const source = resolveStepSource(stepSource);
  const { steps } = chapterOneQuestProgress(flags, source, completedStepIds);
  const done = steps.filter(step => step.status === 'done').length;
  const total = steps.length;
  let phaseKey = 'Spine phase: Bell and vault';
  let phaseLabelKey = 'Campaign phase: Bell and vault';
  if (flags.waterway_river_ledger_closed) {
    phaseKey = 'Spine phase: River ledger closed';
    phaseLabelKey = 'Campaign phase: River ledger closed';
  } else if (flags.echo_ward_complete || flags.waterway_silt_heart_named) {
    phaseKey = 'Spine phase: Pilgrim epilogue';
    phaseLabelKey = 'Campaign phase: Pilgrim epilogue';
  } else if (flags.green_hand_campaign_complete || flags.echo_ward_quest_accepted) {
    phaseKey = 'Spine phase: Echo Ward';
    phaseLabelKey = 'Campaign phase: Echo Ward';
  } else if (flags.caldus_warden_victory_reported) {
    phaseKey = 'Spine phase: Green Hand war';
    phaseLabelKey = 'Campaign phase: Green Hand war';
  } else if (flags.chapter_one_complete) {
    phaseKey = 'Spine phase: Return to Caldus';
    phaseLabelKey = 'Campaign phase: Return to Caldus';
  } else {
    const openingLabel = openingCampaignPhaseLabel(flags, opening);
    if (openingLabel) phaseLabelKey = openingLabel;
  }
  const ratio = total > 0 ? done / total : 0;
  return { done, total, phaseKey, phaseLabelKey, ratio };
}

function echoWardFaceHint(
  flags: Record<string, boolean>,
  currentLocation?: string,
): string {
  const atCrypt = currentLocation === FORGOTTEN_CRYPT;
  if (!atCrypt) {
    return (
      'You swore to face the Echo Ward — travel through the Sunken Corridor and Underground River '
      + 'to the Forgotten Crypt, then study the haunt, disarm its glyph, and bind or silence the echo '
      + '(not another hush-gold beat).'
    );
  }
  if (flags.echo_ward_trap_triggered && !flags.echo_ward_trap_disarmed) {
    return (
      'The glyph flared and woke the brass shadow. Finish the fight, then bind the echo to keep the warning '
      + 'or silence it to erase the memory.'
    );
  }
  if (!flags.echo_ward_studied && !flags.echo_ward_study_failed) {
    return (
      'The Echo Ward hums in the niche. Study it — Investigation or Arcana — before you touch the glyph trap.'
    );
  }
  if (!flags.echo_ward_trap_disarmed && !flags.echo_ward_trap_triggered) {
    return (
      'You know the ward\'s shape. Disarm the glyph trap — Dexterity, thieves\' tools, or careful magic — '
      + 'or steel may answer instead.'
    );
  }
  return (
    'The trap is handled. Bind the echo to keep the warning, silence it to erase the memory — '
    + 'or attack if you will not bargain with the haunt.'
  );
}

function continuationProofHandoff(
  flags: Record<string, boolean>,
  nextId: string,
): Pick<QuestStep, 'label' | 'hint' | 'location'> | null {
  if (nextId === 'green_hand_adventure_complete' && flags.green_hand_vex_exposed) {
    return {
      label: 'Bring brass proof to Caldus',
      hint: 'You copied Vex\'s manifests — return to the Shrine of the Forgotten and report to Caldus.',
      location: SHRINE,
    };
  }
  if (nextId === 'broken_moon_wharf_complete' && flags.broken_moon_sera_exposed) {
    return {
      label: 'Bring crate seals to Caldus',
      hint: 'You copied the broken-moon crate seals — report to Caldus at the Shrine of the Forgotten.',
      location: SHRINE,
    };
  }
  if (nextId === 'river_brass_scavenge_complete' && flags.river_brass_scavenge_recovered) {
    return {
      label: 'Bring river seals to Caldus',
      hint: 'You recovered silt-stained seals — report to Caldus at the Shrine of the Forgotten.',
      location: SHRINE,
    };
  }
  return null;
}

/** Play / Quest coaching after Green Hand coda — mirrors Campaign chronicle, no Quests tab required. */
export function greenHandEchoTransitionCoaching(
  flags: Record<string, boolean> = {},
  currentLocation?: string,
): Pick<QuestStep, 'label' | 'hint' | 'location'> | null {
  if (!flags.green_hand_campaign_complete || flags.echo_ward_complete) {
    return null;
  }
  if (flags.echo_ward_quest_accepted) {
    return {
      label: 'Face the Echo Ward',
      hint: echoWardFaceHint(flags, currentLocation),
      location: FORGOTTEN_CRYPT,
    };
  }
  if (flags.echo_ward_quest_offered) {
    return {
      label: 'Ask Caldus about the Echo Ward',
      hint:
        'The returned bell hums wrong beneath the Forgotten Crypt. At the Shrine of the Forgotten, '
        + 'use Ask Caldus about the Echo Ward — magic and memory, not Green Hand coin.',
      location: SHRINE,
    };
  }
  let hint =
    'Caldus closed the Green Hand brass war — false tolls end at the river. '
    + 'Stay at the shrine until he names the Echo Ward in the Forgotten Crypt.';
  if (flags.green_hand_lasting_quiet_favor) {
    hint =
      'Caldus closed the Green Hand brass war and named you a quiet hand — bounty and pilgrim draught are yours. '
      + 'The returned bell still hums wrong; listen for him to name the Echo Ward.';
  } else if (flags.green_hand_lasting_steel_heat) {
    hint =
      'Caldus closed the Green Hand brass war after a steel-heavy road — false tolls are dead. '
      + 'Stay at the shrine until he names the Echo Ward beneath the crypt.';
  } else if (flags.green_hand_lasting_mixed_standing) {
    hint =
      'Caldus closed the Green Hand brass war on a mixed ledger — quiet deals and steel both show in shrine standing. '
      + 'Listen for what still hums wrong beneath the crypt.';
  }
  return {
    label: 'Green Hand brass war closed',
    hint,
    location: SHRINE,
  };
}

/** Location + ScenePackage quest_context the Mini App already has on the hero. */
export interface QuestObjectiveSource {
  location?: string;
  visitedLocations?: string[];
  objective_label?: string | null;
  objective_hint?: string | null;
  objective_location?: string | null;
  main_quest_step_id?: string | null;
  completed_step_ids?: string[] | null;
  nib_ledger_bargain_outcome?: string | null;
  caldus_ledger_prep_eligible?: boolean | null;
  chapter_one_travel_gates?: Record<string, { allowed?: boolean; lock_reason?: string | null }> | null;
}

export type ChapterOneTravelGate = { allowed: boolean; lockReason: string | null };

export function chapterOneTravelGate(
  character: QuestTimelineCharacter,
  destination: string,
): ChapterOneTravelGate | null {
  const row = character.scene_package?.quest_context?.chapter_one_travel_gates?.[destination];
  if (row?.allowed === undefined) return null;
  return {
    allowed: Boolean(row.allowed),
    lockReason: row.lock_reason?.trim() || null,
  };
}

export interface QuestTimelineCharacter {
  location?: string;
  visited_locations?: string[];
  level?: number;
  quest_flags?: Record<string, boolean>;
  scene_package?: { quest_context?: ScenePackageQuestContext | null } | null;
}

export function questObjectiveSource(character: QuestTimelineCharacter): QuestObjectiveSource {
  const quest = character.scene_package?.quest_context;
  return {
    location: character.location,
    visitedLocations: character.visited_locations,
    objective_label: quest?.objective_label,
    objective_hint: quest?.objective_hint,
    objective_location: quest?.objective_location,
    main_quest_step_id: quest?.main_quest_step_id,
    completed_step_ids: quest?.completed_step_ids,
    nib_ledger_bargain_outcome: quest?.nib_ledger_bargain_outcome,
    caldus_ledger_prep_eligible: quest?.caldus_ledger_prep_eligible,
    chapter_one_travel_gates: quest?.chapter_one_travel_gates,
  };
}

/** Mirrors ``opening_bell_objective`` when the package has not arrived yet. */
function openingBellCopy(
  source?: QuestObjectiveSource | null,
  flags: Record<string, boolean> = {},
): Pick<QuestStep, 'label' | 'hint' | 'location'> {
  const packagedLabel = source?.objective_label?.trim();
  const packagedHint = source?.objective_hint?.trim();
  const currentPlace = source?.location?.trim() || '';
  const place = source?.objective_location?.trim() || currentPlace;
  // A streamed character can briefly carry the previous ScenePackage while its
  // quest flags already contain the committed panel result.  Keep the player
  // pointed at the next actionable step instead of resurrecting the cellar survey.
  if (currentPlace === CELLAR && flags.cellar_panel_opened) {
    return {
      label: 'Take the hidden passage to the corridor',
      hint: 'The stone panel is open. Enter the hidden passage to reach the Sunken Corridor.',
      location: CELLAR,
    };
  }
  if (currentPlace === CELLAR && flags.disc_track_whispering_cellar) {
    return {
      label: 'Use the hidden tracks',
      hint: 'The hidden tracks show how to open the stone panel without another roll. Use them, then take the passage to the Sunken Corridor.',
      location: CELLAR,
    };
  }
  if (
    currentPlace === CELLAR
    && (flags.cellar_panel_marked || flags.disc_clue_whispering_cellar)
  ) {
    return {
      label: 'Open the stone panel',
      hint: 'The stone panel is marked. Choose a remaining approach to open it; if every roll is spent, survey the cellar for hidden tracks.',
      location: CELLAR,
    };
  }
  if (packagedLabel && packagedHint) {
    const hero = source?.location?.trim();
    if (place && hero && place !== hero) {
      const stepId = source?.main_quest_step_id;
      const catalog = stepId
        ? ENGINE_CHAPTER_ONE_QUEST_STEPS.find(step => step.id === stepId)
        : undefined;
      if (catalog) {
        return {
          label: catalog.label,
          hint: catalog.hint,
          location: catalog.location,
        };
      }
      return {
        label: packagedLabel,
        hint: `Travel to ${place} — ${packagedHint}`,
        location: place,
      };
    }
    return { label: packagedLabel, hint: packagedHint, location: place || undefined };
  }
  const visited = new Set(source?.visitedLocations ?? []);
  if (currentPlace) visited.add(currentPlace);
  if (visited.has(SHRINE)) {
    return {
      label: 'Ask about the stolen shrine bell',
      hint: 'You reached the shrine. Ask what happened to the bell.',
      location: SHRINE,
    };
  }
  if (currentPlace && currentPlace !== CELLAR) {
    return {
      label: 'Follow the trail toward the shrine',
      hint: 'The cellar is behind you. Continue toward the shrine.',
      location: SHRINE,
    };
  }
  return {
    label: 'Explore the Whispering Cellar',
    hint: 'Inspect the stone panel and follow clues deeper underground.',
    location: CELLAR,
  };
}

/** Player-visible steps only — no spoilers for future objectives. */
export function visibleQuestTimeline(
  flags: Record<string, boolean> = {},
  stepSource?: QuestStep[],
  objectiveSource?: QuestObjectiveSource | null,
  level = 1,
) {
  const completedStepIds = objectiveSource?.completed_step_ids;
  const resolvedSteps = resolveStepSource(stepSource);
  const { steps } = chapterOneQuestProgress(flags, resolvedSteps, completedStepIds);
  const engineStepId = objectiveSource?.main_quest_step_id;
  const scannedNext = findEngineNextStepId(flags, resolvedSteps, completedStepIds);
  const engineStep = engineStepId ? steps.find(step => step.id === engineStepId) : null;
  const ignoreStaleEngineStep = isStaleOpeningObjective(objectiveSource, flags);
  // A scene package can outlive the flag transition that produced it. Never
  // let that stale package reopen a step the canonical timeline already marks
  // complete; the scanned timeline is the safe fallback for the next action.
  // A completed step may still carry a deliberate engine overlay (for example,
  // a post-Echo river objective using the old coda slot), so only suppress a
  // completed package when it repeats the catalog copy verbatim.
  const packagedObjectiveMatchesCompletedStep = Boolean(
    engineStep?.status === 'done'
    && objectiveSource?.objective_label?.trim() === engineStep.label
    && objectiveSource?.objective_hint?.trim() === engineStep.hint,
  );
  // A lagging ScenePackage can keep an old continuation step id after flags
  // advance (for example courier copy on a completed Soft Ledger beat). Prefer
  // the scanned spine instead of reopening a done Green Hand / Echo step.
  const packagedStepLagsContinuationFlags = Boolean(
    engineStepId
    && engineStep?.status === 'done'
    && scannedNext
    && scannedNext.id !== engineStepId
    && isContinuationStep(engineStepId, resolvedSteps),
  );
  const packagedStepIsOpen = engineStep?.status === 'open'
    || (
      engineStep?.status === 'done'
      && !packagedObjectiveMatchesCompletedStep
      && !ignoreStaleEngineStep
      && !packagedStepLagsContinuationFlags
    );
  const nextId = packagedStepIsOpen && !ignoreStaleEngineStep
    ? engineStepId
    : scannedNext?.id ?? null;
  const next = nextId ? steps.find(step => step.id === nextId) ?? scannedNext : null;
  const done = steps.filter(step => step.status === 'done');
  if (!next) {
    const packaged = openingBellCopy(objectiveSource, flags);
    if (
      objectiveSource?.objective_label?.trim()
      && objectiveSource?.objective_hint?.trim()
      && !packagedObjectiveMatchesCompletedStep
      && !isStaleOpeningObjective(objectiveSource, flags)
    ) {
      return {
        done,
        active: {
          id: objectiveSource.main_quest_step_id ?? 'engine_objective',
          label: packaged.label,
          hint: packaged.hint,
          location: packaged.location,
        },
        teaser: null,
      };
    }
    return { done, active: null as QuestStep | null, teaser: null as string | null };
  }
  const quests = flags;
  let active = { ...next };
  let teaser: string | null = null;
  // Spoiler-safe opening copy only before Caldus accepts — never rewrite the coda.
  if (
    !quests.bell_quest_accepted
    && !quests.chapter_one_complete
    && !hasPostBellProgress(quests)
    && next.id !== 'caldus_warden_victory_reported'
  ) {
    const opening = openingBellCopy(objectiveSource, quests);
    active = {
      ...next,
      label: opening.label,
      hint: opening.hint,
      location: opening.location,
    };
    teaser = 'Further objectives unlock as you meet people along the way.';
  } else if (
    next.id === 'vault_hint_given' &&
    quests.bell_quest_complete &&
    !quests.vault_hint_given &&
    !quests.vault_unlocked
  ) {
    active = {
      ...next,
      hint: 'Return to the Shrine of the Forgotten and speak with Caldus again. After the bell is returned, he reveals the path to the Vault of Echoes.',
      location: 'The Shrine of the Forgotten',
    };
  } else if (
    level < 3
    && quests.vault_unlocked
    && !quests.chapter_one_complete
    && (next.id === 'chapter_one_complete' || next.id === 'vault_first_descent')
  ) {
    // Soft-lock break: match Play XP first-hop chips — Map/Quests must not aim past adjacency.
    const preferVaultDescent =
      next.id === 'vault_first_descent'
      && Boolean(
        quests.crypt_relic_claimed
        && quests.bandit_shrine_evidence
        && !quests.vault_first_descent_story_awarded,
      );
    const target = levelGateXpQuestTarget(objectiveSource?.location, quests, {
      preferVaultDescent,
    });
    active = {
      ...next,
      label: 'Reach level 3 before the Bell Warden',
      hint: target.hint,
      location: target.location,
    };
  } else {
    const proofHandoff = continuationProofHandoff(quests, next.id);
    if (proofHandoff) {
      active = { ...next, ...proofHandoff };
    } else {
      const echoCoach = greenHandEchoTransitionCoaching(quests, objectiveSource?.location);
      if (echoCoach) {
        active = { ...next, ...echoCoach };
      }
    }
  }
  const enginePackagedObjective =
    Boolean(objectiveSource?.objective_label?.trim())
    && Boolean(objectiveSource?.objective_hint?.trim());
  const staleCaldusCoda =
    active.id === 'caldus_warden_victory_reported'
    && (
      quests.green_hand_campaign_complete
      || quests.echo_ward_complete
      || quests.silt_heart_echo_settled
    );
  const engineStepMatchesActive =
    Boolean(objectiveSource?.main_quest_step_id)
    && objectiveSource!.main_quest_step_id === active.id;
  const continuationEngineOverlay =
    enginePackagedObjective
    && engineStepMatchesActive
    && typeof active.id === 'string'
    && isContinuationStep(active.id, resolvedSteps)
    && !continuationStepDone(active.id, quests);
  const coreEngineOverlay =
    enginePackagedObjective
    && engineStepMatchesActive
    && ['bell_acquired', 'bell_quest_complete', 'vault_hint_given', 'vault_first_descent', 'chapter_one_complete', 'caldus_warden_victory_reported'].includes(active.id)
    // The Warden report is a real player action. A stale scene package may
    // already contain the next Green Hand offer, but it must not replace the
    // actionable handoff until Caldus has heard the victory.
    && !(active.id === 'caldus_warden_victory_reported'
      && quests.chapter_one_complete
      && !quests.caldus_warden_victory_reported)
    && (active.id !== 'chapter_one_complete' || level >= 3);
  if (
    enginePackagedObjective
    && (staleCaldusCoda || continuationEngineOverlay || coreEngineOverlay)
  ) {
    active = {
      ...active,
      label: objectiveSource!.objective_label!.trim(),
      hint: objectiveSource!.objective_hint!.trim(),
      location: objectiveSource!.objective_location?.trim() ?? active.location,
    };
  }
  return { done, active, teaser };
}

export function visibleQuestTimelineForCharacter(
  character: QuestTimelineCharacter,
  stepSource?: QuestStep[],
) {
  const timeline = visibleQuestTimeline(
    character.quest_flags ?? {},
    stepSource,
    questObjectiveSource(character),
    character.level ?? 1,
  );
  if (!timeline.active && 'inventory' in character) {
    const playLead = firstActionablePlayLead(character as Character);
    if (playLead) {
      const objective = questObjectiveSource(character);
      const flags = character.quest_flags ?? {};
      let location = objective.objective_location?.trim() || undefined;
      if (
        !location
        && (flags.soft_ledger_pilgrim_door || flags.echo_pilgrim_hush_used)
        && !flags.mara_pilgrim_pier_tip
      ) {
        location = 'The Sunken Corridor';
      }
      timeline.active = {
        id: 'optional_play_lead',
        label: playLead.label,
        hint: playLead.hint,
        location,
      };
    }
  }
  return timeline;
}
