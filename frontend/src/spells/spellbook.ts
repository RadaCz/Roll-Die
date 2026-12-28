import { readCombatEconomy, spellEconomySlot } from '../combat/combatEconomy';
import type { Character, ScenePackageNpc, Spell } from '../types';

/** Spells that require an enemy target in action text (mirrors combat + composer). */
export const TARGETED_COMBAT_SPELLS = new Set([
  'Burning Hands',
  'Eldritch Blast',
  'Faerie Fire',
  'Fire Bolt',
  'Guiding Bolt',
  'Inflict Wounds',
  'Magic Missile',
  'Sacred Flame',
  'Scorching Ray',
  'Sleep',
  'Thunderwave',
  'Vicious Mockery',
  'Acid Splash',
  'Chill Touch',
  'Poison Spray',
  'Ray of Frost',
  'Shocking Grasp',
  'True Strike',
  'Fireball',
  'Lightning Bolt',
  'Call Lightning',
  'Hunger of Hadar',
  'Blight',
  'Cone of Cold',
]);

/** @deprecated Keep the old export for consumers outside the spellbook module. */
export const DAMAGE_TARGET_SPELLS = TARGETED_COMBAT_SPELLS;

const CHARM_PERSON = 'Charm Person';
const CALL_LIGHTNING = 'Call Lightning';

/** A druid may call another bolt from an active storm without another slot. */
export function callLightningStormActive(character: Character): boolean {
  return Boolean(
    character.in_combat
    && character.concentration_spell === CALL_LIGHTNING
    && character.concentration_effect === 'call_lightning',
  );
}

/** A scene may auto-target Charm Person only when exactly one usable NPC is present. */
function sceneCharmPersonNpc(character: Character): ScenePackageNpc | undefined {
  if (character.in_combat) return undefined;
  const targets = (character.scene_package?.npcs_present ?? [])
    .filter(npc => npc.talk_available && npc.npc_id.trim());
  return targets.length === 1 ? targets[0] : undefined;
}

function sceneCharmPersonTarget(character: Character): string | undefined {
  return sceneCharmPersonNpc(character)?.npc_id;
}

/** Mirrors app/engine/spells.PREPARED_CASTERS */
export const PREPARED_CASTERS = new Set(['cleric', 'druid', 'paladin', 'ranger']);

export const CASTER_CLASSES = new Set([
  'bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard',
]);

const FULL_CASTER_CLASSES = new Set(['bard', 'cleric', 'druid', 'sorcerer', 'wizard']);
const HALF_CASTER_CLASSES = new Set(['paladin', 'ranger']);

export function isCasterClass(characterClass: string): boolean {
  return CASTER_CLASSES.has(characterClass);
}

export function usesPreparedSpells(characterClass: string): boolean {
  return PREPARED_CASTERS.has(characterClass);
}

export function highestSpellLevel(character: Character | null): number {
  if (!character) return 0;
  const level = character.level;
  if (FULL_CASTER_CLASSES.has(character.character_class)) {
    return Math.min(9, Math.ceil(level / 2));
  }
  if (HALF_CASTER_CLASSES.has(character.character_class)) {
    return level < 2 ? 0 : Math.min(5, Math.ceil(level / 4));
  }
  if (character.character_class === 'warlock') {
    return Math.min(5, Math.ceil(level / 2));
  }
  return 0;
}

export function accessibleSpellNames(character: Character): Set<string> {
  // Wizard: prepared list is castable; cantrips in the spellbook remain always available.
  if (String(character.character_class || '').toLowerCase() === 'wizard') {
    const prepared = character.prepared_spells ?? [];
    if (prepared.length > 0) {
      return new Set(prepared);
    }
    // Legacy payloads with empty prepared — fall back to spellbook until engine hydrates.
    return new Set(character.known_spells ?? []);
  }
  return new Set([...(character.known_spells ?? []), ...(character.prepared_spells ?? [])]);
}

const FORGOTTEN_CRYPT_LOCATION = 'The Forgotten Crypt';
const VAULT_LOCATION = 'The Vault of Echoes';

/**
 * Spells with authored, non-combat outcomes that are usable after creation.
 * Keep this list aligned with app.engine.spells.SCENE_PLAYABLE_SPELLS. These
 * spells are not combat-modeled, so creation must not present them as combat
 * options or as dead catalogue entries.
 */
const SCENE_PLAYABLE_SPELLS = new Set(['Detect Magic']);

export type SpellCreationSupport = 'modeled' | 'scene_utility' | 'reference_only';

/** Honest support label for the character-creation spell picker. */
export function spellCreationSupport(spell: Spell): SpellCreationSupport {
  if (spell.effect_modeled) return 'modeled';
  if (SCENE_PLAYABLE_SPELLS.has(spell.name)) return 'scene_utility';
  return 'reference_only';
}

function echoWardResolved(flags: Character['quest_flags']): boolean {
  if (!flags) return false;
  return Boolean(
    flags.echo_ward_bound
    || flags.echo_ward_silenced
    || flags.echo_ward_fought
    || flags.echo_ward_complete,
  );
}

/** Chapter One scene hooks where Detect Magic has a modeled utility outcome (mirrors detect_magic_chapter_one.py). */
export function detectMagicSceneModeled(character: Character): boolean {
  if (character.in_combat) return false;
  if (!accessibleSpellNames(character).has('Detect Magic')) return false;
  const flags = character.quest_flags ?? {};
  const loc = character.location ?? '';

  if (loc === FORGOTTEN_CRYPT_LOCATION) {
    if (
      flags.echo_ward_quest_accepted
      && !flags.echo_ward_studied
      && !echoWardResolved(flags)
    ) {
      return true;
    }
    if (!flags.crypt_relic_claimed && flags.crypt_sarcophagus_inspected) {
      return true;
    }
  }

  if (
    loc === VAULT_LOCATION
    && flags.vault_unlocked
    && !flags.vault_detect_magic_chorus_tip
  ) {
    return true;
  }

  return false;
}

/** True when the composer may send a cast action for this spell (global modeled or scene utility). */
export function spellEffectModeledForPlay(character: Character, spell: Spell): boolean {
  if (spell.effect_modeled) return true;
  if (spell.name === 'Detect Magic') return detectMagicSceneModeled(character);
  return false;
}

export function hasSpellSlots(character: Character): boolean {
  return Object.values(character.max_spell_slots ?? {}).some(count => count > 0);
}

export function slotAvailableForSpell(character: Character, spellLevel: number): boolean {
  if (spellLevel === 0) return true;
  return spellSlotsRemainingAtOrAbove(character, spellLevel) > 0;
}

/** Slots at this spell level or higher (what SRD casting can spend). */
export function spellSlotsRemainingAtOrAbove(character: Character, spellLevel: number): number {
  if (spellLevel === 0) return 0;
  const slots = character.spell_slots ?? {};
  return Object.entries(slots).reduce(
    (sum, [level, count]) => (Number(level) >= spellLevel ? sum + (count ?? 0) : sum),
    0,
  );
}

export type SpellEngineKind =
  | 'attack'
  | 'healing'
  | 'save'
  | 'utility'
  | 'unsupported';

const ENGINE_KIND: Record<string, SpellEngineKind> = {
  Bless: 'utility',
  'Burning Hands': 'save',
  'Faerie Fire': 'save',
  [CHARM_PERSON]: 'utility',
  'Cure Wounds': 'healing',
  'Eldritch Blast': 'attack',
  'Fire Bolt': 'attack',
  'Healing Word': 'healing',
  'Mage Armor': 'utility',
  'Magic Missile': 'attack',
  'Misty Step': 'utility',
  Invisibility: 'utility',
  'Scorching Ray': 'attack',
  'Shield of Faith': 'utility',
  Shield: 'utility',
  'Sacred Flame': 'save',
  'Vicious Mockery': 'save',
  'Guiding Bolt': 'attack',
  'Inflict Wounds': 'attack',
  'Thunderwave': 'save',
  Sleep: 'save',
  'Acid Splash': 'save',
  'Chill Touch': 'attack',
  'Poison Spray': 'save',
  'Ray of Frost': 'attack',
  'Shocking Grasp': 'attack',
  Fireball: 'save',
  'Lightning Bolt': 'save',
  'Call Lightning': 'save',
  'Mass Healing Word': 'healing',
  'Mass Cure Wounds': 'healing',
  'Prayer of Healing': 'healing',
  Blight: 'save',
  'Cone of Cold': 'save',
  Aid: 'utility',
  'Death Ward': 'utility',
  Resistance: 'utility',
  Guidance: 'utility',
  'Greater Invisibility': 'utility',
  'Hunger of Hadar': 'save',
};

/** Representative combat dice for Play picker rows (SRD combat index samples). */
const SPELL_PICKER_DAMAGE: Partial<Record<string, string>> = {
  'Acid Splash': '1d6',
  'Burning Hands': '3d6',
  'Chill Touch': '1d8',
  'Cure Wounds': '1d8+',
  'Eldritch Blast': '1d10',
  'Fire Bolt': '1d10',
  'Fireball': '8d6',
  Blight: '8d8',
  'Cone of Cold': '8d8',
  'Mass Cure Wounds': '3d8+',
  'Guiding Bolt': '4d6',
  'Healing Word': '1d4+',
  'Inflict Wounds': '3d10',
  'Lightning Bolt': '8d6',
  'Magic Missile': '3d4+3',
  'Poison Spray': '1d12',
  'Ray of Frost': '1d8',
  'Sacred Flame': '1d8',
  'Scorching Ray': '2d6',
  'Shocking Grasp': '1d8',
  'Thunderwave': '2d8',
  'Vicious Mockery': '1d4',
};

const SCALING_CANTRIP_DICE: Partial<Record<string, { count: number; sides: number }>> = {
  'Acid Splash': { count: 1, sides: 6 },
  'Chill Touch': { count: 1, sides: 8 },
  'Fire Bolt': { count: 1, sides: 10 },
  'Poison Spray': { count: 1, sides: 12 },
  'Ray of Frost': { count: 1, sides: 8 },
  'Sacred Flame': { count: 1, sides: 8 },
  'Shocking Grasp': { count: 1, sides: 8 },
  'Vicious Mockery': { count: 1, sides: 4 },
};

function scaledCantripDice(spellName: string, level: number): string | null {
  const base = SCALING_CANTRIP_DICE[spellName];
  if (!base) {
    return null;
  }
  const extra = (level >= 5 ? 1 : 0) + (level >= 11 ? 1 : 0) + (level >= 17 ? 1 : 0);
  return `${base.count + extra}d${base.sides}`;
}

export function spellPickerDamageBadge(spell: Spell, character?: Character): string | null {
  const kind = spellEngineKind(spell, character);
  if (kind === 'utility' || kind === 'unsupported') {
    return null;
  }
  if (spell.level === 0 && character) {
    const scaled = scaledCantripDice(spell.name, character.level);
    if (scaled) {
      return scaled;
    }
  }
  return SPELL_PICKER_DAMAGE[spell.name] ?? null;
}

export function spellEngineKind(spell: Spell, character?: Character): SpellEngineKind {
  // Detect Magic is intentionally scene-scoped: its utility effect is real in
  // the Crypt/Vault contracts even though it is not a global combat effect in
  // the catalog payload. Keep the detail sheet and scene spellbook honest.
  if (!spell.effect_modeled && !(character && spellEffectModeledForPlay(character, spell))) {
    return 'unsupported';
  }
  return ENGINE_KIND[spell.name] ?? 'utility';
}

export type HeroSpellRow = {
  spell: Spell;
  known: boolean;
  prepared: boolean;
};

export function heroSpellRows(character: Character, spells: Spell[]): HeroSpellRow[] {
  const known = new Set(character.known_spells ?? []);
  const prepared = new Set(character.prepared_spells ?? []);
  const names = accessibleSpellNames(character);
  return spells
    .filter(spell => names.has(spell.name))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
    .map(spell => ({
      spell,
      known: known.has(spell.name),
      prepared: prepared.has(spell.name),
    }));
}

/** Mobile Play composer: castable and prepared spells surface first in the picker sheet. */
export function spellsForPlayPicker(character: Character, spells: Spell[], busy: boolean): Spell[] {
  const rows = heroSpellRows(character, spells).filter(row => spellEffectModeledForPlay(character, row.spell));
  return rows
    .slice()
    .sort((left, right) => {
      const leftBlocked = spellPickerBlockReasonKey(character, left.spell, busy) ? 1 : 0;
      const rightBlocked = spellPickerBlockReasonKey(character, right.spell, busy) ? 1 : 0;
      if (leftBlocked !== rightBlocked) return leftBlocked - rightBlocked;
      const leftLeveled = left.spell.level > 0 ? 0 : 1;
      const rightLeveled = right.spell.level > 0 ? 0 : 1;
      if (leftLeveled !== rightLeveled) return leftLeveled - rightLeveled;
      if (left.prepared !== right.prepared) return left.prepared ? -1 : 1;
      return left.spell.level - right.spell.level || left.spell.name.localeCompare(right.spell.name);
    })
    .map(row => row.spell);
}

/** Engine-modeled spells the hero knows — combat/sheet “available” list. */
export function heroModeledSpellRows(character: Character, spells: Spell[]): HeroSpellRow[] {
  return heroSpellRows(character, spells).filter(row => spellEffectModeledForPlay(character, row.spell));
}

/** Supported scene utilities that are known but not usable in the current scene. */
export function heroSceneUtilitySpellRows(character: Character, spells: Spell[]): HeroSpellRow[] {
  return heroSpellRows(character, spells).filter(
    row => spellCreationSupport(row.spell) === 'scene_utility' && !spellEffectModeledForPlay(character, row.spell),
  );
}

/** Story / SRD catalog entries the hero knows but the engine does not cast yet. */
export function heroStoryOnlySpellRows(character: Character, spells: Spell[]): HeroSpellRow[] {
  return heroSpellRows(character, spells).filter(
    row => spellCreationSupport(row.spell) === 'reference_only',
  );
}

export type CastBlockReasonKey =
  | 'not_modeled'
  | 'not_learned'
  | 'no_slots'
  | 'enemy_turn'
  | 'reaction_only'
  | 'reaction_window'
  | 'needs_combat_target'
  | 'needs_npc_target'
  | 'busy'
  | 'action_spent'
  | 'bonus_spent'
  | null;

export function castBlockReasonKey(
  character: Character,
  spell: Spell,
  busy: boolean,
): CastBlockReasonKey {
  if (busy) return 'busy';
  const names = accessibleSpellNames(character);
  if (!names.has(spell.name)) return 'not_learned';
  if (!spellEffectModeledForPlay(character, spell)) return 'not_modeled';
  if (character.in_combat && character.combat_turn === 'enemy') return 'enemy_turn';
  const reactionWindow = character.in_combat && character.combat_turn === 'reaction';
  if (spell.name === 'Shield' && !reactionWindow) return 'reaction_only';
  if (reactionWindow && spell.name !== 'Shield') return 'reaction_window';
  if (
    spell.level > 0
    && !(spell.name === CALL_LIGHTNING && callLightningStormActive(character))
    && !slotAvailableForSpell(character, spell.level)
  ) return 'no_slots';
  if (
    TARGETED_COMBAT_SPELLS.has(spell.name)
    && character.in_combat
    && !character.combatant?.name
  ) {
    return 'needs_combat_target';
  }
  if (spell.name === CHARM_PERSON && !sceneCharmPersonTarget(character)) {
    return 'needs_npc_target';
  }
  return null;
}

/** Composer spell picker + combat economy (main/bonus action spent). */
export function spellPickerBlockReasonKey(
  character: Character,
  spell: Spell,
  busy: boolean,
): CastBlockReasonKey {
  const base = castBlockReasonKey(character, spell, busy);
  if (base) return base;
  if (!character.in_combat) return null;
  const economy = readCombatEconomy(character);
  const slot = spellEconomySlot(spell.name);
  if (slot === 'action' && !economy.actionAvailable) return 'action_spent';
  if (slot === 'bonus' && !economy.bonusAvailable) return 'bonus_spent';
  return null;
}

/** English keys — translate in UI with t() */
export const CAST_BLOCK_MESSAGES: Record<Exclude<CastBlockReasonKey, null>, string> = {
  busy: 'Wait until the current action finishes.',
  not_learned: 'Your hero has not learned or prepared this spell.',
  not_modeled: 'This spell is not castable yet — it is rulebook-only and does not change the game when you try to cast it.',
  no_slots: 'You have no spell slots available for this spell level.',
  enemy_turn: 'Wait for your turn in combat before casting.',
  reaction_only: 'Shield is available only during an enemy attack reaction window.',
  reaction_window: 'Only Shield can be cast during this reaction window.',
  needs_combat_target: 'This spell needs an enemy target in combat.',
  needs_npc_target: 'Name one NPC who is present here before casting Charm Person.',
  action_spent: 'You already used your action this turn.',
  bonus_spent: 'You already used your bonus action this turn.',
};

export function buildCastAction(character: Character, spellName: string): string {
  const needsTarget = TARGETED_COMBAT_SPELLS.has(spellName);
  const enemy = character.combatant?.name;
  const target = needsTarget && enemy
    ? ` at ${enemy}`
    : spellName === CHARM_PERSON
      ? (() => {
        const npc = sceneCharmPersonNpc(character);
        return npc ? ` at ${npc.display_name || npc.npc_id}` : '';
      })()
      : '';
  return `cast ${spellName}${target}`;
}

/** Spells the combat deck can fire — same filter as combatActions.modeledCombatSpells */
export function modeledCombatSpells(character: Character, spells: Spell[]): Spell[] {
  const names = accessibleSpellNames(character);
  const reactionOnly = character.combat_turn !== 'reaction' && !character.combat_reaction_pending?.kind;
  return spells
    .filter(spell => names.has(spell.name) && spell.effect_modeled)
    // Charm Person is a social opening in this chapter, not a combat action.
    .filter(spell => !(character.in_combat && spell.name === CHARM_PERSON))
    .filter(spell => !(spell.name === 'Shield' && reactionOnly))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

export function castSpellAction(spellName: string, enemyName: string | undefined): string {
  const needsTarget = TARGETED_COMBAT_SPELLS.has(spellName);
  const target = needsTarget && enemyName ? ` at ${enemyName}` : '';
  return `cast ${spellName}${target}`;
}
