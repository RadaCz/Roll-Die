import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Character, JournalEvent, Spell } from '../types';
import { CombatActionDeck, CombatMoment } from './CombatUI';
import { buildCombatActionDeck, modeledCombatSpells } from './combatActions';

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
  inventory: ['Healing potion'],
  location: 'Cellar',
  in_combat: true,
  combat_turn: 'player',
  combatant: { name: 'Goblin scout', hp: 4, max_hp: 7, armor_class: 13 },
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

const spells: Spell[] = [
  { name: 'Fire Bolt', level: 0, school: 'evocation', text: '', effect_modeled: true },
  { name: 'Shield', level: 1, school: 'abjuration', text: '', effect_modeled: false },
  { name: 'Mage Hand', level: 0, school: 'transmutation', text: '', effect_modeled: true },
];

describe('AC16-2b class powers visible', () => {
  it('shows Second Wind on the class abilities strip', () => {
    const windFighter = {
      ...fighter,
      level: 3,
      second_wind_available: true,
    };
    render(<CombatActionDeck character={windFighter} spells={spells} busy={false} onAction={vi.fn()} />);
    fireEvent.click(screen.getByTestId('combat-deck-tab-abilities'));
    const strip = screen.getByTestId('combat-class-powers');
    expect(within(strip).getByRole('button', { name: /^Second Wind/ })).toBeInTheDocument();
  });
});

describe('AC16-2 action deck layout', () => {
  it('exposes tabbed deck with weapon actions and folded economy', () => {
    const onAction = vi.fn();
    render(<CombatActionDeck character={fighter} spells={spells} busy={false} onAction={onAction} />);
    const deck = screen.getByRole('group', { name: 'Combat actions' });
    expect(within(deck).getByTestId('combat-deck-tabs')).toBeInTheDocument();
    expect(within(deck).getByRole('button', { name: /^Attack/ })).toBeInTheDocument();
    expect(within(deck).getByRole('button', { name: /^Flee/ })).toBeInTheDocument();
    fireEvent.click(within(deck).getByTestId('combat-deck-tab-spells'));
    fireEvent.click(within(deck).getByTestId('combat-deck-tab-items'));
    expect(within(deck).getByRole('button', { name: /Healing potion/i })).toBeInTheDocument();
    const economyFold = deck.querySelector('.combat-economy-fold summary');
    expect(economyFold).not.toBeNull();
    fireEvent.click(economyFold!);
    const economy = within(deck).getByRole('list', { name: 'Action economy' });
    expect(within(economy).getAllByRole('listitem')).toHaveLength(3);
    expect(deck.querySelector('.combat-action-hints')).toBeNull();
  });

  it('places Attack first in the deck model', () => {
    const deck = buildCombatActionDeck(fighter, spells, s => s, 'cs');
    expect(deck.main[0]?.id).toBe('attack');
    expect(deck.main).toHaveLength(4);
  });
});

describe('AC16-5 disabled reasons visible', () => {
  it('renders denial below the main row when attack is out of reach', () => {
    const outOfReach = {
      ...fighter,
      combat_tactics: {
        distance_ft: 60,
        movement_remaining_ft: 30,
        speed_ft: 30,
        weapon_range: {
          can_attack: false,
          weapon_key: 'longsword',
          weapon_type: 'melee',
          normal_ft: 5,
          denial:
            'Longsword cannot reach — 60 ft away (melee reach 5 ft). Move closer first.',
        },
      },
    };
    const { container } = render(
      <CombatActionDeck character={outOfReach} spells={spells} busy={false} onAction={vi.fn()} />,
    );
    const hint = container.querySelector('.combat-tactical-hint-deck .combat-tactical-hint');
    expect(hint).not.toBeNull();
    expect(hint?.textContent).toMatch(/Advance .+ or Sprint/i);
    const decisionContext = screen.getByTestId('combat-decision-context');
    expect(decisionContext).toHaveTextContent(/Target:|Cíl:/i);
    expect(decisionContext).toHaveTextContent(/Distance:|Vzdálenost:/i);
    expect(decisionContext).toHaveTextContent(/Movement left:|Zbývá pohybu:/i);
    fireEvent.click(screen.getByTestId('combat-deck-tab-weapons'));
    const attackBtn = screen.getByRole('button', { name: /^Attack/i });
    expect(attackBtn.querySelector('.combat-action-reason')).toBeNull();
  });
});

describe('AC16-6 modeled spells only', () => {
  it('offers Fire Bolt and Mage Hand in abilities panel but not Shield', async () => {
    const wizard = {
      ...fighter,
      character_class: 'wizard',
      known_spells: ['Fire Bolt', 'Shield', 'Mage Hand'],
      prepared_spells: ['Fire Bolt', 'Shield', 'Mage Hand'],
    };
    expect(modeledCombatSpells(wizard, spells).map(s => s.name)).toEqual(['Fire Bolt', 'Mage Hand']);
    render(<CombatActionDeck character={wizard} spells={spells} busy={false} onAction={vi.fn()} />);
    fireEvent.click(screen.getByTestId('combat-deck-tab-spells'));
    expect(screen.getByRole('button', { name: 'Ohnivá střela' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mágova ruka' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Štít' })).not.toBeInTheDocument();
  });
});

describe('AC16-7 no emoji in combat chrome', () => {
  it('uses SVG icons instead of emoji glyphs on action buttons', () => {
    render(<CombatActionDeck character={fighter} spells={spells} busy={false} onAction={vi.fn()} />);
    const deck = screen.getByRole('group', { name: 'Combat actions' });
    expect(deck.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    expect(deck.querySelectorAll('svg').length).toBeGreaterThan(0);
  });
});

describe('first fight reaction guide', () => {
  const firstSpawnEvents: JournalEvent[] = [
    {
      id: 1,
      action: 'search',
      result: 'An enemy appears: Goblin scout (7 HP).\nInitiative: you first.',
      created_at: new Date().toISOString(),
    },
  ];

  it('shows a one-liner on the first encounter reaction deck', () => {
    const wizard = {
      ...fighter,
      character_class: 'wizard',
      combat_turn: 'reaction' as const,
      combat_reaction_pending: { kind: 'shield_vs_attack' as const },
      known_spells: ['Shield'],
      spell_slots: { '1': 1 },
    };
    render(
      <CombatActionDeck
        character={wizard}
        spells={spells}
        busy={false}
        onAction={vi.fn()}
        events={firstSpawnEvents}
      />,
    );
    expect(screen.getByTestId('combat-first-fight-reaction-guide')).toHaveTextContent(
      /first reaction window/i,
    );
    expect(screen.getByTestId('combat-reaction-hint')).toBeInTheDocument();
  });

  it('omits the one-liner after a second enemy spawn in the journal', () => {
    const wizard = {
      ...fighter,
      character_class: 'wizard',
      combat_turn: 'reaction' as const,
      combat_reaction_pending: { kind: 'shield_vs_attack' as const },
      known_spells: ['Shield'],
      spell_slots: { '1': 1 },
    };
    const secondFightEvents: JournalEvent[] = [
      ...firstSpawnEvents,
      {
        id: 2,
        action: 'fight',
        result: 'An enemy appears: Wolf (14 HP).',
        created_at: new Date().toISOString(),
      },
    ];
    render(
      <CombatActionDeck
        character={wizard}
        spells={spells}
        busy={false}
        onAction={vi.fn()}
        events={secondFightEvents}
      />,
    );
    expect(screen.queryByTestId('combat-first-fight-reaction-guide')).not.toBeInTheDocument();
    expect(screen.getByTestId('combat-reaction-hint')).toBeInTheDocument();
  });
});

describe('AC16-4 result card layers', () => {
  it('shows the latest movement story instead of leaving the encounter intro stale', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        action: 'travel to The Vault of Echoes',
        result: 'The descent opens.\n\nAn enemy appears: Kobold skirmisher (5 HP).',
        created_at: new Date().toISOString(),
        resolution: { beats: [{ kind: 'attack', actor: 'enemy', outcome: 'miss' }] },
      },
      {
        id: 2,
        action: 'advance 15 ft',
        result: 'You advance 15 ft — now 45 ft from Kobold skirmisher. Movement remaining: 15 ft.',
        created_at: new Date().toISOString(),
        resolution: {
          beats: [{ kind: 'movement', actor: 'hero', distance_ft: { from: 60, to: 45 } }],
        },
      },
    ];

    render(<CombatMoment character={fighter} events={events} busy={false} />);

    const story = screen.getByText('Story').closest('article');
    expect(story).not.toBeNull();
    expect(story).toHaveTextContent(/Přiblížíš se o 15 stop|Přiblížíš se/);
    expect(story).not.toHaveTextContent(/The descent opens|An enemy appears/);
  });

  it('keeps the combat story in Czech when engine facts arrive as one mixed block', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        action: 'attack kobold',
        result: [
          'Damp stone amplifies every footstep; the unlocked descent hums like a held breath.',
          "New discovery: The vault's first descent tests every pilgrim. A kobold scout darts from the bell-chains — the vault still defends itself.",
          'An enemy appears: Kobold skirmisher (5 HP).',
          "Kobold skirmisher's ranged attack misses.",
          'Choose your next action.',
        ].join('\n'),
        created_at: new Date().toISOString(),
        resolution: {
          beats: [{ kind: 'attack', actor: 'enemy', outcome: 'miss' }],
        },
      },
    ];

    render(<CombatMoment character={fighter} events={events} busy={false} />);

    const story = screen.getByText('Story').closest('article');
    expect(story).not.toBeNull();
    expect(story).toHaveTextContent(/Vlhký kámen zesiluje každý krok/);
    expect(story).toHaveTextContent(/Nový nález: První sestup do krypty/);
    expect(story).toHaveTextContent(/Objevuje se nepřítel: Koboldí záškodník/);
    expect(story).toHaveTextContent(/Koboldí záškodník mine střelou/);
    expect(story).not.toHaveTextContent(/Damp stone|New discovery|ranged attack misses/i);
  });

  it('explains the table-to-app combat loop only for the first unplayed encounter', () => {
    const firstEncounter: JournalEvent[] = [
      {
        id: 1,
        action: 'search',
        result: 'Exploration roll: 1 on a six-sided die.\n\nAn enemy appears: Goblin scout (7 HP).\n\nInitiative: you 14 (DEX), Goblin scout 11 (DEX).',
        created_at: new Date().toISOString(),
      },
    ];
    const { rerender } = render(
      <CombatMoment character={fighter} events={firstEncounter} busy={false} />,
    );
    expect(screen.getByTestId('combat-first-fight-guide')).toHaveTextContent(/calling your move at the table/i);
    expect(screen.getByTestId('combat-first-fight-guide')).toHaveTextContent(/d6 landed on 1/i);
    expect(screen.getByTestId('combat-first-fight-guide')).toHaveTextContent(/game resolves the roll/i);
    expect(screen.getByTestId('combat-first-fight-guide')).toHaveTextContent(/foe takes a turn/i);
    expect(screen.getByTestId('combat-first-fight-class-tip')).toHaveTextContent(/Fighter/i);
    expect(screen.queryByTestId('combat-survey-trigger')).not.toBeInTheDocument();

    rerender(
      <CombatMoment
        character={fighter}
        events={[
          {
            ...firstEncounter[0]!,
            result: 'The grinding noise from forcing the panel still hangs in the air — something stirs in response to your next step.\n\nExploration roll: 1 on a six-sided die.\n\nAn enemy appears: Goblin scout (7 HP).',
          },
        ]}
        busy={false}
      />,
    );
    expect(screen.getByTestId('combat-first-fight-guide')).not.toHaveTextContent(/d6 landed on 1/i);

    rerender(
      <CombatMoment
        character={fighter}
        events={[
          ...firstEncounter,
          {
            id: 4,
            action: 'investigate relic',
            result: 'An enemy appears: Crypt shadow (18 HP).',
            created_at: new Date().toISOString(),
          },
        ]}
        busy={false}
      />,
    );
    expect(screen.queryByTestId('combat-first-fight-guide')).not.toBeInTheDocument();

    rerender(
      <CombatMoment
        character={fighter}
        events={[
          ...firstEncounter,
          {
            id: 2,
            action: 'attack Goblin scout',
            result: 'Attack with mace: 15 vs AC 13 — hit.',
            created_at: new Date().toISOString(),
            resolution: { beats: [{ kind: 'attack', message: 'A mace strike lands.' }] },
          },
          {
            id: 3,
            action: 'search The Whispering Cellar',
            result: 'Exploration roll: 1 on a six-sided die.\n\nAn enemy appears: Goblin scout (7 HP).',
            created_at: new Date().toISOString(),
          },
        ]}
        busy={false}
      />,
    );
    expect(screen.queryByTestId('combat-first-fight-guide')).not.toBeInTheDocument();
    expect(screen.getByTestId('combat-survey-trigger')).toHaveTextContent(/d6 landed on 1/i);
  });

  it('renders story, outcome chips, and what next from resolution', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        action: 'attack goblin',
        result: 'Čepel zazvoní.\n\nAttack with sword: 17 vs AC 13 — hit.',
        created_at: new Date().toISOString(),
        resolution: {
          beats: [
            {
              kind: 'attack',
              weapon: 'sword',
              attack_roll: { total: 17, modifier: 4, natural: 13 },
              target_ac: 13,
              outcome: 'hit',
              damage: { total: 5 },
            },
          ],
        },
      },
    ];
    render(
      <CombatMoment character={fighter} events={events} busy={false} />,
    );
    expect(screen.getByText('Story')).toBeInTheDocument();
    expect(screen.getByText('Turn outcome')).toBeInTheDocument();
    expect(screen.getByText(/sword.*zásah/i)).toBeInTheDocument();
  });

  it('shows pinned foe counter chips on a combined player turn', () => {
    const events: JournalEvent[] = [
      {
        id: 1,
        action: 'attack goblin',
        result: 'Steel rings.\n\nAttack with longsword: 23 vs AC 13 — hit.',
        created_at: new Date().toISOString(),
        resolution: {
          beats: [
            {
              kind: 'attack',
              actor: 'hero',
              weapon: 'longsword',
              attack_roll: { natural: 18, modifier: 5, total: 23 },
              target_ac: 13,
              outcome: 'hit',
              damage: { total: 9 },
              enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
            },
            {
              kind: 'attack',
              actor: 'enemy',
              weapon: 'scimitar',
              attack_roll: { natural: 5, modifier: 4, total: 9 },
              target_ac: 16,
              outcome: 'miss',
            },
          ],
          combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
        },
      },
    ];
    const combinedFoe = { name: 'Goblin scout', hp: 0, max_hp: 7, armor_class: 13 };
    render(
      <CombatMoment
        character={{ ...fighter, combatant: combinedFoe }}
        events={events}
        busy={false}
      />,
    );
    expect(screen.getByTestId('combat-hero-outcome-chips')).toHaveTextContent(/dlouhý meč|longsword/i);
    expect(screen.getByTestId('combat-hero-outcome-chips')).not.toHaveTextContent(/scimitar|šavle/i);
    expect(screen.getByTestId('combat-hero-outcome-chips')).toHaveTextContent(/0\/7/);
    expect(screen.queryByTestId('combat-outcome-enemy-hp')).not.toBeInTheDocument();
    const foeCounter = screen.getByTestId('combat-foe-counter');
    expect(foeCounter).toHaveTextContent(/scimitar|šavle/i);
    expect(foeCounter).not.toHaveTextContent(/dlouhý meč|longsword/i);
  });
});
