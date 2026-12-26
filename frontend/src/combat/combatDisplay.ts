import type { Locale } from '../i18n';
import { displayCreature, displayLocation } from '../i18n/gameDisplay';
import type { Character, JournalEvent } from '../types';
import { lastCombatBeat } from './combatActions';

/** Current play location from engine-backed character state (not journal history). */
export function canonicalPlayLocation(character: Character): string | null {
  const loc = character.location?.trim();
  return loc || null;
}

export function combatAtmosphereLine(character: Character, locale: Locale): string {
  const place = canonicalPlayLocation(character);
  const foe = character.combatant?.name;

  const placeLabel = place ? displayLocation(place, locale) : null;
  const foeLabel = foe ? displayCreature(foe, locale) : null;
  if (locale === 'cs') {
    if (placeLabel && foeLabel) return `Souboj v místě ${placeLabel}. Proti tobě stojí ${foeLabel}.`;
    if (placeLabel) return `Souboj v místě ${placeLabel}.`;
    if (foeLabel) return `Proti tobě stojí ${foeLabel}.`;
    return 'Čepel je tasená — boj právě probíhá.';
  }
  if (place && foe) return `Fight at ${place}. ${foe} stands against you.`;
  if (place) return `Fight at ${place}.`;
  if (foe) return `${foe} stands against you.`;
  return 'Steel is drawn — the clash is underway.';
}

/** True when the latest combat journal entry is only the enemy spawn (no strike yet). */
export function isPreStrikeCombatBeat(events: JournalEvent[]): boolean {
  const beat = lastCombatBeat(events);
  if (!beat) return true;
  const struck = (beat.resolution?.beats ?? []).some(row => (
    row.kind === 'attack' || row.kind === 'damage' || row.kind === 'spell_damage'
  ));
  if (struck) return false;
  const blob = `${beat.action} ${beat.result}`.toLowerCase();
  if (blob.includes('attack roll') || /\battack with\b/.test(blob)) return false;
  return blob.includes('an enemy appears:') || blob.includes('initiative:');
}

/** Journal rows that mark the start of a distinct combat encounter (survey spawn or attack-opened initiative). */
function combatOpeningJournalRows(events: JournalEvent[]): JournalEvent[] {
  return events.filter(event => (
    /an enemy appears:/i.test(event.result)
    || /\binitiative:\s*you\s+\d+/i.test(event.result)
  ));
}

/** Show first-fight coaching only while the campaign's first encounter awaits its opening action. */
export function isFirstCombatEncounter(events: JournalEvent[]): boolean {
  return combatOpeningJournalRows(events).length === 1;
}

/** True when the current/latest encounter explicitly records a natural survey d6 trigger. */
export function latestCombatWasTriggeredBySurveyRoll(events: JournalEvent[]): boolean {
  const latestSpawn = [...events].reverse().find(event => /an enemy appears:/i.test(event.result));
  if (!latestSpawn) return false;

  const result = latestSpawn.result;
  // A loud cellar panel forces the encounter; a coincidental 1 is not its cause.
  if (/grinding noise from forcing the panel|answers the noise you made at the panel/i.test(result)) {
    return false;
  }
  return /exploration roll:\s*1\s+on a six-sided die/i.test(result);
}

export function combatIntroProse(character: Character, locale: Locale): string {
  const foe = character.combatant?.name ?? (locale === 'cs' ? 'nepřítel' : 'a foe');
  const place = canonicalPlayLocation(character);
  const placeLabel = place ? displayLocation(place, locale) : null;
  const foeLabel = displayCreature(foe, locale);
  const lower = foe.toLowerCase();

  if (locale === 'cs') {
    if (lower.includes('goblin')) {
      const where = placeLabel ? `V ${placeLabel} ` : '';
      return (
        `${where}se z temnoty vynoří ${foeLabel}. Vychrtlé prsty svírají zbraň ` +
        'a jeho pohled tě měří s podezřívavou ostražitostí — jakmile tě zaznamená, napřímí se do bojového postoje.'
      );
    }
    if (placeLabel) {
      return (
        `V prostoru ${placeLabel} se před tebou rýsuje ${foeLabel}. ` +
        'Střetnutí přeruší chladné ticho — protivník se napřímí a čeká tvůj první tah.'
      );
    }
    return `Před tebou se vynoří ${foeLabel}. Jak tě zaznamená, ustoupí do bojového postoje.`;
  }

  if (lower.includes('goblin')) {
    const where = place ? `In ${place}, ` : '';
    return (
      `${where}${foe} slips from the shadows with a wary grip on a blade. ` +
      'The moment you are spotted, the creature squares up to fight.'
    );
  }
  if (place) {
    return (
      `In ${place}, ${foe} steps into view. The stillness breaks as your foe squares up and watches your next move.`
    );
  }
  return `${foe} emerges to face you. As you meet its gaze, the fight is ready to begin.`;
}

/** One class-shaped line on the debut fight intro — points to the live combat deck tabs. */
export function combatFirstFightClassTip(
  character: Character,
  t: (value: string) => string,
): string | null {
  const klass = String(character.character_class || '').toLowerCase();
  const level = character.level ?? 1;
  switch (klass) {
    case 'fighter':
      return t(
        'As a Fighter, strike from Weapons and open Abilities for Second Wind when you are wounded.',
      );
    case 'rogue':
      if (level >= 2) {
        return t(
          'As a Rogue, strike from Weapons and use Abilities for Hide when you need cover.',
        );
      }
      return t(
        'As a Rogue, strike from Weapons — Hide on Abilities unlocks at 2nd level.',
      );
    case 'cleric':
      return t(
        'As a Cleric, cast from Spells — Sacred Flame and other cantrips cost no slot.',
      );
    case 'wizard':
      return t(
        'As a Wizard, cast cantrips from Spells — Fire Bolt and similar tricks cost no slot.',
      );
    default:
      return null;
  }
}
