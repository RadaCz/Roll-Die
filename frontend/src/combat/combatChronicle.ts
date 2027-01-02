import type { JournalEvent } from '../types';
import { hasCombatResolutionBeats, narrationProseFromJournalEvent } from '../journal/chronicle';
import { chipsFromResolution } from './combatResolution';
import type { Locale } from '../i18n';

const ADVANCE_ACTION = /^(?:advance|move\s+closer|p(?:ři|ri)bl(?:i|í)ž|přistoup|pribliz|j(?:du|deme)\s+bl[ií]ž)/i;
const RETREAT_ACTION = /^(?:retreat|step\s+back|move\s+back|ustup|ustoup|couv|j(?:du|deme)\s+zp[eě]t)/i;
const ATTACK_ACTION = /^(?:attack|strike|hit|útok|utok|útoč|utoc|zaútoč|zautoc|udeř|uder|bodn|sekn|střel|strel|stříl|stril|rozsek|napad)/i;
const CAST_ACTION = /^(?:cast|kouzl(?!em\b)|sesl|sesíl|sesil|sešl|zakl|zakouz)/i;
const FLEE_ACTION = /^(?:flee|run\s+away|ut[eéě]k|ut[eéě]c|ut[eě]č|ut[ií]k|prch|unik|zdrh)/i;
const DEFEND_ACTION = /^(?:defend|brace|on\s+guard|guard\s+up|uh[ny]|uhýb|uhyb|obran|br[aá]n|kry(?:j|t))/i;
const END_TURN_ACTION = /^(?:end(?:\s+my)?\s+turn|finish\s+my\s+turn|konec\s+tahu|ukonč(?:ím|it|íš|í|i)?\s+tah|konč(?:ím|it|íš|í|i)?\s+tah)/i;

function isAttackAction(action: string): boolean {
  return ATTACK_ACTION.test(action.trim());
}

function isCastAction(action: string): boolean {
  return CAST_ACTION.test(action.trim());
}

function isAdvanceAction(action: string): boolean {
  return ADVANCE_ACTION.test(action.trim());
}

function isRetreatAction(action: string): boolean {
  return RETREAT_ACTION.test(action.trim());
}

function isFleeAction(action: string): boolean {
  return FLEE_ACTION.test(action.trim());
}

function isDefendAction(action: string): boolean {
  return DEFEND_ACTION.test(action.trim());
}

function isEndTurnAction(action: string): boolean {
  return END_TURN_ACTION.test(action.trim());
}

export function isCombatJournalEvent(event: JournalEvent): boolean {
  if (hasCombatResolutionBeats(event)) return true;
  const blob = `${event.action} ${event.result}`.toLowerCase();
  return (
    isAttackAction(event.action)
    || isDefendAction(event.action)
    || isFleeAction(event.action)
    || isCastAction(event.action)
    || /^(use potion|disengage)/i.test(event.action.trim())
    || isEndTurnAction(event.action)
    || isAdvanceAction(event.action)
    || isRetreatAction(event.action)
    || isFleeAction(event.action)
    || isDefendAction(event.action)
    || /attack roll|damage|initiative|saving throw|hit\.|miss\.|an enemy appears/i.test(blob)
  );
}

/** All combat beats in chronological order (oldest first). */
export function combatJournalBeats(events: JournalEvent[]): JournalEvent[] {
  return events.filter(isCombatJournalEvent);
}

/** Beats before the latest one (for collapsed Průběh boje). */
export function priorCombatBeats(events: JournalEvent[]): JournalEvent[] {
  const beats = combatJournalBeats(events);
  if (beats.length <= 1) return [];
  return beats.slice(0, -1);
}

export function chronicleEntryLabel(event: JournalEvent, locale: Locale): string {
  const action = event.action.trim();
  if (locale === 'cs') {
    if (isAttackAction(action)) return 'Útok';
    if (isDefendAction(action)) return 'Obrana';
    if (isFleeAction(action)) return 'Útěk';
    if (isCastAction(action)) return 'Kouzlo';
    if (/^use potion/i.test(action)) return 'Lektvar';
    if (isAdvanceAction(action)) return 'Přiblížení';
    if (isRetreatAction(action)) return 'Ustoupení';
    if (/^disengage/i.test(action)) return 'Odpoutání';
    if (isEndTurnAction(action)) return 'Konec tahu';
  }
  if (isAttackAction(action)) return 'Attack';
  if (isDefendAction(action)) return 'Defend';
  if (isFleeAction(action)) return 'Flee';
  if (isCastAction(action)) return 'Cast';
  if (isAdvanceAction(action)) return 'Advance';
  if (isRetreatAction(action)) return 'Retreat';
  if (isEndTurnAction(action)) return 'End turn';
  return action.split(/\s+/).slice(0, 2).join(' ');
}

export function chronicleEntrySummary(event: JournalEvent, locale: Locale): string {
  const focus = event.resolution?.combat_beat_focus;
  const heroChips = chipsFromResolution(
    event.resolution,
    locale,
    focus?.last_hero_beat_index != null ? { chipActor: 'hero' } : undefined,
  );
  const foeChips =
    focus?.last_enemy_beat_index != null
      ? chipsFromResolution(event.resolution, locale, { chipActor: 'enemy' })
      : [];
  const chips = [...heroChips, ...foeChips];
  if (chips.length) return chips.map(c => c.label).join(' · ');
  const prose = narrationProseFromJournalEvent(event, locale);
  if (prose) return prose;
  return event.action.trim();
}
