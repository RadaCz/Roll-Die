import { describe, expect, it } from 'vitest';

import { translateDynamicCs } from './i18n';

describe('dynamic Czech UI translations', () => {
  it('localizes Green Hand toll objective prose with variable prices', () => {
    expect(translateDynamicCs(
      'Rell holds a false Green Hand toll at Moonbroken Landing. Ask the price, talk him down, bluff or threaten once, pay 8 gp, or cut the rope.',
    )).toBe(
      'Rell vybírá falešné mýto Zelené ruky na Přístavišti zlomeného měsíce. Zeptej se na cenu, jednou ho přemluv, blafuj nebo pohroz, zaplať 8 zl, nebo přeřízni lano.',
    );
    expect(translateDynamicCs(
      'Rell already refused persuasion at Moonbroken Landing. Pay the 8 gp toll or cut the false toll rope with steel — words will not work again.',
    )).toContain('Zaplať mýto 8 zl');
  });
});
