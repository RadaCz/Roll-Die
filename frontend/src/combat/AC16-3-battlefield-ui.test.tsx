import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Character } from '../types';
import { CS_METRE_SUFFIX, formatWizardSpeedFt } from '../character/wizardDisplay';
import { CombatBattlefieldTrack } from './CombatBattlefieldTrack';
import { CombatChronicleFold } from './CombatChronicleFold';

vi.mock('../i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: 'cs' as const,
  }),
}));

const fighter: Character = {
  id: '1',
  name: 'A',
  race: 'human',
  character_class: 'fighter',
  abilities: {},
  level: 1,
  hp: 10,
  max_hp: 12,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: true,
  combat_turn: 'player',
  combatant: { name: 'Goblin scout', hp: 4, max_hp: 7, armor_class: 13 },
  combat_tactics: {
    distance_ft: 65,
    movement_remaining_ft: 10,
    weapon_range: { normal_ft: 5, can_attack: false },
  },
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
};

const meleeFighter: Character = {
  ...fighter,
  combat_tactics: {
    distance_ft: 5,
    movement_remaining_ft: 25,
    weapon_range: { normal_ft: 5, can_attack: true },
    foe_opportunity_attack_risk: true,
  },
};

describe('AC16-3 battlefield UI', () => {
  it('renders track with 18+ m label and weapon reach band', () => {
    const { container } = render(<CombatBattlefieldTrack character={fighter} />);
    expect(container.querySelector('.combat-battlefield-far-label')?.textContent).toBe(
      `18+${CS_METRE_SUFFIX}`,
    );
    expect(container.querySelector('.combat-battlefield-caption strong')?.textContent).toBe(
      formatWizardSpeedFt(65, 'cs'),
    );
    expect(container.querySelector('.combat-battlefield-weapon-reach')).toBeTruthy();
    expect(screen.getByTestId('combat-battlefield-track')).toHaveAttribute('data-distance-ft', '65');
    expect(screen.getByTestId('combat-battlefield-move-band')).toBeTruthy();
    expect(container.querySelector('.combat-battlefield-foe-token')).toBeTruthy();
    expect(screen.getByTestId('combat-battlefield-movement').textContent?.replace(/\s/g, ' ')).toContain(
      'Movement left:',
    );
    expect(screen.getByTestId('combat-battlefield-movement').textContent).toMatch(/3\s*m/);
    expect(screen.getByTestId('combat-battlefield-track')).toHaveAttribute('data-oa-risk', 'false');
    expect(screen.queryByTestId('combat-battlefield-oa-hint')).toBeNull();
  });

  it('shows OA rail hint in melee when engine reports retreat risk', () => {
    render(<CombatBattlefieldTrack character={meleeFighter} />);
    expect(screen.getByTestId('combat-battlefield-track')).toHaveAttribute('data-in-melee', 'true');
    expect(screen.getByTestId('combat-battlefield-track')).toHaveAttribute('data-oa-risk', 'true');
    expect(screen.getByTestId('combat-battlefield-oa-hint').textContent).toBe('Opportunity attack');
  });

  it('hides OA rail hint when engine clears foe_opportunity_attack_risk', () => {
    render(
      <CombatBattlefieldTrack
        character={{
          ...meleeFighter,
          combat_tactics: {
            ...meleeFighter.combat_tactics!,
            foe_opportunity_attack_risk: false,
          },
        }}
      />,
    );
    expect(screen.getByTestId('combat-battlefield-track')).toHaveAttribute('data-oa-risk', 'false');
    expect(screen.queryByTestId('combat-battlefield-oa-hint')).toBeNull();
  });

  it('shows long-range disadvantage on rail caption when attack is legal', () => {
    render(
      <CombatBattlefieldTrack
        character={{
          ...fighter,
          combat_tactics: {
            distance_ft: 90,
            movement_remaining_ft: 30,
            weapon_range: {
              can_attack: true,
              normal_ft: 80,
              long_ft: 320,
              disadvantage_reason: 'long range',
            },
          },
        }}
      />,
    );
    expect(screen.getByTestId('combat-battlefield-range-tag').textContent).toBe(
      'Long range — disadvantage on attack',
    );
  });

  it('shows disengage-safe badge instead of OA hint when disengaged in melee', () => {
    render(
      <CombatBattlefieldTrack
        character={{
          ...meleeFighter,
          combat_flags: { disengaged: true },
        }}
      />,
    );
    expect(screen.queryByTestId('combat-battlefield-oa-hint')).toBeNull();
    expect(screen.getByTestId('combat-battlefield-oa-safe').textContent).toBe('Disengage');
  });

  it('shows foe reaction spent badge when engine cleared OA risk', () => {
    render(
      <CombatBattlefieldTrack
        character={{
          ...meleeFighter,
          combat_tactics: {
            ...meleeFighter.combat_tactics!,
            foe_opportunity_attack_risk: false,
          },
          combat_flags: { enemy_reaction_used: true },
        }}
      />,
    );
    expect(screen.queryByTestId('combat-battlefield-oa-hint')).toBeNull();
    expect(screen.getByTestId('combat-battlefield-foe-reaction-spent').textContent).toBe(
      'Foe reaction spent',
    );
  });

  it('shows no-reactions badge after Shocking Grasp rider', () => {
    render(
      <CombatBattlefieldTrack
        character={{
          ...meleeFighter,
          combat_tactics: {
            ...meleeFighter.combat_tactics!,
            foe_opportunity_attack_risk: false,
          },
          combat_flags: { enemy_shocking_grasp_no_reactions: true },
        }}
      />,
    );
    expect(screen.queryByTestId('combat-battlefield-oa-hint')).toBeNull();
    expect(screen.getByTestId('combat-battlefield-foe-no-reactions').textContent).toBe(
      'No reactions',
    );
    expect(screen.queryByTestId('combat-battlefield-foe-reaction-spent')).toBeNull();
  });
});

describe('AC16-3 combat chronicle fold', () => {
  it('shows collapsed Průběh boje when prior beats exist', () => {
    render(
      <CombatChronicleFold
        events={[
          { id: 1, action: 'attack goblin', result: 'hit', created_at: new Date().toISOString() },
          { id: 2, action: 'defend', result: 'stance', created_at: new Date().toISOString() },
        ]}
      />,
    );
    expect(screen.getByText('Combat progress')).toBeInTheDocument();
  });
});