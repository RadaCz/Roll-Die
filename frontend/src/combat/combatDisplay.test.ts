import { describe, expect, it } from 'vitest';
import type { Character, JournalEvent } from '../types';
import {
  canonicalPlayLocation,
  combatAtmosphereLine,
  combatFirstFightClassTip,
  combatIntroProse,
  latestCombatWasTriggeredBySurveyRoll,
  isFirstCombatEncounter,
  isPreStrikeCombatBeat,
} from './combatDisplay';

const base: Character = {
  id: '1',
  name: 'Grath',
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
  inventory: [],
  location: 'The Underground River',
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

describe('combatDisplay', () => {
  it('uses character.location as canonical play location', () => {
    expect(canonicalPlayLocation(base)).toBe('The Underground River');
    expect(combatAtmosphereLine(base, 'en')).toContain('The Underground River');
    expect(combatAtmosphereLine(base, 'en')).not.toContain('Sunken Corridor');
  });

  it('keeps atmosphere aligned with hero location (not stale journal place names)', () => {
    const wrongJournalLocation = 'The Sunken Corridor';
    const atmosphere = combatAtmosphereLine(
      { ...base, location: 'The Underground River' },
      'en',
    );
    expect(atmosphere).toContain('The Underground River');
    expect(atmosphere).not.toContain(wrongJournalLocation);
  });

  it('detects pre-strike vs post-strike combat beats', () => {
    const spawn: JournalEvent[] = [
      {
        id: 1,
        character_id: '1',
        action: 'search',
        result: 'An enemy appears: Goblin scout (7 HP).\n\nInitiative: you 14 (DEX), Goblin scout 11 (DEX).',
        created_at: new Date().toISOString(),
      },
    ];
    expect(isPreStrikeCombatBeat(spawn)).toBe(true);

    const afterAttack: JournalEvent[] = [
      ...spawn,
      {
        id: 2,
        character_id: '1',
        action: 'attack Goblin scout',
        result: 'Steel rings.\n\nAttack roll: 15 — hit.',
        created_at: new Date().toISOString(),
      },
    ];
    expect(isPreStrikeCombatBeat(afterAttack)).toBe(false);

    const openedByTheStrike: JournalEvent[] = [
      {
        id: 3,
        character_id: '1',
        action: 'attack the skeleton',
        result: 'An enemy appears: Rattling skeleton.\n\nInitiative: you 12 (DEX), Rattling skeleton 8 (DEX). You act first.\n\nAttack with shortsword: 9 (d20 +6) — miss.',
        created_at: new Date().toISOString(),
      },
    ];
    expect(isPreStrikeCombatBeat(openedByTheStrike)).toBe(false);
  });

  it('recognizes the first encounter from persisted journal entries', () => {
    const firstEncounter: JournalEvent[] = [
      {
        id: 1,
        action: 'search',
        result: 'An enemy appears: Goblin scout (7 HP).',
        created_at: new Date().toISOString(),
      },
    ];
    const laterEncounter = [
      ...firstEncounter,
      {
        id: 5,
        action: 'investigate relic',
        result: 'An enemy appears: Crypt shadow (18 HP).',
        created_at: new Date().toISOString(),
      },
    ];
    expect(isFirstCombatEncounter(firstEncounter)).toBe(true);
    expect(isFirstCombatEncounter(laterEncounter)).toBe(false);
    expect(isFirstCombatEncounter([])).toBe(false);
  });

  it('treats an attack-opened first fight as the debut encounter', () => {
    const attackOpened: JournalEvent[] = [
      {
        id: 2,
        action: 'attack goblin scout',
        result: 'Initiative: you 14 (DEX), Goblin scout 11 (DEX). You act first.',
        created_at: new Date().toISOString(),
      },
    ];
    const secondFight = [
      ...attackOpened,
      {
        id: 8,
        action: 'explore',
        result: 'An enemy appears: Goblin scout (7 HP).\nInitiative: you 10 (DEX), Goblin scout 12 (DEX). Goblin scout acts first.',
        created_at: new Date().toISOString(),
      },
    ];
    expect(isFirstCombatEncounter(attackOpened)).toBe(true);
    expect(isFirstCombatEncounter(secondFight)).toBe(false);
  });

  it('connects a natural survey roll of 1 to combat without mislabeling a forced noise encounter', () => {
    const naturalSpawn: JournalEvent = {
      id: 1,
      action: 'search The Whispering Cellar',
      result: 'Exploration roll: 1 on a six-sided die.\n\nAn enemy appears: Goblin scout (7 HP).',
      created_at: new Date().toISOString(),
    };
    expect(latestCombatWasTriggeredBySurveyRoll([naturalSpawn])).toBe(true);

    const forcedSpawn: JournalEvent = {
      id: 2,
      action: 'search The Whispering Cellar',
      result: 'The grinding noise from forcing the panel still hangs in the air — something stirs in response to your next step.\n\nExploration roll: 1 on a six-sided die.\n\nAn enemy appears: Goblin scout (7 HP).',
      created_at: new Date().toISOString(),
    };
    expect(latestCombatWasTriggeredBySurveyRoll([forcedSpawn])).toBe(false);
    expect(latestCombatWasTriggeredBySurveyRoll([naturalSpawn, forcedSpawn])).toBe(false);
    expect(latestCombatWasTriggeredBySurveyRoll([naturalSpawn, forcedSpawn, naturalSpawn])).toBe(true);
    expect(latestCombatWasTriggeredBySurveyRoll([])).toBe(false);
  });

  it('names each MVP class on the debut fight intro', () => {
    const t = (value: string) => value;
    expect(combatFirstFightClassTip({ ...base, character_class: 'fighter' }, t)).toMatch(/Fighter/i);
    expect(combatFirstFightClassTip({ ...base, character_class: 'rogue', level: 1 }, t)).toMatch(/2nd level/i);
    expect(combatFirstFightClassTip({ ...base, character_class: 'rogue', level: 2 }, t)).toMatch(/Hide/i);
    expect(combatFirstFightClassTip({ ...base, character_class: 'cleric' }, t)).toMatch(/Spells/i);
    expect(combatFirstFightClassTip({ ...base, character_class: 'wizard' }, t)).toMatch(/Fire Bolt/i);
  });

  it('writes distinct intro prose in CS and EN using foe and location', () => {
    const cs = combatIntroProse(base, 'cs');
    const en = combatIntroProse(base, 'en');
    expect(cs).toContain('Gobliní zvěd');
    expect(cs).toContain('Podzemní řeka');
    expect(cs).not.toMatch(/Strike|with your weapon/i);
    expect(en).toContain('Goblin scout');
    expect(en).toContain('The Underground River');
  });
});
