import { describe, expect, it } from 'vitest';
import { formatWizardSpeedFt } from '../character/wizardDisplay';
import {
  buildCombatActionDeck,
  buildCombatActions,
  castSpellAction,
  hasHealingPotion,
  hasMutedBrassDust,
  isPlayerCombatTurn,
  lastCombatBeat,
  lastPlayerResolutionCombatBeat,
  modeledCombatSpells,
} from './combatActions';
import type { Character, JournalEvent, Spell } from '../types';

const t = (s: string) => s;

const fighter: Character = {
  id: '1',
  name: 'A',
  race: 'human',
  character_class: 'fighter',
  abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
  level: 1,
  hp: 10,
  max_hp: 12,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: ['Healing potion'],
  location: 'The Whispering Cellar',
  in_combat: true,
  combat_turn: 'player',
  combatant: { name: 'Goblin scout', hp: 4, max_hp: 7, armor_class: 13 },
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
};

const spells: Spell[] = [
  { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
  { name: 'Shield', level: 1, school: 'abjuration', text: '', effect_modeled: false },
];

describe('combatActions', () => {
  it('detects player vs enemy turn', () => {
    expect(isPlayerCombatTurn(fighter)).toBe(true);
    expect(isPlayerCombatTurn({ ...fighter, combat_turn: 'enemy' })).toBe(false);
  });

  it('uses Czech attack descriptions without English templates', () => {
    const deck = buildCombatActionDeck(fighter, spells, t, 'cs');
    const attack = deck.main.find(a => a.id === 'attack');
    expect(attack?.description).toContain('Goblin scout');
    expect(attack?.description).not.toMatch(/Strike|with your weapon/i);
  });

  it('offers Sprint action in tactics when player turn and action available', () => {
    const deck = buildCombatActionDeck(fighter, spells, t);
    const sprint = deck.tactics.find(a => a.id === 'sprint');
    expect(sprint?.action).toBe('sprint');
    expect(sprint?.disabled).toBe(false);
    expect(sprint?.economySlot).toBe('action');
    const spent = buildCombatActionDeck(
      { ...fighter, combat_flags: { action_used: true, bonus_action_used: false } },
      spells,
      t,
    ).tactics.find(a => a.id === 'sprint');
    expect(spent?.disabled).toBe(true);
  });

  it('shows Czech Sprint description in meters', () => {
    const csT = (s: string) => ({
      'Action: gain {distance} more movement this turn.': 'Akce: získáš dalších {distance} pohybu v tomto tahu.',
      Sprint: 'Sprint',
    }[s] ?? s);
    const deck = buildCombatActionDeck(fighter, spells, csT, 'cs');
    const sprint = deck.tactics.find(a => a.id === 'sprint');
    expect(sprint?.description).toBe(
      `Akce: získáš dalších ${formatWizardSpeedFt(30, 'cs')} pohybu v tomto tahu.`,
    );
    expect(sprint?.icon).toBe('sprint');
  });

  it('orders tactics advance, step back, sprint, disengage, defend', () => {
    const ids = buildCombatActionDeck(fighter, spells, t).tactics.map(a => a.id);
    expect(ids.slice(0, 5)).toEqual(['advance', 'step_back', 'sprint', 'disengage', 'defend']);
  });

  it('surfaces Out of melee chips on attack and advance when weapon cannot reach', () => {
    const outOfReach: Character = {
      ...fighter,
      combat_tactics: {
        distance_ft: 60,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: false, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const deck = buildCombatActionDeck(outOfReach, spells, s => s);
    const attack = deck.main.find(a => a.id === 'attack');
    const advance = deck.tactics.find(a => a.id === 'advance');
    expect(attack?.disabled).toBe(true);
    expect(attack?.statusChip).toEqual({ label: 'Out of melee', tone: 'warn' });
    expect(advance?.statusChip).toEqual({ label: 'Out of melee', tone: 'warn' });
    expect(advance?.disabled).toBe(false);
  });

  it('prioritizes disengage before step back when opportunity attack risk in melee', () => {
    const melee: Character = {
      ...fighter,
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const ids = buildCombatActionDeck(melee, spells, t).tactics.map(a => a.id);
    expect(ids.slice(0, 5)).toEqual(['advance', 'disengage', 'step_back', 'sprint', 'defend']);
    const stepBack = buildCombatActionDeck(melee, spells, t).tactics.find(a => a.id === 'step_back');
    expect(stepBack?.description).toMatch(/opportunity attack/i);
    expect(stepBack?.domData?.['data-oa-risk']).toBe('true');
  });

  it('trusts engine foe_opportunity_attack_risk=false over melee reach heuristics', () => {
    const safeRetreat: Character = {
      ...fighter,
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        foe_opportunity_attack_risk: false,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const ids = buildCombatActionDeck(safeRetreat, spells, t).tactics.map(a => a.id);
    expect(ids.slice(0, 5)).toEqual(['advance', 'step_back', 'sprint', 'disengage', 'defend']);
    const stepBack = buildCombatActionDeck(safeRetreat, spells, t).tactics.find(
      a => a.id === 'step_back',
    );
    expect(stepBack?.description).not.toMatch(/opportunity attack/i);
    expect(stepBack?.domData?.['data-oa-risk']).toBe('false');
  });

  it('marks disengage tactic active when engine sets disengaged flag', () => {
    const disengaged: Character = {
      ...fighter,
      combat_flags: { disengaged: true },
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 30,
        speed_ft: 30,
        foe_opportunity_attack_risk: false,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    const disengage = buildCombatActionDeck(disengaged, spells, t).tactics.find(a => a.id === 'disengage');
    expect(disengage?.domData?.['data-disengage-active']).toBe('true');
    expect(disengage?.description).toMatch(/disengage active/i);
  });

  it('puts flee on the main combat row', () => {
    const deck = buildCombatActionDeck(fighter, spells, t);
    expect(deck.main.map(a => a.id)).toEqual(['attack', 'abilities', 'items', 'flee']);
    expect(deck.tactics.some(a => a.id === 'flee')).toBe(false);
  });

  it('disables spells whose casting time cannot complete during combat', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric' as const,
      spell_slots: { 2: 1 },
      max_spell_slots: { 2: 1 },
      known_spells: ['Prayer of Healing'],
      prepared_spells: ['Prayer of Healing'],
    };
    const deck = buildCombatActionDeck(
      cleric,
      [{ name: 'Prayer of Healing', level: 2, school: 'evocation', text: '', effect_modeled: true, casting_time: '10 minutes' }],
      t,
    );
    const prayer = deck.abilityActions.find(action => action.id === 'spell-Prayer of Healing');
    expect(prayer?.disabled).toBe(true);
    expect(prayer?.disabledReason).toBe('This spell takes too long to cast during combat.');
  });

  it('labels Destroy Undead for level 5+ cleric against undead', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric',
      level: 5,
      channel_divinity_available: true,
      destroy_undead_available: true,
      combatant: { name: 'Skeleton', hp: 10, max_hp: 13, armor_class: 13 },
    };
    const turn = buildCombatActionDeck(cleric, spells, t).classPowerActions.find(a => a.id === 'turn_undead');
    expect(turn?.label).toBe('Destroy Undead');
    expect(turn?.action).toBe('turn undead');
  });

  it('offers Turn Undead against crypt shadow at level 2+', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric',
      level: 2,
      channel_divinity_available: true,
      destroy_undead_available: false,
      combatant: { name: 'Echo shadow', hp: 16, max_hp: 16, armor_class: 12 },
    };
    const turn = buildCombatActionDeck(cleric, spells, t).classPowerActions.find(a => a.id === 'turn_undead');
    expect(turn?.label).toBe('Turn Undead');
  });

  it('hides Channel Divinity at cleric level 1', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric',
      level: 1,
      channel_divinity_available: true,
      combatant: { name: 'Echo shadow', hp: 16, max_hp: 16, armor_class: 12 },
    };
    const powers = buildCombatActionDeck(cleric, spells, t).classPowerActions;
    expect(powers.some(a => a.id === 'turn_undead' || a.id === 'preserve_life')).toBe(false);
  });

  it('uses explicit combat target in attack action', () => {
    const deck = buildCombatActionDeck(fighter, spells, t, 'en', 'Custom foe');
    expect(deck.main.find(a => a.id === 'attack')?.action).toBe('attack Custom foe');
  });

  it('rogue keeps bonus Dash in abilities and Sprint in tactics', () => {
    const rogue = {
      ...fighter,
      character_class: 'rogue' as const,
      level: 2,
    };
    const deck = buildCombatActionDeck(rogue, spells, t);
    expect(deck.classPowerActions.some(a => a.id === 'cunning_dash' && a.economySlot === 'bonus')).toBe(true);
    expect(deck.tactics.some(a => a.id === 'sprint')).toBe(true);
  });

  it('rogue offers Hide bonus action at level 1 without Cunning Dash', () => {
    const rogue = {
      ...fighter,
      character_class: 'rogue' as const,
      level: 1,
    };
    const deck = buildCombatActionDeck(rogue, spells, t);
    expect(deck.classPowerActions.some(a => a.id === 'hide' && a.economySlot === 'bonus')).toBe(true);
    expect(deck.classPowerActions.some(a => a.id === 'cunning_dash')).toBe(false);
    const afterAction = buildCombatActionDeck(
      { ...rogue, combat_flags: { action_used: true, bonus_action_used: false } },
      spells,
      t,
    );
    const hide = afterAction.classPowerActions.find(a => a.id === 'hide');
    expect(hide?.economySlot).toBe('bonus');
    expect(hide?.disabled).toBe(false);
  });

  it('builds combat deck with tactics and potion panel', () => {
    const deck = buildCombatActionDeck(fighter, spells, t);
    expect(deck.main).toHaveLength(4);
    expect(deck.tactics.find(a => a.id === 'disengage')?.action).toBe('disengage');
    expect(deck.tactics.find(a => a.id === 'advance')?.action).toBe('advance 15 ft');
    expect(deck.itemActions.find(a => a.id === 'potion')?.disabled).toBe(false);
    expect(hasHealingPotion({ ...fighter, inventory: [] })).toBe(false);
    expect(buildCombatActionDeck({ ...fighter, inventory: [] }, spells, t).itemActions[0]?.disabled).toBe(true);
  });

  it('surfaces muted brass dust in the item panel and charges the main action', () => {
    const dustOnly = { ...fighter, inventory: ['Muted brass dust'] };
    const deck = buildCombatActionDeck(dustOnly, spells, t);
    const dust = deck.itemActions.find(a => a.id === 'muted_brass_dust');

    expect(hasMutedBrassDust(dustOnly)).toBe(true);
    expect(dust).toMatchObject({
      kind: 'item',
      action: 'use muted brass dust',
      economySlot: 'action',
      disabled: false,
    });
    expect(deck.main.find(a => a.id === 'items')?.description).toBe(
      'Sift muted brass dust over your gear.',
    );

    const spent = buildCombatActionDeck(
      { ...dustOnly, combat_flags: { action_used: true } },
      spells,
      t,
    ).itemActions.find(a => a.id === 'muted_brass_dust');
    expect(spent?.disabled).toBe(true);
    expect(spent?.disabledReason).toBe('You already used your action this turn.');
  });

  it('disables attack on enemy turn', () => {
    const deck = buildCombatActionDeck({ ...fighter, combat_turn: 'enemy' }, spells, t);
    expect(deck.main.every(a => a.disabled)).toBe(true);
    expect(deck.tactics).toHaveLength(0);
  });

  it('offers End turn when action and bonus are both spent (fighter second wind + attack)', () => {
    const spent = {
      ...fighter,
      level: 3,
      combat_flags: { action_used: true, bonus_action_used: true },
    };
    const deck = buildCombatActionDeck(spent, spells, t);
    expect(deck.endTurn?.disabled).toBe(false);
    expect(deck.endTurn?.action).toBe('end turn');
    expect(deck.main.find(a => a.id === 'attack')?.disabled).toBe(true);
  });

  it('offers voluntary End turn during an unused player turn', () => {
    const deck = buildCombatActionDeck(fighter, spells, t);
    expect(deck.endTurn?.disabled).toBe(false);
    expect(deck.endTurn?.action).toBe('end turn');
    expect(deck.main.find(a => a.id === 'attack')?.disabled).toBe(false);
  });

  it('does not offer End turn while a reaction is pending', () => {
    const deck = buildCombatActionDeck({
      ...fighter,
      combat_turn: 'reaction',
      combat_reaction_pending: { kind: 'shield_vs_attack' },
    }, spells, t);
    expect(deck.endTurn).toBeUndefined();
  });

  it('filters modeled combat spells for wizard', () => {
    const wizard = {
      ...fighter,
      known_spells: ['Fire Bolt', 'Shield'],
      prepared_spells: ['Fire Bolt'],
    };
    expect(modeledCombatSpells(wizard, spells).map(s => s.name)).toEqual(['Fire Bolt']);
  });

  it('disables leveled spells when no spell slots remain', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric',
      known_spells: ['Sacred Flame', 'Healing Word', 'Bless'],
      prepared_spells: ['Sacred Flame', 'Healing Word', 'Bless'],
      spell_slots: { '1': 0 },
      max_spell_slots: { '1': 2 },
    };
    const deck = buildCombatActionDeck(cleric, [
      { name: 'Sacred Flame', level: 0, school: 'evocation', text: '', effect_modeled: true },
      { name: 'Healing Word', level: 1, school: 'evocation', text: '', effect_modeled: true },
      { name: 'Bless', level: 1, school: 'enchantment', text: '', effect_modeled: true },
    ], t);
    expect(deck.abilityActions.find(a => a.id === 'spell-Sacred Flame')?.disabled).toBe(false);
    expect(deck.abilityActions.find(a => a.id === 'spell-Healing Word')?.disabled).toBe(true);
    expect(deck.abilityActions.find(a => a.id === 'spell-Bless')?.disabled).toBe(true);
  });

  it('surfaces engine spell melee disadvantage on cast tile description', () => {
    const wizard = {
      ...fighter,
      known_spells: ['Fire Bolt'],
      prepared_spells: ['Fire Bolt'],
      combat_distance_ft: 5,
      combat_tactics: {
        distance_ft: 5,
        spells: [
          {
            name: 'Fire Bolt',
            range_ft: 120,
            can_cast: true,
            disadvantage_reason: 'ranged in melee',
          },
        ],
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'quarterstaff' },
      },
    };
    const fireBolt = buildCombatActionDeck(wizard, spells, t).abilityActions.find(
      a => a.id === 'spell-Fire Bolt',
    );
    expect(fireBolt?.disabled).toBe(false);
    expect(fireBolt?.description).toMatch(/disadvantage|nevýhod/i);
  });

  it('disables heal spells at full health per combat_tactics', () => {
    const cleric = {
      ...fighter,
      class_name: 'cleric',
      hp: 24,
      max_hp: 24,
      known_spells: ['Healing Word', 'Cure Wounds', 'Sacred Flame'],
      prepared_spells: ['Healing Word', 'Cure Wounds', 'Sacred Flame'],
      combat_tactics: {
        distance_ft: 5,
        spells: [
          { name: 'Sacred Flame', range_ft: 60, can_cast: true },
          {
            name: 'Cure Wounds',
            range_ft: null,
            can_cast: false,
            denial: 'You are already at full health.',
          },
          {
            name: 'Healing Word',
            range_ft: null,
            can_cast: false,
            denial: 'You are already at full health.',
          },
        ],
      },
    };
    const deck = buildCombatActionDeck(
      cleric,
      [
        { name: 'Sacred Flame', level: 0, school: 'evocation', text: '', effect_modeled: true },
        { name: 'Cure Wounds', level: 1, school: 'evocation', text: '', effect_modeled: true },
        { name: 'Healing Word', level: 1, school: 'evocation', text: '', effect_modeled: true },
      ],
      t,
      'cs',
    );
    expect(deck.abilityActions.find(a => a.id === 'spell-Sacred Flame')?.disabled).toBe(false);
    const cure = deck.abilityActions.find(a => a.id === 'spell-Cure Wounds');
    expect(cure?.disabled).toBe(true);
    expect(cure?.disabledReason).toMatch(/full health/i);
  });

  it('disables leveled action spells after bonus-action spell per combat_tactics', () => {
    const cleric = {
      ...fighter,
      class_name: 'cleric',
      known_spells: ['Healing Word', 'Cure Wounds', 'Sacred Flame'],
      prepared_spells: ['Healing Word', 'Cure Wounds', 'Sacred Flame'],
      spell_slots: { '1': 2 },
      combat_tactics: {
        distance_ft: 5,
        spells: [
          { name: 'Sacred Flame', range_ft: 60, can_cast: true },
          {
            name: 'Cure Wounds',
            range_ft: null,
            can_cast: false,
            denial:
              'After a bonus-action spell, you may only cast a cantrip with your action this turn.',
          },
        ],
      },
    };
    const deck = buildCombatActionDeck(
      cleric,
      [
        { name: 'Sacred Flame', level: 0, school: 'evocation', text: '', effect_modeled: true },
        { name: 'Cure Wounds', level: 1, school: 'evocation', text: '', effect_modeled: true },
      ],
      t,
      'cs',
    );
    expect(deck.abilityActions.find(a => a.id === 'spell-Sacred Flame')?.disabled).toBe(false);
    const cure = deck.abilityActions.find(a => a.id === 'spell-Cure Wounds');
    expect(cure?.disabled).toBe(true);
    expect(cure?.disabledReason).toMatch(/trik|cantrip/i);
  });

  it('disables leveled spells when combat_tactics denies inadequate slot level', () => {
    const wizard = {
      ...fighter,
      known_spells: ['Fire Bolt', 'Scorching Ray'],
      prepared_spells: ['Fire Bolt', 'Scorching Ray'],
      spell_slots: { '1': 1, '2': 0 },
      max_spell_slots: { '1': 2, '2': 1 },
      combat_tactics: {
        distance_ft: 60,
        spells: [
          { name: 'Fire Bolt', range_ft: 120, can_cast: true },
          {
            name: 'Scorching Ray',
            range_ft: 120,
            can_cast: false,
            denial: 'You have no level 2 spell slots available.',
          },
        ],
      },
    };
    const deck = buildCombatActionDeck(
      wizard,
      [
        { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
        { name: 'Scorching Ray', level: 2, school: 'evocation', text: '', effect_modeled: true },
      ],
      t,
    );
    expect(deck.abilityActions.find(a => a.id === 'spell-Fire Bolt')?.disabled).toBe(false);
    const ray = deck.abilityActions.find(a => a.id === 'spell-Scorching Ray');
    expect(ray?.disabled).toBe(true);
    expect(ray?.disabledReason).toMatch(/level 2 spell slots|úroveň kouzla/i);
  });

  it('disables out-of-range modeled spells from combat_tactics.spells', () => {
    const wizard = {
      ...fighter,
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
    const deck = buildCombatActionDeck(wizard, spells, t, 'cs');
    const fireBolt = deck.abilityActions.find(a => a.id === 'spell-Fire Bolt');
    expect(fireBolt?.disabled).toBe(true);
    expect(fireBolt?.disabledReason).toContain(formatWizardSpeedFt(121, 'cs'));
  });

  it('builds cast action with target for damage spells', () => {
    expect(castSpellAction('Fire Bolt', 'Goblin scout')).toBe('cast Fire Bolt at Goblin scout');
    expect(castSpellAction('Shield', 'Goblin scout')).toBe('cast Shield');
  });

  it('picks last combat beat from journal', () => {
    const events: JournalEvent[] = [
      { id: 1, character_id: '1', action: 'search', result: 'Quiet.', created_at: new Date().toISOString() },
      { id: 2, character_id: '1', action: 'attack goblin', result: 'Steel rings.\n\nAttack roll: 15 — hit.', created_at: new Date().toISOString() },
    ];
    expect(lastCombatBeat(events)?.action).toMatch(/attack/);
  });

  it('lets the latest movement resolution replace the stale encounter story beat', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        character_id: '1',
        action: 'travel to The Vault of Echoes',
        result: 'New discovery: The vault descent opens.\n\nAn enemy appears: Kobold skirmisher (5 HP).',
        created_at: new Date().toISOString(),
        resolution: { beats: [{ kind: 'attack', actor: 'enemy', outcome: 'miss' }] },
      },
      {
        id: 2,
        character_id: '1',
        action: 'advance 15 ft',
        result: 'You advance 15 ft — now 45 ft from Kobold skirmisher. Movement remaining: 15 ft.',
        created_at: new Date().toISOString(),
        resolution: { beats: [{ kind: 'movement', actor: 'hero' }] },
      },
    ];

    expect(lastCombatBeat(events)?.action).toBe('advance 15 ft');
  });

  it('keeps last player resolution beat after foe counterattack', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        character_id: '1',
        action: 'cast Poison Spray at Goblin scout',
        result: 'Green vapour.',
        created_at: new Date().toISOString(),
        resolution: {
          beats: [
            {
              kind: 'spell_damage',
              subtype: 'saving_throw',
              actor: 'hero',
              spell_name: 'Poison Spray',
              poison_spray: true,
            },
          ],
        },
      },
      {
        id: 2,
        character_id: '1',
        action: 'Goblin scout attacks',
        result: 'A scimitar flashes.',
        created_at: new Date().toISOString(),
        resolution: {
          beats: [{ kind: 'attack', actor: 'enemy', outcome: 'hit' }],
        },
      },
    ];
    expect(lastCombatBeat(events)?.action).toMatch(/Goblin scout attacks/);
    expect(lastPlayerResolutionCombatBeat(events)?.action).toMatch(/Poison Spray/);
  });

  it('a new encounter closes the previous fight beat', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        character_id: '1',
        action: 'attack the kobold',
        result: 'The Underground River takes the swing.\n\nAttack roll: 9 vs AC 13 — miss.',
        created_at: new Date().toISOString(),
      },
      {
        id: 2,
        character_id: '1',
        action: 'travel to The Vault of Echoes',
        result: "New discovery: The vault's first descent tests every pilgrim.\n\nAn enemy appears: Kobold skirmisher (5 HP).",
        created_at: new Date().toISOString(),
      },
    ];
    const beat = lastCombatBeat(events);
    expect(beat?.action).toMatch(/Vault of Echoes/);
    expect(beat?.result).not.toMatch(/Underground River/);
  });

  it('legacy buildCombatActions flattens deck entries', () => {
    expect(buildCombatActions(fighter, spells, t).length).toBeGreaterThan(4);
  });

  it('paralyzed player turn exposes only Continue (end turn)', () => {
    const paralyzed = {
      ...fighter,
      conditions: [{ condition_id: 'paralyzed', source_id: 'ghoul' }],
    };
    const deck = buildCombatActionDeck(paralyzed, spells, t);
    expect(deck.main).toHaveLength(0);
    expect(deck.tactics).toHaveLength(0);
    expect(deck.paralyzedTurn?.message).toBe('You are paralyzed this turn and cannot act.');
    expect(deck.paralyzedTurn?.continue.label).toBe('Continue');
    expect(deck.paralyzedTurn?.continue.action).toBe('end turn');
    expect(deck.paralyzedTurn?.continue.disabled).toBe(false);
    expect(deck.tactics.some(a => a.id === 'sprint')).toBe(false);
  });

  it('shows Attack ×2 only when weapon_range attack_strokes is 2', () => {
    const dual: Character = {
      ...fighter,
      level: 5,
      extra_attack_available: true,
      combat_tactics: {
        weapon_range: { can_attack: true, normal_ft: 5, attack_strokes: 2 },
      },
    };
    const attackDual = buildCombatActionDeck(dual, spells, t).main.find(a => a.id === 'attack');
    expect(attackDual?.label).toBe('Attack ×2');

    const loading: Character = {
      ...dual,
      combat_tactics: {
        weapon_range: { can_attack: true, normal_ft: 80, attack_strokes: 1 },
      },
    };
    const attackSingle = buildCombatActionDeck(loading, spells, t).main.find(a => a.id === 'attack');
    expect(attackSingle?.label).toBe('Attack');
    expect(attackSingle?.description).not.toMatch(/Extra Attack/);
  });

  it('surfaces Divine Intervention for a level 10 cleric', () => {
    const cleric = {
      ...fighter,
      character_class: 'cleric',
      level: 10,
      divine_intervention_available: true,
      channel_divinity_available: false,
    };
    const deck = buildCombatActionDeck(cleric, spells, t);
    expect(deck.classPowerActions.some(a => a.id === 'divine_intervention' && !a.disabled)).toBe(true);
  });

  it('surfaces Second Wind on class power strip without opening spell panel', () => {
    const wind = {
      ...fighter,
      level: 3,
      second_wind_available: true,
    };
    const deck = buildCombatActionDeck(wind, spells, t);
    expect(deck.classPowerActions.some(a => a.id === 'second_wind' && !a.disabled)).toBe(true);
    expect(deck.abilityActions.every(a => a.kind === 'spell')).toBe(true);
  });

  it('disables cast spell hub when every modeled spell is economy-blocked', () => {
    const spent: Character = {
      ...fighter,
      known_spells: ['Fire Bolt'],
      prepared_spells: ['Fire Bolt'],
      combat_flags: { action_used: true, bonus_action_used: true },
    };
    const deck = buildCombatActionDeck(spent, spells, t);
    const castHub = deck.main.find(item => item.id === 'abilities');
    expect(castHub?.disabled).toBe(true);
    expect(castHub?.disabledReason).toMatch(/No spells you can cast/i);
  });

  it('Czech paralyzed turn copy', () => {
    const paralyzed = {
      ...fighter,
      conditions: [{ condition_id: 'paralyzed' }],
    };
    const cs = (key: string) =>
      ({
        'You are paralyzed this turn and cannot act.': 'Jsi paralyzovaný. Tento tah nemůžeš jednat.',
        Continue: 'Pokračovat',
        'Pass to the enemy when you are done acting.': 'Předej tah protivníkovi.',
      })[key] ?? key;
    const deck = buildCombatActionDeck(paralyzed, spells, cs, 'cs');
    expect(deck.paralyzedTurn?.message).toBe('Jsi paralyzovaný. Tento tah nemůžeš jednat.');
    expect(deck.paralyzedTurn?.continue.label).toBe('Pokračovat');
  });
});
