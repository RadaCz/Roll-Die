import type { Locale } from '../i18n';
import type { Character } from '../types';
import type { CombatActionDeckModel } from './combatActions';
import { readCombatTactics } from './combatRange';
import { formatSpellRangeDenial, spellRangeRow } from './combatSpellRange';
import { formatWeaponRangeDenialShort } from './combatWeaponRange';

export type CombatDeckTab = 'weapons' | 'spells' | 'items' | 'abilities';

function spellNameFromActionId(id: string): string | null {
  if (!id.startsWith('spell-')) return null;
  return id.slice('spell-'.length).trim() || null;
}

/** Player-facing reach line above the deck — engine-backed, not tactic-card chips. */
export function combatDecisionRangeStatus(
  character: Character,
  deckTab: CombatDeckTab,
  deck: CombatActionDeckModel,
  locale: Locale,
  t: (key: string) => string,
): string | null {
  const tactics = readCombatTactics(character);
  const distanceFt = tactics?.distance_ft;

  if (deck.abilityActions.length > 0) {
    const anyCastable = deck.abilityActions.some(item => !item.disabled && item.action);
    if (!anyCastable) {
      for (const item of deck.abilityActions) {
        if (item.kind !== 'spell') continue;
        const name = spellNameFromActionId(item.id);
        if (!name) continue;
        const row = spellRangeRow(character, name);
        if (row?.can_cast === false) {
          return formatSpellRangeDenial(row, locale, t, distanceFt);
        }
      }
    }
  }

  if (deckTab !== 'weapons') return null;

  const wr = tactics?.weapon_range;
  if (!wr || wr.can_attack !== false) return null;
  return formatWeaponRangeDenialShort(wr, locale, distanceFt);
}