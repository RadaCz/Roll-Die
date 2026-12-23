import { describe, expect, it } from 'vitest';
import type { Character, Spell } from '../types';
import { spellCostLabel, spellEffectSupportLine, spellWorksInPlayLabel } from './spellPlayerCopy';

const t = (key: string) => key;

const cantrip: Spell = {
  name: 'Sacred Flame',
  level: 0,
  school: 'evocation',
  range: '60 feet',
  text: 'Flame.',
  effect_modeled: true,
};

const leveled: Spell = { ...cantrip, name: 'Cure Wounds', level: 1 };
const catalog: Spell = { ...cantrip, name: 'Guidance', effect_modeled: false };
const detectMagic: Spell = { ...catalog, name: 'Detect Magic', level: 1 };
const cryptWizard = {
  character_class: 'wizard',
  location: 'The Forgotten Crypt',
  quest_flags: { echo_ward_quest_accepted: true },
  known_spells: ['Detect Magic'],
  prepared_spells: ['Detect Magic'],
} as unknown as Character;

describe('spellPlayerCopy', () => {
  it('labels cantrip cost without implying a slot', () => {
    expect(spellCostLabel(cantrip, t)).toBe('Cantrip — no spell slot');
    expect(spellCostLabel(leveled, t)).toBe('Uses a level 1 spell slot');
    expect(spellCostLabel(catalog, t)).toBe('Rulebook only — not castable yet');
  });

  it('describes play support without slot lies on cantrips', () => {
    expect(spellEffectSupportLine(cantrip, t)).toBe('Resolves in play — no spell slot.');
    expect(spellEffectSupportLine(leveled, t)).toBe('Resolves in play — spends a spell slot when cast.');
    expect(spellEffectSupportLine(catalog, t)).toContain('Rulebook only');
  });

  it('uses the scene contract for Detect Magic instead of calling it rulebook-only', () => {
    expect(spellCostLabel(detectMagic, t, cryptWizard)).toBe('Uses a level 1 spell slot');
    expect(spellWorksInPlayLabel(detectMagic, cryptWizard, t)).toBeNull();
    expect(spellEffectSupportLine(detectMagic, t, cryptWizard)).toBe('Resolves in play — spends a spell slot when cast.');
  });
});
