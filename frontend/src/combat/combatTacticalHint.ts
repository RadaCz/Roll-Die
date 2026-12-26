import { formatWizardSpeedFt } from '../character/wizardDisplay';
import type { Locale } from '../i18n';
import { displaySpell } from '../i18n/gameDisplay';
import {
  callLightningStormActive,
  slotAvailableForSpell,
  spellEngineKind,
  type SpellEngineKind,
} from '../spells/spellbook';
import type { Character, Spell } from '../types';
import { buildReactionCombatActions, isReactionWindow } from './combatActions';
import { readCombatEconomy } from './combatEconomy';
import { isBellWardenCombatant } from './bellWardenCombatant';
import {
  playerRetreatOpportunityAttackRisk,
  rangeDisadvantageLabel,
  readCombatTactics,
} from './combatRange';

const MELEE_REACH_FT = 5;
const RANGED_HINT_KINDS: Set<SpellEngineKind> = new Set(['attack', 'save']);

export interface CombatTacticalHint {
  summary: string;
  detail?: string;
}

function feetToCloseMelee(distanceFt: number, reachFt: number): number {
  return Math.max(0, distanceFt - reachFt);
}

function fmtFt(ft: number, locale: Locale): string {
  return locale === 'cs' ? formatWizardSpeedFt(ft, locale) : `${ft} ft`;
}

function replaceAll(haystack: string, replacements: Record<string, string>): string {
  return Object.entries(replacements).reduce(
    (acc, [key, value]) => acc.split(`{${key}}`).join(value),
    haystack,
  );
}

function spellLevelFromCatalog(spellName: string, spells: Spell[]): number {
  const row = spells.find(s => s.name === spellName);
  return row?.level ?? 0;
}

function spellModeledInCombat(spellName: string, spells: Spell[]): boolean {
  const row = spells.find(s => s.name === spellName);
  return row?.effect_modeled === true;
}

/** Engine-backed spell row: in-range + modeled + slot/cantrip (when catalog provided). */
function firstSpellMeleeDisadvantageRow(
  tactics: NonNullable<ReturnType<typeof readCombatTactics>>,
): { name: string; disadvantage_reason?: string | null } | null {
  const rows = tactics.spells;
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (row.can_cast === true && row.disadvantage_reason) {
      return row;
    }
  }
  return null;
}

function firstViableRangedSpell(
  character: Character,
  tactics: NonNullable<ReturnType<typeof readCombatTactics>>,
  spells: Spell[],
): { name: string } | null {
  const rows = tactics.spells;
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (row.can_cast !== true) continue;
    if (!spellModeledInCombat(row.name, spells)) continue;
    const kind = spells.find(s => s.name === row.name);
    const engineKind = kind ? spellEngineKind(kind) : 'attack';
    if (!RANGED_HINT_KINDS.has(engineKind)) continue;
    const level = spellLevelFromCatalog(row.name, spells);
    if (!slotAvailableForSpell(character, level) && !(
      row.name === 'Call Lightning' && callLightningStormActive(character)
    )) continue;
    return { name: row.name };
  }
  return null;
}

function meleeClosureDetail(
  t: (key: string) => string,
  locale: Locale,
  distanceFt: number,
  moveLeft: number,
  speedFt: number,
  reachFt: number,
  gap: number,
  economy: ReturnType<typeof readCombatEconomy>,
): string {
  const sprintFt = economy.actionAvailable ? speedFt : 0;
  const totalClose = moveLeft + sprintFt;
  const advStep = moveLeft >= 15 ? 15 : moveLeft > 0 ? moveLeft : 0;

  const base = replaceAll(
    t('Combat hint: foe {distance} · move {move} · speed {speed} · reach {reach}.'),
    {
      distance: fmtFt(distanceFt, locale),
      move: fmtFt(moveLeft, locale),
      speed: fmtFt(speedFt, locale),
      reach: fmtFt(reachFt, locale),
    },
  );

  const needLine = replaceAll(t('Combat hint: need {gap} to melee.'), {
    gap: fmtFt(gap, locale),
  });

  if (totalClose >= gap) {
    let extra = '';
    if (sprintFt > 0) {
      extra = replaceAll(t('Combat hint: sprint adds {sprint} — can reach melee.'), {
        sprint: fmtFt(sprintFt, locale),
      });
    } else {
      extra = t('Combat hint: action spent — sprint unavailable.');
    }
    const advanceHint =
      advStep > 0
        ? replaceAll(t('Combat hint: use advance {step} or sprint.'), { step: fmtFt(advStep, locale) })
        : economy.actionAvailable
          ? t('Combat hint: use sprint (no movement left).')
          : t('Combat hint: no movement or action left this turn.');
    return `${base} ${needLine} ${extra} ${advanceHint}`;
  }

  let tail = replaceAll(t('Combat hint: move and sprint not enough — {remaining} left.'), {
    remaining: fmtFt(gap - totalClose, locale),
  });
  if (!economy.actionAvailable) {
    tail = `${tail} ${t('Combat hint: action spent — sprint unavailable.')}`;
  }
  return `${base} ${needLine} ${tail}`;
}

function meleeClosureSummary(
  t: (key: string) => string,
  locale: Locale,
  moveLeft: number,
  speedFt: number,
  gap: number,
  economy: ReturnType<typeof readCombatEconomy>,
): string {
  const sprintFt = economy.actionAvailable ? speedFt : 0;
  const totalClose = moveLeft + sprintFt;
  const advStep = moveLeft >= 15 ? 15 : moveLeft > 0 ? moveLeft : 0;
  if (totalClose >= gap) {
    if (moveLeft >= gap) {
      return replaceAll(t('Advance {step}, then attack.'), {
        step: fmtFt(gap, locale),
      });
    }
    if (advStep > 0 && sprintFt > 0) {
      return replaceAll(t('Advance {step}, or Sprint.'), {
        step: fmtFt(advStep, locale),
      });
    }
    if (sprintFt > 0) {
      if (moveLeft === 0) {
        return t('Sprint to reach melee.');
      }
      return t('Sprint — the foe is still far.');
    }
    if (!economy.actionAvailable) {
      return t('Action spent — Sprint unavailable this turn.');
    }
    return t('No movement or Action left this turn.');
  }

  return replaceAll(t('Still {gap} short of melee.'), {
    gap: fmtFt(gap - totalClose, locale),
  });
}

/**
 * Coaching strip while the reaction deck is open (Shield, Uncanny Dodge, decline).
 */
export function buildReactionWindowHint(
  character: Character,
  t: (key: string) => string,
): CombatTacticalHint | null {
  if (!isReactionWindow(character)) return null;
  const kind = character.combat_reaction_pending?.kind;
  const actions = buildReactionCombatActions(character, t);
  const hasShield = actions.some(row => row.id === 'cast_shield');
  const hasUncanny = actions.some(row => row.id === 'uncanny_dodge');
  const reactionSpent = Boolean(character.combat_flags?.reaction_used);

  if (kind === 'uncanny_dodge_vs_attack') {
    if (hasUncanny) {
      return {
        summary: t(
          'Combat hint: reaction — halve this hit with Uncanny Dodge or decline.',
        ),
        detail: t('Combat hint: reaction uncanny detail — spends your one reaction this round.'),
      };
    }
    if (reactionSpent) {
      return {
        summary: t('Combat hint: reaction already spent — this attack resolves at full damage.'),
      };
    }
    return {
      summary: t('Combat hint: reaction — take the hit or decline the reaction prompt.'),
    };
  }

  if (kind === 'shield_vs_attack') {
    if (hasShield) {
      return {
        summary: t('Combat hint: reaction — cast Shield for +5 AC or decline.'),
        detail: t('Combat hint: reaction shield detail — spends a spell slot and your reaction.'),
      };
    }
    if (reactionSpent) {
      return {
        summary: t('Combat hint: reaction already spent — attack resolves without Shield.'),
      };
    }
    return {
      summary: t('Combat hint: reaction — Shield unavailable; decline to let the attack through.'),
      detail: t('Combat hint: reaction shield blocked detail — need Shield prepared and a level 1+ slot.'),
    };
  }

  return {
    summary: t('Combat hint: reaction — choose an option or decline before continuing.'),
  };
}

/**
 * Engine-backed tactical hint for combat UI (distance, movement, sprint, spells).
 * When API omits combat_tactics, returns a safe generic line (no invented options).
 */
export function buildTacticalCombatHint(
  character: Character,
  locale: Locale,
  t: (key: string) => string,
  spells: Spell[] = [],
): CombatTacticalHint | null {
  if (!character.in_combat || character.combat_turn === 'enemy') {
    return { summary: t('Wait for the enemy turn.') };
  }
  if (character.combat_turn === 'reaction' || character.combat_reaction_pending?.kind) {
    return null;
  }

  const tactics = readCombatTactics(character);
  if (!tactics) {
    return {
      summary: t('Combat tactics unavailable. Use movement and range actions below.'),
    };
  }

  const economy = readCombatEconomy(character);
  const distanceFt = tactics.distance_ft ?? 0;
  const moveLeft = Math.max(0, tactics.movement_remaining_ft ?? 0);
  const speedFt = tactics.speed_ft ?? character.speed ?? 30;
  const wr = tactics.weapon_range;
  const reachFt = wr?.normal_ft ?? MELEE_REACH_FT;

  const rangedSpell = wr?.can_attack === false
    ? firstViableRangedSpell(character, tactics, spells)
    : null;
  if (rangedSpell) {
    const spellLabel = displaySpell(rangedSpell.name, locale);
    const summary = replaceAll(t('Cast {spell} from here.'), { spell: spellLabel });
    const detail = replaceAll(t('Combat hint: cast {spell} at range or close — {move} move left.'), {
      spell: spellLabel,
      move: fmtFt(moveLeft, locale),
    });
    return { summary, detail };
  }

  if (wr?.can_attack === false) {
    const gap = feetToCloseMelee(distanceFt, reachFt);
    if (gap <= 0) return null;

    return {
      summary: meleeClosureSummary(t, locale, moveLeft, speedFt, gap, economy),
      detail: meleeClosureDetail(
        t,
        locale,
        distanceFt,
        moveLeft,
        speedFt,
        reachFt,
        gap,
        economy,
      ),
    };
  }

  const spellMeleeDisadv = firstSpellMeleeDisadvantageRow(tactics);
  if (spellMeleeDisadv && distanceFt <= MELEE_REACH_FT) {
    const reason =
      rangeDisadvantageLabel(spellMeleeDisadv.disadvantage_reason, t)
      ?? spellMeleeDisadv.disadvantage_reason
      ?? '';
    const spellLabel = displaySpell(spellMeleeDisadv.name, locale);
    const summary = replaceAll(t('Cast {spell} with disadvantage — {reason}.'), {
      spell: spellLabel,
      reason,
    });
    const detail = replaceAll(t('Combat hint: {spell} in melee — {reason}.'), {
      spell: spellLabel,
      reason,
    });
    return { summary, detail };
  }

  if (wr?.can_attack === true && wr.disadvantage_reason) {
    const reason = rangeDisadvantageLabel(wr.disadvantage_reason, t) ?? wr.disadvantage_reason;
    const summary = replaceAll(t('Attack possible with disadvantage — {reason}.'), { reason });
    const detail = replaceAll(t('Combat hint: attack possible with disadvantage — {reason}.'), { reason });
    return { summary, detail };
  }

  if (wr?.can_attack === true && distanceFt <= reachFt) {
    const wardenMeleeHint = bellWardenMeleeTacticalHint(character, distanceFt, reachFt, t);
    if (wardenMeleeHint) return wardenMeleeHint;

    const disengaged = Boolean(character.combat_flags?.disengaged);
    const retreatOaRisk = playerRetreatOpportunityAttackRisk(character, tactics);
    if (disengaged) {
      return {
        summary: t('Combat hint: disengage active — retreat without provoking opportunity attacks.'),
        detail: t('Combat hint: disengage detail — step back uses movement only.'),
      };
    }
    if (retreatOaRisk) {
      const isRogueCunning = character.character_class === 'rogue' && (character.level ?? 1) >= 2;
      return {
        summary: t(
          'Combat hint: step back can provoke an opportunity attack — Disengage first to retreat safely.',
        ),
        detail: isRogueCunning
          ? t('Combat hint: cunning disengage uses bonus action.')
          : t('Combat hint: disengage uses your action.'),
      };
    }
  }

  return null;
}

function bellWardenMeleeTacticalHint(
  character: Character,
  distanceFt: number,
  reachFt: number,
  t: (key: string) => string,
): CombatTacticalHint | null {
  const enemy = character.combatant;
  if (!isBellWardenCombatant(enemy)) return null;
  if (distanceFt > reachFt) return null;

  if (character.combat_flags?.bell_warden_weakness_advantage) {
    return {
      summary: t('Combat hint: weakness exposed — attacks have advantage this turn.'),
      detail: t('Combat hint: bell weakness detail — strike before the Warden recovers.'),
    };
  }

  const phase = enemy?.boss_phase ?? 1;
  if (phase >= 2) {
    return {
      summary: t('Combat hint: Bell Chorus — press melee; foe turns may force Wisdom saves.'),
      detail: t('Combat hint: bell chorus detail — use Disengage to retreat without provoking.'),
    };
  }

  return {
    summary: t('Combat hint: Bell Warden melee — end phase I before the chorus rings.'),
  };
}
