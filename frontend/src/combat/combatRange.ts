import type { Character } from '../types';

export interface CombatTactics {
  distance_ft?: number;
  movement_remaining_ft?: number;
  speed_ft?: number;
  foe_opportunity_attack_risk?: boolean;
  weapon_range?: {
    weapon_key?: string;
    weapon_type?: string;
    normal_ft?: number;
    long_ft?: number | null;
    can_attack?: boolean;
    attack_strokes?: number;
    disadvantage_reason?: string | null;
    denial?: string;
  };
  spells?: Array<{
    name: string;
    range_ft: number | null;
    can_cast: boolean;
    denial?: string | null;
    disadvantage_reason?: string | null;
  }>;
}

export function readCombatTactics(character: Character): CombatTactics | null {
  return character.combat_tactics ?? null;
}

/** Mirrors engine ``foe_opportunity_attack_risk`` + step-back heuristics (CombatUI tactics deck). */
export function playerRetreatOpportunityAttackRisk(
  character: Character,
  tactics: CombatTactics | null | undefined,
  movementRemainingFt?: number,
): boolean {
  if (!tactics) return false;
  const explicit = tactics.foe_opportunity_attack_risk;
  if (explicit != null) return explicit;
  const reachFt = tactics.weapon_range?.normal_ft ?? 5;
  const distanceFt = tactics.distance_ft;
  const moveLeft = movementRemainingFt ?? tactics.movement_remaining_ft ?? 0;
  return Boolean(
    distanceFt != null
      && distanceFt <= reachFt
      && moveLeft > 0
      && !character.combat_flags?.disengaged
      && !character.combat_flags?.enemy_reaction_used
      && !character.combat_flags?.enemy_shocking_grasp_no_reactions,
  );
}

export function rangeDisadvantageLabel(reason: string | null | undefined, t: (s: string) => string): string | null {
  if (!reason) return null;
  if (reason === 'long range') return t('Long range — disadvantage on attack');
  if (reason === 'ranged in melee') return t('Foe within 5 ft — ranged attack at disadvantage');
  if (reason === 'heavy weapon') return t('Heavy weapon — disadvantage for Small creatures');
  return reason;
}
