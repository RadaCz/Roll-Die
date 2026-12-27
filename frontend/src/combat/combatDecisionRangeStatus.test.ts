import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { buildCombatActionDeck } from './combatActions';
import { combatDecisionRangeStatus } from './combatDecisionRangeStatus';
import { formatWizardSpeedFt } from '../character/wizardDisplay';

const t = (s: string) => s;

const combatHero: Character = {
  id: '1',
  name: 'Alden',
  race: 'elf',
  character_class: 'wizard',
  level: 2,
  abilities: {},
  hp: 8,
  max_hp: 12,
  armor_class: 12,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: true,
  combat_turn: 'player',
  combatant: { name: 'Goblin scout', hp: 8, max_hp: 8, armor_class: 12 },
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'intelligence',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
  conditions: [],
  combat_flags: {},
};

describe('combatDecisionRangeStatus', () => {
  it('shows weapon short denial on weapons tab when engine blocks melee', () => {
    const character = {
      ...combatHero,
      combat_tactics: {
        distance_ft: 25,
        weapon_range: { can_attack: false, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const deck = buildCombatActionDeck(character, [], t, 'en');
    const line = combatDecisionRangeStatus(character, 'weapons', deck, 'en', t);
    expect(line).toContain('Out of reach');
    expect(line).toContain('25 ft');
  });

  it('shows spell denial when every modeled spell is out of range (any tab)', () => {
    const wizard = {
      ...combatHero,
      known_spells: ['Fire Bolt'],
      prepared_spells: ['Fire Bolt'],
      combat_tactics: {
        distance_ft: 121,
        spells: [
          {
            name: 'Fire Bolt',
            range_ft: 120,
            can_cast: false,
            denial: 'Fire Bolt has a range of 120 ft. The enemy is 121 ft away.',
          },
        ],
      },
    };
    const deck = buildCombatActionDeck(wizard, [{ name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true }], t, 'cs');
    const line = combatDecisionRangeStatus(wizard, 'abilities', deck, 'cs', t);
    expect(line).toContain(formatWizardSpeedFt(121, 'cs'));
    expect(line).toMatch(/ohnivý paprsek|Fire Bolt/i);
  });

  it('hides spell denial when at least one spell is castable', () => {
    const wizard = {
      ...combatHero,
      known_spells: ['Fire Bolt', 'Magic Missile'],
      prepared_spells: ['Fire Bolt', 'Magic Missile'],
      spell_slots: { 1: 1 },
      combat_tactics: {
        distance_ft: 30,
        spells: [
          { name: 'Fire Bolt', range_ft: 120, can_cast: true },
          { name: 'Magic Missile', range_ft: 120, can_cast: true },
        ],
      },
    };
    const spells = [
      { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
      { name: 'Magic Missile', level: 1, school: 'evocation', text: '', effect_modeled: true },
    ];
    const deck = buildCombatActionDeck(wizard, spells, t, 'en');
    expect(combatDecisionRangeStatus(wizard, 'spells', deck, 'en', t)).toBeNull();
  });

  it('does not show weapon denial on abilities tab for melee-only fighters', () => {
    const character = {
      ...combatHero,
      combat_tactics: {
        distance_ft: 25,
        weapon_range: { can_attack: false, normal_ft: 5 },
      },
    };
    const deck = buildCombatActionDeck(character, [], t, 'en');
    expect(combatDecisionRangeStatus(character, 'abilities', deck, 'en', t)).toBeNull();
  });
});