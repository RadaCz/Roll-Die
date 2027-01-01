export interface Character {
  id: string;
  name: string;
  race: string;
  character_class: string;
  level: number;
  abilities: Record<string, number>;
  /** Engine-owned level-four choice; absent on legacy character payloads means false. */
  pending_ability_score_improvement?: boolean;
  /** Engine-owned rogue 6 choice; absent on legacy payloads means false. */
  pending_expertise_choice?: boolean;
  /** Engine-owned wizard level-up choice; options are persisted across reloads. */
  pending_spell_choice?: boolean;
  pending_spell_choice_options?: string[];
  pending_spell_choice_count?: number;
  /** Persisted level-up explanation shown again when a choice survives reload. */
  pending_level_up_facts?: Record<string, unknown>;
  hp: number;
  max_hp: number;
  armor_class: number;
  mana: number;
  max_mana: number;
  xp: number;
  gold: number;
  inventory: string[];
  item_instances?: ItemInstance[];
  location: string;
  visited_locations?: string[];
  quest_flags?: Record<string, boolean>;
  in_combat: boolean;
  combat_turn?: string;
  combatant?: Combatant | null;
  spell_slots: Record<string, number>;
  max_spell_slots: Record<string, number>;
  known_spells: string[];
  prepared_spells: string[];
  spell_preparation?: {
    can_prepare: boolean;
    class: string;
    available: string[];
    selected: string[];
    budget: number;
    domain_always_prepared: string[];
  };
  spellcasting_ability: string;
  invisible?: boolean;
  concentration_spell?: string;
  concentration_effect?: string;
  concentration_bonus?: number;
  mage_armor_active?: boolean;
  shield_active?: boolean;
  combat_reaction_pending?: Record<string, unknown>;
  conditions?: Array<Record<string, unknown>>;
  difficulty: string;
  tone: string;
  humor: string;
  verbose: boolean;
  narration_language?: string;
  background?: string;
  skill_proficiencies?: string[];
  saving_throw_proficiencies?: string[];
  speed?: number;
  equipment_package?: string;
  alignment?: string;
  ideal?: string;
  bond?: string;
  flaw?: string;
  backstory?: string;
  fighting_style?: string;
  expertise_skills?: string[];
  divine_domain?: string;
  second_wind_available?: boolean;
  action_surge_available?: boolean;
  channel_divinity_available?: boolean;
  channel_divinity_uses_spent?: number;
  arcane_recovery_available?: boolean;
  arcane_recovery_ready?: boolean;
  extra_attack_available?: boolean;
  uncanny_dodge_available?: boolean;
  destroy_undead_available?: boolean;
  evasion_available?: boolean;
  indomitable_available?: boolean;
  divine_intervention_available?: boolean;
  death_ward_active?: boolean;
  divine_intervention_lock_long_rests?: number;
  hardcore_mode?: boolean;
  run_seed?: number | null;
  run_label?: string | null;
  total_turns?: number;
  death_state?: string;
  scene_package?: ScenePackage | null;
  combat_flags?: Record<string, boolean>;
  /** Dodge (Defend action) until the player's next turn begins — engine CharacterState.dodging. */
  dodging?: boolean;
  race_features?: {
    race: string;
    darkvision_ft: number | null;
    traits: Array<{ id: string; name: string; summary_en?: string; modeled: boolean; deferred: boolean }>;
  };
  /** Engine-computed Nib stall buys/sells at The Goblin Market (Ekonomika krok 5). */
  nib_shop_offers?: NibShopOffer[];
  combat_tactics?: {
    distance_ft?: number;
    movement_remaining_ft?: number;
    speed_ft?: number;
    /** Engine mirror of step-back OA risk (Disengage, spent foe reaction, Shocking Grasp, …). */
    foe_opportunity_attack_risk?: boolean;
    weapon_range?: Record<string, unknown>;
    spells?: Array<{
      name: string;
      range_ft: number | null;
      can_cast: boolean;
      denial?: string | null;
      disadvantage_reason?: string | null;
    }>;
    economy?: {
      round?: number;
      player_turn?: boolean;
      reaction_turn?: boolean;
      reaction_prompt?: boolean;
      action_available?: boolean;
      bonus_available?: boolean;
      reaction_available?: boolean;
      action_used?: boolean;
      bonus_used?: boolean;
      reaction_used?: boolean;
    };
  };
}

export interface RaceTraitReference {
  name: string;
  text: string;
  trait_id?: string;
  modeled?: boolean;
  deferred?: boolean;
}

export type ItemKind = 'weapon' | 'armor' | 'shield' | 'gear';
export type EquippedSlot = 'weapon' | 'armor' | 'shield';

export interface ItemInstance {
  instance_id: string;
  definition_id: string;
  name: string;
  equipped: boolean;
  attack_bonus: number;
  item_kind?: ItemKind;
  equipped_slot?: EquippedSlot | null;
  crafted_from_green?: boolean;
  enchantment?: { spell?: string; attack_bonus?: number };
}

export interface NibShopOffer {
  kind: 'buy' | 'sell';
  listing_key: string;
  action: string;
  display_name: string;
  price_gp: number;
  afford: boolean;
}

export interface ScenePackageUiSuggestion {
  interaction_id: string;
  label_key: string;
  action: string;
  priority: number;
  /** Engine-authored pay chip cost (Green Hand hush/toll paths). */
  price_gp?: number;
  afford?: boolean;
  /** ScenePackage interaction category (`talk`, `inspect`, `travel`, …). */
  category?: string;
}

export interface ScenePackageNpc {
  npc_id: string;
  display_name: string;
  role: string;
  talk_available: boolean;
  talk_action_hint?: string | null;
}

export interface ScenePackageObject {
  object_id: string;
  label: string;
  inspectable: boolean;
  state: string;
}

export interface ScenePackageRisk {
  risk_id: string;
  summary: string;
}

export interface ScenePackageInteraction {
  interaction_id: string;
  label: string;
  category: string;
  suggested_action_text?: string | null;
  outcomes_summary?: string;
}

export interface ScenePackageQuestContext {
  main_quest_step_id?: string | null;
  /** Engine-computed done steps — Map / Quests / Overview use this instead of FE-only routing. */
  completed_step_ids?: string[];
  active_side_quests?: string[];
  completed_flags?: string[];
  /** Engine-authored current objective before later quest steps take over. */
  objective_label?: string | null;
  objective_hint?: string | null;
  objective_location?: string | null;
  /** Engine `nib_ledger_bargain_outcome` — chronicle must not re-derive from raw flags. */
  nib_ledger_bargain_outcome?: string | null;
  /** Engine `caldus_ledger_prep_eligible` — Bell Chorus briefing from ledger pages. */
  caldus_ledger_prep_eligible?: boolean | null;
  /** Engine `locations.chapter_one_travel_gates` — map travel SOT (Vault / Pit). */
  chapter_one_travel_gates?: Record<string, { allowed?: boolean; lock_reason?: string | null }>;
}

export interface ScenePackageCampaignRecallFact {
  fact_id?: string;
  summary?: string;
  [key: string]: unknown;
}

export interface ScenePackage {
  schema_version: number;
  content_version: string;
  scene_id: string;
  location_id: string;
  variant?: string;
  description_facts?: string[];
  campaign_recall?: ScenePackageCampaignRecallFact[];
  npcs_present?: ScenePackageNpc[];
  objects?: ScenePackageObject[];
  interactions?: ScenePackageInteraction[];
  clues?: unknown[];
  quest_context?: ScenePackageQuestContext;
  risks?: ScenePackageRisk[];
  ui_suggestions: ScenePackageUiSuggestion[];
}

export interface Combatant {
  name: string;
  hp: number;
  max_hp: number;
  armor_class: number;
  template_key?: string;
  boss_phase?: number;
  conditions?: Array<Record<string, unknown>>;
}

export interface RaceReference {
  key: string;
  name: string;
  speed: number;
  ability_increase: Record<string, number>;
  subraces: string[];
  traits: RaceTraitReference[];
  mvp_playable?: boolean;
}

export interface ClassReference {
  key: string;
  name: string;
  hit_die: number;
  primary: string;
  saving_throws: string[];
  armor: string[];
  weapons: string[];
  subclasses: Array<{ name: string; text: string }>;
  mvp_playable?: boolean;
}

export interface QuestStepReference {
  id: string;
  label: string;
  hint: string;
  location?: string | null;
}

export interface QuestCatalog {
  campaigns: Array<{
    id: string;
    title: string;
    category: string;
    steps: QuestStepReference[];
  }>;
  side_quests: Array<{
    id: string;
    title: string;
    hint: string;
    location: string;
    reward_flag: string;
  }>;
}

export interface RulesetReference {
  edition: string;
  label: string;
  max_level: number;
  xp_per_level?: number;
  mvp_races: string[];
  mvp_classes: string[];
  notes: string;
}

export interface BackgroundReference {
  key?: string;
  name: string;
  mvp_playable?: boolean;
  skill_proficiencies: string[];
  languages: string | number;
  equipment: string[];
  feature: { name: string; text: string };
}

export interface CharacterCreationReference {
  standard_array: number[];
  ability_order: string[];
  skill_abilities: Record<string, string>;
  backgrounds: BackgroundReference[];
  class_skill_picks: Record<string, { options: string[]; count: number }>;
  equipment_packages: Record<string, Record<string, string[]>>;
  spell_pick_limits: Record<string, Record<string, number>>;
  spell_options?: Record<string, { cantrips: string[]; level_one: string[] }>;
  personality_fields: string[];
  fighting_styles?: string[];
  cleric_domains_mvp?: string[];
  rogue_expertise_picks?: number;
}

export interface ReferenceCatalog {
  ruleset?: RulesetReference;
  quests?: QuestCatalog;
  races: RaceReference[];
  classes: ClassReference[];
  feats: Array<{ name: string; prerequisite: string; benefits: string[] }>;
  backgrounds: BackgroundReference[];
  character_creation?: CharacterCreationReference;
  draconic_ancestry: Record<string, { damage_type: string; breath_weapon: string }>;
  locations: LocationReference[];
}

export interface LocationReference {
  name: string;
  connections: string[];
  arrival_beat?: string;
}

export interface HeroPreset {
  key: string;
  name: string;
  race: string;
  character_class: string;
  role: string;
}

export interface ParticipantHp {
  hp_current: number;
  hp_max: number;
  name?: string;
}

export interface TurnResolutionRoll {
  natural?: number;
  second_d20?: number;
  modifier: number;
  total: number;
  advantage?: boolean;
  disadvantage?: boolean;
  automatic_failure?: boolean;
  modifier_breakdown?: Array<{ source: string; value: number }>;
  dice?: string;
  rolls?: number[];
  critical?: boolean;
}

export interface TurnResolutionBeat {
  kind:
    | 'attack'
    | 'movement'
    | 'healing'
    | 'saving_throw'
    | 'reaction'
    | 'defend'
    | 'disengage'
    | 'flee'
    | 'spell_damage'
    | string;
  actor?: string;
  actor_name?: string;
  hero?: ParticipantHp;
  enemy?: ParticipantHp;
  attack_roll?: TurnResolutionRoll;
  /** Weapon's independent Magic Weapon bonuses for attack and damage rolls. */
  item_attack_bonus?: number;
  item_damage_bonus?: number;
  item_damage_name?: string;
  /** Engine prep/sources that granted this attack's advantage (e.g. bell_weakness). */
  advantage_sources?: string[];
  target_ac?: number;
  outcome?: string;
  weapon?: string;
  damage?: number | Record<string, unknown>;
  damage_rolled?: number;
  half_damage_on_success?: boolean;
  distance_ft?: { from: number; to: number };
  /** False when SRD forced movement / teleport must not provoke opportunity attacks. */
  provokes_opportunity_attack?: boolean;
  healing?: number;
  source?: string;
  source_label?: string;
  source_label_cs?: string;
  resource_id?: string;
  resource_available_after?: boolean;
  roll?: TurnResolutionRoll;
  dc?: number;
  ability?: string;
  success?: boolean;
  name?: string;
  cast?: boolean;
  declined?: boolean;
  action?: string;
  bonus_action?: boolean;
  spell_name?: string;
  subtype?: 'auto_hit' | 'saving_throw' | string;
  auto_hit?: boolean;
  darts?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export type ActionOutcomeStatus =
  | 'resolved'
  | 'rejected'
  | 'clarification'
  | 'narrative_only'
  | 'interrupted';

export interface CombatBeatFocus {
  last_hero_beat_index?: number;
  last_enemy_beat_index?: number;
}

export interface TurnResolution {
  schema_version?: number;
  status?: ActionOutcomeStatus;
  reason_code?: string;
  player_message?: string;
  intent_kind?: string;
  /** One entry per engine event for resolved dialogue, independent of language. */
  npc_line_roles?: ('reply' | 'memory')[];
  state_changed?: boolean;
  dm_interpretation?: string;
  beats?: TurnResolutionBeat[];
  /** Pins hero/enemy beat indices for CombatMoment chips on combined turns. */
  combat_beat_focus?: CombatBeatFocus;
  clarify_options?: Array<{
    interaction_id: string;
    label: string;
    action: string;
  }>;
}

export interface JournalEvent {
  id: number;
  /** Client-only ID retained while an optimistic row is reconciled with the server. */
  client_event_id?: number;
  action: string;
  result: string;
  created_at: string;
  /** Present on some API payloads and legacy test fixtures. */
  character_id?: string;
  resolution?: TurnResolution;
}

export interface Spell {
  name: string;
  level: number;
  school: string;
  range?: string;
  text: string;
  effect_modeled: boolean;
  concentration?: boolean;
  casting_time?: string;
  /** True for a modeled gameplay extension absent from the pinned SRD catalog. */
  engine_only?: boolean;
}

export interface Economy {
  balance: number;
  balance_tenths: number;
  tier: string;
  tiers: Array<{ key: string; label: string; cost: number; description: string }>;
  packages: Array<{ key: string; label: string; mana: number; price_rub: number; price_stars?: number }>;
  stars_payments_enabled?: boolean;
  /** Grants narrator credits without Telegram Stars when DEV_CHECKOUT_ENABLED (local/staging). */
  dev_checkout_enabled?: boolean;
}

export type AppScreen =
  | 'home'
  | 'game'
  | 'create'
  | 'character'
  | 'campaign'
  | 'tools'
  | 'settings'
  | 'privacy'
  | 'feedback'
  | 'map'
  | 'quests'
  | 'journal'
  | 'more';

/** Screens that highlight the More bottom-nav tab (not a back-stack parent). */
export const MORE_HUB_SCREENS: AppScreen[] = ['more', 'journal', 'settings', 'privacy', 'feedback', 'tools', 'campaign', 'map', 'quests'];
