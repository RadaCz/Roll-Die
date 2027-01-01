import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../i18n';
import { ActionComposer, PlayCharacterStatusRail, PlayCoachingStrip, PlayHeroHudRow } from './sharedPlayUI';
import type { Character, JournalEvent, Spell } from '../types';

const hero: Character = {
  id: '1',
  name: 'Lira',
  race: 'human',
  character_class: 'wizard',
  level: 1,
  abilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 16, wisdom: 10, charisma: 10 },
  hp: 8,
  max_hp: 8,
  armor_class: 12,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 5,
  inventory: [],
  item_instances: [],
  location: 'The Whispering Cellar',
  in_combat: false,
  spell_slots: {},
  max_spell_slots: { '1': 2 },
  known_spells: ['Magic Missile'],
  prepared_spells: ['Magic Missile'],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
};

const spells: Spell[] = [
  {
    name: 'Magic Missile',
    level: 1,
    text: 'Three darts',
    effect_modeled: true,
    school: 'evocation',
    casting_time: '1 action',
    range: '120 ft',
  },
];

const composerBase = {
  error: null,
  narrationStatus: null as 'narrated' | 'fallback' | null,
};

it('lets a caster choose a modeled prepared loadout at a safe refuge', () => {
  const onAction = vi.fn();
  const preparationHero: Character = {
    ...hero,
    spell_preparation: {
      can_prepare: true,
      class: 'wizard',
      available: ['Magic Missile', 'Shield'],
      selected: ['Magic Missile'],
      budget: 1,
      domain_always_prepared: [],
    },
  };
  render(
    <LocaleProvider>
      <ActionComposer
        {...composerBase}
        character={preparationHero}
        spells={[...spells, { ...spells[0], name: 'Shield' }]}
        events={[]}
        locations={[]}
        busy={false}
        onAction={onAction}
        onOpenSheet={() => {}}
      />
    </LocaleProvider>,
  );

  fireEvent.click(screen.getByRole('button', { name: 'Play actions' }));
  fireEvent.click(screen.getByRole('button', { name: /Prepare spells|Připravit kouzla/ }));
  expect(screen.getByTestId('prepared-spell-picker')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Magic Missile/ }));
  fireEvent.click(screen.getByRole('button', { name: /Shield/ }));
  fireEvent.click(screen.getByRole('button', { name: /Save prepared spells|Uložit připravená kouzla/ }));
  expect(onAction).toHaveBeenCalledWith('prepare spells: Shield');
});

function renderComposer(
  character: Character = { ...hero, spell_slots: { '1': 2 } },
  availableSpells: Spell[] = spells,
  locations: Array<{ name: string; connections: string[] }> = [],
) {
  return render(
    <LocaleProvider>
      <ActionComposer
        {...composerBase}
        character={character}
        spells={availableSpells}
        events={[]}
        locations={locations}
        busy={false}
        onAction={() => {}}
        onOpenSheet={() => {}}
      />
    </LocaleProvider>,
  );
}

describe('Adventure resource status', () => {
  it('shows the server-selected Lite mode and its free economy contract in play', () => {
    render(
      <LocaleProvider>
        <PlayHeroHudRow
          character={hero}
          economy={{
            balance: 0,
            balance_tenths: 0,
            tier: 'lite',
            tiers: [{ key: 'lite', label: 'Lite', cost: 0, description: 'Built-in offline storyteller' }],
            packages: [],
          }}
        />
      </LocaleProvider>,
    );

    const mode = screen.getByTestId('play-narrator-mode');
    expect(mode).toHaveTextContent(/Lite/);
    expect(mode).toHaveTextContent(/No cost|Zdarma/);
    expect(mode).toHaveAttribute('title', 'Free offline storyteller — no narrator credits charged.');
  });

  it('shows Normal as credit-backed without hiding the authoritative balance', () => {
    render(
      <LocaleProvider>
        <PlayHeroHudRow
          character={hero}
          economy={{
            balance: 12.5,
            balance_tenths: 125,
            tier: 'normal',
            tiers: [{ key: 'normal', label: 'Normal', cost: 1, description: 'Paid narration' }],
            packages: [],
          }}
        />
      </LocaleProvider>,
    );

    const mode = screen.getByTestId('play-narrator-mode');
    expect(mode).toHaveTextContent(/Normal/);
    expect(mode).toHaveTextContent(/1\.0\s*⚡/);
    expect(screen.getByText('12.5')).toBeInTheDocument();
    expect(mode).toHaveAttribute('data-turn-cost', '1.0');
    expect(mode).toHaveAttribute(
      'title',
      'Normal charges narrator credits only when paid narration is delivered. Rejected, no-op and fallback turns are free.',
    );
  });

  it('keeps the economy contract readable in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    render(
      <LocaleProvider>
        <PlayHeroHudRow
          character={hero}
          economy={{
            balance: 4,
            balance_tenths: 40,
            tier: 'normal',
            tiers: [{ key: 'normal', label: 'Normal', cost: 1, description: 'Paid narration' }],
            packages: [],
          }}
        />
      </LocaleProvider>,
    );

    expect(screen.getByTestId('play-narrator-mode')).toHaveTextContent(/Normální/);
    expect(screen.getByTestId('play-narrator-mode')).toHaveTextContent(/1\.0\s*⚡/);
    expect(screen.getByTestId('play-narrator-mode')).toHaveAttribute(
      'title',
      'Normal účtuje kredity jen za doručenou placenou naraci. Odmítnuté, beze změny a záložní tahy jsou zdarma.',
    );
    localStorage.removeItem('app_locale');
  });

  it('shows exhausted and remaining slots for a prepared-only caster', () => {
    const cleric: Character = {
      ...hero,
      character_class: 'cleric',
      known_spells: [],
      prepared_spells: ['Bless'],
      spell_slots: { '1': 0, '2': 1 },
      max_spell_slots: { '1': 4, '2': 2 },
    };
    render(<LocaleProvider><PlayCharacterStatusRail character={cleric} /></LocaleProvider>);
    expect(screen.getByTestId('play-character-rail')).toHaveTextContent('L1: 0/4 · L2: 1/2');
  });

  it('does not show a slot counter for a cantrip-only hero without slot capacity', () => {
    render(<LocaleProvider><PlayCharacterStatusRail character={{
      ...hero, known_spells: ['Fire Bolt'], prepared_spells: [], max_spell_slots: {},
    }} /></LocaleProvider>);
    expect(screen.getByTestId('play-character-rail').querySelector('.play-character-rail-slots')).toBeNull();
  });
});

describe('ActionComposer mobile UX', () => {
  it('opens help from action sheet and closes with Close help', () => {
    renderComposer();
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /How to play/i }));
    const help = screen.getByRole('dialog', { name: /How to play/i });
    expect(help).toBeInTheDocument();
    expect(help).toHaveTextContent(/own words|vlastními slovy/i);
    expect(help).not.toHaveTextContent(/six-sided die|šestistrannou kostkou/i);
    fireEvent.click(within(help).getByRole('button', { name: /Close help/i }));
    expect(screen.queryByRole('dialog', { name: /How to play/i })).not.toBeInTheDocument();
  });

  it('closes action sheet on Escape', () => {
    renderComposer();
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    expect(screen.getByRole('dialog', { name: /Play actions/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Play actions/i })).not.toBeInTheDocument();
  });

  it('explains exhausted slots while leaving known cantrips selectable', () => {
    const cantrip: Spell = { ...spells[0], name: 'Fire Bolt', level: 0 };
    renderComposer(
      {
        ...hero,
        known_spells: ['Magic Missile', 'Fire Bolt'],
        prepared_spells: ['Magic Missile', 'Fire Bolt'],
        spell_slots: {},
      },
      [...spells, cantrip],
    );
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cast spell/i }));
    const sheet = screen.getByRole('dialog', { name: /Pick a spell/i });
    const blocked = within(sheet).getByRole('button', { name: /Magic Missile/i });
    expect(blocked).toBeDisabled();
    expect(blocked).toHaveTextContent('You have no spell slots available for this spell level.');
    fireEvent.click(within(sheet).getByRole('button', { name: /Fire Bolt/i }));
    expect(screen.getByLabelText(/Your action/i)).toHaveValue('cast Fire Bolt');
  });

  it('picks a spell from the visible sheet', () => {
    renderComposer();
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cast spell/i }));
    const sheet = screen.getByRole('dialog', { name: /Pick a spell/i });
    fireEvent.click(within(sheet).getByRole('button', { name: /Magic Missile/i }));
    expect(screen.getByLabelText(/Your action/i)).toHaveValue('cast Magic Missile');
  });

  it('warns before submitting an unmodeled spell written with a natural Czech cast verb', () => {
    const catalogOnly: Spell = {
      ...spells[0],
      name: 'Fireball',
      effect_modeled: false,
    };
    renderComposer(
      {
        ...hero,
        known_spells: ['Fireball'],
        prepared_spells: ['Fireball'],
      },
      [catalogOnly],
    );
    const action = screen.getByLabelText(/Your action/i);
    fireEvent.change(action, { target: { value: 'sesílám Fireball na skřeta' } });
    expect(screen.getByRole('status')).toHaveTextContent(/no modeled effect yet/i);
    expect(screen.getByRole('button', { name: /Send action/i })).toBeDisabled();
  });

  it('warns before submitting an unmodeled spell written with its Czech display name', () => {
    localStorage.setItem('app_locale', 'cs');
    const catalogOnly: Spell = {
      ...spells[0],
      name: 'Fireball',
      effect_modeled: false,
    };
    renderComposer(
      {
        ...hero,
        known_spells: ['Fireball'],
        prepared_spells: ['Fireball'],
      },
      [catalogOnly],
    );
    const action = screen.getByLabelText(/Your action|Tvoje akce/i);
    fireEvent.change(action, { target: { value: 'sesílám Ohnivá koule na skřeta' } });
    expect(screen.getByRole('status')).toHaveTextContent(/nemá herní efekt|no modeled effect yet/i);
    expect(screen.getByRole('button', { name: /Send action|Odeslat akci/i })).toBeDisabled();
  });

  it('warns before submitting an unmodeled spell written with Czech inflection', () => {
    localStorage.setItem('app_locale', 'cs');
    const catalogOnly: Spell = {
      ...spells[0],
      name: 'Fireball',
      effect_modeled: false,
    };
    renderComposer(
      {
        ...hero,
        known_spells: ['Fireball'],
        prepared_spells: ['Fireball'],
      },
      [catalogOnly],
    );
    const action = screen.getByLabelText(/Your action|Tvoje akce/i);
    fireEvent.change(action, { target: { value: 'sesílám Ohnivou kouli na skřeta' } });
    expect(screen.getByRole('status')).toHaveTextContent(/nemá herní efekt|no modeled effect yet/i);
    expect(screen.getByRole('button', { name: /Send action|Odeslat akci/i })).toBeDisabled();
  });

  it('groups cantrips with level monogram in the spell sheet at 320px', () => {
    const cantrip: Spell = { ...spells[0], name: 'Fire Bolt', level: 0, school: 'evocation', text: 'A bolt of fire.' };
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 320 });
    window.dispatchEvent(new Event('resize'));
    renderComposer(
      {
        ...hero,
        known_spells: ['Magic Missile', 'Fire Bolt'],
        prepared_spells: ['Magic Missile', 'Fire Bolt'],
        spell_slots: { '1': 2 },
      },
      [...spells, cantrip],
    );
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cast spell/i }));
    const sheet = screen.getByRole('dialog', { name: /Pick a spell/i });
    expect(within(sheet).getByRole('heading', { name: /Cantrips/i })).toBeInTheDocument();
    expect(within(sheet).getByRole('heading', { name: /Leveled spells/i })).toBeInTheDocument();
    const fireBolt = within(sheet).getByRole('button', { name: /Fire Bolt/i });
    expect(fireBolt.querySelector('.composer-spell-picker-level')).toHaveTextContent('C');
    expect(fireBolt).toHaveTextContent(/Cantrip · Evocation/i);
    expect(fireBolt).toHaveTextContent('A bolt of fire.');
    expect(fireBolt).toHaveTextContent('1d10');
    const magicMissile = within(sheet).getByRole('button', { name: /Magic Missile/i });
    expect(magicMissile).toHaveTextContent('Lv. 1 (2)');
    expect(magicMissile).toHaveTextContent('3d4+3');
  });

  it('localizes spell effect descriptions in the Czech spell sheet', () => {
    localStorage.setItem('app_locale', 'cs');
    const fireBolt: Spell = {
      ...spells[0],
      name: 'Fire Bolt',
      level: 0,
      school: 'evocation',
      text: 'A bolt of fire.',
    };
    renderComposer(
      {
        ...hero,
        known_spells: ['Fire Bolt'],
        prepared_spells: ['Fire Bolt'],
      },
      [fireBolt],
    );
    fireEvent.click(screen.getByRole('button', { name: /Herní akce|Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /Seslat|Cast spell/i }));
    expect(within(screen.getByRole('dialog', { name: /Vyber kouzlo|Pick a spell/i }))
      .getByRole('button', { name: /Ohnivá střela|Fire Bolt/i }))
      .toHaveTextContent('Vrhneš plamen na tvora do 36 m; při zásahu způsobí 1k10 ohnivého zranění.');
    localStorage.removeItem('app_locale');
  });

  it('does not open an empty spell sheet when main action is spent in combat', () => {
    renderComposer({
      ...hero,
      in_combat: true,
      combat_turn: 'player',
      combat_flags: { action_used: true },
      spell_slots: { '1': 2 },
      combatant: { name: 'Goblin', hp: 5, max_hp: 7, armor_class: 13 },
    });
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    const castButton = screen.getByRole('button', { name: /Cast spell/i });
    expect(castButton).toBeDisabled();
    fireEvent.click(castButton);
    expect(screen.queryByRole('dialog', { name: /Pick a spell/i })).not.toBeInTheDocument();
  });

  it('closes composer overlays when the scene location changes', () => {
    const cantrip: Spell = { ...spells[0], name: 'Fire Bolt', level: 0, school: 'evocation', effect_modeled: true };
    const wizardSpells = [...spells, cantrip];
    const { rerender } = render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={{ ...hero, known_spells: ['Magic Missile', 'Fire Bolt'], prepared_spells: ['Magic Missile', 'Fire Bolt'], spell_slots: { '1': 2 } }}
          spells={wizardSpells}
          events={[]}
          locations={[]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Play actions/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cast spell/i }));
    expect(screen.getByRole('dialog', { name: /Pick a spell/i })).toBeInTheDocument();

    rerender(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={{
            ...hero,
            location: 'The Sunken Corridor',
            known_spells: ['Magic Missile', 'Fire Bolt'],
            prepared_spells: ['Magic Missile', 'Fire Bolt'],
            spell_slots: { '1': 2 },
          }}
          spells={wizardSpells}
          events={[]}
          locations={[]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.queryByRole('dialog', { name: /Pick a spell/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /Play actions/i })).not.toBeInTheDocument();
  });

  it('keeps explore dice in the chip row when the visual viewport is too short to pin', () => {
    const heroWithSurvey: Character = {
      ...hero,
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'cellar_test',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          {
            interaction_id: 'explore.survey',
            label_key: 'Survey the area',
            action: 'search The Whispering Cellar',
            priority: 10,
          },
        ],
      },
    };
  const viewportListeners = new Map<string, Set<() => void>>();
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: {
        height: 360,
        addEventListener: (type: string, listener: () => void) => {
          if (!viewportListeners.has(type)) viewportListeners.set(type, new Set());
          viewportListeners.get(type)!.add(listener);
        },
        removeEventListener: (type: string, listener: () => void) => {
          viewportListeners.get(type)?.delete(listener);
        },
      },
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
    renderComposer(heroWithSurvey, []);
    expect(screen.getByRole('button', { name: /Survey the area/i })).toHaveAttribute(
      'data-interaction-id',
      'explore.survey',
    );
    expect(document.querySelector('.explore-dice-chip-row')).toBeNull();
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: {
        height: 720,
        addEventListener: (type: string, listener: () => void) => {
          if (!viewportListeners.has(type)) viewportListeners.set(type, new Set());
          viewportListeners.get(type)!.add(listener);
        },
        removeEventListener: (type: string, listener: () => void) => {
          viewportListeners.get(type)?.delete(listener);
        },
      },
    });
    act(() => {
      viewportListeners.get('resize')?.forEach(listener => listener());
    });
    expect(document.querySelector('.explore-dice-chip-row')).not.toBeNull();
  });

  it('pins explore.survey and submits immediately without a delayed second action', () => {
    vi.useFakeTimers();
    const heroWithSurvey: Character = {
      ...hero,
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'cellar_test',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          {
            interaction_id: 'explore.survey',
            label_key: 'Survey the area',
            action: 'search The Whispering Cellar',
            priority: 10,
          },
          {
            interaction_id: 'cellar.inspect_panel',
            label_key: 'Inspect the stone panel',
            action: 'inspect the stone panel',
            priority: 40,
          },
        ],
      },
    };
    const actions: string[] = [];
    const { rerender } = render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithSurvey}
          spells={spells}
          events={[]}
          locations={[]}
          busy={false}
          onAction={text => actions.push(text)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('button', { name: /Inspect the stone panel/i })).toBeInTheDocument();
    const explore = screen.getByTestId('explore-dice-chip');
    expect(explore).toHaveClass('explore-dice-chip');
    expect(explore).toHaveAttribute('data-interaction-id', 'explore.survey');
    expect(explore).toHaveTextContent(/Explore|Průzkum/i);
    expect(explore.textContent?.match(/d6/gi)).toHaveLength(1);
    fireEvent.click(explore);
    expect(actions).toEqual(['search The Whispering Cellar']);
    rerender(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithSurvey}
          spells={spells}
          events={[]}
          locations={[]}
          busy
          onAction={text => actions.push(text)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('explore-dice-chip')).toHaveClass('explore-dice-chip--active');
    fireEvent.click(screen.getByTestId('explore-dice-chip'));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(actions).toEqual(['search The Whispering Cellar']);
    vi.useRealTimers();
  });

  it('keeps the first three scene moves visible and puts the rest in More actions', () => {
    const heroWithManySceneMoves: Character = {
      ...hero,
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'cellar_many_actions',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          { interaction_id: 'cellar.inspect_panel', label_key: 'Inspect the stone panel', action: 'inspect the stone panel', priority: 90 },
          { interaction_id: 'cellar.listen', label_key: 'Listen at the door', action: 'listen at the door', priority: 80 },
          { interaction_id: 'cellar.force', label_key: 'Force the hatch', action: 'force the hatch', priority: 70 },
          { interaction_id: 'cellar.search', label_key: 'Search for more clues', action: 'search for more clues', priority: 60 },
        ],
      },
    };
    const actions: string[] = [];
    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithManySceneMoves}
          spells={spells}
          events={[]}
          locations={[]}
          busy={false}
          onAction={action => actions.push(action)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByRole('button', { name: /More actions/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Search for more clues/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /More actions/i }));
    const more = screen.getByRole('dialog', { name: /More actions/i });
    const extra = within(more).getByRole('button', { name: /Search for more clues/i });
    fireEvent.click(extra);
    expect(actions).toContain('search for more clues');
    expect(screen.queryByRole('dialog', { name: /More actions/i })).not.toBeInTheDocument();
  });

  it('keeps an authored continuation route in the primary deck', () => {
    const heroWithContinuation: Character = {
      ...hero,
      location: 'The Shrine of the Forgotten',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'shrine_echo_departure',
        location_id: 'The Shrine of the Forgotten',
        ui_suggestions: [
          { interaction_id: 'shrine.inspect_reliquary', label_key: 'Inspect the reliquary', action: 'inspect the reliquary', priority: 90 },
          { interaction_id: 'shrine.listen_bells', label_key: 'Listen to the bell rope', action: 'listen to the bell rope', priority: 80 },
          { interaction_id: 'shrine.ask_caldus', label_key: 'Ask Caldus about the ward', action: 'ask Caldus about the ward', priority: 70 },
          {
            interaction_id: 'shrine.travel_echo_ward_corridor',
            label_key: 'Set out for the Echo Ward (corridor)',
            action: 'travel to The Sunken Corridor',
            priority: 60,
          },
        ],
      },
    };
    renderComposer(heroWithContinuation);

    const route = screen.getByRole('button', { name: /Set out for the Echo Ward/i });
    expect(route).toBeInTheDocument();
    expect(route).not.toHaveClass('suggested-chip-secondary');
    expect(screen.getByTestId('suggested-actions-more')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /More actions/i })).not.toBeInTheDocument();
  });

  const echoGraph = [
    { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor', 'The Vault of Echoes'] },
    { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
    { name: 'The Sunken Corridor', connections: ['The Shrine of the Forgotten', 'The Whispering Cellar', 'The Vault of Echoes', 'The Underground River'] },
    { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
    { name: 'The Vault of Echoes', connections: ['The Shrine of the Forgotten', 'The Sunken Corridor', 'The Forgotten Crypt'] },
    { name: 'The Underground River', connections: ['The Sunken Corridor', 'The Forgotten Crypt'] },
    { name: 'The Forgotten Crypt', connections: ['The Vault of Echoes', 'The Underground River'] },
  ];

  it('keeps the accepted Echo Ward corridor hop primary when the location graph is hydrated', () => {
    const shrineHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'shrine_echo_departure',
        location_id: 'The Shrine of the Forgotten',
        quest_context: {
          main_quest_step_id: 'echo_ward_complete',
          objective_label: 'Face the Echo Ward',
          objective_hint: 'Reach the Forgotten Crypt.',
          objective_location: 'The Forgotten Crypt',
        },
        ui_suggestions: [
          { interaction_id: 'shrine.ask_caldus', label_key: 'Ask Caldus about the ward', action: 'ask Caldus about the ward', priority: 90, category: 'talk' },
          { interaction_id: 'shrine.inspect_offering_bowl', label_key: 'Inspect the offering bowl', action: 'inspect the offering bowl', priority: 80 },
          { interaction_id: 'travel.to_vault_of_echoes', label_key: 'Descend to the Vault of Echoes', action: 'travel to The Vault of Echoes', priority: 70, category: 'travel' },
          { interaction_id: 'shrine.travel_echo_ward_corridor', label_key: 'Set out for the Echo Ward (corridor)', action: 'travel to The Sunken Corridor', priority: 60, category: 'travel' },
        ],
      },
    };
    renderComposer(shrineHero, [], echoGraph);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="shrine.travel_echo_ward_corridor"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="travel.to_vault_of_echoes"]',
    )).toBeNull();
  });

  it('keeps the river Echo Ward hop primary from the corridor when the graph is hydrated', () => {
    const corridorHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Sunken Corridor',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
        river_brass_scavenge_complete: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'corridor_echo_departure',
        location_id: 'The Sunken Corridor',
        quest_context: {
          main_quest_step_id: 'echo_ward_complete',
          objective_label: 'Face the Echo Ward',
          objective_hint: 'Reach the Forgotten Crypt.',
          objective_location: 'The Forgotten Crypt',
        },
        ui_suggestions: [
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 90, category: 'talk' },
          { interaction_id: 'travel.to_vault_of_echoes', label_key: 'Descend to the Vault of Echoes', action: 'travel to The Vault of Echoes', priority: 80, category: 'travel' },
          { interaction_id: 'corridor.travel_river_for_echo_ward', label_key: 'Take the river route toward the Echo Ward', action: 'travel to The Underground River', priority: 70, category: 'travel' },
          { interaction_id: 'travel.to_underground_river', label_key: 'Travel toward the Underground River', action: 'travel to The Underground River', priority: 60, category: 'travel' },
        ],
      },
    };
    renderComposer(corridorHero, [], echoGraph);
    const riverHop = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.travel_river_for_echo_ward"]',
    ) ?? document.querySelector(
      '.suggested-actions-row button[data-interaction-id="travel.to_underground_river"]',
    );
    expect(riverHop).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="travel.to_vault_of_echoes"]',
    )).toBeNull();
  });

  it('keeps the river Echo Ward leg visible when its authored id uses an underscore', () => {
    const heroAtRiver: Character = {
      ...hero,
      location: 'The Underground River',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'river.default',
        location_id: 'The Underground River',
        ui_suggestions: [
          { interaction_id: 'river.inspect_chain', label_key: 'Inspect the broken ferry chain', action: 'inspect the broken ferry chain', priority: 90 },
          { interaction_id: 'river.bargain_scavengers', label_key: 'Bargain with brass scavengers', action: 'negotiate a deal about the river brass', priority: 80 },
          { interaction_id: 'river.travel_crypt_echo_ward', label_key: 'Cross to the Forgotten Crypt', action: 'travel to The Forgotten Crypt', priority: 70 },
        ],
      },
    };
    renderComposer(heroAtRiver);

    const route = screen.getByRole('button', { name: /Cross to the Forgotten Crypt/i });
    expect(route).toBeInTheDocument();
    expect(route).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps the corridor Echo Ward continuation after the scene cap', () => {
    const corridorHero: Character = {
      ...hero,
      location: 'The Sunken Corridor',
      quest_flags: { echo_ward_quest_accepted: true, river_seals_recovered: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'corridor.echo_departure',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.inspect_01', label_key: 'Inspect the wet stone', action: 'inspect the wet stone', priority: 100 },
          { interaction_id: 'corridor.inspect_02', label_key: 'Listen to the water', action: 'listen to the water', priority: 99 },
          { interaction_id: 'corridor.inspect_03', label_key: 'Search the silt', action: 'search the silt', priority: 98 },
          { interaction_id: 'corridor.inspect_04', label_key: 'Study the marks', action: 'study the marks', priority: 97 },
          { interaction_id: 'corridor.inspect_05', label_key: 'Check the old rope', action: 'check the old rope', priority: 96 },
          { interaction_id: 'corridor.inspect_06', label_key: 'Watch the current', action: 'watch the current', priority: 95 },
          { interaction_id: 'corridor.inspect_07', label_key: 'Read the chalk', action: 'read the chalk', priority: 94 },
          { interaction_id: 'corridor.inspect_08', label_key: 'Search the bank', action: 'search the bank', priority: 93 },
          {
            interaction_id: 'corridor.travel_river_for_echo_ward',
            label_key: 'Take the river route toward the Echo Ward',
            action: 'travel to The Underground River',
            priority: 60,
          },
        ],
      },
    };

    renderComposer(corridorHero, []);

    const route = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.travel_river_for_echo_ward"]',
    );
    expect(route).not.toBeNull();
    expect(route).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps the active Mara pilgrim-pier continuation after the scene cap', () => {
    const corridorHero: Character = {
      ...hero,
      location: 'The Sunken Corridor',
      quest_flags: { soft_ledger_pilgrim_door: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'corridor.pilgrim_pier',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.inspect_01', label_key: 'Inspect the wet stone', action: 'inspect the wet stone', priority: 100 },
          { interaction_id: 'corridor.inspect_02', label_key: 'Listen to the water', action: 'listen to the water', priority: 99 },
          { interaction_id: 'corridor.inspect_03', label_key: 'Search the silt', action: 'search the silt', priority: 98 },
          { interaction_id: 'corridor.inspect_04', label_key: 'Study the marks', action: 'study the marks', priority: 97 },
          { interaction_id: 'corridor.inspect_05', label_key: 'Check the old rope', action: 'check the old rope', priority: 96 },
          { interaction_id: 'corridor.inspect_06', label_key: 'Watch the current', action: 'watch the current', priority: 95 },
          { interaction_id: 'corridor.inspect_07', label_key: 'Read the chalk', action: 'read the chalk', priority: 94 },
          { interaction_id: 'corridor.inspect_08', label_key: 'Search the bank', action: 'search the bank', priority: 93 },
          {
            interaction_id: 'corridor.ask_mara_pilgrim_pier',
            label_key: 'Ask Mara about the pilgrim pier',
            action: 'ask Mara about the pilgrim pier',
            priority: 60,
          },
        ],
      },
    };

    renderComposer(corridorHero, []);

    const mara = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.ask_mara_pilgrim_pier"]',
    );
    expect(mara).not.toBeNull();
  });

  it('keeps the trained bandit social approach in the primary deck', () => {
    const banditHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Bandit Camp',
      skill_proficiencies: ['Athletics', 'Intimidation', 'Deception'],
      quest_flags: {},
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.default',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.attack_captain', label_key: 'Attack the bandit captain', action: 'attack the bandit captain', priority: 90 },
          { interaction_id: 'bandit.sneak_sentries', label_key: 'Sneak past sentries', action: 'sneak past the bandit sentries', priority: 80 },
          { interaction_id: 'bandit.bluff_captain', label_key: 'Talk past the captain', action: 'bluff the bandit captain', priority: 70 },
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the bandit', priority: 60 },
          { interaction_id: 'bandit.refuse_wounded', label_key: 'Refuse the wounded bandit', action: 'refuse the bandit', priority: 50 },
        ],
      },
    };
    renderComposer(banditHero, []);
    expect(screen.getByRole('button', { name: /Talk past the captain/i })).toBeInTheDocument();
  });

  it('keeps both wounded-runner moral choices visible on first camp arrival', () => {
    const banditHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Bandit Camp',
      quest_flags: {},
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.arrival',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the bandit', priority: 112 },
          { interaction_id: 'bandit.refuse_wounded', label_key: 'Refuse the wounded bandit', action: 'ignore the wounded bandit', priority: 111 },
          { interaction_id: 'bandit.read_bounty', label_key: 'Read the bounty notice', action: 'inspect the bounty notice', priority: 55 },
          { interaction_id: 'bandit.sneak_sentries', label_key: 'Sneak past sentries', action: 'sneak past the bandit sentries', priority: 50 },
        ],
      },
    };

    renderComposer(banditHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="bandit.help_wounded"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="bandit.refuse_wounded"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: /Read the bounty notice/i })).toBeInTheDocument();
  });

  it('does not hide an authored social continuation when a route also occupies the row', () => {
    const banditHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Bandit Camp',
      skill_proficiencies: ['Athletics', 'Intimidation', 'Deception'],
      quest_flags: {},
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.route_and_social',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.attack_captain', label_key: 'Attack the bandit captain', action: 'attack the bandit captain', priority: 90 },
          { interaction_id: 'bandit.sneak_sentries', label_key: 'Sneak past sentries', action: 'sneak past the bandit sentries', priority: 80 },
          { interaction_id: 'bandit.bluff_captain', label_key: 'Talk past the captain', action: 'bluff the bandit captain', priority: 70 },
          { interaction_id: 'market.travel_moonbroken_landing', label_key: 'Travel to the Moonbroken Landing', action: 'travel to The Moonbroken Landing', priority: 60 },
        ],
      },
    };
    renderComposer(banditHero, []);

    const social = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.bluff_captain"]',
    );
    expect(social).not.toBeNull();
    expect(social).not.toHaveClass('suggested-chip-secondary');
    expect(screen.getByRole('button', { name: /Travel to the Moonbroken Landing/i })).toBeInTheDocument();
  });

  it('keeps the brass token on the primary row when Mara talk leads the ScenePackage list', () => {
    const corridorHero: Character = {
      ...hero,
      character_class: 'fighter',
      background: 'folk_hero',
      location: 'The Sunken Corridor',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.default',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 80 },
          { interaction_id: 'corridor.inspect_tracks', label_key: 'Study the wet footprints', action: 'inspect the wet footprints', priority: 50 },
          { interaction_id: 'corridor.inspect_brass_token', label_key: 'Study the brass token in the silt', action: 'inspect the brass token in the silt', priority: 40 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 35 },
        ],
      },
    };
    renderComposer(corridorHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.inspect_brass_token"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.talk_mara"]',
    )).not.toBeNull();
  });

  it('keeps the corridor brass-token objective visible beside an active route', () => {
    const corridorHero: Character = {
      ...hero,
      location: 'The Sunken Corridor',
      background: 'folk_hero',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.default',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.inspect_brass_token', label_key: 'Study the brass token in the silt', action: 'inspect the brass token in the silt', priority: 50 },
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 45 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 40 },
          { interaction_id: 'corridor.listen_water', label_key: 'Listen to the water', action: 'listen to the water', priority: 35 },
        ],
      },
    };
    renderComposer(corridorHero, []);
    const brass = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.inspect_brass_token"]',
    );
    expect(brass).not.toBeNull();
    expect(brass).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps Ask Mara visible after the brass token beside tracks and the market mark', () => {
    const corridorHero: Character = {
      ...hero,
      character_class: 'fighter',
      background: 'folk_hero',
      location: 'The Sunken Corridor',
      quest_flags: { disc_clue_sunken_corridor: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.default',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.ask_mara_brass_token', label_key: 'Ask Mara about the brass token', action: 'ask Mara about the brass token', priority: 52 },
          { interaction_id: 'corridor.inspect_tracks', label_key: 'Study the wet footprints', action: 'inspect the wet footprints', priority: 50 },
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 45 },
          { interaction_id: 'corridor.follow_brass_token_to_market', label_key: 'Follow the broken-moon mark toward the Market', action: 'travel to The Shrine of the Forgotten', priority: 42 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 40 },
        ],
      },
    };
    renderComposer(corridorHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.ask_mara_brass_token"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.inspect_tracks"]',
    )).not.toBeNull();
  });

  it('keeps the broken-moon route primary when it competes with generic travel', () => {
    const corridorHero: Character = {
      ...hero,
      location: 'The Sunken Corridor',
      quest_flags: { disc_clue_sunken_corridor: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.brass_route',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          {
            interaction_id: 'corridor.follow_brass_token_to_market',
            label_key: 'Follow the broken-moon mark toward the Market',
            action: 'travel to The Shrine of the Forgotten',
            priority: 60,
            category: 'travel',
          },
          {
            interaction_id: 'travel.to_shrine_of_the_forgotten',
            label_key: 'Travel to Shrine of the Forgotten',
            action: 'travel to The Shrine of the Forgotten',
            priority: 50,
            category: 'travel',
          },
        ],
      },
    };

    renderComposer(corridorHero, []);
    const route = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.follow_brass_token_to_market"]',
    );
    expect(route).not.toBeNull();
    expect(route).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps the corridor Light stalker chip visible beside tracks and travel', () => {
    const corridorHero: Character = {
      ...hero,
      character_class: 'cleric',
      location: 'The Sunken Corridor',
      known_spells: ['Light', 'Guidance', 'Sacred Flame'],
      prepared_spells: ['Light'],
      quest_flags: { mara_warned: true, heard_waterway_danger: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.default',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.face_stalker_light', label_key: 'Reveal the stalker with Light', action: 'reveal the waterway stalker with Light', priority: 80 },
          { interaction_id: 'corridor.inspect_brass_token', label_key: 'Study the brass token in the silt', action: 'inspect the brass token in the silt', priority: 50 },
          { interaction_id: 'corridor.inspect_tracks', label_key: 'Study the wet footprints', action: 'inspect the wet footprints', priority: 48 },
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 45 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 40 },
          { interaction_id: 'corridor.follow_waterway', label_key: 'Follow the waterway to the Underground River', action: 'travel to The Underground River', priority: 35 },
        ],
      },
    };
    renderComposer(corridorHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.face_stalker_light"]',
    )).not.toBeNull();
  });

  it('keeps the authored freed-scribe route in the primary action row', () => {
    const corridorHero: Character = {
      ...hero,
      location: 'The Sunken Corridor',
      quest_flags: { mc_freed_prisoner: true, vault_unlocked: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'corridor.freed_scribe',
        location_id: 'The Sunken Corridor',
        ui_suggestions: [
          { interaction_id: 'corridor.follow_scribe_chalk', label_key: "Follow the scribe's chalk trail toward the Vault", action: 'travel to The Vault of Echoes', priority: 50 },
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 45 },
          { interaction_id: 'corridor.listen_water', label_key: 'Listen to the water', action: 'listen to the water', priority: 35 },
          { interaction_id: 'corridor.search', label_key: 'Search the corridor', action: 'search the corridor', priority: 30 },
        ],
      },
    };

    renderComposer(corridorHero, []);

    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.follow_scribe_chalk"]',
    )).not.toBeNull();
  });

  it('does not dump every Green Hand landing chip onto the primary row', () => {
    const landingHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Moonbroken Landing',
      gold: 57,
      quest_flags: { green_hand_quest_accepted: true, chapter_one_complete: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'landing.default',
        location_id: 'The Moonbroken Landing',
        ui_suggestions: [
          { interaction_id: 'landing.ask_toll_price', label_key: 'Ask the toll price', action: 'ask the toll price', priority: 80 },
          { interaction_id: 'landing.persuade_toll', label_key: 'Persuade the toll collector', action: 'persuade the toll collector', priority: 75 },
          { interaction_id: 'landing.pay_toll', label_key: 'Pay the 8 gp toll', action: 'pay the 8 gp toll', priority: 70 },
          { interaction_id: 'landing.cut_way', label_key: 'Cut your way through', action: 'cut your way through the toll', priority: 65 },
          { interaction_id: 'landing.survey_landing', label_key: 'Survey the landing', action: 'survey the landing', priority: 40 },
          { interaction_id: 'landing.travel_goblin_market', label_key: 'Travel to the Goblin Market', action: 'travel to The Goblin Market', priority: 35 },
        ],
      },
    };
    renderComposer(landingHero, []);
    const primary = document.querySelectorAll('.suggested-actions-row button.suggested-chip');
    expect(primary.length).toBeLessThanOrEqual(4);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.ask_toll_price"]',
    )).not.toBeNull();
    expect(screen.getByTestId('suggested-actions-more')).toBeInTheDocument();
  });

  it('shows the authoritative Green Hand price and blocks an unaffordable pay chip', () => {
    const actions = vi.fn();
    const landingHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Moonbroken Landing',
      gold: 3,
      quest_flags: { green_hand_quest_accepted: true, chapter_one_complete: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'landing.default',
        location_id: 'The Moonbroken Landing',
        ui_suggestions: [
          {
            interaction_id: 'landing.pay_toll',
            label_key: 'Pay the Green Hand toll',
            action: 'pay the Green Hand toll',
            priority: 80,
            price_gp: 8,
            afford: false,
          },
          {
            interaction_id: 'landing.persuade_rell',
            label_key: 'Talk Rell down from the false toll',
            action: 'persuade Rell to stand down',
            priority: 70,
          },
        ],
      },
    };

    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={landingHero}
          spells={[]}
          events={[]}
          locations={[]}
          busy={false}
          onAction={actions}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );

    const pay = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.pay_toll"]',
    );
    expect(pay).not.toBeNull();
    expect(pay).toBeDisabled();
    expect(pay).toHaveAttribute('data-price-gp', '8');
    expect(pay).toHaveAttribute('data-afford', 'false');
    expect(pay).toHaveTextContent(/8 (gp|zl)/i);
    expect(pay).toHaveAttribute('title', expect.stringMatching(/8 (gp|zl)/i));

    fireEvent.click(pay!);
    expect(actions).not.toHaveBeenCalled();
  });

  it('keeps the landing survey and toll pay verbs on the primary row at the objective', () => {
    const landingHero: Character = {
      ...hero,
      character_class: 'wizard',
      location: 'The Moonbroken Landing',
      gold: 57,
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'landing.default',
        location_id: 'The Moonbroken Landing',
        quest_context: {
          main_quest_step_id: 'green_hand_quest_complete',
          objective_label: 'Silence the false tolls',
          objective_hint: 'Survey the landing, then talk, pay, or cut the rope.',
          objective_location: 'The Moonbroken Landing',
        },
        ui_suggestions: [
          { interaction_id: 'landing.survey', label_key: 'Survey the Moonbroken Landing', action: 'survey the landing for false toll marks', priority: 55, category: 'explore' },
          { interaction_id: 'landing.persuade_rell', label_key: 'Talk Rell down from the false toll', action: 'persuade Rell to stand down', priority: 50, category: 'talk' },
          { interaction_id: 'landing.ask_toll_price', label_key: 'Ask Rell the toll price', action: 'ask Rell the toll price', priority: 45, category: 'talk' },
          { interaction_id: 'landing.pay_toll', label_key: 'Pay the Green Hand toll', action: 'pay the Green Hand toll', priority: 40, category: 'talk' },
          { interaction_id: 'landing.cut_toll_rope', label_key: 'Cut the false toll rope', action: 'cut the false toll rope', priority: 35, category: 'combat' },
          { interaction_id: 'landing.travel_market', label_key: 'Return to the Goblin Market', action: 'travel to The Goblin Market', priority: 30, category: 'travel' },
        ],
      },
    };
    renderComposer(landingHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.survey"]',
    )).not.toBeNull();
    const surveyedHero: Character = {
      ...landingHero,
      quest_flags: {
        ...landingHero.quest_flags,
        moonbroken_landing_surveyed: true,
      },
      scene_package: {
        ...landingHero.scene_package!,
        ui_suggestions: [
          { interaction_id: 'landing.persuade_rell', label_key: 'Talk Rell down from the false toll', action: 'persuade Rell to stand down', priority: 55, category: 'talk' },
          { interaction_id: 'landing.ask_toll_price', label_key: 'Ask Rell the toll price', action: 'ask Rell the toll price', priority: 50, category: 'talk' },
          { interaction_id: 'landing.pay_toll', label_key: 'Pay the Green Hand toll', action: 'pay the Green Hand toll', priority: 45, category: 'talk' },
          { interaction_id: 'landing.cut_toll_rope', label_key: 'Cut the false toll rope', action: 'cut the false toll rope', priority: 40, category: 'combat' },
          { interaction_id: 'landing.inspect_toll_rope', label_key: 'Inspect the false toll rope', action: 'inspect the false toll rope', priority: 35, category: 'inspect' },
          { interaction_id: 'landing.travel_market', label_key: 'Return to the Goblin Market', action: 'travel to The Goblin Market', priority: 30, category: 'travel' },
        ],
      },
    };
    renderComposer(surveyedHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.ask_toll_price"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.persuade_rell"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="landing.pay_toll"]',
    )).not.toBeNull();
  });

  it('keeps a ScenePackage talk approach on the primary row when ids are persuade, not talk', () => {
    const yardHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The North Brass Yard',
      gold: 57,
      quest_flags: {
        green_hand_quest_accepted: true,
        green_hand_north_yard_known: true,
        green_hand_customer_rate: true,
        chapter_one_complete: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'brass_yard.default',
        location_id: 'The North Brass Yard',
        ui_suggestions: [
          { interaction_id: 'brass_yard.disable_alarm', label_key: 'Disable chalk alarms (thieves\' tools)', action: 'disable the chalk alarm with thieves\' tools', priority: 80 },
          { interaction_id: 'brass_yard.persuade_vex', label_key: 'Negotiate with Vex', action: 'persuade Vex to stop the brass wagons', priority: 75, category: 'talk' },
          { interaction_id: 'brass_yard.buy_hush', label_key: 'Pay Vex hush gold', action: 'pay Vex hush gold', priority: 70, category: 'talk' },
          { interaction_id: 'brass_yard.investigate', label_key: 'Investigate brass manifests', action: 'investigate the brass manifests', priority: 65 },
          { interaction_id: 'brass_yard.fight_vex', label_key: "Attack Vex's enforcers", action: 'attack Vex', priority: 60 },
          { interaction_id: 'brass_yard.travel_soft_ledger', label_key: 'Return to the Soft Ledger Cut', action: 'travel to The Soft Ledger Cut', priority: 35 },
        ],
        interactions: [
          { interaction_id: 'brass_yard.persuade_vex', label: 'Negotiate with Vex', category: 'talk', suggested_action_text: 'persuade Vex to stop the brass wagons' },
          { interaction_id: 'brass_yard.buy_hush', label: 'Pay Vex hush gold', category: 'talk', suggested_action_text: 'pay Vex hush gold' },
        ],
      },
    };
    renderComposer(yardHero, []);
    const primary = document.querySelectorAll('.suggested-actions-row button.suggested-chip');
    expect(primary.length).toBeLessThanOrEqual(4);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="brass_yard.persuade_vex"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="brass_yard.investigate"]',
    )).not.toBeNull();
    expect(screen.getByTestId('suggested-actions-more')).toBeInTheDocument();
  });

  it('keeps the quest hop toward the next objective instead of a backward authored return', () => {
    const yardHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The North Brass Yard',
      gold: 45,
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_north_yard_known: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'brass_yard.after_vex',
        location_id: 'The North Brass Yard',
        quest_context: {
          main_quest_step_id: 'broken_moon_wharf_known',
          objective_label: 'Close the last Green Hand crate',
          objective_hint: 'Travel to The Broken Moon Wharf.',
          objective_location: 'The Broken Moon Wharf',
        },
        ui_suggestions: [
          { interaction_id: 'brass_yard.travel_soft_ledger', label_key: 'Return to the Soft Ledger Cut', action: 'travel to The Soft Ledger Cut', priority: 40 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to the Goblin Market', action: 'travel to The Goblin Market', priority: 35 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The North Brass Yard', priority: 5 },
        ],
      },
    };
    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={yardHero}
          spells={[]}
          events={[]}
          locations={[
            { name: 'The North Brass Yard', connections: ['The Soft Ledger Cut', 'The Goblin Market'] },
            { name: 'The Soft Ledger Cut', connections: ['The Goblin Market', 'The North Brass Yard'] },
            { name: 'The Goblin Market', connections: ['The Soft Ledger Cut', 'The North Brass Yard', 'The Broken Moon Wharf'] },
            { name: 'The Broken Moon Wharf', connections: ['The Goblin Market'] },
          ]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="travel to The Goblin Market"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="brass_yard.travel_soft_ledger"]',
    )).toBeNull();
  });

  it('keeps a labeled multi-hop continuation toward Bandit Camp instead of a Wharf return', () => {
    const wharfHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Broken Moon Wharf',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        green_hand_quest_complete: true,
        green_hand_courier_met: true,
        green_hand_north_yard_known: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_known: true,
        broken_moon_wharf_complete: true,
        green_hand_camp_fallout_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'wharf.after_sera',
        location_id: 'The Broken Moon Wharf',
        quest_context: {
          main_quest_step_id: 'green_hand_camp_fallout_known',
          objective_label: 'Settle the Bandit Camp brass heat',
          objective_hint: 'Travel to The Bandit Camp.',
          objective_location: 'The Bandit Camp',
        },
        ui_suggestions: [
          { interaction_id: 'wharf.travel_landing', label_key: 'Return to the Moonbroken Landing', action: 'travel to The Moonbroken Landing', priority: 55 },
          { interaction_id: 'wharf.travel_market', label_key: 'Return to the Goblin Market', action: 'travel to The Goblin Market', priority: 50 },
          { interaction_id: 'wharf.travel_bandit_camp_fallout', label_key: 'Travel to the Bandit Camp via the Goblin Market', action: 'travel to The Goblin Market', priority: 45 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Broken Moon Wharf', priority: 5 },
        ],
      },
    };
    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={wharfHero}
          spells={[]}
          events={[]}
          locations={[
            { name: 'The Broken Moon Wharf', connections: ['The Goblin Market'] },
            { name: 'The Goblin Market', connections: ['The Broken Moon Wharf', 'The Bandit Camp'] },
            { name: 'The Bandit Camp', connections: ['The Goblin Market'] },
          ]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="wharf.travel_bandit_camp_fallout"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="wharf.travel_market"]',
    )).toBeNull();
  });

  it('keeps shop rest off the primary row while a quest hop is the current move', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      hp: 35,
      max_hp: 60,
      location: 'The Goblin Market',
      inventory: ['shortsword'],
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_adventure_complete: true,
        broken_moon_wharf_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.after_vex',
        location_id: 'The Goblin Market',
        quest_context: {
          main_quest_step_id: 'broken_moon_wharf_complete',
          objective_label: 'Close the last Green Hand crate',
          objective_hint: 'Travel to The Broken Moon Wharf.',
          objective_location: 'The Broken Moon Wharf',
        },
        ui_suggestions: [
          { interaction_id: 'market.speak_nib', label_key: 'Speak with Nib', action: 'talk to Nib', priority: 50, category: 'talk' },
          { interaction_id: 'market.travel_broken_moon_wharf', label_key: 'Travel to the Broken Moon Wharf', action: 'travel to The Broken Moon Wharf', priority: 45 },
          { interaction_id: 'rest.long', label_key: 'Take a long rest', action: 'rest', priority: 20 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Goblin Market', priority: 5 },
        ],
      },
    };
    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={marketHero}
          spells={[]}
          events={[]}
          locations={[
            { name: 'The Goblin Market', connections: ['The Broken Moon Wharf'] },
            { name: 'The Broken Moon Wharf', connections: ['The Goblin Market'] },
          ]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="travel to The Broken Moon Wharf"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="rest.long"]',
    )).toBeNull();
  });

  it('keeps an unresolved bandit IOU consequence visible after chapter completion', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Goblin Market',
      quest_flags: {
        chapter_one_complete: true,
        mc_bandit_refuse_scrap_taken: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.refuse_iou_aftermath',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          {
            interaction_id: 'market.press_refuse_iou',
            label_key: 'Press Nib with the bloodstained IOU',
            action: 'press Nib with the bloodstained IOU',
            priority: 90,
            category: 'talk',
          },
          {
            interaction_id: 'market.speak_nib',
            label_key: 'Speak with Nib',
            action: 'talk to Nib',
            priority: 50,
            category: 'talk',
          },
        ],
      },
    };

    renderComposer(marketHero, []);
    const iou = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="market.press_refuse_iou"]',
    );
    expect(iou).not.toBeNull();
    expect(iou).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps the river hop visible when the stall also offers owned sell', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      hp: 35,
      max_hp: 60,
      location: 'The Goblin Market',
      inventory: ['shortsword'],
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_quest_accepted: true,
        green_hand_camp_fallout_complete: true,
        river_brass_scavenge_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.river_hop',
        location_id: 'The Goblin Market',
        quest_context: {
          main_quest_step_id: 'river_brass_scavenge_complete',
          objective_label: 'Clear the river brass silt',
          objective_hint: 'Travel to The Underground River.',
          objective_location: 'The Underground River',
        },
        ui_suggestions: [
          { interaction_id: 'market.speak_nib', label_key: 'Speak with Nib', action: 'talk to Nib', priority: 50, category: 'talk' },
          { interaction_id: 'market.travel_shrine_for_river', label_key: 'Toward the Underground River via the shrine', action: 'travel to The Shrine of the Forgotten', priority: 45, category: 'travel' },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Goblin Market', priority: 5 },
        ],
      },
    };
    render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={marketHero}
          spells={[]}
          events={[]}
          locations={[
            { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
            { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor'] },
            { name: 'The Sunken Corridor', connections: ['The Shrine of the Forgotten', 'The Underground River'] },
            { name: 'The Underground River', connections: ['The Sunken Corridor'] },
          ]}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="travel to The Shrine of the Forgotten"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="sell shortsword"]',
    )).not.toBeNull();
  });

  it('keeps a moral IOU continuation visible in the primary deck', () => {
    const marketHero: Character = {
      ...hero,
      location: 'The Goblin Market',
      quest_flags: { mc_bandit_refuse_scrap_taken: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.default',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.press_refuse_iou', label_key: 'Press Nib with the bloodstained IOU', action: 'press Nib with the bloodstained IOU', priority: 30 },
          { interaction_id: 'market.speak_nib', label_key: 'Speak with Nib', action: 'talk to Nib', priority: 45 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 40 },
          { interaction_id: 'market.inspect_stall', label_key: "Inspect Nib's stall", action: "inspect Nib's stall", priority: 35 },
        ],
      },
    };
    renderComposer(marketHero, []);
    const iou = document.querySelector(
      '.suggested-actions-row button[data-interaction-id="market.press_refuse_iou"]',
    );
    expect(iou).not.toBeNull();
    expect(iou).not.toHaveClass('suggested-chip-secondary');
  });

  it('keeps Goblin Market quest travel in the primary row beside altar choices after Caldus accepts', () => {
    const shrineLocations = [
      { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor'] },
      { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
    ];
    const shrineHero: Character = {
      ...hero,
      background: 'folk hero',
      location: 'The Shrine of the Forgotten',
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'shrine.bell_quest',
        location_id: 'The Shrine of the Forgotten',
        ui_suggestions: [
          { interaction_id: 'shrine.altar_take', label_key: 'Take the altar offering', action: 'pocket the coins', priority: 85 },
          { interaction_id: 'shrine.altar_respect', label_key: 'Respect the altar', action: 'respect the altar', priority: 84 },
          { interaction_id: 'shrine.speak_caldus', label_key: 'Speak with Caldus', action: 'talk to Caldus', priority: 70 },
          { interaction_id: 'shrine.inspect_bowl', label_key: 'Inspect the offering bowl', action: 'inspect the offering bowl', priority: 68 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to Goblin Market', action: 'travel to The Goblin Market', priority: 75 },
          { interaction_id: 'travel.to_sunken_corridor', label_key: 'Travel to Sunken Corridor', action: 'travel to The Sunken Corridor', priority: 70 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Shrine of the Forgotten', priority: 10 },
        ],
      },
    };
  render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={shrineHero}
          spells={[]}
          events={[]}
          locations={shrineLocations}
          busy={false}
          onAction={() => {}}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );

    const row = document.querySelector('.suggested-actions-row');
    expect(
      row?.querySelector(
        '[data-interaction-id="travel.to_goblin_market"], [data-action="travel to The Goblin Market"]',
      ),
    ).not.toBeNull();
  });

  it('surfaces Goblin Market travel in Czech Play chrome beside altar choices', () => {
    localStorage.setItem('app_locale', 'cs');
    const shrineHero: Character = {
      ...hero,
      background: 'folk hero',
      location: 'The Shrine of the Forgotten',
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'shrine.bell_quest',
        location_id: 'The Shrine of the Forgotten',
        ui_suggestions: [
          { interaction_id: 'shrine.altar_take', label_key: 'Take the altar offering', action: 'pocket the coins', priority: 85 },
          { interaction_id: 'shrine.altar_respect', label_key: 'Respect the altar', action: 'respect the altar', priority: 84 },
          { interaction_id: 'shrine.speak_caldus', label_key: 'Speak with Caldus', action: 'talk to Caldus', priority: 70 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to Goblin Market', action: 'travel to The Goblin Market', priority: 75 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Shrine of the Forgotten', priority: 10 },
        ],
      },
    };
    renderComposer(shrineHero, []);
    const row = document.querySelector('.suggested-actions-row');
    expect(
      row?.querySelector(
        '[data-interaction-id="travel.to_goblin_market"], [data-action="travel to The Goblin Market"]',
      ),
    ).not.toBeNull();
    localStorage.removeItem('app_locale');
  });

  it('still surfaces Goblin Market travel when the location graph has not hydrated yet', () => {
    const shrineHero: Character = {
      ...hero,
      background: 'folk hero',
      location: 'The Shrine of the Forgotten',
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'shrine.bell_quest',
        location_id: 'The Shrine of the Forgotten',
        ui_suggestions: [
          { interaction_id: 'shrine.altar_take', label_key: 'Take the altar offering', action: 'pocket the coins', priority: 85 },
          { interaction_id: 'shrine.altar_respect', label_key: 'Respect the altar', action: 'respect the altar', priority: 84 },
          { interaction_id: 'shrine.speak_caldus', label_key: 'Speak with Caldus', action: 'talk to Caldus', priority: 70 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to Goblin Market', action: 'travel to The Goblin Market', priority: 75 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Shrine of the Forgotten', priority: 10 },
        ],
      },
    };
    renderComposer(shrineHero, []);
    const row = document.querySelector('.suggested-actions-row');
    expect(
      row?.querySelector(
        '[data-interaction-id="travel.to_goblin_market"], [data-action="travel to The Goblin Market"]',
      ),
    ).not.toBeNull();
  });

  it('keeps Nib bell approaches visible beside proof and travel', () => {
    const marketHero: Character = {
      ...hero,
      location: 'The Goblin Market',
      quest_flags: { bell_quest_accepted: true, disc_clue_sunken_corridor: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.bell_approaches',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.ask_nib_bell', label_key: 'Persuade Nib', action: 'ask Nib about the shrine bell', priority: 90 },
          { interaction_id: 'market.bluff_nib_bell', label_key: 'Bluff Nib', action: 'ask Nib about the shrine bell; bluff', priority: 85 },
          { interaction_id: 'market.intimidate_nib_bell', label_key: 'Threaten Nib', action: 'ask Nib about the shrine bell; threaten', priority: 80 },
          { interaction_id: 'market.press_brass_moon_token', label_key: 'Confront Nib with the broken-moon token', action: 'confront Nib with the broken-moon brass token', priority: 75 },
          { interaction_id: 'market.claim_pilgrim_favor', label_key: 'Claim pilgrim favor', action: 'claim the pilgrim favor', priority: 70 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 60 },
        ],
      },
    };

    renderComposer(marketHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="market.ask_nib_bell"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.press_brass_moon_token"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.claim_pilgrim_favor"]')).not.toBeNull();
  });

  it('keeps the corridor token proof on the primary row beside Nib and stall sell', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Goblin Market',
      inventory: ['Shortsword'],
      quest_flags: { bell_quest_accepted: true, disc_clue_sunken_corridor: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.bell_approaches',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.ask_nib_bell', label_key: 'Persuade Nib', action: 'ask Nib about the shrine bell', priority: 90 },
          { interaction_id: 'market.bluff_nib_bell', label_key: 'Bluff Nib', action: 'ask Nib about the shrine bell; bluff', priority: 85 },
          { interaction_id: 'market.intimidate_nib_bell', label_key: 'Threaten Nib', action: 'ask Nib about the shrine bell; threaten', priority: 80 },
          { interaction_id: 'market.press_brass_moon_token', label_key: 'Confront Nib with the broken-moon token', action: 'confront Nib with the broken-moon brass token', priority: 75 },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 60 },
        ],
      },
    };

    renderComposer(marketHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="market.press_brass_moon_token"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.ask_nib_bell"]')).not.toBeNull();
  });

  it('keeps Nib ledger bargain outcomes on the primary row', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Goblin Market',
      inventory: ['Shortsword', 'Shrine goods ledger'],
      quest_flags: { bandit_shrine_evidence: true, bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.ledger_bargain',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.confront_ledger', label_key: 'Confront Nib with the bandit ledger', action: 'confront Nib with the bandit ledger', priority: 90, category: 'talk' },
          { interaction_id: 'market.ledger_demand_gold', label_key: 'Demand 5 gp compensation', action: 'demand 5 gp compensation from Nib for the ledger', priority: 85, category: 'talk' },
          { interaction_id: 'market.ledger_potion_discount', label_key: 'Negotiate 5 gp potion discount', action: 'negotiate a 5 gp healing potion discount with Nib', priority: 80, category: 'talk' },
          { interaction_id: 'market.ask_nib_bell', label_key: 'Persuade Nib', action: 'ask Nib about the shrine bell', priority: 70, category: 'talk' },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 60, category: 'travel' },
        ],
      },
    };

    renderComposer(marketHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="market.ledger_demand_gold"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.confront_ledger"]')).not.toBeNull();
  });

  it('keeps the refuse IOU visible beside Nib ledger bargain chips', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Goblin Market',
      inventory: ['Shortsword', 'Shrine goods ledger', 'Bloodstained IOU'],
      quest_flags: {
        bandit_shrine_evidence: true,
        bell_quest_accepted: true,
        mc_refused_bandit: true,
        mc_bandit_refuse_scrap_taken: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.ledger_bargain',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.confront_ledger', label_key: 'Confront Nib with the bandit ledger', action: 'confront Nib with the bandit ledger', priority: 90, category: 'talk' },
          { interaction_id: 'market.ledger_demand_gold', label_key: 'Demand 5 gp compensation', action: 'demand 5 gp compensation from Nib for the ledger', priority: 85, category: 'talk' },
          { interaction_id: 'market.ledger_potion_discount', label_key: 'Negotiate 5 gp potion discount', action: 'negotiate a 5 gp healing potion discount with Nib', priority: 80, category: 'talk' },
          { interaction_id: 'market.press_refuse_iou', label_key: 'Press Nib with the bloodstained IOU', action: 'press Nib with the bloodstained IOU', priority: 75, category: 'talk' },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 60, category: 'travel' },
        ],
      },
    };

    renderComposer(marketHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="market.press_refuse_iou"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.ledger_demand_gold"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="market.confront_ledger"]')).not.toBeNull();
  });

  it('keeps an owned market trade in the primary action row', () => {
    const marketHero: Character = {
      ...hero,
      location: 'The Goblin Market',
      inventory: ['healing potion'],
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.shop_crowded',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.speak_nib', label_key: 'Speak with Nib', action: 'talk to Nib', priority: 90 },
          { interaction_id: 'market.inspect_stall', label_key: "Inspect Nib's stall", action: "inspect Nib's stall", priority: 80 },
          { interaction_id: 'market.search_stall', label_key: 'Search the stall', action: 'search Nib stall', priority: 70 },
          { interaction_id: 'market.read_notice', label_key: 'Read the market notice', action: 'read the market notice', priority: 60 },
          { interaction_id: 'market.listen_rumor', label_key: 'Listen for a rumor', action: 'listen for a rumor', priority: 50 },
        ],
      },
    };

    renderComposer(marketHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-action="sell healing potion"]')).not.toBeNull();
  });

  it('keeps Bandit Camp fallout choices on the primary row after Chapter One', () => {
    const campHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Bandit Camp',
      gold: 35,
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        broken_moon_wharf_complete: true,
        green_hand_camp_fallout_known: true,
        bandit_shrine_evidence: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.fallout',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.fallout_deal', label_key: 'Cut a Green Hand brass deal', action: 'negotiate a deal about the Green Hand brass', priority: 80, category: 'talk' },
          { interaction_id: 'bandit.fallout_pay', label_key: 'Pay camp heat gold', action: 'pay camp heat gold', priority: 75, category: 'talk' },
          { interaction_id: 'bandit.fallout_fight', label_key: "Attack the captain's second", action: "attack the captain's second", priority: 60, category: 'combat' },
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the bandit', priority: 50 },
          { interaction_id: 'bandit.return_with_ledger', label_key: 'Return to the Goblin Market with the ledger', action: 'travel to The Goblin Market', priority: 40, category: 'travel' },
        ],
      },
    };
    renderComposer(campHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.fallout_deal"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.fallout_pay"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.help_wounded"]',
    )).toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.return_with_ledger"]',
    )).toBeNull();
  });

  it('keeps the river hop visible after camp fallout instead of leftover Chapter One moral chips', () => {
    const campHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Bandit Camp',
      gold: 23,
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        broken_moon_wharf_complete: true,
        green_hand_camp_fallout_known: true,
        green_hand_camp_fallout_complete: true,
        river_brass_scavenge_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.after_fallout',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the bandit', priority: 50 },
          { interaction_id: 'bandit.refuse_wounded', label_key: 'Refuse the wounded bandit', action: 'ignore the wounded bandit', priority: 45 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to the Goblin Market', action: 'travel to The Goblin Market', priority: 40, category: 'travel' },
        ],
      },
    };
    renderComposer(campHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="travel to The Goblin Market"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="bandit.help_wounded"]',
    )).toBeNull();
  });

  it('keeps river scene verbs on the primary row after arriving at the silt objective', () => {
    const riverHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Underground River',
      gold: 23,
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        green_hand_camp_fallout_complete: true,
        river_brass_scavenge_known: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'river.scavenge',
        location_id: 'The Underground River',
        quest_context: {
          main_quest_step_id: 'river_brass_scavenge_complete',
          objective_label: 'Clear the river brass silt',
          objective_hint: 'Bargain, pay, recover seals, or fight.',
          objective_location: 'The Underground River',
        },
        ui_suggestions: [
          { interaction_id: 'river.bargain_scavengers', label_key: 'Bargain with brass scavengers', action: 'negotiate a deal about the river brass', priority: 55, category: 'talk' },
          { interaction_id: 'river.pay_scavengers', label_key: 'Buy scavengers off', action: 'pay the scavengers off', priority: 50, category: 'talk' },
          { interaction_id: 'river.recover_seals', label_key: 'Recover silt seals for Caldus', action: 'recover the river seals', priority: 45, category: 'inspect' },
          { interaction_id: 'river.fight_scavengers', label_key: 'Attack the scavengers', action: 'attack the scavengers', priority: 40, category: 'combat' },
          { interaction_id: 'travel.to_sunken_corridor', label_key: 'Travel to Sunken Corridor', action: 'travel to The Sunken Corridor', priority: 30, category: 'travel' },
        ],
      },
    };
    renderComposer(riverHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="river.bargain_scavengers"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="river.recover_seals"]',
    )).not.toBeNull();
    expect(document.querySelectorAll('.suggested-actions-row button[data-interaction-id]').length)
      .toBeGreaterThanOrEqual(3);
    fireEvent.click(screen.getByRole('button', { name: /More actions|Další akce/i }));
    const more = screen.getByRole('dialog', { name: /More actions|Další akce/i });
    const pay = within(more).getByRole('button', { name: /Buy scavengers off|Vyplatit sběrače/i });
    expect(pay).toBeInTheDocument();
    expect(pay).toHaveAttribute('data-interaction-id', 'river.pay_scavengers');
    expect(pay).toHaveAttribute('data-action', 'pay the scavengers off');
  });

  it('keeps an unused background feature in the primary deck beside authored continuations', () => {
    const soldierHero: Character = {
      ...hero,
      character_class: 'fighter',
      background: 'soldier',
      location: 'The Bandit Camp',
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.crowded_authored_scene',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'corridor.inspect_brass_token', label_key: 'Study the brass token in the silt', action: 'inspect the brass token in the silt', priority: 90 },
          { interaction_id: 'market.press_refuse_iou', label_key: 'Press Nib with the bloodstained IOU', action: 'press Nib with the bloodstained IOU', priority: 80 },
          { interaction_id: 'bandit.bluff_captain', label_key: 'Talk past the captain', action: 'bluff the bandit captain', priority: 70 },
          { interaction_id: 'bandit.search_camp', label_key: 'Search the camp', action: 'search the bandit camp', priority: 60 },
        ],
      },
    };

    renderComposer(soldierHero, []);

    const rank = document.querySelector(
      '.suggested-actions-row button[data-action="invoke military rank"]',
    );
    expect(rank).not.toBeNull();
  });

  it('keeps soldier rank visible beside the wounded-bandit moral fork', () => {
    const soldierHero: Character = {
      ...hero,
      character_class: 'fighter',
      background: 'soldier',
      location: 'The Bandit Camp',
      skill_proficiencies: ['Intimidation', 'Athletics'],
      quest_flags: { bandit_bounty_read: true, bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'bandit.camp_moral',
        location_id: 'The Bandit Camp',
        ui_suggestions: [
          { interaction_id: 'bandit.help_wounded', label_key: 'Help the wounded bandit', action: 'help the wounded bandit', priority: 90 },
          { interaction_id: 'bandit.refuse_wounded', label_key: 'Refuse the wounded bandit', action: 'refuse the wounded bandit', priority: 85 },
          { interaction_id: 'bandit.bluff_captain', label_key: 'Talk past the captain', action: 'intimidate the bandit captain', priority: 80 },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Follow the bounty lead to the Goblin Market', action: 'travel to The Goblin Market', priority: 60 },
        ],
      },
    };

    renderComposer(soldierHero, []);

    const row = document.querySelector('.suggested-actions-row');
    expect(row?.querySelector('[data-interaction-id="bandit.help_wounded"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="bandit.refuse_wounded"]')).not.toBeNull();
    expect(row?.querySelector('[data-interaction-id="bandit.bluff_captain"]')).not.toBeNull();
    expect(row?.querySelector('[data-action="invoke military rank"]')).not.toBeNull();
  });

  it('lands the d6 face when a new Exploration roll journal line arrives', () => {
    vi.useFakeTimers();
    const actions: string[] = [];
    const heroWithSurvey: Character = {
      ...hero,
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'cellar_test',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          {
            interaction_id: 'explore.survey',
            label_key: 'Survey the area',
            action: 'search The Whispering Cellar',
            priority: 10,
          },
        ],
      },
    };
    const journalEvent: JournalEvent = {
      id: 1,
      created_at: '2026-01-01T00:00:00.000Z',
      action: 'search The Whispering Cellar',
      result: 'Cold stone.\n\nExploration roll: 4 on a six-sided die.',
    };
    const { rerender } = render(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithSurvey}
          spells={spells}
          events={[]}
          locations={[]}
          busy={false}
          onAction={text => actions.push(text)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    fireEvent.click(screen.getByTestId('explore-dice-chip'));
    rerender(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithSurvey}
          spells={spells}
          events={[journalEvent]}
          locations={[]}
          busy
          onAction={text => actions.push(text)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('explore-dice-chip')).toHaveAttribute('data-explore-phase', 'spinning');
    act(() => {
      vi.advanceTimersByTime(400);
    });
    const explore = screen.getByTestId('explore-dice-chip');
    expect(explore.querySelector('.explore-dice-face')?.getAttribute('data-face')).toBe('4');
    expect(explore).toHaveClass('explore-dice-chip--landed');
    expect(explore).toHaveAttribute('data-explore-phase', 'landed');
    expect(explore).toHaveTextContent(/Explore roll|Výsledek průzkumu/i);
    rerender(
      <LocaleProvider>
        <ActionComposer
          {...composerBase}
          character={heroWithSurvey}
          spells={spells}
          events={[journalEvent]}
          locations={[]}
          busy={false}
          onAction={text => actions.push(text)}
          onOpenSheet={() => {}}
        />
      </LocaleProvider>,
    );
    const completedExplore = screen.getByTestId('explore-dice-chip');
    expect(completedExplore.querySelector('.explore-dice-face')?.getAttribute('data-face')).toBe('4');
    expect(completedExplore).toHaveClass('explore-dice-chip--landed');
    expect(completedExplore).toHaveAccessibleName(/Last exploration roll: 4/i);
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'visualViewport');
  });
});

describe('PlayCoachingStrip class capability', () => {
  it('shows fighter panel class tip on its own line after the first cellar beat', () => {
    const character: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Whispering Cellar',
      quest_flags: {},
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'cellar',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          {
            interaction_id: 'cellar.panel_force',
            label_key: 'Force panel',
            action: 'force the panel',
            priority: 60,
          },
        ],
      },
    };
    const events: JournalEvent[] = [
      { id: 1, action: 'inspect', result: 'Scratches mark a sealed stone panel.', created_at: '2025-01-01T00:00:00Z' },
    ];
    render(
      <LocaleProvider>
        <PlayCoachingStrip character={character} events={events} suppressScenePrompt />
      </LocaleProvider>,
    );
    const classTip = screen.getByTestId('play-class-capability-hint');
    expect(classTip).toHaveTextContent(/Fighter can use Strength/i);
    expect(classTip).not.toHaveTextContent(/sealed stone panel waits/i);
  });

  it('shows wizard crypt hint when persistent scene suppresses scene prompt', () => {
    const character: Character = {
      ...hero,
      level: 3,
      location: 'The Forgotten Crypt',
      quest_flags: { echo_ward_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'crypt',
        location_id: 'The Forgotten Crypt',
        ui_suggestions: [
          {
            interaction_id: 'crypt.detect_magic_echo_ward',
            label_key: 'Cast Detect Magic',
            action: 'cast detect magic on the echo ward',
            priority: 50,
          },
        ],
      },
    };
    const events: JournalEvent[] = [
      { id: 1, action: 'travel', result: 'You enter the crypt.', created_at: '2025-01-01T00:00:00Z' },
    ];
    render(
      <LocaleProvider>
        <PlayCoachingStrip character={character} events={events} suppressScenePrompt />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('play-class-capability-hint')).toHaveTextContent(/Detect Magic/i);
  });

  it('keeps both shrine altar choices visible after Caldus accepts the bell', () => {
    const shrineHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_shrine_of_the_forgotten.default',
        location_id: 'The Shrine of the Forgotten',
        quest_context: {
          main_quest_step_id: 'bell_acquired',
          objective_label: 'Obtain the bell from Nib',
          objective_hint: 'Travel to the Goblin Market.',
          objective_location: 'The Goblin Market',
        },
        ui_suggestions: [
          { interaction_id: 'shrine.altar_take', label_key: 'Take the altar offering', action: 'pocket the coins', priority: 70, category: 'manipulate' },
          { interaction_id: 'shrine.altar_respect', label_key: 'Respect the altar', action: 'respect the altar', priority: 69, category: 'manipulate' },
          { interaction_id: 'shrine.speak_caldus', label_key: 'Speak with Caldus', action: 'talk to Caldus', priority: 68, category: 'talk' },
          { interaction_id: 'shrine.inspect_bowl', label_key: 'Inspect the offering bowl', action: 'inspect the offering bowl', priority: 60, category: 'inspect' },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to Goblin Market', action: 'travel to The Goblin Market', priority: 55, category: 'travel' },
          { interaction_id: 'travel.to_sunken_corridor', label_key: 'Travel to Sunken Corridor', action: 'travel to The Sunken Corridor', priority: 50, category: 'travel' },
        ],
      },
    };
    renderComposer(shrineHero, [], [
      { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor'] },
      { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
    ]);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="shrine.altar_respect"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="shrine.altar_take"]',
    )).not.toBeNull();
  });

  it('keeps the owned healing-potion sell chip visible beside live Nib market verbs', () => {
    const marketHero: Character = {
      ...hero,
      character_class: 'fighter',
      background: 'folk hero',
      location: 'The Goblin Market',
      inventory: ['healing potion'],
      quest_flags: { bell_quest_accepted: true },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_goblin_market.default',
        location_id: 'The Goblin Market',
        quest_context: {
          main_quest_step_id: 'bell_acquired',
          objective_label: 'Obtain the bell from Nib',
          objective_hint: 'Ask Nib about the shrine bell.',
          objective_location: 'The Goblin Market',
        },
        ui_suggestions: [
          { interaction_id: 'market.ask_nib_bell', label_key: 'Persuade Nib', action: 'ask Nib about the shrine bell; persuade', priority: 100, category: 'talk' },
          { interaction_id: 'market.bluff_nib_bell', label_key: 'Bluff Nib', action: 'ask Nib about the shrine bell; bluff', priority: 95, category: 'talk' },
          { interaction_id: 'market.intimidate_nib_bell', label_key: 'Threaten Nib', action: 'ask Nib about the shrine bell; threaten', priority: 90, category: 'talk' },
          { interaction_id: 'market.speak_nib', label_key: 'Speak with Nib', action: 'talk to Nib', priority: 55, category: 'talk' },
          { interaction_id: 'market.inspect_stall', label_key: "Inspect Nib's stall", action: "inspect Nib's stall", priority: 50, category: 'inspect' },
          { interaction_id: 'travel.to_shrine_of_the_forgotten', label_key: 'Travel to Shrine of the Forgotten', action: 'travel to The Shrine of the Forgotten', priority: 45, category: 'travel' },
        ],
      },
    };
    renderComposer(marketHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="sell healing potion"]',
    )).not.toBeNull();
  });

  it('keeps the Caldus river-seal report on the shrine primary row', () => {
    const shrineHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_quest_accepted: true,
        green_hand_campaign_complete: false,
        river_brass_scavenge_known: true,
        river_brass_scavenge_recovered: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_shrine_of_the_forgotten.default',
        location_id: 'The Shrine of the Forgotten',
        quest_context: {
          main_quest_step_id: 'green_hand_coda_ready',
          objective_label: 'Bring river seals to Caldus',
          objective_hint: 'Show Caldus the river silt seals.',
          objective_location: 'The Shrine of the Forgotten',
        },
        ui_suggestions: [
          { interaction_id: 'shrine.talk_caldus_bell', label_key: 'Talk to Caldus about the shrine bell', action: 'talk to Caldus about the shrine bell', priority: 100, category: 'talk' },
          { interaction_id: 'shrine.inspect_bowl', label_key: 'Inspect the offering bowl', action: 'inspect the offering bowl', priority: 60, category: 'inspect' },
          { interaction_id: 'shrine.report_river_seals', label_key: 'Show Caldus the river silt seals', action: 'talk to Caldus about the river seals', priority: 55, category: 'talk' },
          { interaction_id: 'shrine.travel_underground_river', label_key: 'Travel toward the Underground River', action: 'travel to The Sunken Corridor', priority: 50, category: 'travel' },
          { interaction_id: 'travel.to_goblin_market', label_key: 'Travel to Goblin Market', action: 'travel to The Goblin Market', priority: 45, category: 'travel' },
        ],
      },
    };
    renderComposer(shrineHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="shrine.report_river_seals"]',
    )).not.toBeNull();
  });

  it('keeps the Echo Ward corridor departure on the shrine primary row after accept', () => {
    const shrineHero: Character = {
      ...hero,
      character_class: 'wizard',
      location: 'The Shrine of the Forgotten',
      quest_flags: {
        chapter_one_complete: true,
        caldus_warden_victory_reported: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_shrine_of_the_forgotten.default',
        location_id: 'The Shrine of the Forgotten',
        quest_context: {
          main_quest_step_id: 'echo_ward_complete',
          objective_label: 'Face the Echo Ward',
          objective_hint: 'Reach the Forgotten Crypt.',
          objective_location: 'The Forgotten Crypt',
        },
        ui_suggestions: [
          { interaction_id: 'shrine.ask_green_hand_tolls', label_key: 'Ask Caldus about the Green Hand tolls', action: 'talk to Caldus about the Green Hand tolls', priority: 80, category: 'talk' },
          { interaction_id: 'shrine.ask_vault', label_key: 'Ask Caldus about the Vault', action: 'talk to Caldus about the vault', priority: 70, category: 'talk' },
          { interaction_id: 'shrine.inspect_bowl', label_key: 'Inspect the offering bowl', action: 'inspect the offering bowl', priority: 60, category: 'inspect' },
          { interaction_id: 'shrine.travel_echo_ward_corridor', label_key: 'Set out for the Echo Ward (corridor)', action: 'travel to The Sunken Corridor', priority: 50, category: 'travel' },
          { interaction_id: 'travel.to_vault_of_echoes', label_key: 'Travel to Vault of Echoes', action: 'travel to The Vault of Echoes', priority: 40, category: 'travel' },
        ],
      },
    };
    renderComposer(shrineHero, [], [
      { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor', 'The Vault of Echoes'] },
      { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
      { name: 'The Sunken Corridor', connections: ['The Shrine of the Forgotten', 'The Underground River', 'The Vault of Echoes'] },
      { name: 'The Vault of Echoes', connections: ['The Shrine of the Forgotten', 'The Sunken Corridor', 'The Forgotten Crypt'] },
      { name: 'The Underground River', connections: ['The Sunken Corridor', 'The Forgotten Crypt'] },
      { name: 'The Forgotten Crypt', connections: ['The Vault of Echoes', 'The Underground River'] },
    ]);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="shrine.travel_echo_ward_corridor"]',
    )).not.toBeNull();
  });

  it('keeps Echo Ward bind and silence choices visible after the glyph is disarmed', () => {
    const cryptHero: Character = {
      ...hero,
      character_class: 'fighter',
      location: 'The Forgotten Crypt',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_accepted: true,
        echo_ward_trap_disarmed: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_forgotten_crypt.default',
        location_id: 'The Forgotten Crypt',
        quest_context: {
          main_quest_step_id: 'echo_ward_resolution',
          objective_label: 'Face the Echo Ward',
          objective_hint: 'Bind the echo or silence it.',
          objective_location: 'The Forgotten Crypt',
        },
        ui_suggestions: [
          { interaction_id: 'crypt.fight_echo_ward', label_key: 'Attack the Echo Ward', action: 'attack the brass echo', priority: 100 },
          { interaction_id: 'crypt.bind_echo_ward', label_key: 'Bind the echo (keep the warning)', action: 'bind the echo ward', priority: 95, category: 'skill' },
          { interaction_id: 'crypt.silence_echo_ward', label_key: 'Silence the echo (erase the memory)', action: 'silence the echo ward', priority: 94, category: 'skill' },
          { interaction_id: 'crypt.bind_echo_history', label_key: 'Bind with History', action: 'bind the echo ward with History', priority: 93, category: 'skill' },
          { interaction_id: 'crypt.silence_echo_arcana', label_key: 'Silence with Arcana', action: 'silence the echo ward with Arcana', priority: 92, category: 'skill' },
        ],
      },
    };
    renderComposer(cryptHero, []);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="crypt.bind_echo_ward"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="crypt.silence_echo_ward"]',
    )).not.toBeNull();
  });

  it('keeps the authored Echo river route primary when the corridor also offers the waterway follow', () => {
    const corridorHero: Character = {
      ...hero,
      character_class: 'cleric',
      location: 'The Sunken Corridor',
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_quest_offered: true,
        echo_ward_quest_accepted: true,
        river_brass_scavenge_complete: true,
        mara_warned: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_sunken_corridor.default',
        location_id: 'The Sunken Corridor',
        quest_context: {
          main_quest_step_id: 'echo_ward_complete',
          objective_label: 'Face the Echo Ward',
          objective_hint: 'Reach the Forgotten Crypt.',
          objective_location: 'The Forgotten Crypt',
        },
        ui_suggestions: [
          { interaction_id: 'corridor.talk_mara', label_key: 'Talk to Mara', action: 'talk to Mara', priority: 55, category: 'talk' },
          { interaction_id: 'corridor.travel_river_for_echo_ward', label_key: 'Take the river route toward the Echo Ward', action: 'travel to The Underground River', priority: 50, category: 'travel' },
          { interaction_id: 'corridor.inspect_brass_token', label_key: 'Study the brass token in the silt', action: 'inspect the brass token in the silt', priority: 45, category: 'inspect' },
          { interaction_id: 'corridor.inspect_tracks', label_key: 'Study the wet footprints', action: 'inspect the wet footprints', priority: 40, category: 'inspect' },
          { interaction_id: 'corridor.face_stalker', label_key: 'Listen for the waterway stalker', action: 'listen for the waterway stalker', priority: 35, category: 'investigate' },
          { interaction_id: 'corridor.follow_waterway', label_key: 'Follow the waterway to the Underground River', action: 'travel to The Underground River', priority: 30, category: 'travel' },
          { interaction_id: 'travel.to_vault_of_echoes', label_key: 'Travel to Vault of Echoes', action: 'travel to The Vault of Echoes', priority: 15, category: 'travel' },
        ],
      },
    };
    renderComposer(corridorHero, [], [
      { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor', 'The Vault of Echoes'] },
      { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
      { name: 'The Sunken Corridor', connections: ['The Shrine of the Forgotten', 'The Whispering Cellar', 'The Vault of Echoes', 'The Underground River'] },
      { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
      { name: 'The Vault of Echoes', connections: ['The Shrine of the Forgotten', 'The Sunken Corridor', 'The Forgotten Crypt'] },
      { name: 'The Underground River', connections: ['The Sunken Corridor', 'The Forgotten Crypt'] },
      { name: 'The Forgotten Crypt', connections: ['The Vault of Echoes', 'The Underground River'] },
    ]);
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="corridor.travel_river_for_echo_ward"]',
    )).not.toBeNull();
  });

  it('keeps the Czech crypt river hop primary after Echo while Mara still names the silt-heart', () => {
    localStorage.setItem('app_locale', 'cs');
    const cryptHero: Character = {
      ...hero,
      character_class: 'fighter',
      level: 10,
      hp: 69,
      max_hp: 94,
      location: 'The Forgotten Crypt',
      quest_flags: {
        vault_unlocked: true,
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        echo_ward_fought: true,
        river_brass_scavenge_complete: true,
      },
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_forgotten_crypt.default',
        location_id: 'The Forgotten Crypt',
        quest_context: {
          main_quest_step_id: 'chapter_two_pilgrim_epilogue',
          objective_label: 'Ask Mara about the deeper pulse',
          objective_hint:
            'In the Sunken Corridor, ask Mara about the deeper pulse — she names the silt-heart where Green Hand brass still washes.',
          objective_location: 'The Sunken Corridor',
        },
        ui_suggestions: [
          { interaction_id: 'crypt.revisit_claw_marks_after_echo', label_key: 'Study the claw marks on the lid', action: 'inspect the claw marks on the sarcophagus lid', priority: 82 },
          { interaction_id: 'crypt.revisit_sarcophagus_after_echo', label_key: 'Inspect the cracked sarcophagus', action: 'inspect the cracked sarcophagus', priority: 70 },
          { interaction_id: 'echo.use_muted_brass_dust', label_key: 'Use muted brass dust', action: 'use muted brass dust', priority: 60 },
          { interaction_id: 'travel.to_vault_of_echoes', label_key: 'Travel to Vault of Echoes', action: 'travel to The Vault of Echoes', priority: 40, category: 'travel' },
          { interaction_id: 'travel.to_underground_river', label_key: 'Travel to Underground River', action: 'travel to The Underground River', priority: 40, category: 'travel' },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Forgotten Crypt', priority: 10 },
        ],
      },
    };
    renderComposer(cryptHero, [], [
      { name: 'The Shrine of the Forgotten', connections: ['The Goblin Market', 'The Sunken Corridor', 'The Vault of Echoes'] },
      { name: 'The Goblin Market', connections: ['The Shrine of the Forgotten'] },
      { name: 'The Sunken Corridor', connections: ['The Shrine of the Forgotten', 'The Whispering Cellar', 'The Vault of Echoes', 'The Underground River'] },
      { name: 'The Whispering Cellar', connections: ['The Sunken Corridor'] },
      { name: 'The Vault of Echoes', connections: ['The Sunken Corridor', 'The Forgotten Crypt', 'The Shrine of the Forgotten'] },
      { name: 'The Underground River', connections: ['The Sunken Corridor', 'The Forgotten Crypt'] },
      { name: 'The Forgotten Crypt', connections: ['The Vault of Echoes', 'The Underground River'] },
    ]);
    expect(document.querySelector(
      '.suggested-actions-row button[data-action="travel to The Underground River"]',
    )).not.toBeNull();
    expect(document.querySelector(
      '.suggested-actions-row button[data-interaction-id="travel.to_vault_of_echoes"]',
    )).toBeNull();
    localStorage.removeItem('app_locale');
  });
});
