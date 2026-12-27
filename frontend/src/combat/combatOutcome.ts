import type { TurnResolution } from '../types';
import { isCombatDefeatRespawn } from '../game/turnMoments';

export interface CombatVictoryRewards {
  xp?: number;
  gold?: number;
  lootLines: string[];
  /** Boss aftermath / chapter coda copy from the engine defeat event list. */
  storyLines: string[];
  foeName?: string;
}

const XP_RE = /gain\s+(\d+)\s+xp/i;
const GOLD_RE = /(\d+)\s*gp\b|gold\s*\+\s*(\d+)/i;
const DEFEAT_XP_LINE = /^(.+?)\s+is defeated\.\s*you gain\s+\d+\s+xp\.?$/i;

export function extractCombatVictory(events: string[]): CombatVictoryRewards | null {
  const joined = events.join('\n');
  if (!/is defeated|defeated\.\s*you gain/i.test(joined)) return null;
  const rewards: CombatVictoryRewards = { lootLines: [], storyLines: [] };
  const xpMatch = joined.match(XP_RE);
  if (xpMatch) rewards.xp = Number(xpMatch[1]);
  const goldMatch = joined.match(GOLD_RE);
  if (goldMatch) rewards.gold = Number(goldMatch[1] ?? goldMatch[2]);
  const foeMatch = joined.match(/^(.+?)\s+is defeated/mi);
  if (foeMatch) rewards.foeName = foeMatch[1].trim();
  for (const line of events) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (DEFEAT_XP_LINE.test(trimmed)) continue;
    if (/loot|found|picked up|získáváš|kořist/i.test(trimmed)
      && !/is defeated|you gain.*xp/i.test(trimmed)) {
      rewards.lootLines.push(trimmed);
      continue;
    }
    if (/is defeated|you gain\s+\d+\s+xp/i.test(trimmed)) continue;
    rewards.storyLines.push(trimmed);
  }
  return rewards;
}

export function shouldOfferCombatVictory(
  wasInCombat: boolean,
  nowInCombat: boolean,
  hp: number,
  events: string[],
): boolean {
  return wasInCombat && !nowInCombat && hp > 0 && extractCombatVictory(events) != null;
}

/** Boss/chapter codas need adventure journal under the victory overlay; generic kills keep combat retained until dismiss. */
export function shouldReleaseRetainForVictoryJournal(rewards: CombatVictoryRewards): boolean {
  if (rewards.storyLines.length === 0) return false;
  const foe = (rewards.foeName || '').toLowerCase();
  if (foe.includes('bell warden')) return true;
  const joined = rewards.storyLines.join('\n');
  if (/chapter complete/i.test(joined)) return true;
  if (/return to caldus/i.test(joined)) return true;
  if (/quiet mercy in the vault/i.test(joined)) return true;
  return false;
}

/** Keep CombatScreen mounted through lethal victory hits so CombatMoment chips can render. */
export function shouldRetainCombatSurface(
  wasInCombat: boolean,
  nowInCombat: boolean,
  hp: number,
  events: string[],
  resolution?: TurnResolution | null,
): boolean {
  if (!wasInCombat || nowInCombat) return false;
  if (hp <= 0) return false;
  if (isCombatDefeatRespawn(events)) return false;
  if (extractCombatVictory(events) == null) return false;
  // Goblin scout (7 HP) can end combat on the defeat line before beats attach on the stream turn.
  if (!resolution) return true;
  if (resolution.combat_beat_focus?.last_hero_beat_index != null) return true;
  const beats = resolution.beats;
  if (!Array.isArray(beats) || beats.length === 0) return false;
  const chipBeatKinds = new Set([
    'attack',
    'spell',
    'spell_damage',
    'skill_check',
    'check',
  ]);
  return beats.some(
    (beat) => typeof beat === 'object' && beat != null && 'kind' in beat
      && chipBeatKinds.has(String(beat.kind)),
  );
}