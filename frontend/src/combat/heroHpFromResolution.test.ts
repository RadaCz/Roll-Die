import { describe, expect, it } from 'vitest';
import { coalesceHeroHpFromResolution, heroHpFromResolution } from './heroHpFromResolution';

describe('heroHpFromResolution', () => {
  it('reads the latest beat hero hp_current', () => {
    const hp = heroHpFromResolution({
      beats: [
        { kind: 'attack_roll', hero: { hp_current: 8, hp_max: 19 } },
        { kind: 'damage', hero: { hp_current: 6, hp_max: 19 } },
      ],
    });
    expect(hp).toBe(6);
  });

  it('coalesces streamed character hp onto beat value when they differ', () => {
    const merged = coalesceHeroHpFromResolution(
      { id: 'c1', hp: 19, max_hp: 19, in_combat: true } as import('../types').Character,
      { beats: [{ kind: 'attack_roll', hero: { hp_current: 6, hp_max: 19 } }] },
    );
    expect(merged.hp).toBe(6);
  });
});