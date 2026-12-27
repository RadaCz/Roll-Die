import { describe, expect, it } from 'vitest';
import type { Character, Spell } from '../types';
import { buildReactionWindowHint, buildTacticalCombatHint } from './combatTacticalHint';

const identityT = (key: string) => key;

const base: Character = {
  id: '1',
  name: 'Test',
  race: 'human',
  character_class: 'fighter',
  abilities: {},
  level: 1,
  hp: 12,
  max_hp: 12,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: true,
  combat_turn: 'player',
  combatant: { name: 'Kobold skirmisher', hp: 5, max_hp: 5, armor_class: 12 },
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'str',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
  speed: 30,
  combat_flags: {},
  combat_tactics: {
    distance_ft: 60,
    movement_remaining_ft: 30,
    speed_ft: 30,
    weapon_range: {
      can_attack: false,
      weapon_key: 'longsword',
      weapon_type: 'melee',
      normal_ft: 5,
    },
  },
};

const fireBoltSpell: Spell = {
  name: 'Fire Bolt',
  level: 0,
  school: 'evocation',
  text: '',
  effect_modeled: true,
};

describe('buildTacticalCombatHint', () => {
  it('explains kobold 60 ft melee closure with sprint when action available', () => {
    const hint = buildTacticalCombatHint(base, 'en', identityT, []);
    expect(hint?.summary).toBe('Advance 15 ft, or Sprint.');
    expect(hint?.detail).toMatch(/sprint adds 30 ft/);
    expect(hint?.detail).toMatch(/can reach melee/);
  });

  it('notes action spent when closure impossible without sprint', () => {
    const spent: Character = {
      ...base,
      combat_flags: { action_used: true },
    };
    const hint = buildTacticalCombatHint(spent, 'en', identityT, []);
    expect(hint?.detail).toMatch(/move and sprint not enough/);
    expect(hint?.detail).toContain('action spent — sprint unavailable');
    expect(hint?.detail).not.toMatch(/sprint adds/);
    expect(hint?.summary).toMatch(/Still .+ short of melee/);
  });

  it('reports gap when move plus sprint insufficient', () => {
    const far: Character = {
      ...base,
      combat_tactics: {
        ...base.combat_tactics!,
        distance_ft: 120,
        movement_remaining_ft: 30,
        speed_ft: 30,
      },
    };
    const hint = buildTacticalCombatHint(far, 'en', identityT, []);
    expect(hint?.detail).toMatch(/move and sprint not enough/);
    expect(hint?.detail).toMatch(/55 ft left/);
    expect(hint?.summary).toMatch(/Still .+ short of melee/);
  });

  it('when move is zero but sprint can close gap, recommends sprint', () => {
    const noMove: Character = {
      ...base,
      combat_tactics: {
        ...base.combat_tactics!,
        distance_ft: 25,
        movement_remaining_ft: 0,
      },
    };
    const hint = buildTacticalCombatHint(noMove, 'en', identityT, []);
    expect(hint?.summary).toBe('Sprint to reach melee.');
    expect(hint?.detail).toMatch(/can reach melee/);
  });

  it('interpolates spell name in Czech tactical summary', () => {
    const csT = (key: string) => {
      const map: Record<string, string> = {
        'Cast {spell} from here.': 'Můžeš použít {spell} i z této vzdálenosti.',
        'Wait for the enemy turn.': 'Počkej na tah nepřítele.',
      };
      return map[key] ?? key;
    };
    const wizard: Character = {
      ...base,
      character_class: 'wizard',
      combat_tactics: {
        ...base.combat_tactics!,
        spells: [{ name: 'Fire Bolt', range_ft: 120, can_cast: true }],
      },
    };
    const hint = buildTacticalCombatHint(wizard, 'cs', csT, [fireBoltSpell]);
    expect(hint?.summary).toMatch(/Můžeš použít .+ i z této vzdálenosti\./);
    expect(hint?.summary).not.toContain('{spell}');
  });

  it('recommends spell only when API can_cast and catalog modeled', () => {
    const wizard: Character = {
      ...base,
      character_class: 'wizard',
      combat_tactics: {
        ...base.combat_tactics!,
        spells: [{ name: 'Fire Bolt', range_ft: 120, can_cast: true }],
      },
    };
    const hint = buildTacticalCombatHint(wizard, 'en', identityT, [fireBoltSpell]);
    expect(hint?.summary).toBe('Cast Fire Bolt from here.');
    expect(hint?.detail).toMatch(/cast Fire Bolt at range/i);
  });

  it('does not invent spells when can_cast but no catalog entry', () => {
    const wizard: Character = {
      ...base,
      character_class: 'wizard',
      combat_tactics: {
        ...base.combat_tactics!,
        spells: [{ name: 'Fire Bolt', range_ft: 120, can_cast: true }],
      },
    };
    const hint = buildTacticalCombatHint(wizard, 'en', identityT, []);
    expect(hint?.detail).toMatch(/Combat hint: foe/);
    expect(hint?.summary).not.toMatch(/cast at range/);
    expect(hint?.summary).not.toMatch(/Fire Bolt/i);
  });

  it('returns safe fallback when combat_tactics missing', () => {
    const noTactics: Character = { ...base, combat_tactics: undefined };
    expect(buildTacticalCombatHint(noTactics, 'en', identityT, [])?.summary).toBe(
      'Combat tactics unavailable. Use movement and range actions below.',
    );
  });

  it('coaches disengage before step back when in melee reach', () => {
    const melee: Character = {
      ...base,
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const hint = buildTacticalCombatHint(melee, 'en', identityT, []);
    expect(hint?.summary).toMatch(/opportunity attack/i);
    expect(hint?.summary).toMatch(/Disengage/i);
  });

  it('coaches spell ranged disadvantage when engine pins disadvantage_reason on spell row', () => {
    const wizardMelee: Character = {
      ...base,
      character_class: 'wizard',
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'quarterstaff' },
        spells: [
          {
            name: 'Fire Bolt',
            range_ft: 120,
            can_cast: true,
            disadvantage_reason: 'ranged in melee',
          },
        ],
      },
    };
    const catalog = [
      { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
    ];
    const hint = buildTacticalCombatHint(wizardMelee, 'en', identityT, catalog);
    expect(hint?.summary).toMatch(/Fire Bolt/i);
    expect(hint?.summary).toMatch(/disadvantage/i);
  });

  it('coaches heavy-weapon disadvantage when engine pins it on weapon_range', () => {
    const halflingArcher: Character = {
      ...base,
      race: 'halfling',
      combat_tactics: {
        distance_ft: 60,
        movement_remaining_ft: 30,
        speed_ft: 25,
        weapon_range: {
          can_attack: true,
          normal_ft: 150,
          weapon_key: 'longbow',
          disadvantage_reason: 'heavy weapon',
        },
      },
    };
    const hint = buildTacticalCombatHint(halflingArcher, 'en', identityT, []);
    expect(hint?.summary).toMatch(/disadvantage/i);
    expect(hint?.summary).toMatch(/heavy|Small/i);
  });

  it('skips OA retreat coaching when engine clears foe_opportunity_attack_risk', () => {
    const afterGrasp: Character = {
      ...base,
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        foe_opportunity_attack_risk: false,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    expect(buildTacticalCombatHint(afterGrasp, 'en', identityT, [])).toBeNull();
  });

  it('suppresses melee retreat hint during a pending reaction window', () => {
    const reaction: Character = {
      ...base,
      combat_turn: 'reaction',
      combat_reaction_pending: { kind: 'shield_vs_attack' },
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5 },
      },
    };
    expect(buildTacticalCombatHint(reaction, 'en', identityT, [])).toBeNull();
  });

  it('coaches Bell Chorus melee when boss_phase is 2', () => {
    const bellChorus: Character = {
      ...base,
      combatant: {
        name: 'Bell Warden',
        hp: 20,
        max_hp: 38,
        armor_class: 16,
        boss_phase: 2,
        template_key: 'bell_warden',
      },
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5 },
      },
    };
    const hint = buildTacticalCombatHint(bellChorus, 'en', identityT, []);
    expect(hint?.summary).toMatch(/Bell Chorus/i);
  });

  it('surfaces weakness advantage on Bell Warden melee', () => {
    const weakness: Character = {
      ...base,
      combat_flags: { bell_warden_weakness_advantage: true },
      combatant: {
        name: 'Bell Warden',
        hp: 30,
        max_hp: 38,
        armor_class: 16,
        boss_phase: 1,
        template_key: 'bell_warden',
      },
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5 },
      },
    };
    const hint = buildTacticalCombatHint(weakness, 'en', identityT, []);
    expect(hint?.summary).toMatch(/advantage/i);
  });
});

describe('buildReactionWindowHint', () => {
  const wizardShield: Character = {
    ...base,
    combat_turn: 'reaction',
    combat_reaction_pending: { kind: 'shield_vs_attack' },
    known_spells: ['Shield'],
    spell_slots: { '1': 2 },
  };

  it('coaches Shield vs decline when wizard can cast', () => {
    const hint = buildReactionWindowHint(wizardShield, identityT);
    expect(hint?.summary).toMatch(/Shield/i);
    expect(hint?.detail).toMatch(/spell slot/i);
  });

  it('explains blocked Shield when no slot', () => {
    const hint = buildReactionWindowHint(
      { ...wizardShield, spell_slots: { '1': 0 } },
      identityT,
    );
    expect(hint?.summary).toMatch(/unavailable/i);
    expect(hint?.detail).toMatch(/level 1\+/i);
  });

  it('coaches Uncanny Dodge for rogue L5', () => {
    const hint = buildReactionWindowHint(
      {
        ...base,
        character_class: 'rogue',
        level: 5,
        combat_turn: 'reaction',
        combat_reaction_pending: { kind: 'uncanny_dodge_vs_attack' },
        uncanny_dodge_available: true,
      },
      identityT,
    );
    expect(hint?.summary).toMatch(/Uncanny Dodge/i);
  });
});