import type { CombatActionItem } from './combatActions';

/** One-line economy cost for combat deck tiles (COMBAT_SPEC C2). */
export function combatActionCostLabel(
  item: Pick<CombatActionItem, 'kind' | 'economySlot'>,
  t: (key: string) => string,
): string | undefined {
  if (item.economySlot === 'action') return t('Main action');
  if (item.economySlot === 'bonus') return t('Bonus action');
  if (item.economySlot === 'reaction') return t('Reaction');
  if (item.kind === 'movement') return t('Uses movement');
  return undefined;
}