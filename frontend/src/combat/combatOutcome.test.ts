import { describe, expect, it } from 'vitest';
import {
  extractCombatVictory,
  shouldOfferCombatVictory,
  shouldReleaseRetainForVictoryJournal,
  shouldRetainCombatSurface,
} from './combatOutcome';

describe('combat victory screen facts', () => {
  it('parses XP from engine defeat lines only', () => {
    const rewards = extractCombatVictory([
      'Goblin scout is defeated. You gain 50 XP.',
    ]);
    expect(rewards?.xp).toBe(50);
    expect(rewards?.foeName).toBe('Goblin scout');
    expect(rewards?.storyLines).toEqual([]);
    expect(extractCombatVictory(['You miss.'])).toBeNull();
  });

  it('still opens the victory card when a max-level kill omits the XP claim', () => {
    const rewards = extractCombatVictory([
      'Kobold skirmisher is defeated.',
      'You are already at the playable level cap.',
    ]);
    expect(rewards?.foeName).toBe('Kobold skirmisher');
    expect(rewards?.xp).toBeUndefined();
    expect(rewards?.storyLines).toContain('You are already at the playable level cap.');
  });

  it('surfaces Bell Warden chapter coda and defeat echo on the victory card', () => {
    const rewards = extractCombatVictory([
      'Bell Warden is defeated. You gain 200 XP.',
      'Chapter complete: the shrine\'s bells fall silent. You claim 25 gold from the vault and earn a clear route back to the surface.',
      'Return to Caldus at the Shrine of the Forgotten — he will want to hear how the Warden fell, and what still stirs beneath the quiet.',
      'Quiet mercy in the Vault denied the Warden\'s first reaction — that breath still lingers as the pit falls silent.',
    ]);
    expect(rewards?.xp).toBe(200);
    expect(rewards?.foeName).toBe('Bell Warden');
    expect(rewards?.storyLines).toHaveLength(3);
    expect(rewards?.storyLines[0]).toMatch(/Chapter complete/i);
    expect(rewards?.storyLines[1]).toMatch(/Return to Caldus/i);
    expect(rewards?.storyLines[2]).toMatch(/quiet mercy/i);
  });

  it('releases retain for journal only on boss chapter codas, not stray combat event lines', () => {
    expect(
      shouldReleaseRetainForVictoryJournal({
        lootLines: [],
        storyLines: ['Goblin scout hits for 3 damage.'],
        foeName: 'Goblin scout',
      }),
    ).toBe(false);
    expect(
      shouldReleaseRetainForVictoryJournal({
        xp: 200,
        lootLines: [],
        storyLines: ['Chapter complete: the shrine\'s bells fall silent.'],
        foeName: 'Bell Warden',
      }),
    ).toBe(true);
  });

  it('offers victory overlay when combat ends with positive HP', () => {
    const events = ['Goblin scout is defeated. You gain 50 XP.'];
    expect(shouldOfferCombatVictory(true, false, 10, events)).toBe(true);
    expect(shouldOfferCombatVictory(true, true, 10, events)).toBe(false);
    expect(shouldOfferCombatVictory(true, false, 0, events)).toBe(false);
  });

  it('retains combat surface when a lethal victory hit exits combat with structured beats', () => {
    const events = ['Goblin scout is defeated. You gain 50 XP.'];
    const resolution = {
      beats: [{ kind: 'attack' as const, outcome: 'hit' }],
      combat_beat_focus: { last_hero_beat_index: 0 },
    };
    expect(shouldRetainCombatSurface(true, false, 10, events, resolution)).toBe(true);
    expect(shouldRetainCombatSurface(true, true, 10, events, resolution)).toBe(false);
    expect(shouldRetainCombatSurface(false, false, 10, events, resolution)).toBe(false);
    expect(shouldRetainCombatSurface(true, false, 10, events, null)).toBe(true);
    expect(shouldRetainCombatSurface(true, false, 0, events, resolution)).toBe(false);
  });

  it('retains when lethal save-fail pins spell_damage with foe HP even without beat_focus', () => {
    const events = ['Goblin scout is defeated. You gain 50 XP.'];
    const resolution = {
      beats: [{
        kind: 'spell_damage' as const,
        actor: 'hero',
        spell_name: 'Poison Spray',
        subtype: 'saving_throw',
        success: false,
        enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
      }],
    };
    expect(shouldRetainCombatSurface(true, false, 10, events, resolution)).toBe(true);
  });

  it('does not retain when combat ends without a victory extract (defeat / flee recovery)', () => {
    const resolution = {
      beats: [{ kind: 'attack' as const, outcome: 'miss' }],
      combat_beat_focus: { last_hero_beat_index: 0 },
    };
    expect(shouldRetainCombatSurface(true, false, 5, ['You miss.'], resolution)).toBe(false);
    expect(
      shouldRetainCombatSurface(
        true,
        false,
        1,
        ['Defeated in combat. You black out.'],
        resolution,
      ),
    ).toBe(false);
  });
});