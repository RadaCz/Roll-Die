import { spellEconomySlot } from '../combat/combatEconomy';
import type { Character, Spell } from '../types';
import { spellCreationSupport, spellEffectModeledForPlay, spellSlotsRemainingAtOrAbove } from './spellbook';

/** Section lead — same on mobile sheet and desktop character view. */
export const SPELL_SECTION_LEAD =
  'Spells you can cast here work in adventure and combat. Cantrips never use a spell slot. Leveled spells spend a slot of that level or higher.';

export const SPELLBOOK_SLOTS_NOTE =
  'Cantrips never use a spell slot. Each leveled spell spends one slot at that level or higher when you cast it.';

/** Compact slot badge for Play composer picker rows (competitor matrix row 2). */
export function spellPickerSlotBadge(
  spell: Spell,
  t: (key: string) => string,
  character?: Character,
): string | null {
  if (spell.level === 0) return null;
  if (!spell.effect_modeled && !(character && spellEffectModeledForPlay(character, spell))) {
    return null;
  }
  const level = String(spell.level);
  if (character) {
    const left = spellSlotsRemainingAtOrAbove(character, spell.level);
    return t('Lv. {level} ({left})').replace('{level}', level).replace('{left}', String(left));
  }
  return t('Lv. {level}').replace('{level}', level);
}

export function spellCostLabel(spell: Spell, t: (key: string) => string, character?: Character): string {
  if (!spell.effect_modeled && !(character && spellEffectModeledForPlay(character, spell))) {
    if (spellCreationSupport(spell) === 'scene_utility') {
      return t('Scene utility — uses a level {level} spell slot').replace('{level}', String(spell.level));
    }
    return t('Rulebook only — not castable yet');
  }
  if (spell.level === 0) {
    return t('Cantrip — no spell slot');
  }
  return t('Uses a level {level} spell slot').replace('{level}', String(spell.level));
}

/** Status chip when cost alone is not enough (e.g. blocked or catalog). */
export function spellWorksInPlayLabel(spell: Spell, character: Character, t: (key: string) => string): string | null {
  if (!spellEffectModeledForPlay(character, spell)) {
    return t('Not castable yet');
  }
  return null;
}

export function spellEffectSupportLine(spell: Spell, t: (key: string) => string, character?: Character): string {
  if (!spell.effect_modeled && !(character && spellEffectModeledForPlay(character, spell))) {
    if (spellCreationSupport(spell) === 'scene_utility') {
      return t('Scene utility — resolves in supported adventure locations.');
    }
    return t('Rulebook only — casting does not change the game yet.');
  }
  if (spell.level === 0) {
    return t('Resolves in play — no spell slot.');
  }
  return t('Resolves in play — spends a spell slot when cast.');
}

/** Optional combat-timing hint for modeled spells (bonus action, reaction). */
export function spellCombatTimingHint(spell: Spell, t: (key: string) => string): string | null {
  if (!spell.effect_modeled) return null;
  if (spell.name === 'Shield') {
    return t('Reaction when you are hit');
  }
  if (spellEconomySlot(spell.name) === 'bonus') {
    return t('Bonus action to cast');
  }
  return null;
}
