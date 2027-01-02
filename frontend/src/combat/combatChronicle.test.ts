import { describe, expect, it } from 'vitest';
import type { JournalEvent } from '../types';
import {
  chronicleEntrySummary,
  chronicleEntryLabel,
  combatJournalBeats,
  isCombatJournalEvent,
  priorCombatBeats,
} from './combatChronicle';

const mk = (id: number, action: string, result = ''): JournalEvent => ({
  id,
  action,
  result,
  created_at: `2020-06-15T12:00:${String(id).padStart(2, '0')}.000Z`,
});

describe('combat chronicle (Průběh boje)', () => {
  it('keeps only combat journal beats', () => {
    expect(isCombatJournalEvent(mk(1, 'travel to cellar'))).toBe(false);
    expect(isCombatJournalEvent(mk(2, 'attack goblin', 'hit.'))).toBe(true);
    const beats = combatJournalBeats([
      mk(1, 'talk to npc'),
      mk(2, 'attack goblin', 'roll 15'),
      mk(3, 'defend', 'stance'),
    ]);
    expect(beats).toHaveLength(2);
  });

  it('excludes the latest beat from prior history', () => {
    const events = [
      mk(1, 'attack one'),
      mk(2, 'attack two'),
      mk(3, 'defend'),
    ];
    expect(priorCombatBeats(events)).toEqual([mk(1, 'attack one'), mk(2, 'attack two')]);
    expect(priorCombatBeats([mk(1, 'attack only')])).toEqual([]);
  });

  it('treats structured saving_throw beats as combat without English result text', () => {
    const event: JournalEvent = {
      id: 4,
      action: 'attack',
      result: '',
      created_at: '2026-01-01T12:00:00Z',
      resolution: {
        beats: [{ kind: 'saving_throw', source_id: 'bell_warden_bell_chorus', dc: 13 }],
      },
    };
    expect(isCombatJournalEvent(event)).toBe(true);
  });

  it('localizes natural Czech movement in the combat chronicle', () => {
    const advance = mk(6, 'přiblížím se o 15 stop');
    const retreat = mk(7, 'ustoupím');

    expect(isCombatJournalEvent(advance)).toBe(true);
    expect(isCombatJournalEvent(retreat)).toBe(true);
    expect(chronicleEntryLabel(advance, 'cs')).toBe('Přiblížení');
    expect(chronicleEntryLabel(retreat, 'cs')).toBe('Ustoupení');
    expect(chronicleEntryLabel(advance, 'en')).toBe('Advance');
    expect(chronicleEntryLabel(retreat, 'en')).toBe('Retreat');
  });

  it('localizes natural Czech defense and escape in the combat chronicle', () => {
    const defend = mk(8, 'bráním se');
    const flee = mk(9, 'uteču z boje');

    expect(isCombatJournalEvent(defend)).toBe(true);
    expect(isCombatJournalEvent(flee)).toBe(true);
    expect(chronicleEntryLabel(defend, 'cs')).toBe('Obrana');
    expect(chronicleEntryLabel(flee, 'cs')).toBe('Útěk');
    expect(chronicleEntryLabel(defend, 'en')).toBe('Defend');
    expect(chronicleEntryLabel(flee, 'en')).toBe('Flee');
  });

  it('localizes natural Czech attack and spell actions in the combat chronicle', () => {
    const attack = mk(10, 'udeřím kobolda');
    const cast = mk(11, 'sešlu kouzelnou střelu');

    expect(isCombatJournalEvent(attack)).toBe(true);
    expect(isCombatJournalEvent(cast)).toBe(true);
    expect(chronicleEntryLabel(attack, 'cs')).toBe('Útok');
    expect(chronicleEntryLabel(cast, 'cs')).toBe('Kouzlo');
    expect(chronicleEntryLabel(attack, 'en')).toBe('Attack');
    expect(chronicleEntryLabel(cast, 'en')).toBe('Cast');
  });

  it('localizes a natural Czech end-turn command in the combat chronicle', () => {
    const endTurn = mk(12, 'ukončím tah');

    expect(isCombatJournalEvent(endTurn)).toBe(true);
    expect(chronicleEntryLabel(endTurn, 'cs')).toBe('Konec tahu');
    expect(chronicleEntryLabel(endTurn, 'en')).toBe('End turn');
  });

  it('summarizes prior combined turns from the hero beat focus', () => {
    const event: JournalEvent = {
      id: 5,
      action: 'attack goblin',
      result: '',
      created_at: '2026-01-01T12:00:00Z',
      resolution: {
        beats: [
          {
            kind: 'attack',
            actor: 'hero',
            weapon: 'longsword',
            attack_roll: { natural: 18, modifier: 5, total: 23 },
            target_ac: 13,
            outcome: 'hit',
            damage: { total: 7 },
          },
          {
            kind: 'attack',
            actor: 'enemy',
            weapon: 'scimitar',
            attack_roll: { natural: 5, modifier: 4, total: 9 },
            target_ac: 16,
            outcome: 'miss',
          },
        ],
        combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
      },
    };
    const summary = chronicleEntrySummary(event, 'en');
    expect(summary).toMatch(/longsword/i);
    expect(summary).toMatch(/scimitar/i);
  });
});
