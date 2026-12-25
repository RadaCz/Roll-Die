import { rangeDisadvantageLabel, type CombatTactics } from './combatRange';

export const BATTLEFIELD_TRACK_MAX_FT = 60;

export interface BattlefieldLayout {
  /** Enemy token horizontal position 0–100 (hero anchored at 0). */
  enemyPercent: number;
  /** Show „60+ ft“ when distance exceeds track scale. */
  enemyBeyondTrack: boolean;
  distanceFt: number;
  /** End of weapon reach band from hero (0–100). */
  weaponReachPercent: number;
  /** Start of dashed movement band toward foe (0–100). */
  movementBandStartPercent: number;
  /** End of dashed movement band (usually enemyPercent). */
  movementBandEndPercent: number;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function percentForDistance(ft: number): number {
  const clamped = Math.max(0, Math.min(ft, BATTLEFIELD_TRACK_MAX_FT));
  return (clamped / BATTLEFIELD_TRACK_MAX_FT) * 100;
}

/** Caption under the 1D rail — reach / denial / engine range disadvantage (not tactic chips). */
export function battlefieldRangeCaption(
  tactics: CombatTactics | null | undefined,
  inMelee: boolean,
  t: (key: string) => string,
): string {
  const wr = tactics?.weapon_range;
  const dis = rangeDisadvantageLabel(wr?.disadvantage_reason, t);
  if (wr?.can_attack === false) {
    return t('Out of melee');
  }
  if (dis && wr?.can_attack === true) {
    return dis;
  }
  return inMelee ? t('Melee range') : t('Out of melee');
}

export function battlefieldLayout(tactics: CombatTactics | null | undefined): BattlefieldLayout {
  const distanceFt = tactics?.distance_ft ?? 0;
  const moveLeft = Math.max(0, tactics?.movement_remaining_ft ?? 0);
  const normalFt = tactics?.weapon_range?.normal_ft;
  const weaponReachFt = typeof normalFt === 'number' && normalFt > 0
    ? normalFt
    : (tactics?.weapon_range?.long_ft ?? 5);
  const enemyPercent = clampPercent(percentForDistance(distanceFt));
  const weaponReachPercent = clampPercent(percentForDistance(weaponReachFt));
  const closingFt = Math.min(moveLeft, Math.max(0, distanceFt));
  const movementBandEndPercent = enemyPercent;
  const movementBandStartPercent = clampPercent(
    percentForDistance(Math.max(0, distanceFt - closingFt)),
  );

  return {
    enemyPercent,
    enemyBeyondTrack: distanceFt > BATTLEFIELD_TRACK_MAX_FT,
    distanceFt,
    weaponReachPercent,
    movementBandStartPercent,
    movementBandEndPercent,
  };
}