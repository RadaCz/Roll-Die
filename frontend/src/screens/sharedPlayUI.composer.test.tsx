import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../i18n';
import { ActionComposer, PlayCharacterStatusRail, PlayCoachingStrip } from './sharedPlayUI';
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

function renderComposer(character: Character = { ...hero, spell_slots: { '1': 2 } }, availableSpells: Spell[] = spells) {
  return render(
    <LocaleProvider>
      <ActionComposer
        {...composerBase}
        character={character}
        spells={availableSpells}
        events={[]}
        locations={[]}
        busy={false}
        onAction={() => {}}
        onOpenSheet={() => {}}
      />
    </LocaleProvider>,
  );
}

describe('Adventure resource status', () => {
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

  it('groups cantrips with level monogram in the spell sheet at 320px', () => {
    const cantrip: Spell = { ...spells[0], name: 'Fire Bolt', level: 0, school: 'evocation' };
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
    expect(fireBolt).toHaveTextContent('2d10');
    const magicMissile = within(sheet).getByRole('button', { name: /Magic Missile/i });
    expect(magicMissile).toHaveTextContent('Lv. 1 (2)');
    expect(magicMissile).toHaveTextContent('3d4+3');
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
    expect(row?.querySelector('[data-interaction-id="market.claim_pilgrim_favor"]')).not.toBeNull();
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
});
