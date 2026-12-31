import type { Locale } from '../i18n';
import { backgroundFeatureAvailable, backgroundFeatureFor } from '../character/backgroundFeatures';
import { latestStoryBeatForOverview } from '../journal/journalPresentation';
import type { Character, JournalEvent, LocationReference, NibShopOffer } from '../types';
import { npcTalkActionHintFromScene, npcTalkChipFromSceneHint } from './npcTalkFromScene';
import {
  playChipRowsFromScenePackage,
  scenePackageForCharacter,
} from './scenePackage';
import { BELL_WARDEN_MIN_LEVEL, firstHopToward, hopDistance, routeOpen } from '../chapterOneMap';
import {
  chapterOneQuestProgress,
  greenHandEchoTransitionCoaching,
  questObjectiveSource,
  visibleQuestTimelineForCharacter,
} from '../questProgress';
import { displayInventoryLabel, presentEngineEventLine } from '../i18n/gameDisplay';
import { isExploreDiceChip } from './exploreDice';
import { scenePayAffordable, scenePayPriceGp } from './scenePayAfford';
import { accessibleSpellNames, detectMagicSceneModeled } from '../spells/spellbook';

const SHRINE_OF_THE_FORGOTTEN = 'The Shrine of the Forgotten';
const SUNKEN_CORRIDOR = 'The Sunken Corridor';
const GOBLIN_MARKET = 'The Goblin Market';

function travelDestinationFromAction(action: string): string | null {
  const match = action.trim().match(/^travel to (.+)$/i);
  return match?.[1]?.trim() || null;
}

/** Authored ScenePackage travel that still advances the current objective. */
function authoredContinuationHopToward(
  character: Character,
  destination: string,
  quests: Record<string, boolean>,
): string | null {
  const pkg = scenePackageForCharacter(character);
  if (!pkg) return null;
  const currentDist = hopDistance(character.location, destination, quests);
  let bestHop: string | null = null;
  let bestRemain = Number.POSITIVE_INFINITY;
  for (const row of playChipRowsFromScenePackage(pkg)) {
    if (
      !isAuthoredContinuationPlayChip({ key: row.interaction_id })
      && !isGreenHandPlayChip({ key: row.interaction_id })
    ) {
      continue;
    }
    const hop = travelDestinationFromAction(row.action);
    if (!hop || hop === character.location) continue;
    if (!routeOpen(hop, quests)) continue;
    const remain = hop === destination ? 0 : hopDistance(hop, destination, quests);
    if (remain == null) continue;
    if (currentDist != null && remain > currentDist) continue;
    if (remain < bestRemain) {
      bestHop = hop;
      bestRemain = remain;
    }
  }
  return bestHop;
}

/** Active Chapter One quest leg destination when it is not the current room. */
function activeQuestDestination(character: Character): string | null {
  const { active } = visibleQuestTimelineForCharacter(character);
  const dest = active?.location?.trim();
  if (!dest || dest === character.location) return null;
  return dest;
}

function siltMarketHushPending(flags: Record<string, boolean>): boolean {
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.silt_heart_echo_settled
    && flags.waterway_river_ledger_closed
    && flags.soft_ledger_silt_crossing_hush
    && !flags.soft_ledger_silt_market_hush_collected,
  );
}

/** Post–rumormonger sting: one-shot brass invent casing at market or shrine. */
export function waterwayBrassInventSchemePending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.silt_heart_echo_settled
    && flags.waterway_market_gossip_sealed
    && flags.waterway_silt_breach_complete
    && flags.waterway_ferry_quiet_standing_acknowledged
    && flags.waterway_ferry_rumormonger_stung
    && !flags.waterway_brass_invent_scheme_done,
  );
}

/** Pier crate seals copied — Caldus must close the wharf ledger before camp fallout heat. */
export function brokenMoonCrateReportPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(flags.broken_moon_sera_exposed && !flags.broken_moon_wharf_complete);
}

/** Silt-heart settled — Caldus must close the river ledger before fence-line / hush beats. */
export function waterwaySiltHeartReportPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.silt_heart_echo_settled
    && !flags.waterway_river_ledger_closed,
  );
}

/** Caldus named the corridor pilgrim watch — Survival patrol is the honest next beat. */
export function waterwayPilgrimWatchPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.silt_heart_echo_settled
    && flags.waterway_river_ledger_closed
    && flags.waterway_pilgrim_watch_named
    && !flags.waterway_pilgrim_watch_complete,
  );
}

/** Gossip sealed at Caldus — breach scout at the Underground River is next. */
export function waterwaySiltBreachScoutPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.waterway_market_gossip_sealed
    && flags.waterway_silt_breach_known
    && !flags.waterway_silt_breach_scouted,
  );
}

/** Wet chalk recovered — Caldus must seal market gossip before the ferry arc. */
export function waterwayGossipSealPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.waterway_fence_chalk_secured
    && !flags.waterway_market_gossip_sealed,
  );
}

/** Post–pilgrim watch: Nib's fence-line gossip is the honest next beat at market. */
export function waterwayFenceLinePending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(
    flags.green_hand_campaign_complete
    && flags.echo_ward_complete
    && flags.silt_heart_echo_settled
    && flags.waterway_river_ledger_closed
    && flags.waterway_pilgrim_watch_complete
    && !flags.waterway_market_fence_line_heard
    && !siltMarketHushPending(flags),
  );
}

/** Soft Ledger hush spent — Mara pier tip is the honest next beat. */
export function echoPilgrimPierPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  return Boolean(flags.soft_ledger_pilgrim_door && !flags.mara_pilgrim_pier_tip);
}

/** Post–Echo bind: Mara names the silt-heart (after hush/pier beats when those applied). */
export function echoDeeperPulseNamingPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  if (
    !flags.green_hand_campaign_complete
    || !flags.echo_ward_complete
    || flags.waterway_silt_heart_named
  ) {
    return false;
  }
  if (echoCharmPresentationPending(character) || echoPilgrimPierPending(character)) {
    return false;
  }
  if (
    flags.echo_charm_shrine_blessing
    && !flags.echo_pilgrim_hush_used
    && !flags.soft_ledger_pilgrim_door
  ) {
    return false;
  }
  return true;
}

/** Bind payoff: warning charm still in pack and not yet presented at the shrine. */
export function echoCharmPresentationPending(character: Character): boolean {
  const flags = character.quest_flags ?? {};
  if (!flags.echo_ward_complete || !flags.echo_ward_bound || flags.echo_charm_shrine_blessing) {
    return false;
  }
  return (character.inventory ?? []).some(item =>
    String(item).toLowerCase().includes('echo warning charm'),
  );
}

/** Mirrors `SAFE_LONG_REST_LOCATIONS` in `app/engine/economy_balance.py`. */
export const SAFE_LONG_REST_LOCATIONS = new Set([
  'The Whispering Cellar',
  'The Shrine of the Forgotten',
  'The Goblin Market',
]);

/** Mirrors `SHORT_REST_FLAG` in `app/engine/economy_balance.py`. */
export const SHORT_REST_FLAG = 'short_rest_since_shelter';

export function longRestChipAllowed(location: string): boolean {
  return SAFE_LONG_REST_LOCATIONS.has(location);
}

export function shortRestChipAllowed(character: Character): boolean {
  if (character.in_combat) return false;
  if (character.hp <= 0 || character.hp >= character.max_hp) return false;
  return !Boolean(character.quest_flags?.[SHORT_REST_FLAG]);
}

export interface SuggestedAction {
  label: string;
  action: string;
  /** Player-facing gp line from engine ``nib_shop_offers`` (not client literals). */
  priceGp?: number;
  afford?: boolean;
}

export interface QuickAction {
  id: string;
  label: string;
  description: string;
  glyph: string;
  action?: string;
  mode: 'submit' | 'map' | 'custom' | 'spells' | 'prefill' | 'focus';
}

/** Engine-backed NPC dialogue for the current location and quest flags only. */
/** Labels Nib will buy back — mirrors `app/engine/shop.SELL_BACK_LISTINGS` + potion. */
const NIB_SELL_INVENTORY_LABELS = [
  'healing potion',
  'shortsword',
  'longsword',
  'rapier',
  'mace',
  'dagger',
  'longbow',
  'shortbow',
  'light crossbow',
  'heavy crossbow',
  'javelin',
  'spear',
  'handaxe',
  'quarterstaff',
  'leather armor',
  'studded leather',
  'scale mail',
  'chain mail',
  'shield',
] as const;

function marketChipLabelForOffer(
  offer: NibShopOffer,
  t: (value: string) => string,
  locale: Locale,
): string {
  const name = displayInventoryLabel(offer.display_name, locale);
  if (offer.kind === 'buy') {
    if (offer.listing_key === 'healing_potion') {
      return t('Buy healing potion');
    }
    return `${t('Buy')} ${name}`;
  }
  if (offer.listing_key === 'healing_potion') {
    return t('Sell healing potion');
  }
  return `${t('Sell')} ${name}`;
}

/** Nib stall buy/sell chips — engine verbs and gp from ``character.nib_shop_offers``. */
export function resolveMarketShopChips(
  character: Character,
  t: (value: string) => string,
  locale: Locale = 'en',
): SuggestedAction[] {
  if (character.in_combat || character.location !== 'The Goblin Market') return [];
  const offers = character.nib_shop_offers;
  if (offers?.length) {
    return offers.map(offer => ({
      label: marketChipLabelForOffer(offer, t, locale),
      action: offer.action,
      priceGp: offer.price_gp,
      afford: offer.afford,
    }));
  }
  const chips: SuggestedAction[] = [
    { label: t('Buy healing potion'), action: 'buy healing potion' },
  ];
  const inv = (character.inventory ?? []).map(item => item.toLowerCase().trim());
  for (const label of NIB_SELL_INVENTORY_LABELS) {
    if (!inv.includes(label)) continue;
    const sellLabel = label === 'healing potion'
      ? t('Sell healing potion')
      : `${t('Sell')} ${displayInventoryLabel(label, locale)}`;
    chips.push({ label: sellLabel, action: `sell ${label}` });
  }
  return chips;
}

export function resolveNpcTalkAction(
  character: Character,
  t: (value: string) => string,
): SuggestedAction | null {
  const hint = npcTalkActionHintFromScene(character);
  if (!hint) return null;
  const chip = npcTalkChipFromSceneHint(character, hint, t);
  return { label: chip.label, action: chip.action };
}

export { BELL_WARDEN_MIN_LEVEL };

/** Single i18n source string for the Bell Warden level gate (Quests, map, coaching strip). */
export const BELL_WARDEN_LEVEL_GATE_NOTICE =
  'The Bell Warden requires at least level {minLevel}. You are level {level}. Gain experience through fights and exploration before you challenge the boss in the pit.';

export function formatBellWardenLevelGateNotice(
  level: number,
  t: (value: string) => string,
): string {
  return t(BELL_WARDEN_LEVEL_GATE_NOTICE)
    .replace(/\{minLevel\}/g, String(BELL_WARDEN_MIN_LEVEL))
    .replace(/\{level\}/g, String(level));
}

/** Background feature chip when location and chapter flags allow a one-time use. */
export function resolveBackgroundFeatureChip(
  character: Character,
  t: (value: string) => string,
): SuggestedAction | null {
  const spec = backgroundFeatureFor(character);
  if (!spec || !backgroundFeatureAvailable(character, spec)) return null;
  return { label: t(spec.chipLabelKey), action: spec.chipAction };
}

/** Prefer a proficient crypt-study skill when Investigation is not trained. */
export function preferredCryptRelicStudyAction(character: Character): string {
  const skills = new Set(character.skill_proficiencies ?? []);
  if (skills.has('Investigation')) return 'investigate the relic';
  if (skills.has('History')) return "recall the relic's history";
  if (skills.has('Arcana')) return "study the relic's arcane wards";
  if (skills.has('Religion')) return "study the relic's burial ritual";
  return 'investigate the relic';
}

/** Forgotten Crypt relic chain (inspect → History/Investigation/Arcana/Religion). */
export function resolveCryptRelicChips(
  character: Character,
  t: (value: string) => string,
): SuggestedAction[] {
  const quests = character.quest_flags ?? {};
  if (
    character.location !== 'The Forgotten Crypt'
    || quests.crypt_relic_claimed
    || quests.echo_ward_complete
  ) {
    return [];
  }
  const chips: SuggestedAction[] = [];
  if (!quests.crypt_sarcophagus_inspected) {
    chips.push({
      label: t('Inspect the sarcophagus'),
      action: 'inspect the cracked sarcophagus',
    });
  } else {
    chips.push({
      label: t('Study the echo relic'),
      action: preferredCryptRelicStudyAction(character),
    });
  }
  return chips;
}

function criminalContactBellPayoffActive(flags: Record<string, boolean>): boolean {
  return Boolean(
    flags.bg_criminal_contact_used
    && flags.bell_market_rumor
    && flags.bell_quest_accepted
    && !flags.bell_acquired
    && !flags.bell_found
    && !flags.bell_quest_complete
  );
}

function waterwayStalkerChallengeOpen(flags: Record<string, boolean>): boolean {
  return Boolean(
    (flags.mara_warned || flags.heard_waterway_danger)
    && !flags.stalker_trail_found
    && !flags.corridor_stalker_spooked
  );
}

function riverCrossingOpen(flags: Record<string, boolean>): boolean {
  return !(
    flags.river_chain_secured
    || flags.river_acrobatics_crossed
    || flags.river_shard_parted
  );
}

function nextNibBellApproachChipKey(character: Character): string | null {
  const pkg = character.scene_package;
  if (scenePackageExposesInteraction(pkg, 'market.ask_nib_bell')) return 'market.ask_nib_bell';
  if (scenePackageExposesInteraction(pkg, 'market.bluff_nib_bell')) return 'market.bluff_nib_bell';
  if (scenePackageExposesInteraction(pkg, 'market.intimidate_nib_bell')) return 'market.intimidate_nib_bell';
  return null;
}

/** Prefer a proficient camp social skill when Deception is untrained. */
export function preferredBanditSocialAction(character: Character): string {
  const skills = new Set(character.skill_proficiencies ?? []);
  if (skills.has('Deception')) return 'bluff the bandit captain';
  if (skills.has('Intimidation')) return 'intimidate the bandit captain';
  if (skills.has('Persuasion')) return 'persuade the bandit captain';
  return 'bluff the bandit captain';
}

/** Moonbroken Landing first survey — mirrors engine `preferred_landing_survey_action`. */
export function preferredLandingSurveyAction(character: Character): string {
  const klass = String(character.character_class || '').toLowerCase();
  const skills = new Set(character.skill_proficiencies ?? []);
  if (klass === 'rogue') {
    if (skills.has('Stealth')) return 'scout the landing from shadow for green-hand chalk';
    return 'spot the green-hand chalk trail along the pier';
  }
  if (klass === 'fighter') return 'scan the pier for ambush positions';
  if (klass === 'cleric') {
    if (skills.has('Religion')) return 'read the desecrated shrine bells on the false toll';
    return 'survey the landing for sacrilegious toll marks';
  }
  if (klass === 'wizard') {
    if (skills.has('Arcana')) return 'study the arcane chalk brand on the toll booth';
    return 'study the ferry chalk for stolen shrine resonance';
  }
  if (skills.has('Investigation')) return 'survey the landing for false toll marks';
  return 'survey the area';
}

/** Moonbroken Rell social chip — mirrors engine `preferred_landing_persuade_rell_action`. */
export function preferredLandingPersuadeRellAction(character: Character): string {
  const klass = String(character.character_class || '').toLowerCase();
  const skills = new Set(character.skill_proficiencies ?? []);
  if (klass === 'fighter') return 'intimidate Rell to drop the false toll';
  if (klass === 'rogue') return 'bluff Rell to drop the false toll';
  if (klass === 'cleric') return 'persuade Rell to drop the false toll';
  if (klass === 'wizard') {
    if (skills.has('Deception')) return 'bluff Rell to drop the false toll';
    return 'persuade Rell to drop the false toll';
  }
  if (skills.has('Intimidation')) return 'intimidate Rell to drop the false toll';
  if (skills.has('Deception')) return 'bluff Rell to drop the false toll';
  if (skills.has('Persuasion')) return 'persuade Rell to drop the false toll';
  return 'persuade Rell to drop the toll';
}

/** Soft Ledger read — mirrors engine `preferred_soft_ledger_read_action`. */
export function preferredSoftLedgerReadAction(character: Character): string {
  const klass = String(character.character_class || '').toLowerCase();
  const skills = new Set(character.skill_proficiencies ?? []);
  if (klass === 'rogue') {
    if (skills.has('Investigation')) return 'trace forged courier routes in the soft ledger';
    return 'pick out green-hand chalk routes in the soft ledger';
  }
  if (klass === 'fighter') return 'inspect the soft ledger for ambush tells';
  if (klass === 'cleric') {
    if (skills.has('Religion')) return 'read desecrated shrine brass tallies in the soft ledger';
    return 'read sacrilegious tallies in the soft ledger';
  }
  if (klass === 'wizard') {
    if (skills.has('Arcana')) return 'study the arcane cipher in the soft ledger';
    return 'study stolen shrine resonance in the soft ledger';
  }
  return 'read the soft ledger';
}

/** North Brass Yard manifests — mirrors engine `preferred_brass_yard_investigate_action`. */
export function preferredBrassYardInvestigateAction(character: Character): string {
  const klass = String(character.character_class || '').toLowerCase();
  const skills = new Set(character.skill_proficiencies ?? []);
  if (klass === 'rogue') return 'pick through the brass manifests for hidden fence marks';
  if (klass === 'fighter') return 'inspect the brass manifests for green-hand ambush positions';
  if (klass === 'cleric') {
    if (skills.has('Religion')) return 'read sacrilegious brass tallies on the manifests';
    return 'read desecrated shrine marks on the brass manifests';
  }
  if (klass === 'wizard') {
    if (skills.has('Arcana')) return 'study arcane fence marks on the brass manifests';
    return 'study the brass manifests for stolen shrine resonance';
  }
  return 'investigate the brass manifests';
}

/** Optional Bandit Camp skill challenges (engine `skill_challenges.py`). */
export function resolveBanditCampChips(
  character: Character,
  t: (value: string) => string,
): SuggestedAction[] {
  const quests = character.quest_flags ?? {};
  if (character.location !== 'The Bandit Camp' || quests.bandit_shrine_evidence) {
    return [];
  }
  const chips: SuggestedAction[] = [];
  if (!quests.bandit_bounty_read) {
    chips.push({ label: t('Read the bounty notice'), action: 'inspect the bounty notice' });
  }
  if (!quests.bandit_stealth_challenge_done) {
    chips.push({ label: t('Sneak past sentries'), action: 'sneak past the bandit sentries' });
  }
  if (!quests.bandit_social_challenge_done) {
    chips.push({ label: t('Talk past the captain'), action: preferredBanditSocialAction(character) });
  }
  return chips;
}

/** Boss confrontation chip when chapter rules allow a named attack at the pit. */
export function resolveQuestBossAction(
  character: Character,
  t: (value: string) => string,
): SuggestedAction | null {
  const quests = character.quest_flags ?? {};
  if (quests.chapter_one_complete || !quests.vault_unlocked) return null;
  if (character.level < BELL_WARDEN_MIN_LEVEL) return null;
  if (character.location !== "The Bell Warden's Pit" || character.in_combat) return null;
  return {
    label: t('Face the Bell Warden'),
    action: 'attack the Bell Warden',
  };
}

/** One-tap travel toward the active quest step when reachable from here. */
export function resolveQuestTravelAction(
  character: Character,
  locations: LocationReference[],
  t: (value: string) => string,
): SuggestedAction | null {
  const quests = character.quest_flags ?? {};
  if (echoCharmPresentationPending(character) && character.location !== SHRINE_OF_THE_FORGOTTEN) {
    const hop = firstHopToward(character.location, SHRINE_OF_THE_FORGOTTEN, quests);
    if (hop && hop !== character.location) {
      return {
        label: t(`Travel to ${hop}`),
        action: `travel to ${hop}`,
      };
    }
  }
  if (echoPilgrimPierPending(character) && character.location !== SUNKEN_CORRIDOR) {
    const hop = firstHopToward(character.location, SUNKEN_CORRIDOR, quests);
    if (hop && hop !== character.location) {
      return {
        label: t(`Travel to ${hop}`),
        action: `travel to ${hop}`,
      };
    }
  }
  if (waterwayFenceLinePending(character) && character.location !== GOBLIN_MARKET) {
    const hop = firstHopToward(character.location, GOBLIN_MARKET, quests);
    if (hop && hop !== character.location) {
      return {
        label: t(`Travel to ${hop}`),
        action: `travel to ${hop}`,
      };
    }
  }
  // Once the bell is in the party's hands, returning it to Caldus is the
  // active Chapter One leg. Do not let a later timeline entry (for example the
  // Bandit Camp lead) replace that route in the composer.
  if (
    (quests.bell_acquired || quests.bell_found)
    && !quests.bell_quest_complete
    && character.location !== SHRINE_OF_THE_FORGOTTEN
  ) {
    const hop = firstHopToward(character.location, SHRINE_OF_THE_FORGOTTEN, quests);
    if (hop && hop !== character.location) {
      return {
        label: t(`Travel to ${hop}`),
        action: `travel to ${hop}`,
      };
    }
  }
  const { active } = visibleQuestTimelineForCharacter(character);
  let destination = active?.location;
  if (echoCharmPresentationPending(character)) {
    destination = SHRINE_OF_THE_FORGOTTEN;
  } else if (echoPilgrimPierPending(character)) {
    destination = SUNKEN_CORRIDOR;
  } else if (waterwayFenceLinePending(character)) {
    destination = GOBLIN_MARKET;
  } else if (!destination) {
    if (!quests.bell_quest_accepted && character.location === 'The Whispering Cellar') {
      destination = 'The Sunken Corridor';
    } else if (!quests.bell_quest_accepted && character.location === 'The Sunken Corridor') {
      destination = 'The Shrine of the Forgotten';
    } else {
      return null;
    }
  }
  if (
    destination === character.location
    && !quests.bell_quest_accepted
    && character.location === 'The Whispering Cellar'
  ) {
    destination = 'The Sunken Corridor';
  } else if (
    destination === character.location
    && !quests.bell_quest_accepted
    && character.location === 'The Sunken Corridor'
  ) {
    destination = 'The Shrine of the Forgotten';
  }
  if (destination === character.location) return null;
  const node = locations.find(item => item.name === character.location);
  if (!node) {
    // Location catalog may not be hydrated yet on first paint; still surface the
    // Goblin Market leg after Caldus accepts the bell quest at the shrine.
    if (
      quests.bell_quest_accepted
      && !quests.bell_acquired
      && !quests.bell_found
      && character.location === SHRINE_OF_THE_FORGOTTEN
      && destination === GOBLIN_MARKET
    ) {
      return {
        label: t(`Travel to ${destination}`),
        action: `travel to ${destination}`,
      };
    }
    return null;
  }
  // ScenePackage can name the adventure leg even when a shorter graph shortcut
  // exists (Vault ↔ Crypt). Prefer that authored hop when it still reaches the
  // current objective without walking backward.
  const authoredHop = authoredContinuationHopToward(character, destination, quests);
  if (authoredHop && authoredHop !== character.location && routeOpen(authoredHop, quests)) {
    return {
      label: t(`Travel to ${authoredHop}`),
      action: `travel to ${authoredHop}`,
    };
  }
  // Destinations can sit three or more hops away (Market → Shrine → Corridor → River).
  // A one- or two-hop scan returns null and lets shop clutter crowd the authored continuation.
  const shortestHop = firstHopToward(character.location, destination, quests);
  if (shortestHop && shortestHop !== character.location && routeOpen(shortestHop, quests)) {
    return {
      label: t(`Travel to ${shortestHop}`),
      action: `travel to ${shortestHop}`,
    };
  }
  if (node.connections.includes(destination) && routeOpen(destination, quests)) {
    return {
      label: t(`Travel to ${destination}`),
      action: `travel to ${destination}`,
    };
  }
  for (const route of node.connections) {
    if (!routeOpen(route, quests)) continue;
    const hop = locations.find(item => item.name === route);
    if (hop?.connections.includes(destination) && routeOpen(destination, quests)) {
      return {
        label: t(`Travel to ${route}`),
        action: `travel to ${route}`,
      };
    }
  }
  return null;
}

export function buildQuickActions(
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
  hasSpells: boolean,
  hasPotion: boolean,
): QuickAction[] {
  const enemy = character.combatant?.name ?? 'the enemy';
  if (character.in_combat) {
    const actions: QuickAction[] = [
      { id: 'attack', label: t('Attack'), description: t('Strike the enemy'), glyph: '⚔', action: `attack ${enemy}`, mode: 'submit' },
      { id: 'defend', label: t('Defend'), description: t('Brace against the next hit'), glyph: '🛡', action: 'defend', mode: 'submit' },
      { id: 'flee', label: t('Flee'), description: t('Try to break away'), glyph: '↩', action: 'flee', mode: 'submit' },
    ];
    if (hasSpells) {
      actions.push({ id: 'spell', label: t('Cast spell'), description: t('Choose a spell to cast'), glyph: '✦', mode: 'spells' });
    }
    if (hasPotion) {
      actions.push({ id: 'potion', label: t('Use potion'), description: t('Drink a healing potion'), glyph: '⚗', action: 'use potion', mode: 'submit' });
    }
    return actions;
  }
  const npcTalk = resolveNpcTalkAction(character, t);
  return [
    {
      id: 'explore',
      label: t('Explore'),
      description: t('Search the area for tracks or loot'),
      glyph: '⌕',
      action: `search ${character.location}`,
      mode: 'submit',
    },
    {
      id: 'talk',
      label: t('Talk'),
      description: npcTalk ? npcTalk.label : t('Speak or persuade'),
      glyph: '♙',
      action: npcTalk?.action,
      mode: npcTalk ? 'submit' : 'focus',
    },
    {
      id: 'travel',
      label: t('Travel'),
      description: t('Pick the next location on the map'),
      glyph: '⌖',
      mode: 'map',
    },
    {
      id: 'custom',
      label: t('Custom action'),
      description: t('Describe your own intent in words'),
      glyph: '✎',
      mode: 'custom',
    },
  ];
}

export function suggestedActions(
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
): SuggestedAction[] {
  if (character.hp <= 0) return [];
  const injured = character.hp < character.max_hp;

  if (character.in_combat) {
    const enemy = character.combatant?.name ?? 'the enemy';
    const escape = { label: t('Try to escape'), action: 'flee' };
    const attack = { label: t('Attack'), action: `attack ${enemy}` };
    return injured && character.hp / character.max_hp <= 0.3
      ? [escape, attack]
      : [attack, escape];
  }

  const latest = events[events.length - 1]?.result.toLowerCase() ?? '';
  const actions: SuggestedAction[] = [];
  const npcTalk = resolveNpcTalkAction(character, t);
  if (npcTalk) actions.push(npcTalk);
  if (shortRestChipAllowed(character)) {
    actions.push({ label: t('Short rest'), action: 'take a short rest' });
  }
  if (injured && longRestChipAllowed(character.location)) {
    actions.push({ label: t('Long rest'), action: 'rest' });
  }

  if (latest.includes('tracks')) {
    actions.push({ label: t('Study the fresh tracks'), action: 'inspect the fresh tracks' });
  } else if (latest.includes('panel') || latest.includes('scratches')) {
    actions.push({ label: t('Inspect the stone panel'), action: 'inspect the stone panel' });
  } else if (latest.includes('gold pieces')) {
    actions.push({ label: t('Search for more clues'), action: `search ${character.location}` });
  }

  actions.push({ label: t('Search the area'), action: `search ${character.location}` });
  const node = locations.find(location => location.name === character.location);
  const questsFlags = character.quest_flags ?? {};
  const nextLocation = node?.connections.find(route => routeOpen(route, questsFlags));
  if (nextLocation) {
    actions.push({ label: t(`Travel to ${nextLocation}`), action: `travel to ${nextLocation}` });
    return [...actions.slice(0, 2), actions[actions.length - 1]];
  }
  return actions.slice(0, 3);
}

export function contextualChips(
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
) {
  const chips = suggestedActions(character, events, locations, t);
  const talk = chips.find(item => /talk|ask|return|caldus|nib|bell/i.test(item.action));
  return chips.filter(item => {
    if (item.action === `search ${character.location}`) return false;
    if (talk && item.action === talk.action) return false;
    if (character.in_combat) {
      if (item.action === 'flee' || item.action.startsWith('attack ')) return false;
    }
    return true;
  }).slice(0, 4);
}

export interface PlayActionChip {
  key: string;
  label: string;
  action?: string;
  run?: 'map' | 'focus';
  /** Engine-authored price for a scene pay choice, shown before commitment. */
  priceGp?: number;
  afford?: boolean;
  category?: string;
}

function decorateGreenHandPayAfford(chip: PlayActionChip, character: Character): PlayActionChip {
  if (!isGreenHandPayChip(chip.key)) {
    return chip;
  }
  const afford = scenePayAffordable(character, chip.key);
  const priceGp = scenePayPriceGp(character, chip.key);
  if (afford === undefined && priceGp === undefined) {
    return chip;
  }
  return {
    ...chip,
    ...(priceGp !== undefined ? { priceGp } : {}),
    ...(afford === false ? { afford: false } : {}),
  };
}

/** Horizontal quick chips for the text-first composer (replaces the old 2×2 grid). */
export function playActionChips(
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
  hasSpells: boolean,
  hasPotion: boolean,
  locale: Locale = 'en',
): PlayActionChip[] {
  const seen = new Set<string>();
  const out: PlayActionChip[] = [];
  const push = (
    key: string,
    label: string,
    action?: string,
    run?: PlayActionChip['run'],
    category?: string,
  ) => {
    const actionKey = (action ?? run ?? key).toLowerCase();
    // Authored ScenePackage chips: same travel destination can have distinct labels (prep vs IOU press).
    // Duplicate catalog rows with the same action+label still collapse to one chip.
    // ScenePackage's `rest.long` and the legacy quick action `rest` both execute
    // the same long-rest intent. Treat them as one chip so the player does not
    // see two identical recovery choices in the overflow menu.
    const dedupe = key.startsWith('rest')
      ? actionKey
      : key.includes('.') ? `${actionKey}\0${label.toLowerCase()}` : actionKey;
    if (seen.has(dedupe)) return;
    seen.add(dedupe);
    out.push({ key, label, action, run, ...(category ? { category } : {}) });
  };

  if (character.in_combat) {
    for (const item of suggestedActions(character, events, locations, t)) {
      push(item.action, item.label, item.action);
    }
    for (const quick of buildQuickActions(character, events, locations, t, hasSpells, hasPotion)) {
      if (quick.action) push(quick.id, quick.label, quick.action);
    }
    return out.slice(0, 4);
  }

  const scenePkg = scenePackageForCharacter(character);

  const maxSceneSuggestions = 8;
  if (scenePkg) {
    let nonGreenHandAdded = 0;
    for (const suggestion of playChipRowsFromScenePackage(scenePkg)) {
      const greenHandChip = isGreenHandPlayChip({ key: suggestion.interaction_id });
      const authoredContinuationChip = survivesSceneSuggestionCap(character, {
        key: suggestion.interaction_id,
        action: suggestion.action,
        label: suggestion.label_key,
        category: suggestion.category,
      });
      const waterwayPinned =
        (brokenMoonCrateReportPending(character)
          && (suggestion.interaction_id === 'shrine.report_crate_seals'
            || suggestion.interaction_id === 'wharf.report_caldus'))
        || (waterwaySiltHeartReportPending(character)
          && suggestion.interaction_id === 'shrine.report_silt_heart_stilled')
        || (waterwayPilgrimWatchPending(character)
          && suggestion.interaction_id === 'corridor.pilgrim_watch_patrol')
        || (waterwayGossipSealPending(character)
          && suggestion.interaction_id === 'shrine.seal_waterway_gossip')
        || (waterwaySiltBreachScoutPending(character)
          && (suggestion.interaction_id === 'waterway.travel_ferry_breach_route'
            || suggestion.interaction_id === 'river.scout_silt_breach'));
      if (!greenHandChip) {
        if (!authoredContinuationChip && !waterwayPinned && nonGreenHandAdded >= maxSceneSuggestions) continue;
        if (!authoredContinuationChip && !waterwayPinned) nonGreenHandAdded += 1;
      }
      // takeAction no-ops at hp<=0 — never show catalog rest chips that cannot POST.
      const iid = suggestion.interaction_id.toLowerCase();
      if ((iid === 'rest.short' || iid === 'rest.long' || iid.startsWith('rest.')) && character.hp <= 0) {
        if (!greenHandChip) nonGreenHandAdded -= 1;
        continue;
      }
      const translatedLabel = t(suggestion.label_key);
      const label = translatedLabel === suggestion.label_key
        ? presentEngineEventLine(suggestion.label_key, locale)
        : translatedLabel;
      push(suggestion.interaction_id, label, suggestion.action, undefined, suggestion.category);
    }
    const questTravel = resolveQuestTravelAction(character, locations, t);
    if (questTravel) {
      // ScenePackage travel exits often share the same action string — promote that chip
      // to the quest-travel key so scoring keeps the active objective in the capped row.
      // Labeled continuity/aftermath travel (altar charity, coin wash, runner cache, IOU)
      // must keep its interaction_id + player-facing label; only generic "Travel to …"
      // exits are rewritten to quest-travel.
      const travelAction = questTravel.action.toLowerCase();
      const existingTravel = out.findIndex(chip => (chip.action ?? '').toLowerCase() === travelAction);
      if (existingTravel >= 0) {
        const existing = out[existingTravel];
        // Generic graph exits stay "Travel to …" in English and "Cesta …" in Czech.
        // Promote either so the active hop keeps quest-travel scoring and survives the cap.
        if (
          isGenericTravelChipLabel(existing.label)
          || existing.key.toLowerCase().startsWith('travel.')
        ) {
          out[existingTravel] = {
            ...existing,
            key: `quest-travel-${questTravel.action}`,
            label: questTravel.label,
          };
        }
      } else {
        push(`quest-travel-${questTravel.action}`, questTravel.label, questTravel.action);
      }
    }
    const npcTalk = resolveNpcTalkAction(character, t);
    if (npcTalk) {
      const talkAction = npcTalk.action.toLowerCase();
      const existingTalk = out.findIndex(chip => (chip.action ?? '').toLowerCase() === talkAction);
      if (existingTalk >= 0) {
        out[existingTalk] = {
          ...out[existingTalk],
          label: npcTalk.label,
        };
      } else {
        push(npcTalk.action, npcTalk.label, npcTalk.action);
      }
    }
    const bgFeature = resolveBackgroundFeatureChip(character, t);
    if (bgFeature) push(bgFeature.action, bgFeature.label, bgFeature.action);
    const questBoss = resolveQuestBossAction(character, t);
    if (questBoss) push('pit.attack_warden', questBoss.label, questBoss.action);
    for (const shop of resolveMarketShopChips(character, t, locale)) {
      push(shop.action, shop.label, shop.action);
    }
  } else {
    const npcTalk = resolveNpcTalkAction(character, t);
    if (npcTalk) push(npcTalk.action, npcTalk.label, npcTalk.action);

    const questBoss = resolveQuestBossAction(character, t);
    if (questBoss) push('pit.attack_warden', questBoss.label, questBoss.action);

    const questTravel = resolveQuestTravelAction(character, locations, t);
    if (questTravel && questTravel.action !== npcTalk?.action) {
      push(`quest-travel-${questTravel.action}`, questTravel.label, questTravel.action);
    }

    const bgFeature = resolveBackgroundFeatureChip(character, t);
    if (bgFeature) push(bgFeature.action, bgFeature.label, bgFeature.action);

    for (const bandit of resolveBanditCampChips(character, t)) {
      push(bandit.action, bandit.label, bandit.action);
    }

    for (const crypt of resolveCryptRelicChips(character, t)) {
      push(crypt.action, crypt.label, crypt.action);
    }

    for (const shop of resolveMarketShopChips(character, t, locale)) {
      push(shop.action, shop.label, shop.action);
    }

    const latest = events[events.length - 1]?.result.toLowerCase() ?? '';
    if (latest.includes('tracks')) {
      push('tracks', t('Study the fresh tracks'), 'inspect the fresh tracks');
    } else if (latest.includes('panel') || latest.includes('scratches')) {
      push('panel', t('Inspect the stone panel'), 'inspect the stone panel');
    }

    const quick = buildQuickActions(character, events, locations, t, hasSpells, hasPotion);
    const explore = quick.find(item => item.id === 'explore');
    if (explore?.action) push('explore', explore.label, explore.action);
    const talk = quick.find(item => item.id === 'talk');
    if (talk?.action && talk.action !== npcTalk?.action) {
      push('talk', talk.label, talk.action);
    } else if (talk && !npcTalk) {
      push('talk', talk.label, undefined, 'focus');
    }
  }

  if (shortRestChipAllowed(character)) {
    push('short_rest', t('Short rest'), 'take a short rest');
  }
  if (
    character.hp < character.max_hp
    && !character.in_combat
    && longRestChipAllowed(character.location)
  ) {
    push('rest', t('Long rest'), 'rest');
  }
  push('travel', t('Travel'), undefined, 'map');
  if (
    character.character_class === 'wizard'
    && character.arcane_recovery_available
    && character.arcane_recovery_ready
    && !character.in_combat
  ) {
    push('arcane_recovery', t('Arcane Recovery'), 'arcane recovery');
  }
  // Adventure UX: keep composer primary — small row, but never drop the active quest step.
  // ScenePackage recovery ids are rest.short / rest.long (catalog); legacy uses short_rest / rest.
  // Those must stay outside the contextual cap so post-defeat heal remains player-visible.
  // Moral aftermath (IOU hush, fence cache, help/refuse) also stays: quest-travel plus the
  // three Nib ledger verbs already fill the cap of 4 after the shrine objective is known.
  const isRecoveryChip = (chip: PlayActionChip) => {
    const key = chip.key.toLowerCase();
    if (key === 'short_rest' || key === 'rest' || key === 'rest.short' || key === 'rest.long') return true;
    return key.startsWith('rest.');
  };
  const isMapTravelChip = (chip: PlayActionChip) => chip.key === 'travel' || chip.run === 'map';
  const isMarketTradeChip = (chip: PlayActionChip) => {
    if (character.location !== 'The Goblin Market' || character.in_combat) return false;
    const action = (chip.action ?? '').toLowerCase();
    if (!action) return false;
    if (action.startsWith('buy ') || action.startsWith('sell ')) return true;
    return (character.nib_shop_offers ?? []).some(offer => offer.action.toLowerCase() === action);
  };
  /** Authored object inspect beats — stay tappable while legal, not crowded out by Nib social caps. */
  const isPinnedSceneInspectChip = (chip: PlayActionChip) =>
    chip.key === 'market.inspect_stall' || chip.key === 'corridor.inspect_tracks';
  const isNibBellSocialChip = (chip: PlayActionChip) => {
    const flags = character.quest_flags ?? {};
    if (!flags.bell_quest_accepted || flags.bell_acquired || flags.bell_found) return false;
    switch (chip.key.toLowerCase()) {
      case 'market.ask_nib_bell':
      case 'market.bluff_nib_bell':
      case 'market.intimidate_nib_bell':
        return true;
      default:
        return false;
    }
  };
  /** Vault route + level-gate hops must stay tappable when ScenePackage still offers them. */
  const isVaultChapterPinnedChip = (chip: PlayActionChip) => {
    const flags = character.quest_flags ?? {};
    if (flags.chapter_one_complete || character.in_combat) return false;
    const key = chip.key.toLowerCase();
    if (flags.vault_unlocked && character.location === SHRINE_OF_THE_FORGOTTEN) {
      if (key === 'shrine.descend_to_vault' || key === 'travel.to_goblin_market') return true;
    }
    if (
      flags.vault_unlocked
      && character.level < BELL_WARDEN_MIN_LEVEL
    ) {
      if (character.location === GOBLIN_MARKET && key === 'travel.to_bandit_camp') return true;
      if (character.location === SHRINE_OF_THE_FORGOTTEN && key === 'travel.to_forgotten_crypt') {
        return true;
      }
    }
    return false;
  };
  const recovery = out.filter(isRecoveryChip);
  const mapTravel = out.filter(isMapTravelChip);
  const marketTrade = out.filter(isMarketTradeChip);
  // Pinned explore d6 row — never drop generic survey when ScenePackage still offers it.
  const explorePinned = out.filter(chip => isExploreDiceChip(chip));
  const inspectPinned = out.filter(isPinnedSceneInspectChip);
  const nibBellPinned = out.filter(isNibBellSocialChip);
  const vaultChapterPinned = out.filter(isVaultChapterPinnedChip);
  const contextual = out.filter(
    chip =>
      !isRecoveryChip(chip)
      && !isMapTravelChip(chip)
      && !isMarketTradeChip(chip)
      && !isExploreDiceChip(chip)
      && !isPinnedSceneInspectChip(chip)
      && !isNibBellSocialChip(chip)
      && !isVaultChapterPinnedChip(chip)
      && !isLevelGatePrepChip(chip, character),
  );
  const scored = contextual
    .map(chip => ({ chip, score: scorePlayChip(chip, character, scenePkg) }))
    .sort((left, right) => right.score - left.score || left.chip.key.localeCompare(right.chip.key));
  const contextualCap = scenePkg ? 4 : 3;
  const levelPrep = out
    .filter(chip => isLevelGatePrepChip(chip, character))
    .map(chip => ({ chip, score: scorePlayChip(chip, character, scenePkg) }));
  const keptForScene = scored.filter(
    entry =>
      isMoralAftermathPlayChip(entry.chip)
      || isGreenHandPlayChip(entry.chip)
      || survivesSceneSuggestionCap(character, entry.chip),
  );
  const capped = scored
    .filter(
      entry =>
        !isMoralAftermathPlayChip(entry.chip)
        && !isGreenHandPlayChip(entry.chip)
        && !survivesSceneSuggestionCap(character, entry.chip),
    )
    .slice(0, contextualCap);
  const selected = [...keptForScene, ...levelPrep, ...capped]
    .sort((left, right) => right.score - left.score || left.chip.key.localeCompare(right.chip.key))
    .map(entry => entry.chip);
  const row = [
    ...vaultChapterPinned.filter(chip => !selected.some(selectedChip => selectedChip.key === chip.key)),
    ...selected,
    ...nibBellPinned.filter(chip => !selected.some(selectedChip => selectedChip.key === chip.key)),
    ...inspectPinned.slice(0, 1),
    ...marketTrade,
    ...recovery,
    ...explorePinned.slice(0, 1),
    ...mapTravel,
  ];
  return row.map(chip => decorateGreenHandPayAfford(chip, character));
}

function isLevelGatePrepChip(chip: PlayActionChip, character: Character): boolean {
  const flags = character.quest_flags ?? {};
  if (
    flags.chapter_one_complete
    || !flags.vault_unlocked
    || character.level >= BELL_WARDEN_MIN_LEVEL
    || character.in_combat
  ) {
    return false;
  }
  return chip.key.toLowerCase().startsWith('prep.seek_');
}

export function isMoralAftermathPlayChip(chip: { key: string }): boolean {
  switch (chip.key.toLowerCase()) {
    case 'market.search_runner_cache':
    case 'market.press_runner_slip':
    case 'market.press_refuse_iou':
    case 'market.claim_pilgrim_favor':
    case 'market.wash_pilgrim_coins':
    case 'bandit.search_refuse_scrap':
    case 'bandit.press_iou_at_market':
    case 'bandit.press_slip_at_market':
    case 'bandit.help_wounded':
    case 'bandit.refuse_wounded':
    case 'shrine.report_silt_heart_stilled':
    case 'shrine.report_silt_breach_quelled':
    case 'corridor.pilgrim_watch_patrol':
    case 'shrine.seal_waterway_gossip':
    case 'waterway.travel_ferry_breach_route':
    case 'river.scout_silt_breach':
    case 'river.bargain_silt_breach':
    case 'river.pay_silt_breach':
    case 'market.sting_ferry_rumormonger':
      return true;
    default:
      return false;
  }
}

/** Consequences whose authored resolver remains actionable after Chapter One closes. */
export function isPersistentMoralAftermathPlayChip(chip: { key: string }): boolean {
  return chip.key.toLowerCase() === 'market.press_refuse_iou';
}

function isGreenHandPayChip(key: string): boolean {
  return (
    key === 'landing.pay_toll'
    || key === 'brass_yard.buy_hush'
    || key === 'wharf.buy_hush'
    || key === 'bandit.fallout_pay'
    || key === 'river.pay_scavengers'
  );
}

/** Proof, persuade, investigate, and shrine report beats — not gold hush paths. */
export function isGreenHandEvidenceChip(key: string): boolean {
  return (
    key === 'landing.survey'
    || key === 'landing.persuade_rell'
    || key === 'soft_ledger.read'
    || key === 'brass_yard.investigate'
    || key === 'brass_yard.persuade_vex'
    || key === 'brass_yard.disable_alarm'
    || key === 'wharf.investigate'
    || key === 'wharf.persuade_sera'
    || key === 'bandit.fallout_deal'
    || key === 'river.recover_seals'
    || key === 'river.bargain_scavengers'
    || key === 'shrine.report_brass_manifests'
    || key === 'shrine.report_crate_seals'
    || key === 'shrine.report_river_seals'
    || key === 'shrine.close_green_hand_war'
    || key === 'shrine.ask_echo_ward'
  );
}

export function isGreenHandPlayChip(chip: { key: string }): boolean {
  const key = chip.key.toLowerCase();
  return (
    key.startsWith('landing.')
    || key.startsWith('soft_ledger.')
    || key.startsWith('brass_yard.')
    || key.startsWith('wharf.')
    || key.startsWith('river.')
    || key.startsWith('bandit.fallout_')
    || key === 'shrine.accept_green_hand_toll'
    || key === 'shrine.report_brass_manifests'
    || key === 'shrine.report_crate_seals'
    || key === 'shrine.report_river_seals'
    || key === 'shrine.close_green_hand_war'
    || key === 'shrine.ask_echo_ward'
    || key === 'market.green_hand_courier'
    || key === 'market.travel_moonbroken_landing'
    || key === 'market.travel_soft_ledger_cut'
    || key === 'market.travel_broken_moon_wharf'
    || key === 'market.travel_bandit_camp_fallout'
    || key === 'market.travel_shrine_for_river'
    || key === 'shrine.travel_moonbroken_landing'
    || key === 'shrine.travel_broken_moon_wharf'
    || key === 'shrine.travel_underground_river'
    || key === 'shrine.travel_echo_ward_corridor'
    || key === 'landing.travel_broken_moon_wharf'
  );
}

/** Next proof beat at the current Green Hand objective — not a leftover return or hush chip. */
export function resolveGreenHandSceneObjectiveChip(
  character: Character,
  rankedChips: Array<{ key: string }>,
): { key: string } | undefined {
  const flags = character.quest_flags ?? {};
  const loc = (character.location ?? '').toLowerCase();
  const candidates: Array<{ key: string; active: boolean }> = [
    {
      key: 'soft_ledger.read',
      active: Boolean(flags.green_hand_courier_met && !flags.green_hand_north_yard_known),
    },
    {
      key: 'brass_yard.investigate',
      active: Boolean(
        loc.includes('north brass yard')
        && flags.green_hand_north_yard_known
        && !flags.green_hand_vex_exposed,
      ),
    },
    {
      key: 'shrine.report_brass_manifests',
      active: Boolean(flags.green_hand_vex_exposed && !flags.green_hand_adventure_complete),
    },
  ];
  for (const candidate of candidates) {
    if (!candidate.active) continue;
    const chip = rankedChips.find(row => row.key.toLowerCase() === candidate.key);
    if (chip) return chip;
  }
  return rankedChips.find(chip => isGreenHandPlayChip(chip));
}

/** Authored continuation beats must survive the scene-package suggestion cap. */
export function isAuthoredContinuationPlayChip(chip: { key: string }): boolean {
  const key = chip.key.toLowerCase();
  return (
    key === 'corridor.inspect_tracks'
    || key === 'corridor.follow_tracks_to_shrine'
    || key === 'corridor.inspect_brass_token'
    || key === 'corridor.follow_brass_token_to_market'
    || key === 'corridor.follow_scribe_chalk'
    || key === 'corridor.press_vault_chorus_tip'
    // This is the authored Echo Ward continuation leg. It is emitted from the
    // corridor catalog after the river seals close, so it must bypass the
    // generic scene-suggestion cap just like the Green Hand routes do.
    || key === 'corridor.travel_river_for_echo_ward'
    // Soft Ledger hush is an authored payoff: the active objective is to ask
    // Mara for the pilgrim-pier route, not to fall back to generic conversation.
    || key === 'corridor.ask_mara_pilgrim_pier'
    || key === 'bandit.bluff_captain'
    || key === 'market.press_brass_moon_token'
    || key === 'market.press_camp_bounty'
    || key === 'market.confront_ledger'
    || key === 'market.ledger_demand_gold'
    || key === 'market.ledger_potion_discount'
    || key === 'shrine.descend_to_vault'
    || isMoralAftermathPlayChip(chip)
    || isGreenHandPlayChip(chip)
  );
}

/** Echo Ward resolution verbs are the player's explicit post-trap choice. */
export function isEchoWardResolutionPlayChip(chip: { key: string }): boolean {
  const key = chip.key.toLowerCase();
  return (
    key === 'crypt.bind_echo_ward'
    || key === 'crypt.silence_echo_ward'
    || key === 'crypt.fight_echo_ward'
  );
}

/** ScenePackage NPC verbs stay executable even when the suggestion cap is tight. */
export function isNpcScenePlayChip(chip: {
  key: string;
  action?: string;
  category?: string;
}): boolean {
  const key = chip.key.toLowerCase();
  const action = (chip.action ?? '').toLowerCase();
  // Crypt bind/silence are skill challenges. Catalog currently marks them talk,
  // which otherwise steals the NPC primary-row slot from a real conversation.
  if (/^(bind|silence)\b/.test(action) || /\.(bind|silence)_/.test(key)) {
    return false;
  }
  if ((chip.category ?? '').toLowerCase() === 'talk') return true;
  if (
    /\.(talk|ask|speak|persuade|negotiate|bargain)(_|$)/.test(key)
    || key.includes('.talk_')
    || key.includes('.ask_')
    || key.includes('.persuade_')
  ) {
    return true;
  }
  return /^(talk|ask|speak|persuade|negotiate|bargain)\b/.test(action);
}

function survivesSceneSuggestionCap(
  character: Character,
  chip: { key: string; action?: string; label?: string; category?: string },
): boolean {
  if (
    isAuthoredContinuationPlayChip(chip)
    || isEchoWardResolutionPlayChip(chip)
    || isNpcScenePlayChip(chip)
  ) return true;
  return scoreClassCapabilityChip(character, {
    key: chip.key,
    label: chip.label ?? chip.key,
    action: chip.action,
  }) > 0;
}

/** Generic graph exits use "Travel to …" / Czech "Cesta …"; labeled aftermath routes use consequence copy. */
function isGenericTravelChipLabel(label: string): boolean {
  const trimmed = label.trim();
  return /^travel to\b/i.test(trimmed) || /^cesta\b/i.test(trimmed);
}

/** Higher = more important for the capped Adventure suggestion row. */
export function scorePlayChip(
  chip: PlayActionChip,
  character: Character,
  scenePkg: ReturnType<typeof scenePackageForCharacter>,
): number {
  const key = chip.key.toLowerCase();
  const action = (chip.action ?? '').toLowerCase();
  const flags = character.quest_flags ?? {};

  if (brokenMoonCrateReportPending(character)) {
    if (key === 'shrine.report_crate_seals') return 979;
    if (key === 'wharf.report_caldus') return 978;
    if (
      key.startsWith('travel.to_')
      || (key.startsWith('quest-travel-') && /shrine of the forgotten/i.test(action))
    ) {
      if (character.location !== SHRINE_OF_THE_FORGOTTEN) return 976;
    }
  }

  if (waterwaySiltHeartReportPending(character)) {
    if (key === 'shrine.report_silt_heart_stilled') return 979;
    if (
      key.startsWith('travel.to_')
      || (key.startsWith('quest-travel-') && /shrine of the forgotten/i.test(action))
    ) {
      if (character.location !== SHRINE_OF_THE_FORGOTTEN) return 976;
    }
  }

  if (echoCharmPresentationPending(character)) {
    if (key === 'shrine.present_echo_warning_charm') return 977;
    if (
      key.startsWith('travel.to_')
      || key.startsWith('quest-travel-')
      || /travel to the shrine of the forgotten/i.test(action)
    ) {
      return 975;
    }
    if (key === 'corridor.ask_mara_deeper_pulse') {
      return 5;
    }
  }

  if (echoPilgrimPierPending(character)) {
    if (key === 'corridor.ask_mara_pilgrim_pier') return 977;
    if (character.location !== SUNKEN_CORRIDOR) {
      if (
        key === 'travel.to_sunken_corridor'
        || (key.startsWith('quest-travel-') && /sunken corridor/i.test(action))
      ) {
        return 976;
      }
    }
  }

  if (waterwayBrassInventSchemePending(character)) {
    if (key === 'market.invent_brass_scheme' || key === 'shrine.invent_brass_scheme') {
      return 977;
    }
  }

  if (waterwayGossipSealPending(character)) {
    if (key === 'shrine.seal_waterway_gossip') return 978;
    if (
      key.startsWith('travel.to_')
      || (key.startsWith('quest-travel-') && /shrine of the forgotten/i.test(action))
    ) {
      if (character.location !== SHRINE_OF_THE_FORGOTTEN) return 976;
    }
  }

  if (waterwaySiltBreachScoutPending(character)) {
    if (key === 'river.scout_silt_breach') return 978;
    if (key === 'waterway.travel_ferry_breach_route') return 977;
    if (
      key === 'travel.to_underground_river'
      || key === 'corridor.travel_underground_river'
      || (key.startsWith('quest-travel-') && /underground river/i.test(action))
    ) {
      if (character.location !== 'The Underground River') return 976;
    }
  }

  if (waterwayPilgrimWatchPending(character)) {
    if (key === 'corridor.pilgrim_watch_patrol') return 978;
    if (
      key === 'travel.to_sunken_corridor'
      || (key.startsWith('quest-travel-') && /sunken corridor/i.test(action))
    ) {
      if (character.location !== SUNKEN_CORRIDOR) return 976;
    }
  }

  if (waterwayFenceLinePending(character)) {
    if (key === 'market.waterway_fence_line') return 977;
    if (character.location !== GOBLIN_MARKET) {
      if (
        key === 'travel.to_goblin_market'
        || (key.startsWith('quest-travel-') && /goblin market/i.test(action))
        || (key.startsWith('travel.to_') && /shrine of the forgotten/i.test(action))
      ) {
        return 976;
      }
    }
  }

  if (
    flags.bell_quest_accepted
    && !flags.bell_acquired
    && !flags.bell_found
    && character.location === SHRINE_OF_THE_FORGOTTEN
    && activeQuestDestination(character) === GOBLIN_MARKET
    && (
      key === 'travel.to_goblin_market'
      || (key.startsWith('quest-travel-') && /goblin market/i.test(action))
    )
  ) {
    return 1001;
  }

  if (
    flags.vault_unlocked
    && !flags.chapter_one_complete
    && character.location === SHRINE_OF_THE_FORGOTTEN
    && key === 'travel.to_goblin_market'
  ) {
    return 1000;
  }

  if (key === 'shrine.descend_to_vault' && flags.vault_unlocked && !flags.chapter_one_complete) {
    return 999;
  }

  if (echoDeeperPulseNamingPending(character)) {
    if (key === 'corridor.ask_mara_deeper_pulse') return 977;
  }

  if (
    (flags.bell_acquired || flags.bell_found)
    && character.location !== SHRINE_OF_THE_FORGOTTEN
    && /travel to the shrine of the forgotten/i.test(action)
  ) {
    return 1001;
  }

  // Only the active quest-travel chip is top priority — not every ScenePackage exit.
  if (key.startsWith('quest-travel-')) return 1000;
  // Labeled continuity travel that replaced a generic exit (same destination as quest travel).
  if (
    action.startsWith('travel to ')
    && !isGenericTravelChipLabel(chip.label)
    && key.includes('.')
    && !key.startsWith('travel.')
  ) {
    return 1000;
  }
  if (key.includes('quest') && key.includes('boss')) return 980;
  if (/attack the bell warden|face the bell warden/.test(action)) return 980;

  // The broken-moon clue is the current Chapter One objective at the corridor;
  // keep its authored inspect action ahead of background flavour and generic NPC
  // talk so a capped UI row never hides the actual next discovery.
  if (key === 'corridor.inspect_brass_token' && !flags.disc_clue_sunken_corridor) return 952;
  if (
    key === 'corridor.inspect_tracks'
    && flags.mara_warned
    && !flags.disc_track_sunken_corridor
  ) {
    return 951;
  }

  const bgSpec = backgroundFeatureFor(character);
  if (
    bgSpec
    && backgroundFeatureAvailable(character, bgSpec)
    && action === bgSpec.chipAction.toLowerCase()
  ) {
    return 923;
  }

  const classCapability = scoreClassCapabilityChip(character, chip);
  if (classCapability > 0) return classCapability;

  const raceCapability = scoreRaceCapabilityChip(character, chip);
  if (raceCapability > 0) return raceCapability;

  if (character.in_combat && key === 'spell') {
    const klass = String(character.character_class || '').toLowerCase();
    if (klass === 'wizard' || klass === 'cleric') return 919;
  }

  // Chapter ending: report to Caldus must beat Speak/Inspect/altar clutter.
  const ferryRumormongerPending = Boolean(
    flags.waterway_market_gossip_sealed
      && flags.waterway_silt_breach_complete
      && flags.waterway_ferry_quiet_standing_acknowledged
      && !flags.waterway_ferry_rumormonger_stung,
  );

  if (
    flags.chapter_one_complete
    && !flags.caldus_warden_victory_reported
    && !ferryRumormongerPending
    && !flags.green_hand_campaign_complete
    && !flags.echo_ward_complete
    && !flags.silt_heart_echo_settled
    && (
      key === 'shrine.report_warden_victory'
      || key === 'coda.return_report_caldus'
      || key === 'caldus-warden-report'
      || /talk to caldus about the bell warden|tell caldus.*(warden|fell)/i.test(action)
      || (/travel to the shrine of the forgotten/i.test(action) && /tell caldus|warden fell/i.test(chip.label || ''))
    )
  ) {
    return 970;
  }

  // Under-level prep: concrete XP paths beat Survey while the Pit stays gated.
  if (
    !flags.chapter_one_complete
    && flags.vault_unlocked
    && character.level < BELL_WARDEN_MIN_LEVEL
    && (
      key.startsWith('prep.seek_crypt_relic')
      || key.startsWith('prep.seek_bandit_camp')
      || /crypt relic|bandit camp/i.test(chip.label || '')
    )
  ) {
    return 965;
  }

  // Active quest verbs — must beat Survey/Inspect/travel-exit clutter after the cap.
  if (/return the (shrine )?bell|vratit zvon/.test(action)) return 960;
  if (/ask nib about the (shrine )?bell|zeptat se niba o zvon/.test(action) && !flags.bell_acquired) {
    return 950;
  }
  // Evidence confront chips are alternate bell paths — must stay in the capped row beside
  // Persuade/Bluff/Threaten even when a background feature (e.g. Criminal contact) scores 923.
  if (
    key === 'market.press_brass_moon_token'
    && flags.disc_clue_sunken_corridor
    && !flags.corridor_brass_moon_pressed_on_nib
    && !flags.bell_acquired
  ) {
    return 951;
  }
  if (
    key === 'market.press_camp_bounty'
    && flags.bandit_bounty_read
    && !flags.bandit_bounty_pressed_on_nib
    && !flags.bell_acquired
  ) {
    return 951;
  }
  if (/vault of echoes|ask.*vault|speak.*vault|komnat/.test(action) && flags.bell_quest_complete) return 940;
  if (/present.*ledger|confront.*ledger|bandit ledger|ledger_demand|ledger_potion|demand \d+ gp|potion discount/.test(action)) {
    return 930;
  }
  // Current Green Hand / Echo scene beats outrank leftover Chapter One moral chips.
  if (
    flags.green_hand_camp_fallout_known
    && !flags.green_hand_camp_fallout_complete
    && (key === 'bandit.fallout_deal' || key === 'bandit.fallout_pay' || key === 'bandit.fallout_fight')
  ) {
    if (key === 'bandit.fallout_deal') return 954;
    if (flags.green_hand_camp_fallout_deal_failed) {
      if (key === 'bandit.fallout_pay') return 946;
      return scenePayAffordable(character, 'bandit.fallout_pay') === false ? 949 : 947;
    }
    if (key === 'bandit.fallout_pay') return 951;
    return 948;
  }
  // Bandit / altar moral aftermath — playable consequences must beat Speak/Inspect clutter.
  // The row also keeps these chips outside the contextual cap (see playActionChips).
  if (isMoralAftermathPlayChip(chip)) {
    return 925;
  }
  if (
    flags.green_hand_campaign_complete
    && flags.echo_ward_quest_offered
    && !flags.echo_ward_quest_accepted
    && key === 'shrine.ask_echo_ward'
  ) {
    return 968;
  }
  if (flags.broken_moon_sera_persuade_failed && key === 'wharf.buy_hush') {
    return 946;
  }
  if (flags.broken_moon_sera_persuade_failed && key === 'wharf.fight_sera') {
    return scenePayAffordable(character, 'wharf.buy_hush') === false ? 949 : 947;
  }
  if (flags.broken_moon_sera_persuade_failed && key === 'wharf.investigate') {
    if (scenePayAffordable(character, 'wharf.buy_hush') === false) {
      return 948;
    }
  }
  if (flags.green_hand_vex_persuade_failed && key === 'brass_yard.buy_hush') {
    return 946;
  }
  if (flags.green_hand_vex_persuade_failed && key === 'brass_yard.fight_vex') {
    return scenePayAffordable(character, 'brass_yard.buy_hush') === false ? 949 : 947;
  }
  if (flags.green_hand_vex_persuade_failed && key === 'brass_yard.investigate') {
    if (scenePayAffordable(character, 'brass_yard.buy_hush') === false) {
      return 948;
    }
  }
  if (flags.green_hand_camp_fallout_deal_failed && key === 'bandit.fallout_pay') {
    return 946;
  }
  if (flags.green_hand_camp_fallout_deal_failed && key === 'bandit.fallout_fight') {
    return scenePayAffordable(character, 'bandit.fallout_pay') === false ? 949 : 947;
  }
  if (flags.river_brass_scavenge_deal_failed && key === 'river.pay_scavengers') {
    return 946;
  }
  if (flags.river_brass_scavenge_deal_failed && key === 'river.fight_scavengers') {
    return scenePayAffordable(character, 'river.pay_scavengers') === false ? 949 : 947;
  }
  if (flags.river_brass_scavenge_deal_failed && key === 'river.recover_seals') {
    if (scenePayAffordable(character, 'river.pay_scavengers') === false) {
      return 948;
    }
  }
  if (flags.waterway_silt_breach_deal_failed && key === 'river.pay_silt_breach') {
    return 946;
  }
  if (flags.waterway_silt_breach_deal_failed && key === 'river.fight_silt_breach') {
    return scenePayAffordable(character, 'river.pay_silt_breach') === false ? 949 : 947;
  }
  if (flags.waterway_silt_breach_deal_failed && key === 'river.hush_silt_breach') {
    return 945;
  }
  // Green Hand — surface proof/deal/report before pay hush (still uncapped via isGreenHandPlayChip).
  if (isGreenHandEvidenceChip(key)) {
    return 945;
  }
  if (key === 'landing.ask_toll_price' || key === 'wharf.ask_crate_hush_price') {
    return 944;
  }
  if (key === 'landing.pay_toll' && !flags.green_hand_toll_persuade_failed) {
    return 943;
  }
  if (flags.green_hand_toll_persuade_failed && key === 'landing.cut_toll_rope') {
    return scenePayAffordable(character, 'landing.pay_toll') === false ? 949 : 947;
  }
  if (flags.green_hand_toll_persuade_failed && key === 'landing.pay_toll') {
    return 946;
  }
  if (isGreenHandPayChip(key)) {
    return 922;
  }
  if (isGreenHandPlayChip(chip)) {
    return 935;
  }
  if (flags.echo_ward_bind_failed && key.startsWith('crypt.bind_echo')) {
    return 880;
  }
  if (
    flags.echo_ward_bind_failed
    && !flags.echo_ward_complete
    && (key === 'crypt.silence_echo_intimidation' || key === 'crypt.fight_echo_ward')
  ) {
    return 948;
  }
  if (
    (/talk to caldus about the (shrine )?bell|ask caldus about the (shrine )?bell/.test(action)
      || key.includes('caldus_bell'))
    && !flags.bell_quest_accepted
  ) {
    return 920;
  }

  // Generic "talk to Caldus" must not outrank the shrine quest accept chip.
  if (
    (key.includes('speak_caldus') || action === 'talk to caldus')
    && !flags.bell_quest_accepted
  ) {
    return 25;
  }

  const suggestion = scenePkg?.ui_suggestions.find(item => item.interaction_id === chip.key);
  if (suggestion) {
    // Demote only generic survey/explore — not authored ScenePackage inspect IDs
    // (e.g. market.search_runner_cache / bandit.search_refuse_scrap) whose action
    // text happens to start with "search ".
    const isGenericSurvey =
      key === 'explore.survey'
      || key.startsWith('explore.')
      || (action.startsWith('search ') && !key.includes('.'));
    if (isGenericSurvey) {
      // Exhausted / generic survey stays available but never crowds out quest travel.
      return Math.min(suggestion.priority, 20);
    }
    // Graph travel exits stay below quest verbs even when ScenePackage lists them.
    if (action.startsWith('travel to ') || key.includes('.travel') || key.startsWith('travel.')) {
      return Math.min(suggestion.priority, 45) + 50;
    }
    return suggestion.priority + 100;
  }

  if (key === 'explore' || action.startsWith('search ')) return 15;
  if (key === 'tracks' || key === 'panel') return 55;
  if (key === 'talk' || action.startsWith('talk ')) return 60;
  return 40;
}

/** First chip that best matches the current scene (for visual emphasis, not a different rules path). */
export function primaryPlayChipKey(
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
  hasSpells: boolean,
  hasPotion: boolean,
): string | null {
  const chips = playActionChips(character, events, locations, t, hasSpells, hasPotion);
  if (!chips.length) return null;
  if (character.in_combat) return chips.find(c => c.action?.startsWith('attack '))?.key ?? chips[0].key;
  const scenePkg = scenePackageForCharacter(character);
  if (scenePkg) {
    const ordered = playChipRowsFromScenePackage(scenePkg);
    const lead = ordered.find(s => s.interaction_id !== 'explore.survey') ?? ordered[0];
    if (lead) {
      const match = chips.find(c => c.key === lead.interaction_id);
      if (match) return match.key;
    }
  }
  const { active } = visibleQuestTimelineForCharacter(character);
  const questTravel = resolveQuestTravelAction(character, locations, t);
  if (active && questTravel) {
    return chips.find(c => c.action === questTravel.action)?.key ?? chips[0].key;
  }
  const npcTalk = resolveNpcTalkAction(character, t);
  if (npcTalk) return chips.find(c => c.action === npcTalk.action)?.key ?? chips[0].key;
  const questBoss = resolveQuestBossAction(character, t);
  if (questBoss) return chips.find(c => c.action === questBoss.action)?.key ?? chips[0].key;
  if (character.hp < character.max_hp) {
    const shortRest = chips.find(c => c.key === 'short_rest' || c.action === 'take a short rest');
    if (shortRest) return shortRest.key;
    const rest = chips.find(c => c.action === 'rest');
    if (rest) return rest.key;
  }
  const latest = events[events.length - 1]?.result.toLowerCase() ?? '';
  if (latest.includes('tracks')) return chips.find(c => c.key === 'tracks')?.key ?? chips[0].key;
  if (latest.includes('panel') || latest.includes('scratches')) {
    return chips.find(c => c.key === 'panel')?.key ?? chips[0].key;
  }
  // Generic survey/explore is fallback only — never the hero verb for first glance.
  const focused = chips.find(c => c.key !== 'explore' && c.key !== 'explore.survey' && !c.key.startsWith('explore.'));
  if (focused) return focused.key;
  return chips.find(c => c.key === 'explore' || c.key === 'explore.survey')?.key ?? chips[0].key;
}

/** Frontend mirror of engine ``echo_detect_magic_eligible`` for coaching (not cast execution). */
export function echoDetectMagicCoachingEligible(character: Character): boolean {
  if (!detectMagicSceneModeled(character)) return false;
  const slots = character.spell_slots ?? {};
  return Number(slots['1'] ?? slots[1 as unknown as string] ?? 0) > 0;
}

/** True when the live scene package lists an interaction (DM catalog or UI suggestions). */
export function scenePackageExposesInteraction(
  pkg: Character['scene_package'],
  interactionId: string,
): boolean {
  if (!pkg) return true;
  if (pkg.interactions?.some(item => item.interaction_id === interactionId)) return true;
  if (pkg.ui_suggestions?.some(item => item.interaction_id === interactionId)) return true;
  return false;
}

function carriesThievesTools(character: Character): boolean {
  return (character.inventory ?? []).some(item => String(item).toLowerCase().includes('thieves'));
}

function knowsGuidance(character: Character): boolean {
  return accessibleSpellNames(character).has('Guidance');
}

function heroRaceKey(character: Character): string {
  return String(character.race_features?.race ?? character.race ?? '').toLowerCase();
}

function heroBackgroundKey(character: Character): string {
  return String(character.background ?? '').toLowerCase().replace(/\s+/g, '_');
}

function skillProficient(character: Character, skill: string): boolean {
  return (character.skill_proficiencies ?? []).includes(skill);
}

/** Boost authored class/tool interactions in the composer cap — suggestion only, never auto-execution. */
export function scoreClassCapabilityChip(character: Character, chip: PlayActionChip): number {
  const klass = String(character.character_class || '').toLowerCase();
  const key = chip.key.toLowerCase();
  const flags = character.quest_flags ?? {};
  const skills = new Set(character.skill_proficiencies ?? []);
  const byClass: Record<string, string[]> = {
    fighter: ['cellar.panel_force', 'bandit.attack_captain'],
    rogue: ['cellar.panel_thieves_tools', 'crypt.pick_echo_glyph_tools'],
    cleric: ['cellar.panel_guidance'],
    wizard: ['cellar.panel_mage_hand', 'crypt.detect_magic_echo_ward', 'crypt.mage_hand_echo_glyph'],
  };
  if (byClass[klass]?.includes(key)) return 922;
  if (
    klass === 'fighter'
    && key === 'crypt.fight_echo_ward'
    && flags.echo_ward_trap_disarmed
    && !flags.echo_ward_complete
  ) {
    return 922;
  }
  if (key === 'crypt.study_echo_ward' && (skills.has('Arcana') || skills.has('Investigation'))) return 921;
  if (key === 'bandit.sneak_sentries' && !flags.bandit_stealth_challenge_done && skills.has('Stealth')) {
    if (flags.soldier_bandit_layout) return 922;
    return 921;
  }
  if (key === 'bandit.bluff_captain' && !flags.bandit_social_challenge_done) {
    const preferred = preferredBanditSocialAction(character).toLowerCase();
    if (preferred && (chip.action ?? '').toLowerCase() === preferred) return 921;
  }
  const chipActionFold = (chip.action ?? chip.key).toLowerCase();
  if (key === 'landing.survey' && chipActionFold === preferredLandingSurveyAction(character).toLowerCase()) {
    return 922;
  }
  if (
    key === 'landing.persuade_rell'
    && chipActionFold === preferredLandingPersuadeRellAction(character).toLowerCase()
  ) {
    return 921;
  }
  if (
    key === 'soft_ledger.read'
    && chipActionFold === preferredSoftLedgerReadAction(character).toLowerCase()
  ) {
    return 922;
  }
  if (
    key === 'brass_yard.investigate'
    && chipActionFold === preferredBrassYardInvestigateAction(character).toLowerCase()
  ) {
    return 921;
  }
  const flagsBellPayoff = criminalContactBellPayoffActive(flags);
  if (flagsBellPayoff && nextNibBellApproachChipKey(character) === key) return 922;

  if (flags.folk_hero_mara_bond && waterwayStalkerChallengeOpen(flags)) {
    if (key === 'corridor.face_stalker_light' && accessibleSpellNames(character).has('Light')) {
      return 922;
    }
    if (key === 'corridor.face_stalker' || key === 'corridor.listen_water') return 922;
  }

  if (flags.hermit_river_revelation && riverCrossingOpen(flags)) {
    if (key === 'river.secure_chain' && skills.has('Athletics')) return 922;
    if (key === 'river.balance_chain' && skills.has('Acrobatics')) return 922;
  }

  if (key === 'corridor.face_stalker_light' && accessibleSpellNames(character).has('Light')) {
    return 922;
  }
  if (
    (key === 'corridor.face_stalker' || key === 'corridor.listen_water')
    && skills.has('Stealth')
  ) {
    return 921;
  }
  if (key === 'corridor.pilgrim_watch_patrol' && skills.has('Survival')) return 921;
  if (key === 'market.bluff_nib_bell' && skills.has('Deception')) return 921;
  if (key === 'market.intimidate_nib_bell' && skills.has('Intimidation')) return 921;
  if (key === 'market.ask_nib_bell' && skills.has('Persuasion')) return 921;
  if (key === 'market.search_waterway_fence_chalk') {
    if (carriesThievesTools(character)) return 922;
    if (klass === 'fighter') return 922;
    if (knowsGuidance(character)) return 922;
    if (skills.has('Investigation')) return 921;
  }
  const chipAction = (chip.action ?? chip.key).toLowerCase();
  if (
    heroBackgroundKey(character) === 'acolyte'
    && chipAction === 'seek shelter of the faithful'
    && (klass === 'cleric' || klass === 'wizard')
  ) {
    return 922;
  }
  if (
    heroBackgroundKey(character) === 'sage'
    && chipAction === 'use researcher training'
    && (klass === 'wizard' || klass === 'cleric')
  ) {
    return 922;
  }
  return 0;
}

/** Boost authored interactions that align with engine-modeled racial traits (suggestion only). */
export function scoreRaceCapabilityChip(character: Character, chip: PlayActionChip): number {
  const race = heroRaceKey(character);
  const key = chip.key.toLowerCase();
  if (race === 'elf' && skillProficient(character, 'Perception')) {
    if (
      key === 'corridor.listen_water'
      || key === 'corridor.inspect_tracks'
      || key === 'cellar.inspect_panel'
    ) {
      return 921;
    }
  }
  if (race === 'dwarf' && skillProficient(character, 'History') && key === 'crypt.bind_echo_history') {
    return 922;
  }
  return 0;
}

/** Ongoing exploration — class tools the ScenePackage already exposes (not first-turn only). */
export function explorationClassCapabilityHint(
  character: Character,
  t: (value: string) => string,
): string | null {
  if (character.in_combat || character.hp <= 0) return null;
  const flags = character.quest_flags ?? {};
  const pkg = character.scene_package;
  const available = (id: string) => scenePackageExposesInteraction(pkg, id);
  const loc = character.location;

  if (loc === 'The Whispering Cellar' && !flags.cellar_panel_opened) {
    const classHint = classOpeningAbilityHint(character, t);
    if (classHint) return classHint;
    if (
      heroRaceKey(character) === 'elf'
      && skillProficient(character, 'Perception')
      && available('cellar.inspect_panel')
    ) {
      return t(
        'Elf Keen Senses train Perception — inspect or listen at the panel before forcing it.',
      );
    }
    return null;
  }
  if (
    loc === 'The Forgotten Crypt'
    && flags.echo_ward_quest_accepted
    && !flags.echo_ward_complete
  ) {
    const klass = String(character.character_class || '').toLowerCase();
    if (klass === 'wizard') {
      if (available('crypt.detect_magic_echo_ward') || echoDetectMagicCoachingEligible(character)) {
        return t('A Wizard can cast Detect Magic on the Echo Ward — or study it with Arcana first.');
      }
      if (
        (available('crypt.mage_hand_echo_glyph') || available('crypt.disarm_echo_glyph'))
        && accessibleSpellNames(character).has('Mage Hand')
      ) {
        return t(
          'Mage Hand can reach the glyph trap from safety — study the ward first if you want a read on the magic.',
        );
      }
    }
    if (klass === 'rogue' && available('crypt.pick_echo_glyph_tools')) {
      return t('A Rogue with thieves\' tools can pick the glyph trap more safely than raw hands.');
    }
    if (klass === 'cleric' && available('crypt.bind_echo_ward')) {
      return t('A Cleric can bind the Echo Ward once the trap is handled — Guidance helps earlier checks.');
    }
    if (klass === 'fighter' && available('crypt.fight_echo_ward')) {
      return t('A Fighter can silence the ward by steel if study and spells are not your path.');
    }
    if (
      heroRaceKey(character) === 'dwarf'
      && skillProficient(character, 'History')
      && available('crypt.bind_echo_history')
    ) {
      return t(
        'Dwarven Stonecunning doubles History on stonework — bind the Echo Ward with History when you are ready.',
      );
    }
    if (available('crypt.study_echo_ward')) {
      return t('Study the Echo Ward before you touch it — Investigation or Arcana applies.');
    }
  }
  if (
    loc === 'The Moonbroken Landing'
    && flags.green_hand_quest_accepted
    && !flags.green_hand_quest_complete
    && !character.in_combat
  ) {
    const skills = new Set(character.skill_proficiencies ?? []);
    if (available('landing.ask_toll_price') && !flags.green_hand_toll_persuade_failed) {
      return t(
        'Ask Rell the toll price before you commit — persuasion, gold, or steel can each clear the pier.',
      );
    }
    if (available('landing.persuade_rell') && skills.has('Persuasion')) {
      return t(
        'Trained Persuasion can talk Rell down — camp mercy and Echo rites may ease his DC.',
      );
    }
    if (available('landing.persuade_rell') && skills.has('Deception')) {
      return t('Deception can bluff past Rell once — intimidation and coin stay on the table.');
    }
    if (available('landing.persuade_rell') && skills.has('Intimidation')) {
      return t('Intimidation can cow Rell once — persuasion or paying the toll still work.');
    }
  }
  if (loc === 'The Bandit Camp' && !flags.bandit_shrine_evidence) {
    if (
      !flags.mc_wounded_bandit_seen
      && !flags.bandit_bounty_read
      && available('bandit.help_wounded')
      && available('bandit.refuse_wounded')
    ) {
      return t(
        'A wounded bandit begs for a healing potion: help him for a Green Hand lead, or walk past and leave the camp alert with an IOU trail.',
      );
    }
    const skills = new Set(character.skill_proficiencies ?? []);
    if (!flags.bandit_social_challenge_done && available('bandit.bluff_captain')) {
      const social = preferredBanditSocialAction(character).split(' ')[0];
      if (social === 'intimidate') {
        return t('Your trained Intimidation can talk past the captain — or sneak and fight remain options.');
      }
      if (social === 'bluff') {
        return t('Your trained Deception can bluff the captain — sneak and steel stay on the table.');
      }
      if (social === 'persuade') {
        return t('Your trained Persuasion can reason with the captain — other approaches still exist.');
      }
    }
    if (
      !flags.bandit_stealth_challenge_done
      && available('bandit.sneak_sentries')
      && skills.has('Stealth')
    ) {
      if (flags.soldier_bandit_layout) {
        return t(
          'Your soldier bearing maps the tent lanes — Stealth is softer here than a cold approach to the sentries.',
        );
      }
      return t(
        'Trained Stealth can slip past the sentries — talking to or fighting the captain remain options.',
      );
    }
  }
  if (loc === 'The Sunken Corridor') {
    const folkSpec = backgroundFeatureFor(character);
    if (
      heroBackgroundKey(character) === 'folk_hero'
      && folkSpec
      && backgroundFeatureAvailable(character, folkSpec)
      && !flags.chapter_one_complete
    ) {
      return t(
        'Rustic hospitality earns Mara\'s warning — call on it before the waterway stalker closes in.',
      );
    }
    const stalkerActive = waterwayStalkerChallengeOpen(flags);
    if (stalkerActive) {
      const skills = new Set(character.skill_proficiencies ?? []);
      if (flags.folk_hero_mara_bond) {
        return t(
          'Mara\'s bond softens the waterway stalker — listen, Light, or a careful approach land easier.',
        );
      }
      if (
        available('corridor.face_stalker_light')
        && accessibleSpellNames(character).has('Light')
      ) {
        return t(
          'Light can reveal the waterway stalker with a steadier read — a raw listen or careful approach remain options.',
        );
      }
      if (available('corridor.face_stalker') && skills.has('Stealth')) {
        return t(
          'Trained Stealth can help you approach the waterway stalker carefully — Light or a straight listen remain options.',
        );
      }
      if (available('corridor.listen_water') && skillProficient(character, 'Perception')) {
        return t(
          'Elven Perception catches subtler water sounds — listen before you rush the stalker.',
        );
      }
    }
    if (
      flags.mara_warned
      && !flags.disc_track_sunken_corridor
      && available('corridor.inspect_tracks')
      && heroRaceKey(character) === 'elf'
      && skillProficient(character, 'Perception')
    ) {
      return t(
        'Keen Senses steady track reads in the corridor dust — inspect the tracks before you travel on.',
      );
    }
  }
  if (loc === 'The Underground River' && riverCrossingOpen(flags)) {
    const hermitSpec = backgroundFeatureFor(character);
    if (
      heroBackgroundKey(character) === 'hermit'
      && hermitSpec
      && backgroundFeatureAvailable(character, hermitSpec)
    ) {
      return t(
        'Your hermit discovery lights the ferry chain — share it before Athletics or Acrobatics crossings spend.',
      );
    }
    const skills = new Set(character.skill_proficiencies ?? []);
    if (
      flags.hermit_river_revelation
      && (
        (available('river.secure_chain') && skills.has('Athletics'))
        || (available('river.balance_chain') && skills.has('Acrobatics'))
      )
    ) {
      return t(
        'Hermit insight steadies the broken chain grip — Athletics and Acrobatics crossings run softer here.',
      );
    }
  }
  if (loc === SHRINE_OF_THE_FORGOTTEN) {
    const spec = backgroundFeatureFor(character);
    if (
      heroBackgroundKey(character) === 'acolyte'
      && spec
      && backgroundFeatureAvailable(character, spec)
    ) {
      return t(
        'Temple shelter reveals the thief\'s route — seek shelter of the faithful before you press the bell hunt.',
      );
    }
  }
  if (loc === 'The Vault of Echoes' && !flags.chapter_one_complete) {
    const spec = backgroundFeatureFor(character);
    if (
      heroBackgroundKey(character) === 'sage'
      && spec
      && backgroundFeatureAvailable(character, spec)
    ) {
      return t(
        'Researcher training deciphers vault inscriptions — divine casters pair it with Guidance; wizards often cast Detect Magic before the Pit.',
      );
    }
    const race = heroRaceKey(character);
    if (race === 'dwarf') {
      return t(
        'Dwarven Resilience steadies you against poison — vault hazards can still test your constitution saves.',
      );
    }
    if (
      race === 'halfling'
      && flags.vault_scribe_chorus_tip
      && !flags.vault_scribe_chorus_tip_spent
    ) {
      return t(
        'Halfling Brave favors frightened saves — brace when the Bell Chorus tests Wisdom in the Pit.',
      );
    }
  }
  if (loc === GOBLIN_MARKET) {
    const skills = new Set(character.skill_proficiencies ?? []);
    const klass = String(character.character_class || '').toLowerCase();
    if (available('market.search_waterway_fence_chalk')) {
      const chalkIx = pkg?.interactions?.find(
        ix => ix.interaction_id === 'market.search_waterway_fence_chalk',
      );
      const markNote = chalkIx?.outcomes_summary?.toLowerCase().includes('courier mark');
      if (carriesThievesTools(character)) {
        return t(
          markNote
            ? 'Thieves\' tools lift the loose board cleanly — show the courier mark if you carry one to ease the DC.'
            : 'Thieves\' tools lift the loose board cleanly — fighters pry and clerics often cast Guidance first.',
        );
      }
      if (klass === 'fighter') {
        return t(
          'A Fighter can pry the wet brass chalk free with Strength — thieves\' tools, Guidance, or Investigation remain options.',
        );
      }
      if (knowsGuidance(character)) {
        return t(
          'Guidance steadies the fence-board search — thieves\' tools or a careful Investigation still work.',
        );
      }
      return t(
        'Investigation finds the wet brass chalk — fighters pry, rogues use tools, divine casters often cast Guidance first.',
      );
    }
    const askBell = pkg?.interactions?.find(ix => ix.interaction_id === 'market.ask_nib_bell');
    const bellBeatOpen = Boolean(
      askBell
        || available('market.bluff_nib_bell')
        || available('market.intimidate_nib_bell'),
    );
    if (bellBeatOpen) {
      if (askBell?.outcomes_summary?.includes('No roll')) {
        return t(
          'Nib should honor your shrine proof for the bell — bluff and threats stay unspent if you prefer.',
        );
      }
      if (criminalContactBellPayoffActive(flags)) {
        if (available('market.ask_nib_bell')) {
          return t(
            'Your criminal contact confirmed Nib fenced the shrine bell — persuade him while bluff and threats stay unspent.',
          );
        }
        if (nextNibBellApproachChipKey(character)) {
          return t(
            'The contact\'s market rumor still corners Nib — use the next social chip before proof or spent paths close options.',
          );
        }
      }
      if (available('market.bluff_nib_bell') && skills.has('Deception')) {
        return t(
          'Your trained Deception can bluff Nib for the bell — Persuasion, threats, or later proof remain options.',
        );
      }
      if (available('market.intimidate_nib_bell') && skills.has('Intimidation')) {
        return t(
          'Your trained Intimidation can threaten Nib for the bell — persuasion, bluff, or proof stay on the table.',
        );
      }
      if (available('market.ask_nib_bell') && skills.has('Persuasion')) {
        return t(
          'Your trained Persuasion can reason with Nib for the bell — deception, threats, and proof paths still exist.',
        );
      }
    }
  }
  return null;
}

/** Class-shaped first glance — what this hero's tools mean before the shrine quest opens. */
export function classOpeningAbilityHint(
  character: Character,
  t: (value: string) => string,
): string | null {
  const klass = String(character.character_class || '').toLowerCase();
  const pkg = character.scene_package;
  const available = (id: string) => scenePackageExposesInteraction(pkg, id);
  if (klass === 'fighter' && available('cellar.panel_force')) {
    return t(
      'A Fighter can use Strength to force the panel, but it may make noise.',
    );
  }
  if (klass === 'rogue' && available('cellar.panel_thieves_tools')) {
    return t(
      'A Rogue can try thieves\' tools for a quiet opening.',
    );
  }
  if (klass === 'cleric' && available('cellar.panel_guidance')) {
    return t(
      'A Cleric can use Guidance to help with the mechanism.',
    );
  }
  if (klass === 'wizard' && available('cellar.panel_mage_hand')) {
    return t(
      'A Wizard can try Mage Hand on the mechanism from a distance.',
    );
  }
  return null;
}

/** First-glance coaching split so class tools and scene direction stay readable on narrow phones. */
export function firstSessionPlayCoaching(
  character: Character,
  t: (value: string) => string,
): { classHint: string | null; sceneHint: string } | null {
  if (character.in_combat || character.hp <= 0) return null;
  const quests = character.quest_flags ?? {};
  const echoCoach = greenHandEchoTransitionCoaching(quests, character.location);
  if (echoCoach) {
    return { classHint: null, sceneHint: t(echoCoach.hint) };
  }
  const classHint = classOpeningAbilityHint(character, t);
  if (character.location === 'The Sunken Corridor' && !quests.bell_quest_accepted) {
    return {
      classHint,
      sceneHint: t(
        'The corridor slopes toward Caldus at the Shrine of the Forgotten — use Travel or a scene chip when you are ready.',
      ),
    };
  }
  if (character.location === 'The Whispering Cellar' && !quests.bell_quest_accepted) {
    const panelOffered = (character.scene_package?.interactions ?? []).some(({ interaction_id }) => (
      interaction_id === 'cellar.inspect_panel' || interaction_id.startsWith('cellar.panel_')
    ));
    return {
      classHint,
      sceneHint: t(panelOffered
        ? 'A sealed stone panel waits in this cellar — choose a class approach or inspect it, then use a travel chip to reach Caldus at the shrine.'
        : 'Survey the cellar when you are ready — tracks, coin, or danger may answer. Travel chips open the way to Caldus at the shrine.'),
    };
  }
  if (character.location === 'The Whispering Cellar') {
    return {
      classHint,
      sceneHint: t('Tap a chip or type your action — Czech or English. The rules decide what happens.'),
    };
  }
  return { classHint: null, sceneHint: t('Use a chip below or describe your action in Czech or English.') };
}

/** One short line before the first resolved turn — world-stage hint, not a coaching placeholder. */
export function firstSessionPlayHint(
  character: Character,
  t: (value: string) => string,
): string | null {
  const coaching = firstSessionPlayCoaching(character, t);
  if (!coaching) return null;
  return coaching.classHint ? `${coaching.classHint} ${coaching.sceneHint}` : coaching.sceneHint;
}

/** Coaching notice when the Bell Warden quest is active but the hero is under the minimum level. */
export function bellWardenLevelGateNotice(
  character: Character,
  t: (value: string) => string,
): string | null {
  if (character.in_combat) return null;
  if (character.quest_flags?.chapter_one_complete) return null;
  const { active } = visibleQuestTimelineForCharacter(character);
  if (!active || active.id !== 'chapter_one_complete') return null;
  if (character.level >= BELL_WARDEN_MIN_LEVEL) return null;
  return formatBellWardenLevelGateNotice(character.level, t);
}

export function scenePrompt(character: Character, events: JournalEvent[], t: (value: string) => string) {
  if (character.hp <= 0) {
    return t('You have fallen. Revive at a safe hub to continue — this is a setback, not the end of the chapter.');
  }
  if (character.in_combat) return t('A hostile creature is in front of you. Fight or make a run for it.');
  if (character.hp < character.max_hp) {
    if (shortRestChipAllowed(character)) {
      return t('You are hurt — take a short rest here, or a long rest at a safe refuge.');
    }
    if (longRestChipAllowed(character.location)) {
      return t('You are hurt — take a long rest here to recover fully.');
    }
    return t('You are hurt — retreat to the Cellar, shrine, or market before pressing on.');
  }

  const latest = events[events.length - 1]?.result.toLowerCase() ?? '';
  if (latest.includes('tracks')) {
    return character.location === 'The Whispering Cellar'
      ? t('Fresh tracks cross the dust and lead farther into the cellar.')
      : t('Fresh tracks lead onward from this place.');
  }
  if (latest.includes('panel') || latest.includes('scratches')) {
    return character.location === 'The Whispering Cellar'
      ? t('Scratches mark a stone panel nearby. It may be worth a closer look.')
      : t('Something nearby bears marks worth a closer look.');
  }
  if (latest.includes('return the shrine bell')) return t('Caldus welcomes the shrine bell back into the quiet shrine.');
  if (latest.includes('gold pieces tucked beneath loose stones')) {
    return character.location === 'The Whispering Cellar'
      ? t('The loose stones conceal a few coins. There may be more to find.')
      : t('You find a few coins here. There may be more to uncover.');
  }
  if (latest.includes('defeated') || latest.includes('escape')) return t('For now, the passage is quiet. You have a moment to choose your next move.');
  const objective = questObjectiveSource(character);
  const objectiveHint = objective.objective_hint?.trim();
  if (objectiveHint) {
    const atObjective = !objective.objective_location
      || character.location === objective.objective_location;
    if (atObjective) {
      return t(objectiveHint);
    }
  }
  const echoCoach = greenHandEchoTransitionCoaching(
    character.quest_flags ?? {},
    character.location,
  );
  if (echoCoach) {
    const atEchoBeat = !echoCoach.location || character.location === echoCoach.location;
    if (atEchoBeat) {
      return t(echoCoach.hint);
    }
  }
  const { active } = visibleQuestTimelineForCharacter(character);
  if (active?.hint && active.location && character.location !== active.location) {
    return t(active.hint);
  }
  return character.location === 'The Whispering Cellar'
    ? t('The cellar is quiet for now. Search, listen, or inspect what catches your eye.')
    : t('This place is quiet for now. Search, listen, or travel onward.');
}

/** @deprecated Use latestStoryBeatForOverview with locale — kept for legacy callers. */
export function latestSceneNarration(events: JournalEvent[], locale: Locale = 'en') {
  return latestStoryBeatForOverview(events, locale);
}

export function isFallenError(message: string | null) {
  return Boolean(message && /fallen|can no longer act/i.test(message));
}

export interface NpcTopicChip {
  key: string;
  label: string;
  blurb: string;
  action: string;
}

/** NPC topics available at the current location (engine-backed only). */
export function resolveNpcTopicChips(
  character: Character,
  t: (value: string) => string,
): NpcTopicChip[] {
  const pkg = scenePackageForCharacter(character);
  const talkTopics = (pkg?.interactions ?? [])
    .filter(ix => ix.category === 'talk' || ix.category === 'quest')
    .map(ix => {
      const action = (ix.suggested_action_text ?? '').trim();
      if (!action) return null;
      const blurb = ix.outcomes_summary?.trim() ? t(ix.outcomes_summary.trim()) : t(ix.label);
      return {
        key: ix.interaction_id,
        label: t(ix.label),
        blurb,
        action,
      };
    })
    .filter((row): row is NpcTopicChip => Boolean(row));
  if (talkTopics.length) return talkTopics.slice(0, 3);

  const hint = npcTalkActionHintFromScene(character);
  if (!hint) return [];
  const chip = npcTalkChipFromSceneHint(character, hint, t);
  const blurb = chip.blurb ?? chip.label;
  const key = chip.action.includes('; bluff')
    ? 'nib-bluff'
    : chip.action.includes('; threaten')
      ? 'nib-threat'
      : chip.action.startsWith('trade the Shrine')
        ? 'nib-ledger'
        : chip.action.startsWith('confront Nib')
          ? 'nib-proof'
          : 'npc-talk';
  return [{ key, label: chip.label, blurb, action: chip.action }];
}

export interface ActionRejectionCoach {
  reasonKey: string;
  alternative: PlayActionChip | null;
}

/** Czech coaching when the engine rejects a free-text action. */
export function actionRejectionCoach(
  message: string,
  character: Character,
  events: JournalEvent[],
  locations: LocationReference[],
  t: (value: string) => string,
  hasSpells: boolean,
  hasPotion: boolean,
): ActionRejectionCoach | null {
  const trimmed = message.trim();
  if (!trimmed) return null;
  if (!/cannot be resolved|quest step cannot|No one here answers|That route is not open/i.test(trimmed)) {
    return null;
  }
  const chips = playActionChips(character, events, locations, t, hasSpells, hasPotion);
  const primary = primaryPlayChipKey(character, events, locations, t, hasSpells, hasPotion);
  const alt = chips.find(c => c.key === primary) ?? chips[0] ?? null;
  let reasonKey = trimmed;
  if (/That route is not open/i.test(trimmed)) {
    reasonKey = 'This route is not open yet.';
  } else if (/quest step cannot/i.test(trimmed)) {
    reasonKey = 'That quest step cannot be resolved here.';
  } else if (/cannot be resolved here/i.test(trimmed)) {
    reasonKey = 'That action cannot be resolved here. Try a clearer command or a UI chip.';
  } else if (/No one here answers/i.test(trimmed)) {
    reasonKey = 'No one here answers to that. Name an NPC (Caldus, Nib) or use a suggested conversation chip.';
  }
  return { reasonKey, alternative: alt ?? null };
}

/** Steps that flip a gate flag — formatTurnDelta already surfaces these as "Quest: …". */
const QUEST_ACCEPTANCE_STEP_IDS = new Set(['bell_quest_accepted']);

export function questStepCompletionLine(
  before: Record<string, boolean>,
  after: Record<string, boolean>,
  t: (value: string) => string,
): string | null {
  const prev = chapterOneQuestProgress(before);
  const next = chapterOneQuestProgress(after);
  for (const step of next.steps) {
    if (step.status !== 'done') continue;
    if (QUEST_ACCEPTANCE_STEP_IDS.has(step.id)) continue;
    const was = prev.steps.find(row => row.id === step.id);
    if (was?.status === 'open') {
      return t('Completed: {label}').replace('{label}', t(step.label));
    }
  }
  return null;
}
