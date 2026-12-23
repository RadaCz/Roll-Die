import { describe, expect, it } from 'vitest';
import { CS_METRE_SUFFIX } from '../character/wizardDisplay';
import { displaySpellCastingTime, displaySpellRange } from './spellDisplay';

const t = (label: string) =>
  (
    {
      '1 action': '1 akce',
      '1 bonus action': '1 bonusová akce',
    } as Record<string, string>
  )[label] ?? label;

describe('displaySpellRange', () => {
  it('keeps English ranges in en locale', () => {
    expect(displaySpellRange('Touch', 'en')).toBe('Touch');
    expect(displaySpellRange('120 feet', 'en')).toBe('120 feet');
  });

  it('localizes touch, self, feet, and self-area ranges in cs', () => {
    expect(displaySpellRange('Touch', 'cs')).toBe('Dotek');
    expect(displaySpellRange('Self', 'cs')).toBe('Já');
    expect(displaySpellRange('60 feet', 'cs')).toBe(`18${CS_METRE_SUFFIX}`);
    expect(displaySpellRange('120 feet', 'cs')).toBe(`36${CS_METRE_SUFFIX}`);
    expect(displaySpellRange('Self (15-foot cone)', 'cs')).toBe(`Já (kužel 4,5${CS_METRE_SUFFIX})`);
  });
});

describe('displaySpellCastingTime', () => {
  it('translates common SRD casting times in cs', () => {
    expect(displaySpellCastingTime('1 action', 'cs', t)).toBe('1 akce');
    expect(displaySpellCastingTime('1 bonus action', 'cs', t)).toBe('1 bonusová akce');
  });

  it('title-cases unknown casting times in en', () => {
    expect(displaySpellCastingTime('1 minute', 'en', t)).toBe('1 Minute');
  });
});