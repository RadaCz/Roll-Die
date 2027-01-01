import type { Character } from '../types';
import type { JournalEvent } from '../types';

type ResolutionLike = JournalEvent['resolution'] | null | undefined;

/** Latest hero HP pinned on finalized combat beats (engine-owned vitals). */
export function heroHpFromResolution(resolution: ResolutionLike): number | null {
  const beats = resolution?.beats;
  if (!Array.isArray(beats) || beats.length === 0) return null;
  for (let index = beats.length - 1; index >= 0; index -= 1) {
    const hero = beats[index]?.hero;
    const hp = hero?.hp_current;
    if (typeof hp === 'number' && Number.isFinite(hp)) return hp;
  }
  return null;
}

/**
 * When stream/GET character disagrees with beat-pinned hero vitals, trust the beat.
 * Prevents combat deck gates (e.g. Preserve Life) from reading stale full HP.
 */
export function coalesceHeroHpFromResolution(
  character: Character,
  resolution: ResolutionLike,
): Character {
  const beatHp = heroHpFromResolution(resolution);
  if (beatHp == null || character.hp === beatHp) return character;
  return { ...character, hp: beatHp };
}

/**
 * Keep the committed respawn payload authoritative after an MVP defeat.
 * Resolution beats still describe the lethal hit at 0 HP for combat prose,
 * but the character payload has already moved the hero to the safe hub at 1 HP.
 */
export function coalesceHeroHpForTurn(
  character: Character,
  resolution: ResolutionLike,
  options?: { defeatRespawn?: boolean },
): Character {
  if (options?.defeatRespawn && !character.in_combat && character.hp > 0) return character;
  return coalesceHeroHpFromResolution(character, resolution);
}

/** Block stale refresh/stream payloads that jump to full HP while a wound pin is active. */
export function clampSpuriousFullHeal(
  character: Character,
  pinnedHp: number | null | undefined,
): Character {
  if (pinnedHp == null || pinnedHp >= character.max_hp) return character;
  if (character.hp >= character.max_hp && pinnedHp < character.max_hp) {
    return { ...character, hp: pinnedHp };
  }
  if (character.hp < pinnedHp) {
    return character;
  }
  return character;
}
