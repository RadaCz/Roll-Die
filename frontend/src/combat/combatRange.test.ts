import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { playerRetreatOpportunityAttackRisk, rangeDisadvantageLabel } from './combatRange';

const baseCharacter = {
  id: '1',
  name: 'Hero',
  race: 'human',
  character_class: 'fighter',
  abilities: {},
  level: 1,
  hp: 10,
  max_hp: 10,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: true,
  combat_turn: 'player',
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
} satisfies Character;

const tEn = (s: string) => s;
const tCs = (s: string) => {
  if (s === 'Long range — disadvantage on attack') return 'Dlouhý dostřel – útok s nevýhodou.';
  if (s === 'Foe within 5 ft — ranged attack at disadvantage') return 'Nevýhoda: nepřítel je těsně u tebe.';
  return s;
};

describe('combatRange', () => {
  it('labels disadvantage reasons', () => {
    expect(rangeDisadvantageLabel('long range', tEn)).toContain('Long range');
    expect(rangeDisadvantageLabel('ranged in melee', tEn)).toContain('5 ft');
    expect(rangeDisadvantageLabel('heavy weapon', tEn)).toContain('Small');
  });

  it('uses Designer #43 Czech copy with short dash for long range', () => {
    expect(rangeDisadvantageLabel('long range', tCs)).toBe('Dlouhý dostřel – útok s nevýhodou.');
    expect(rangeDisadvantageLabel('ranged in melee', tCs)).toBe('Nevýhoda: nepřítel je těsně u tebe.');
  });

  it('trusts engine foe_opportunity_attack_risk over heuristics', () => {
    const tactics = {
      distance_ft: 5,
      movement_remaining_ft: 30,
      foe_opportunity_attack_risk: false as const,
      weapon_range: { normal_ft: 5, can_attack: true },
    };
    expect(playerRetreatOpportunityAttackRisk(baseCharacter, tactics)).toBe(false);
    expect(
      playerRetreatOpportunityAttackRisk(baseCharacter, { ...tactics, foe_opportunity_attack_risk: true }),
    ).toBe(true);
  });

  it('infers retreat OA risk in melee with movement left', () => {
    expect(
      playerRetreatOpportunityAttackRisk(baseCharacter, {
        distance_ft: 5,
        movement_remaining_ft: 10,
        weapon_range: { normal_ft: 5, can_attack: true },
      }),
    ).toBe(true);
    expect(
      playerRetreatOpportunityAttackRisk(baseCharacter, {
        distance_ft: 40,
        movement_remaining_ft: 10,
        weapon_range: { normal_ft: 5, can_attack: false },
      }),
    ).toBe(false);
    expect(
      playerRetreatOpportunityAttackRisk(
        { ...baseCharacter, combat_flags: { disengaged: true } },
        {
          distance_ft: 5,
          movement_remaining_ft: 10,
          weapon_range: { normal_ft: 5, can_attack: true },
        },
      ),
    ).toBe(false);
  });
});
