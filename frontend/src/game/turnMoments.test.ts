import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { isCombatDefeatRespawn, noticeFromLevelUp, type LevelUpFacts } from './turnMoments';

const baseCharacter = (overrides: Partial<Character> = {}): Character => ({
  id: 'c1',
  name: 'Test',
  class_name: 'fighter',
  race: 'human',
  level: 1,
  hp: 10,
  max_hp: 10,
  location: 'The Whispering Cellar',
  ...overrides,
} as Character);

describe('turnMoments', () => {
  it('detects combat defeat respawn events', () => {
    expect(isCombatDefeatRespawn(['Defeated in combat. You black out.'])).toBe(true);
    expect(isCombatDefeatRespawn(['You hit for 5 damage.'])).toBe(false);
  });

  it('builds level-up notice from facts or character delta', () => {
    const before = baseCharacter({ level: 1, max_hp: 10 });
    const after = baseCharacter({ level: 2, max_hp: 18 });
    expect(noticeFromLevelUp(before, after, { new_level: 2, hp_gained: 8 })).toEqual({
      level: 2,
      hpGained: 8,
      classFeatures: undefined,
      newSpells: undefined,
      spellSlotSummary: undefined,
    });
    expect(noticeFromLevelUp(before, after)).toEqual({
      level: 2,
      hpGained: 8,
      spellSlotSummary: undefined,
    });
    expect(noticeFromLevelUp(before, before)).toBeNull();
  });

  it('carries newly learned or prepared spells into the level-up notice', () => {
    const before = baseCharacter({ level: 1, max_hp: 10 });
    const after = baseCharacter({ level: 2, max_hp: 18 });
    expect(noticeFromLevelUp(before, after, {
      new_level: 2,
      hp_gained: 8,
      new_spells: ['Magic Missile', 'Shield'],
      spell_acquisition_mode: 'spellbook',
    })).toMatchObject({
      level: 2,
      newSpells: ['Magic Missile', 'Shield'],
      spellAcquisitionMode: 'spellbook',
    });
  });

  it('rebuilds the level-up context from a persisted pending choice after reload', () => {
    const hero = baseCharacter({
      level: 2,
      max_hp: 18,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Magic Missile', 'Shield'],
      pending_level_up_facts: {
        new_level: 2,
        hp_gained: 8,
        max_spell_slots: { 1: 3 },
        spell_acquisition_mode: 'spellbook',
        spell_choice_options: ['Magic Missile', 'Shield'],
        spell_choice_count: 2,
        class_features_deferred: ['Arcane Tradition'],
      },
    });

    expect(noticeFromLevelUp(hero, hero, hero.pending_level_up_facts as LevelUpFacts)).toMatchObject({
      level: 2,
      hpGained: 8,
      spellAcquisitionMode: 'spellbook',
      spellChoiceOptions: ['Magic Missile', 'Shield'],
      spellChoiceCount: 2,
      spellSlotSummary: 'L1×3',
      classFeaturesDeferred: ['Arcane Tradition'],
    });
  });
});
