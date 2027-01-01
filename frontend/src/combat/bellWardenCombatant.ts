import type { Character, Combatant } from '../types';

const BELL_WARDEN_NAME = /bell warden|strážce zvonu/i;
const CHORUS_EVENT = /combat shift —|bell chorus|sbor zvonů/i;

export function isBellWardenCombatant(combatant: Combatant | null | undefined): combatant is Combatant {
  if (!combatant) return false;
  if (combatant.template_key === 'bell_warden') return true;
  return BELL_WARDEN_NAME.test(String(combatant.name ?? ''));
}

export function streamMentionsBellChorus(events: string[]): boolean {
  const blob = events.join('\n');
  return CHORUS_EVENT.test(blob);
}

/** Merge engine Bell Chorus phase into the streamed character snapshot (no HP-based guessing). */
export function mergeBellWardenChorusFromTurn(
  previous: Character,
  incoming: Character,
  events: string[],
  classFacts?: { boss_phase?: number; bell_warden_phase?: string } | null,
): Character {
  const chorusFromEngine = classFacts?.boss_phase === 2 || streamMentionsBellChorus(events);
  if (!chorusFromEngine) return incoming;

  const streamCombatant = incoming.combatant;
  const fallbackCombatant = previous.combatant;
  const combatant = streamCombatant ?? fallbackCombatant;
  if (!isBellWardenCombatant(combatant)) return incoming;

  const mergedCombatant: Combatant = streamCombatant
    ? {
        ...streamCombatant,
        template_key: streamCombatant.template_key ?? 'bell_warden',
        boss_phase: 2,
      }
    : {
        ...combatant,
        template_key: combatant.template_key ?? 'bell_warden',
        boss_phase: 2,
      };

  let merged: Character = { ...incoming, combatant: mergedCombatant };

  // The engine snapshot remains authoritative.  A same-turn Chorus + lethal
  // result may carry phase-II evidence while already leaving combat; retain
  // the evidence on the combatant, but never resurrect `in_combat` in the UI.
  // Fabricating a live fight here leaves the dead combat deck mounted forever
  // because no later stream frame is guaranteed to arrive.
  return merged;
}
