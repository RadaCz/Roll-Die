import { describe, expect, it } from 'vitest';
import { classFeatureLines, sneakAttackDiceLabel } from './classFeatures';
import type { Character } from '../types';

const t = (value: string) => value;

const base: Character = {
  id: '1',
  name: 'Test',
  race: 'human',
  character_class: 'fighter',
  level: 1,
  abilities: {},
  hp: 10,
  max_hp: 10,
  armor_class: 10,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: false,
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: '',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: true,
};

describe('classFeatures', () => {
  it('labels fighter second wind readiness', () => {
    const lines = classFeatureLines({ ...base, fighting_style: 'defense', second_wind_available: true }, t);
    expect(lines.some(line => line.key === 'second_wind' && line.status === 'Ready')).toBe(true);
  });

  it('shows rogue sneak attack dice at level 1', () => {
    expect(sneakAttackDiceLabel(1)).toBe('1d6');
    const lines = classFeatureLines({
      ...base,
      character_class: 'rogue',
      expertise_skills: ['Stealth', 'Acrobatics'],
    }, t);
    expect(lines.some(line => line.key === 'sneak_attack')).toBe(true);
  });

  it('shows fighter Extra Attack and Indomitable at the levels the engine grants them', () => {
    const lines = classFeatureLines({
      ...base,
      fighting_style: 'dueling',
      level: 10,
      extra_attack_available: true,
      indomitable_available: true,
    }, t);
    expect(lines.some(line => line.key === 'extra_attack')).toBe(true);
    expect(lines.some(line => line.key === 'indomitable' && line.status === 'Ready')).toBe(true);
  });

  it('shows rogue Uncanny Dodge and Evasion at the levels the engine grants them', () => {
    const lines = classFeatureLines({
      ...base,
      character_class: 'rogue',
      level: 7,
      expertise_skills: ['Stealth', 'Acrobatics'],
    }, t);
    expect(lines.some(line => line.key === 'uncanny_dodge')).toBe(true);
    expect(lines.some(line => line.key === 'evasion')).toBe(true);
  });

  it('shows cleric Destroy Undead and Divine Intervention on the sheet', () => {
    const lines = classFeatureLines({
      ...base,
      character_class: 'cleric',
      divine_domain: 'life',
      level: 10,
      channel_divinity_available: true,
      channel_divinity_uses_spent: 0,
      destroy_undead_available: true,
      divine_intervention_available: true,
    }, t);
    expect(lines.some(line => line.key === 'destroy_undead' && /CR 1/.test(line.detail ?? ''))).toBe(true);
    expect(lines.some(line => line.key === 'divine_intervention' && line.status === 'Ready')).toBe(true);
    expect(lines.find(line => line.key === 'channel_divinity')?.detail).toMatch(/Two uses/);
    expect(lines.find(line => line.key === 'disciple')?.detail).toMatch(/modeled healing spell restores HP/);
    expect(lines.find(line => line.key === 'disciple')?.detail).toMatch(/Aid does not gain this bonus/);
    expect(lines.find(line => line.key === 'divine_intervention')?.detail).toMatch(/turns a current undead foe/);
  });

  it('shows an active Death Ward on the cleric sheet', () => {
    const lines = classFeatureLines({
      ...base,
      character_class: 'cleric',
      divine_domain: 'life',
      level: 7,
      death_ward_active: true,
    }, t);
    expect(lines.find(line => line.key === 'death_ward')?.status).toBe('Ready');
  });
});
