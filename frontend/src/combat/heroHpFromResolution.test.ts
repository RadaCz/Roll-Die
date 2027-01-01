import { describe, expect, it } from 'vitest';
import {
  clampSpuriousFullHeal,
  coalesceHeroHpFromResolution,
  coalesceHeroHpForTurn,
  heroHpFromResolution,
} from './heroHpFromResolution';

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

  it('keeps the committed safe-hub HP after an MVP defeat beat', () => {
    const merged = coalesceHeroHpForTurn(
      { id: 'c1', hp: 1, max_hp: 19, in_combat: false } as import('../types').Character,
      { beats: [{ kind: 'damage', hero: { hp_current: 0, hp_max: 19 } }] },
      { defeatRespawn: true },
    );
    expect(merged.hp).toBe(1);
  });

  it('allows partial heals above the wound pin without clamping', () => {
    const character = { id: 'c1', hp: 12, max_hp: 19, in_combat: true } as import('../types').Character;
    expect(clampSpuriousFullHeal(character, 6).hp).toBe(12);
  });

  it('blocks stale refresh payloads that jump to full HP while wounded', () => {
    const character = { id: 'c1', hp: 19, max_hp: 19, in_combat: true } as import('../types').Character;
    expect(clampSpuriousFullHeal(character, 6).hp).toBe(6);
  });

  it('releases clamp after pin catches up to full HP', () => {
    const character = { id: 'c1', hp: 19, max_hp: 19, in_combat: true } as import('../types').Character;
    expect(clampSpuriousFullHeal(character, 19).hp).toBe(19);
  });
});
