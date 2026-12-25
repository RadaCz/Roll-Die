import { describe, expect, it } from 'vitest';
import { formatWizardSpeedFt } from '../character/wizardDisplay';
import { formatSpellRangeDenial, spellRangeRow, type CombatSpellTacticRow } from './combatSpellRange';
import type { Character } from '../types';

const t = (s: string) => {
  if (s === 'Sacred Flame') return 'Posvátný plamen';
  if (s === 'Burning Hands') return 'Hořící ruce';
  if (
    s ===
    'After a bonus-action spell, you may only cast a cantrip with your action this turn.'
  ) {
    return 'Po kouzlu jako bonusovou akci můžeš hlavní akcí seslat jen trik.';
  }
  if (s === 'You are already at full health.') return 'Už máš plné zdraví.';
  if (s === 'Aid is already bolstering you. No spell slot was spent.') {
    return 'Aid už tě posiluje. Žádný slot se nečerpal.';
  }
  if (s === 'Mage Armor has no effect while you wear armor. No spell slot was spent.') {
    return 'Mage Armor nemá účinek, když nosíš zbroj. Žádný slot se nečerpal.';
  }
  if (s === 'Mage Armor is already protecting you. No spell slot was spent.') {
    return 'Mage Armor tě už chrání. Žádný slot se nečerpal.';
  }
  if (
    s ===
    'Spare the Dying only steadies a creature at 0 hit points. You are still standing, so nothing changes.'
  ) {
    return 'Ušetření umírajícího pomáhá jen bytostem s 0 HP. Ty stojíš, takže se nic nemění.';
  }
  return s;
};

describe('combatSpellRange', () => {
  const character = {
    combat_tactics: {
      distance_ft: 120,
      spells: [
        {
          name: 'Sacred Flame',
          range_ft: 60,
          can_cast: false,
          denial: 'Sacred Flame has a range of 60 ft. The enemy is 120 ft away.',
        },
        {
          name: 'Fire Bolt',
          range_ft: 120,
          can_cast: true,
          denial: null,
        },
      ],
    },
  } as Character;

  it('finds spell row by name', () => {
    expect(spellRangeRow(character, 'sacred flame')?.can_cast).toBe(false);
  });

  it('formats Czech denial with engine distance in meters', () => {
    const row = spellRangeRow(character, 'Sacred Flame')!;
    const text = formatSpellRangeDenial(row, 'cs', t, 120);
    expect(text).toBe(
      `Posvátný plamen má dosah ${formatWizardSpeedFt(60, 'cs')}. Nepřítel je ${formatWizardSpeedFt(120, 'cs')} daleko.`,
    );
  });

  it('formats Czech denial without distance as range-only', () => {
    const row = spellRangeRow(character, 'Sacred Flame')!;
    const text = formatSpellRangeDenial(row, 'cs', t, undefined);
    expect(text).toBe(`Posvátný plamen má dosah ${formatWizardSpeedFt(60, 'cs')}.`);
    expect(text).not.toMatch(/Nepřítel/);
  });

  it('formats bonus-then-leveled pairing denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Cure Wounds',
      range_ft: null,
      can_cast: false,
      denial:
        'After a bonus-action spell, you may only cast a cantrip with your action this turn.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe(
      'Po kouzlu jako bonusovou akci můžeš hlavní akcí seslat jen trik.',
    );
  });

  it('formats full-health heal denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Cure Wounds',
      range_ft: null,
      can_cast: false,
      denial: 'You are already at full health.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe('Už máš plné zdraví.');
  });

  it('formats Mage Armor worn-armor denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Mage Armor',
      range_ft: null,
      can_cast: false,
      denial: 'Mage Armor has no effect while you wear armor. No spell slot was spent.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe(
      'Mage Armor nemá účinek, když nosíš zbroj. Žádný slot se nečerpal.',
    );
  });

  it('formats repeat Mage Armor denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Mage Armor',
      range_ft: null,
      can_cast: false,
      denial: 'Mage Armor is already protecting you. No spell slot was spent.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe(
      'Mage Armor tě už chrání. Žádný slot se nečerpal.',
    );
  });

  it('formats Spare the Dying standing denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Spare the Dying',
      range_ft: null,
      can_cast: false,
      denial:
        'Spare the Dying only steadies a creature at 0 hit points. You are still standing, so nothing changes.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe(
      'Ušetření umírajícího pomáhá jen bytostem s 0 HP. Ty stojíš, takže se nic nemění.',
    );
  });

  it('formats repeat Aid denial in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Aid',
      range_ft: null,
      can_cast: false,
      denial: 'Aid is already bolstering you. No spell slot was spent.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 5)).toBe(
      'Aid už tě posiluje. Žádný slot se nečerpal.',
    );
  });

  it('formats slot-level denial via spellbook copy in Czech', () => {
    const row: CombatSpellTacticRow = {
      name: 'Scorching Ray',
      range_ft: 120,
      can_cast: false,
      denial: 'You have no level 2 spell slots available.',
    };
    expect(formatSpellRangeDenial(row, 'cs', t, 60)).toBe(
      'You have no spell slots available for this spell level.',
    );
  });

  it('formats Burning Hands cone denial in Czech without generic reach copy', () => {
    const row: CombatSpellTacticRow = {
      name: 'Burning Hands',
      range_ft: 15,
      can_cast: false,
      denial: 'Burning Hands has a range of 15 ft. The enemy is 60 ft away.',
    };
    const cone = `Hořící ruce zasáhnou jen do ${formatWizardSpeedFt(15, 'cs')} od tebe.`;
    expect(formatSpellRangeDenial(row, 'cs', t, 60)).toBe(cone);
    expect(formatSpellRangeDenial(row, 'cs', t, undefined)).toBe(cone);
  });
});