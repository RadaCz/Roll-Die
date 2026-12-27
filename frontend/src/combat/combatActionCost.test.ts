import { describe, expect, it } from 'vitest';
import { combatActionCostLabel } from './combatActionCost';
const t = (key: string) => key;

describe('combatActionCostLabel', () => {
  it('labels free movement advances without spending main action', () => {
    expect(combatActionCostLabel({ kind: 'movement' }, t)).toBe('Uses movement');
  });

  it('labels sprint as main action even though kind is movement', () => {
    expect(combatActionCostLabel({ kind: 'movement', economySlot: 'action' }, t)).toBe('Main action');
  });

  it('labels rogue disengage bonus', () => {
    expect(combatActionCostLabel({ kind: 'defend', economySlot: 'bonus' }, t)).toBe('Bonus action');
  });
});