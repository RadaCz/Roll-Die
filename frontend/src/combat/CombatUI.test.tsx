import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Character, Spell } from '../types';
import { CombatActionDeck, CombatHeroStrip } from './CombatUI';

vi.mock('../i18n', () => ({
  useI18n: () => ({
    t: (key: string) => {
      if (key === 'paralyzed') return 'Paralyza';
      if (key === 'End turn' && localStorage.getItem('app_locale') === 'cs') return 'Konec tahu';
      return key;
    },
    locale: (localStorage.getItem('app_locale') === 'cs' ? 'cs' : 'en') as 'en' | 'cs',
  }),
}));

const combatHero: Character = {
  id: '1',
  name: 'Alden',
  race: 'elf',
  character_class: 'wizard',
  level: 2,
  abilities: {},
  hp: 8,
  max_hp: 12,
  armor_class: 12,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'The Sunken Corridor',
  in_combat: true,
  combatant: { name: 'Cellar ghoul', hp: 10, max_hp: 22, armor_class: 12 },
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'intelligence',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
  conditions: [{ condition_id: 'paralyzed', source_id: 'ghoul' }],
};

describe('CombatActionDeck enemy turn', () => {
  it('replaces disabled action grid with a compact wait panel', () => {
    render(
      <CombatActionDeck
        character={{ ...combatHero, combat_turn: 'enemy', conditions: [] }}
        spells={[]}
        busy={false}
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByTestId('combat-enemy-wait')).toHaveTextContent(
      'Enemy turn — wait for the outcome.',
    );
    expect(screen.queryByRole('button', { name: /^Attack\b/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Action economy' })).not.toBeInTheDocument();
    expect(screen.getByTestId('combat-action-target-context')).toBeInTheDocument();
  });

  it('shows resolving copy on the wait panel while busy', () => {
    render(
      <CombatActionDeck
        character={{ ...combatHero, combat_turn: 'enemy', conditions: [] }}
        spells={[]}
        busy
        turnPhase="narrating"
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByTestId('combat-enemy-wait')).toHaveTextContent(
      'The narrator is shaping the moment…',
    );
  });

  it('shows Lite narrator wait copy in closed-beta Lite economy during enemy turn', () => {
    render(
      <CombatActionDeck
        character={{ ...combatHero, combat_turn: 'enemy', conditions: [] }}
        narrationEconomy={{
          balance: 0,
          balance_tenths: 0,
          tier: 'lite',
          tiers: [{ key: 'lite', label: 'Lite', cost: 0, description: '' }],
          packages: [],
        }}
        spells={[]}
        busy
        turnPhase="narrating"
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByTestId('combat-enemy-wait')).toHaveTextContent(
      'Lite narrator is shaping your beat…',
    );
  });
});

describe('CombatActionDeck paralysis', () => {
  it('explains movement separately from actions and keeps it available after an attack', () => {
    const character: Character = {
      ...combatHero,
      combat_turn: 'player',
      conditions: [],
      combat_flags: { action_used: true },
      combat_tactics: {
        distance_ft: 15,
        movement_remaining_ft: 15,
        speed_ft: 30,
        weapon_range: {
          can_attack: false,
          weapon_key: 'longsword',
          weapon_type: 'melee',
          normal_ft: 5,
        },
      },
    };
    render(
      <CombatActionDeck character={character} spells={[]} busy={false} onAction={vi.fn()} />,
    );

    expect(screen.getByTestId('combat-deck-tab-abilities')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('combat-tactics-explainer')).toHaveTextContent(
      'You can move after an attack; Sprint spends your main action.',
    );
    expect(screen.getByRole('button', { name: /Advance/i })).toBeEnabled();
    fireEvent.click(screen.getByTestId('combat-deck-tab-weapons'));
    expect(screen.getByRole('button', { name: /^Attack/i })).toBeDisabled();
  });

  it('shows only status message and Continue when paralyzed on player turn', async () => {
    const onAction = vi.fn();
    render(
      <CombatActionDeck
        character={{ ...combatHero, combat_turn: 'player' }}
        spells={[]}
        busy={false}
        onAction={onAction}
      />,
    );
    expect(screen.getByText('You are paralyzed this turn and cannot act.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Attack\b/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Advance/i })).not.toBeInTheDocument();
    const cont = screen.getByRole('button', { name: /^Continue$/i });
    fireEvent.click(cont);
    expect(onAction).toHaveBeenCalledWith('end turn');
  });
});

describe('CombatActionDeck dodge status', () => {
  it('shows engine dodging flag in decision-context tactics strip', () => {
    const character: Character = {
      ...combatHero,
      combat_turn: 'player',
      conditions: [],
      dodging: true,
      combat_flags: { action_used: true },
      combat_tactics: {
        distance_ft: 5,
        movement_remaining_ft: 25,
        speed_ft: 30,
        weapon_range: { can_attack: true, normal_ft: 5, weapon_key: 'longsword' },
      },
    };
    render(
      <CombatActionDeck character={character} spells={[]} busy={false} onAction={vi.fn()} />,
    );
    const status = screen.getByTestId('combat-dodge-active-status');
    expect(status).toHaveTextContent(/Defend active/i);
    expect(screen.getByTestId('combat-decision-context')).toContainElement(status);
  });

  it('hides dodge status during enemy turn even if dodging flag stale', () => {
    render(
      <CombatActionDeck
        character={{
          ...combatHero,
          combat_turn: 'enemy',
          conditions: [],
          dodging: true,
        }}
        spells={[]}
        busy={false}
        onAction={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('combat-dodge-active-status')).not.toBeInTheDocument();
  });
});

describe('CombatActionDeck tab deck', () => {
  it('shows Weapons / Spells / Items / Class abilities tabs on player turn', () => {
    const character: Character = {
      ...combatHero,
      combat_turn: 'player',
      conditions: [],
    };
    render(
      <CombatActionDeck character={character} spells={[]} busy={false} onAction={vi.fn()} />,
    );
    expect(screen.getByTestId('combat-deck-tabs')).toBeInTheDocument();
    expect(screen.getByTestId('combat-deck-tab-weapons')).toBeInTheDocument();
    expect(screen.getByTestId('combat-deck-tab-spells')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('combat-deck-tab-weapons'));
    expect(screen.getByRole('button', { name: /^Attack/i })).toBeInTheDocument();
  });

  it('opens Spells tab by default when out of melee and a ranged spell can be cast', () => {
    const wizard: Character = {
      ...combatHero,
      character_class: 'wizard',
      level: 2,
      combat_turn: 'player',
      conditions: [],
      known_spells: ['Fire Bolt'],
      prepared_spells: ['Fire Bolt'],
      combatant: { name: 'Goblin scout', hp: 8, max_hp: 8, armor_class: 12 },
      combat_tactics: {
        distance_ft: 60,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: false, weapon_key: 'quarterstaff', weapon_type: 'melee', normal_ft: 5 },
        spells: [{ name: 'Fire Bolt', range_ft: 120, can_cast: true }],
      },
    };
    const spells: Spell[] = [
      { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
    ];
    render(
      <CombatActionDeck character={wizard} spells={spells} busy={false} onAction={vi.fn()} />,
    );
    expect(screen.getByTestId('combat-deck-tab-spells')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /Fire Bolt/i })).toBeInTheDocument();
  });

  it('surfaces engine spell range denial in decision context when every spell is out of range', () => {
    const wizard: Character = {
      ...combatHero,
      character_class: 'wizard',
      level: 2,
      combat_turn: 'player',
      conditions: [],
      known_spells: ['Fire Bolt'],
      prepared_spells: ['Fire Bolt'],
      combatant: { name: 'Goblin scout', hp: 8, max_hp: 8, armor_class: 12 },
      combat_tactics: {
        distance_ft: 121,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: false, weapon_key: 'quarterstaff', weapon_type: 'melee', normal_ft: 5 },
        spells: [
          {
            name: 'Fire Bolt',
            range_ft: 120,
            can_cast: false,
            denial: 'Fire Bolt has a range of 120 ft. The enemy is 121 ft away.',
          },
        ],
      },
    };
    const spells: Spell[] = [
      { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
    ];
    render(
      <CombatActionDeck character={wizard} spells={spells} busy={false} onAction={vi.fn()} />,
    );
    const status = screen.getByTestId('combat-decision-range-status');
    expect(status).toBeInTheDocument();
    expect(status.textContent).toMatch(/Fire Bolt|121|120/);
  });

  it('opens Class abilities tab by default when attack is out of reach but class powers are ready', () => {
    const cleric: Character = {
      ...combatHero,
      character_class: 'cleric',
      level: 2,
      combat_turn: 'player',
      conditions: [],
      channel_divinity_available: true,
      combatant: { name: 'Echo shadow', hp: 16, max_hp: 16, armor_class: 12 },
      combat_tactics: {
        distance_ft: 60,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: false, weapon_key: 'mace', weapon_type: 'melee', normal_ft: 5 },
      },
    };
    render(
      <CombatActionDeck character={cleric} spells={[]} busy={false} onAction={vi.fn()} />,
    );
    expect(screen.getByTestId('combat-deck-tab-abilities')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /Turn Undead/i })).toBeInTheDocument();
  });

  it('keeps the player tab across player turns when it still has enabled actions', () => {
    const cleric: Character = {
      ...combatHero,
      character_class: 'cleric',
      level: 2,
      combat_turn: 'player',
      conditions: [],
      channel_divinity_available: true,
      combatant: { name: 'Echo shadow', hp: 16, max_hp: 16, armor_class: 12 },
      combat_tactics: {
        distance_ft: 10,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: { can_attack: true, weapon_key: 'mace', weapon_type: 'melee', normal_ft: 5 },
      },
    };
    const { rerender } = render(
      <CombatActionDeck character={cleric} spells={[]} busy={false} onAction={vi.fn()} />,
    );
    fireEvent.click(screen.getByTestId('combat-deck-tab-weapons'));
    expect(screen.getByTestId('combat-deck-tab-weapons')).toHaveAttribute('aria-selected', 'true');
    rerender(
      <CombatActionDeck
        character={{ ...cleric, combat_turn: 'enemy' }}
        spells={[]}
        busy={false}
        onAction={vi.fn()}
      />,
    );
    rerender(
      <CombatActionDeck character={{ ...cleric, combat_turn: 'player' }} spells={[]} busy={false} onAction={vi.fn()} />,
    );
    expect(screen.getByTestId('combat-deck-tab-weapons')).toHaveAttribute('aria-selected', 'true');
  });
});

describe('CombatHeroStrip vitals (narrow)', () => {
  it('exposes compact HP/AC tokens and grouped condition chips at 320px', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 320 });
    window.dispatchEvent(new Event('resize'));
    const { container } = render(<CombatHeroStrip character={combatHero} />);
    expect(screen.getByTestId('combat-hero-vitals').querySelectorAll('.combat-stat-token')).toHaveLength(3);
    expect(screen.getByTestId('combat-hero-level')).toHaveTextContent('2');
    expect(screen.getByTestId('combat-hero-hp')).toHaveTextContent('8/12');
    expect(screen.getByTestId('combat-hero-ac')).toHaveTextContent('12');
    expect(screen.getByTestId('combat-hero-conditions')).toBeInTheDocument();
    expect(container.querySelector('.combat-hero-hp-track')).toBeTruthy();
  });
});

describe('CombatHeroStrip spell slots', () => {
  it('shows compact slot summary in the vitals strip for casters', () => {
    const caster: Character = {
      ...combatHero,
      conditions: [],
      max_spell_slots: { 1: 2 },
      spell_slots: { 1: 1 },
    };
    render(<CombatHeroStrip character={caster} />);
    expect(screen.getByTestId('combat-hero-spell-slots')).toHaveTextContent('L1: 1/2');
    expect(screen.getByTestId('combat-hero-vitals').querySelectorAll('.combat-stat-token')).toHaveLength(4);
  });
});

describe('CombatHeroStrip conditions', () => {
  it('pulses HP when hero takes damage', () => {
    const { rerender } = render(<CombatHeroStrip character={combatHero} />);
    rerender(<CombatHeroStrip character={{ ...combatHero, hp: 5 }} />);
    expect(document.querySelector('.combat-stat-hp-damage')).toBeTruthy();
  });

  it('renders engine condition chips', () => {
    render(<CombatHeroStrip character={combatHero} />);
    expect(screen.getByText('Paralyza')).toBeInTheDocument();
  });

  it('omits chips when conditions are cleared', () => {
    const cleared = { ...combatHero, conditions: [] };
    const { rerender } = render(<CombatHeroStrip character={combatHero} />);
    expect(screen.getByText('Paralyza')).toBeInTheDocument();
    rerender(<CombatHeroStrip character={cleared} />);
    expect(screen.queryByText('Paralyza')).not.toBeInTheDocument();
  });
});

const fireBoltSpell: Spell = {
  name: 'Fire Bolt',
  level: 0,
  school: 'Evocation',
  casting_time: '1 action',
  range: '120 feet',
  text: 'Ranged spell attack.',
  effect_modeled: true,
};

describe('CombatActionDeck hub density (#2)', () => {
  const playerTurnWizard: Character = {
    ...combatHero,
    combat_turn: 'player',
    conditions: [],
    known_spells: ['Fire Bolt'],
    prepared_spells: ['Fire Bolt'],
    combat_tactics: {
      distance_ft: 30,
      movement_remaining_ft: 30,
      speed_ft: 30,
      weapon_range: { can_attack: true, weapon_key: 'staff', weapon_type: 'melee', normal_ft: 5 },
    },
  };

  it('pins End turn in the deck footer with a dedicated test id', () => {
    render(
      <CombatActionDeck
        character={playerTurnWizard}
        spells={[fireBoltSpell]}
        busy={false}
        onAction={vi.fn()}
      />,
    );
    const footer = screen.getByTestId('combat-deck-footer');
    const endTurn = screen.getByTestId('combat-end-turn');
    expect(footer).toContainElement(endTurn);
    expect(endTurn).toHaveAccessibleName(/^End turn$/i);
  });

  it('fires a quick-hub spell in one tap without opening the Spells tab first', () => {
    const onAction = vi.fn();
    render(
      <CombatActionDeck
        character={playerTurnWizard}
        spells={[fireBoltSpell]}
        busy={false}
        onAction={onAction}
      />,
    );
    fireEvent.click(screen.getByTestId('combat-deck-tab-weapons'));
    const quickCast = within(screen.getByTestId('combat-deck-quick-hub')).getByRole('button', {
      name: /Fire Bolt/i,
    });
    fireEvent.click(quickCast);
    expect(onAction).toHaveBeenCalledWith('cast Fire Bolt at Cellar ghoul');
    expect(screen.getByTestId('combat-deck-tab-weapons')).toHaveAttribute('aria-selected', 'true');
  });

  it('localizes the pinned End turn control in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    render(
      <CombatActionDeck
        character={playerTurnWizard}
        spells={[fireBoltSpell]}
        busy={false}
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByTestId('combat-end-turn')).toHaveAccessibleName(/^Konec tahu$/i);
  });
});
