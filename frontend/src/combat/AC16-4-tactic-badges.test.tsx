import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CombatActionItem } from './combatActions';
import { CombatActionButton } from './CombatUI';

vi.mock('../i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: 'en' as const,
  }),
}));

const baseItem: CombatActionItem = {
  id: 'step_back',
  kind: 'movement',
  label: 'Step back',
  description: 'test',
  icon: 'retreat',
  action: 'step back 5 ft',
  disabled: false,
  domData: { 'data-oa-risk': 'true' },
};

describe('AC16-4 tactics grid OA / disengage badges', () => {
  it('styles tactic OA and disengage-active cards in play.css', () => {
    const css = readFileSync(resolve(__dirname, '../styles/play.css'), 'utf8');
    expect(css).toContain('.combat-action-tactic-flag-oa');
    expect(css).toContain("[data-oa-risk='true']");
    expect(css).toContain("[data-disengage-active='true']");
  });

  it('shows opportunity-attack badge on step back when OA risk and tactics cost row', () => {
    render(
      <CombatActionButton
        item={baseItem}
        busy={false}
        pendingId=""
        showEconomyCost
        onPress={() => {}}
      />,
    );
    expect(screen.getByTestId('combat-tactic-oa-badge')).toHaveTextContent('Opportunity attack');
  });

  it('shows disengage badge when disengage active on tactics row', () => {
    const disengageItem: CombatActionItem = {
      id: 'disengage',
      kind: 'defend',
      label: 'Disengage',
      description: 'active',
      icon: 'disengage',
      action: 'disengage',
      disabled: false,
      domData: { 'data-disengage-active': 'true' },
    };
    render(
      <CombatActionButton
        item={disengageItem}
        busy={false}
        pendingId=""
        showEconomyCost
        onPress={() => {}}
      />,
    );
    expect(screen.getByTestId('combat-tactic-disengage-badge')).toHaveTextContent('Disengage');
  });

  it('hides OA tactic badges on main weapon row (no showEconomyCost)', () => {
    render(
      <CombatActionButton item={baseItem} busy={false} pendingId="" onPress={() => {}} />,
    );
    expect(screen.queryByTestId('combat-tactic-oa-badge')).toBeNull();
  });

  it('shows out-of-melee chip from statusChip without showEconomyCost', () => {
    const attackItem: CombatActionItem = {
      id: 'attack',
      kind: 'attack',
      label: 'Attack',
      description: 'strike',
      icon: 'attack',
      action: 'attack goblin',
      disabled: true,
      statusChip: { label: 'Out of melee', tone: 'warn' },
    };
    render(
      <CombatActionButton item={attackItem} busy={false} pendingId="" primary onPress={() => {}} />,
    );
    expect(screen.getByTestId('combat-tactic-range-badge')).toHaveTextContent('Out of melee');
  });

  it('styles range warn chips in play.css', () => {
    const css = readFileSync(resolve(__dirname, '../styles/play.css'), 'utf8');
    expect(css).toContain('.combat-action-tactic-flag-warn');
    expect(css).toContain('.combat-action-out-of-range');
  });
});