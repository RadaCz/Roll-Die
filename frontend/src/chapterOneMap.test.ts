import { describe, expect, it } from 'vitest';
import {
  firstHopToward,
  levelGateXpQuestTarget,
  mapLockReason,
  mapNodeState,
  routeOpen,
} from './chapterOneMap';
import type { Character, LocationReference } from './types';

const locations: LocationReference[] = [
  { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
  { name: 'The Sunken Corridor', connections: ['The Whispering Cellar', 'The Vault of Echoes'] },
  { name: 'The Vault of Echoes', connections: ['The Sunken Corridor'] },
];

const hero = {
  id: '1',
  location: 'The Whispering Cellar',
  visited_locations: ['The Whispering Cellar'],
  quest_flags: {},
} as Character;

describe('chapterOneMap', () => {
  it('opens Moonbroken Landing only after Green Hand quest or survey', () => {
    const reported = { caldus_warden_victory_reported: true };
    expect(routeOpen('The Moonbroken Landing', reported)).toBe(false);
    const reason = mapLockReason('The Moonbroken Landing', reported);
    expect(reason).toContain('Green Hand tolls');
    expect(routeOpen('The Moonbroken Landing', { ...reported, green_hand_quest_accepted: true })).toBe(true);
    expect(routeOpen('The Moonbroken Landing', { ...reported, moonbroken_landing_surveyed: true })).toBe(true);
  });

  it('locks the vault until Caldus reveals the route', () => {
    expect(routeOpen('The Vault of Echoes', {})).toBe(false);
    expect(routeOpen('The Vault of Echoes', { vault_hint_given: true })).toBe(false);
    expect(routeOpen('The Vault of Echoes', { vault_unlocked: true })).toBe(true);
  });

  it('keeps the cellar corridor locked until the panel opens', () => {
    expect(mapNodeState('The Sunken Corridor', hero, locations)).toBe('locked');
    const opened = {
      ...hero,
      quest_flags: { cellar_panel_opened: true },
    } as Character;
    expect(mapNodeState('The Sunken Corridor', opened, locations)).toBe('adjacent');
  });

  it('opens the Bell Warden pit for travel once the vault is unlocked (level is boss-only)', () => {
    const flags = { vault_unlocked: true };
    expect(routeOpen("The Bell Warden's Pit", flags)).toBe(true);
    const atVault = {
      ...hero,
      level: 2,
      location: 'The Vault of Echoes',
      visited_locations: ['The Whispering Cellar', 'The Vault of Echoes'],
      quest_flags: { vault_unlocked: true },
    } as Character;
    const vaultLocations: LocationReference[] = [
      { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
      { name: 'The Sunken Corridor', connections: ['The Whispering Cellar', 'The Vault of Echoes'] },
      { name: 'The Vault of Echoes', connections: ['The Sunken Corridor', "The Bell Warden's Pit"] },
      { name: "The Bell Warden's Pit", connections: ['The Vault of Echoes'] },
    ];
    expect(mapNodeState("The Bell Warden's Pit", atVault, vaultLocations)).toBe('adjacent');
  });

  it('shows later gated locations as locked instead of hiding them', () => {
    const laterLocations: LocationReference[] = [
      { name: 'The Whispering Cellar', connections: ['The Goblin Market'] },
      { name: 'The Goblin Market', connections: ['The Whispering Cellar', 'The Moonbroken Landing'] },
      { name: 'The Moonbroken Landing', connections: ['The Goblin Market'] },
      { name: 'The Soft Ledger Cut', connections: ['The Goblin Market'] },
      { name: 'The North Brass Yard', connections: ['The Goblin Market'] },
      { name: 'The Broken Moon Wharf', connections: ['The Goblin Market'] },
    ];

    for (const route of [
      'The Moonbroken Landing',
      'The Soft Ledger Cut',
      'The North Brass Yard',
      'The Broken Moon Wharf',
    ]) {
      expect(mapNodeState(route, hero, laterLocations)).toBe('locked');
    }
  });

  it('firstHopToward matches Play XP staging from the shrine', () => {
    const flags = { vault_unlocked: true };
    expect(firstHopToward('The Shrine of the Forgotten', 'The Forgotten Crypt', flags)).toBe(
      'The Vault of Echoes',
    );
    expect(firstHopToward('The Shrine of the Forgotten', 'The Bandit Camp', flags)).toBe(
      'The Goblin Market',
    );
    expect(firstHopToward('The Vault of Echoes', 'The Forgotten Crypt', flags)).toBe(
      'The Forgotten Crypt',
    );
  });

  it('leaves the crypt toward the corridor by the river instead of the Vault', () => {
    const flags = { vault_unlocked: true, chapter_one_complete: true };
    expect(firstHopToward('The Forgotten Crypt', 'The Sunken Corridor', flags)).toBe(
      'The Underground River',
    );
    expect(firstHopToward('The Forgotten Crypt', 'The Vault of Echoes', flags)).toBe(
      'The Vault of Echoes',
    );
  });

  it('levelGateXpQuestTarget keeps Quests/Map on an adjacent hop', () => {
    const flags = { vault_unlocked: true, vault_first_descent_story_awarded: true };
    expect(levelGateXpQuestTarget('The Shrine of the Forgotten', flags).location).toBe(
      'The Vault of Echoes',
    );
    expect(levelGateXpQuestTarget('The Vault of Echoes', flags).location).toBe(
      'The Forgotten Crypt',
    );
    expect(
      levelGateXpQuestTarget('The Shrine of the Forgotten', {
        ...flags,
        crypt_relic_claimed: true,
      }).location,
    ).toBe('The Goblin Market');
  });
});
