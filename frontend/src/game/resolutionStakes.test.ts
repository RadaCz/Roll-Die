import { describe, expect, it } from 'vitest';
import type { TurnResolution } from '../types';
import {
  formatResolutionFoeStakes,
  formatResolutionStakes,
  mergeTurnDeltaWithCombatStakes,
  mergeTurnDeltaWithStakes,
} from './resolutionStakes';

describe('formatResolutionStakes', () => {
  it('surfaces skill-check dice and DC for Play tension', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'check',
          skill: 'Perception',
          ability: 'wisdom',
          dc: 12,
          success: true,
          outcome: 'success',
          roll: { natural: 11, modifier: 3, total: 14 },
          message: 'Perception check: 14 vs DC 12 — success.',
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'en')).toMatch(/14.*DC 12.*success/i);
    expect(formatResolutionStakes(resolution, 'cs')).toMatch(/Vnímání.*14.*ST 12.*úspěch/i);
  });

  it('localizes corridor Light Perception engine message in CS stakes', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'check',
          skill: 'Perception',
          dc: 13,
          success: true,
          roll: { natural: 14, modifier: 0, total: 14 },
          message: 'Perception check 14 vs DC 13 — success. (Light — advantage)',
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'cs')).toMatch(
      /Test Vnímání: 14 proti ST 13 — úspěch.*Světlo — výhoda/,
    );
  });

  it('localizes a skill name when the engine beat has no translated message', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'check',
          skill: 'Persuasion',
          dc: 12,
          success: true,
          outcome: 'success',
          roll: { natural: 15, modifier: 2, total: 17 },
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'cs')).toBe('Přesvědčování 17 proti ST 12 — úspěch');
  });

  it('surfaces attack roll vs AC when check beats are absent', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          attack_roll: { natural: 8, modifier: 5, total: 13 },
          target_ac: 14,
          outcome: 'miss',
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'en')).toMatch(/Attack 13 vs AC 14 — miss/);
  });

  it('names the Magic Weapon bonus on the fight stakes line', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'shortsword',
          attack_roll: { natural: 14, modifier: 6, total: 20 },
          target_ac: 13,
          outcome: 'hit',
          item_attack_bonus: 1,
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'en')).toBe('Attack 20 (d20 +6, weapon +1) vs AC 13 — hit');
    expect(formatResolutionStakes(resolution, 'cs')).toContain('zbraň +1');
  });

  it('shows the enchanted swing when the enemy attack is recorded first', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 6, modifier: 3, total: 9 },
          target_ac: 13,
          outcome: 'miss',
        },
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'shortsword',
          attack_roll: { natural: 15, modifier: 6, total: 21 },
          target_ac: 12,
          outcome: 'hit',
          item_attack_bonus: 1,
        },
      ],
    };
    expect(formatResolutionStakes(resolution, 'en')).toBe(
      'Attack 21 (d20 +6, weapon +1) vs AC 12 — hit',
    );
  });

  it('pins hero stakes when combat_beat_focus matches a combined turn', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 6, modifier: 3, total: 9 },
          target_ac: 16,
          outcome: 'miss',
        },
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'longsword',
          attack_roll: { natural: 14, modifier: 5, total: 19 },
          target_ac: 13,
          outcome: 'hit',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 1, last_enemy_beat_index: 0 },
    };
    expect(formatResolutionStakes(resolution, 'en')).toBe('Attack 19 vs AC 13 — hit');
  });

  it('merges stakes ahead of HP delta', () => {
    expect(mergeTurnDeltaWithStakes('HP -2 (10/12)', 'Stealth 9 vs DC 13 — failure')).toBe(
      'Stealth 9 vs DC 13 — failure · HP -2 (10/12)',
    );
  });

  it('pins foe stakes when combat_beat_focus includes enemy swing', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'longsword',
          attack_roll: { natural: 14, modifier: 5, total: 19 },
          target_ac: 13,
          outcome: 'hit',
        },
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 6, modifier: 3, total: 9 },
          target_ac: 16,
          outcome: 'miss',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
    };
    expect(formatResolutionFoeStakes(resolution, 'en')).toBe('Foe: Attack 9 vs AC 16 — miss');
  });

  it('pins defend stakes and does not mislabel the foe swing as hero stakes', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        { kind: 'defend', actor: 'hero' },
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 8, modifier: 4, total: 12 },
          target_ac: 18,
          outcome: 'miss',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
    };
    expect(formatResolutionStakes(resolution, 'en')).toBe('Defensive stance');
    expect(formatResolutionFoeStakes(resolution, 'en')).toBe('Foe: Attack 12 vs AC 18 — miss');
    expect(mergeTurnDeltaWithCombatStakes('HP 12/12', resolution, 'en')).toBe(
      'Defensive stance · Foe: Attack 12 vs AC 18 — miss · HP 12/12',
    );
  });

  it('pins movement stakes and does not mislabel the foe swing as hero stakes', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'movement',
          actor: 'hero',
          distance_ft: { from: 5, to: 15 },
        },
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 6, modifier: 3, total: 9 },
          target_ac: 16,
          outcome: 'miss',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
    };
    expect(formatResolutionStakes(resolution, 'en')).toBe('Distance 5 → 15 ft');
    expect(formatResolutionFoeStakes(resolution, 'en')).toBe('Foe: Attack 9 vs AC 16 — miss');
    expect(mergeTurnDeltaWithCombatStakes('HP -1 (11/12)', resolution, 'en')).toBe(
      'Distance 5 → 15 ft · Foe: Attack 9 vs AC 16 — miss · HP -1 (11/12)',
    );
  });

  it('mergeTurnDeltaWithCombatStakes includes hero and foe before HP delta', () => {
    const resolution: TurnResolution = {
      status: 'resolved',
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'longsword',
          attack_roll: { natural: 14, modifier: 5, total: 19 },
          target_ac: 13,
          outcome: 'hit',
        },
        {
          kind: 'attack',
          actor: 'enemy',
          attack_roll: { natural: 17, modifier: 3, total: 20 },
          target_ac: 16,
          outcome: 'hit',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
    };
    expect(mergeTurnDeltaWithCombatStakes('HP -3 (9/12)', resolution, 'en')).toBe(
      'Attack 19 vs AC 13 — hit · Foe: Attack 20 vs AC 16 — hit · HP -3 (9/12)',
    );
  });
});
