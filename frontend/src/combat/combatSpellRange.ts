import type { Locale } from '../i18n';
import { formatWizardSpeedFt } from '../character/wizardDisplay';
import { displaySpellName } from '../spells/spellDisplay';
import type { Character } from '../types';

export interface CombatSpellTacticRow {
  name: string;
  range_ft: number | null;
  can_cast: boolean;
  denial?: string | null;
  /** Engine mirror of spell_ranged_disadvantage (Fire Bolt, Scorching Ray, Eldritch Blast in melee). */
  disadvantage_reason?: string | null;
}

export function readCombatSpellTactics(character: Character): CombatSpellTacticRow[] {
  const rows = character.combat_tactics?.spells;
  return Array.isArray(rows) ? (rows as CombatSpellTacticRow[]) : [];
}

export function spellRangeRow(
  character: Character,
  spellName: string,
): CombatSpellTacticRow | undefined {
  const key = spellName.trim().toLowerCase();
  return readCombatSpellTactics(character).find(row => row.name.trim().toLowerCase() === key);
}

const SPELL_SLOT_DENIAL = /^You have no level (\d+) spell slots available\./;
const SPELL_PAIRING_BONUS_THEN_LEVELED =
  /^After a bonus-action spell, you may only cast a cantrip with your action this turn\./;
const SPELL_FULL_HEALTH_DENIAL = /^You are already at full health\./;
const SPELL_AID_ALREADY_ACTIVE_DENIAL =
  /^Aid is already bolstering you\. No spell slot was spent\./;
const SPELL_MAGE_ARMOR_WORN_ARMOR_DENIAL =
  /^Mage Armor has no effect while you wear armor\. No spell slot was spent\./;
const SPELL_MAGE_ARMOR_ALREADY_ACTIVE_DENIAL =
  /^Mage Armor is already protecting you\. No spell slot was spent\./;
const SPELL_SPARE_DYING_STANDING_DENIAL =
  /^Spare the Dying only steadies a creature at 0 hit points\. You are still standing, so nothing changes\./;

export function formatSpellRangeDenial(
  row: CombatSpellTacticRow,
  locale: Locale,
  t: (value: string) => string,
  distanceFt?: number | null,
): string {
  if (row.denial && SPELL_SLOT_DENIAL.test(row.denial)) {
    return locale === 'en' ? row.denial : t('You have no spell slots available for this spell level.');
  }
  if (row.denial && SPELL_PAIRING_BONUS_THEN_LEVELED.test(row.denial)) {
    return locale === 'en'
      ? row.denial
      : t('After a bonus-action spell, you may only cast a cantrip with your action this turn.');
  }
  if (row.denial && SPELL_FULL_HEALTH_DENIAL.test(row.denial)) {
    return locale === 'en' ? row.denial : t('You are already at full health.');
  }
  if (row.denial && SPELL_AID_ALREADY_ACTIVE_DENIAL.test(row.denial)) {
    return locale === 'en'
      ? row.denial
      : t('Aid is already bolstering you. No spell slot was spent.');
  }
  if (row.denial && SPELL_MAGE_ARMOR_WORN_ARMOR_DENIAL.test(row.denial)) {
    return locale === 'en'
      ? row.denial
      : t('Mage Armor has no effect while you wear armor. No spell slot was spent.');
  }
  if (row.denial && SPELL_MAGE_ARMOR_ALREADY_ACTIVE_DENIAL.test(row.denial)) {
    return locale === 'en'
      ? row.denial
      : t('Mage Armor is already protecting you. No spell slot was spent.');
  }
  if (row.denial && SPELL_SPARE_DYING_STANDING_DENIAL.test(row.denial)) {
    return locale === 'en'
      ? row.denial
      : t(
          'Spare the Dying only steadies a creature at 0 hit points. You are still standing, so nothing changes.',
        );
  }
  if (locale === 'en' && row.denial) {
    return row.denial;
  }
  if (row.range_ft == null) {
    return row.denial ?? t('Target is out of spell range.');
  }
  const spellLabel = displaySpellName(row.name, locale, t);
  const rangeLabel = formatWizardSpeedFt(row.range_ft, locale);
  const burningHandsCone = row.name.trim().toLowerCase() === 'burning hands';
  if (locale === 'cs') {
    if (burningHandsCone) {
      return `${spellLabel} zasáhnou jen do ${rangeLabel} od tebe.`;
    }
    if (typeof distanceFt === 'number' && Number.isFinite(distanceFt)) {
      const distanceLabel = formatWizardSpeedFt(distanceFt, locale);
      return `${spellLabel} má dosah ${rangeLabel}. Nepřítel je ${distanceLabel} daleko.`;
    }
    return `${spellLabel} má dosah ${rangeLabel}.`;
  }
  if (typeof distanceFt === 'number' && Number.isFinite(distanceFt)) {
    return `${row.name} has a range of ${row.range_ft} ft. The enemy is ${distanceFt} ft away.`;
  }
  return row.denial ?? `${row.name} has a range of ${row.range_ft} ft.`;
}