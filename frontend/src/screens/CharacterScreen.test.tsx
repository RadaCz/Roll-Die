import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../i18n';
import { CharacterScreen } from './CharacterScreen';
import type { Character, Spell } from '../types';

const hero: Character = {
  id: '1',
  name: 'Grath',
  race: 'half_orc',
  character_class: 'barbarian',
  level: 2,
  abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 8, wisdom: 10, charisma: 10 },
  hp: 18,
  max_hp: 22,
  armor_class: 15,
  mana: 0,
  max_mana: 0,
  xp: 40,
  gold: 12,
  inventory: ['Mace'],
  item_instances: [{ instance_id: '1', definition_id: 'mace', name: 'Mace', equipped: true, attack_bonus: 0 }],
  location: 'The Underground River',
  in_combat: false,
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
  saving_throw_proficiencies: ['strength', 'constitution'],
  speed: 30,
  ideal: 'Protect someone who cannot protect themselves',
  bond: 'The shrine keeper who raised me',
  flaw: 'I rush toward danger',
  backstory: 'I learned to read danger by listening to bells.',
};

const spells: Spell[] = [];

describe('CharacterScreen V2', () => {
  it('jumps from the hero card to the real inventory and shows its item count', () => {
    render(
      <LocaleProvider>
        <CharacterScreen
          character={hero}
          characters={[hero]}
          spells={spells}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );

    const inventoryHeading = screen.getByRole('heading', { name: /Inventory|Inventář/i });
    const scrollIntoView = vi.fn();
    const focus = vi.fn();
    inventoryHeading.scrollIntoView = scrollIntoView;
    inventoryHeading.focus = focus;

    const shortcut = screen.getByTestId('character-inventory-shortcut');
    expect(shortcut).toHaveAttribute('aria-controls', 'char-inventory-section');
    expect(shortcut).toHaveAccessibleName(/Open inventory \(1\)|Zobrazit inventář \(1\)/i);
    fireEvent.click(shortcut);

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('keeps the long sheet scannable with direct section shortcuts', () => {
    render(
      <LocaleProvider>
        <CharacterScreen
          character={hero}
          characters={[hero]}
          spells={spells}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );

    const nav = screen.getByTestId('character-section-nav');
    expect(nav).toHaveAccessibleName(/Character sheet|Karta postavy/i);
    expect(screen.getByTestId('character-section-link-equipment')).toHaveAttribute(
      'aria-controls',
      'char-equipment-section',
    );
    const progressHeading = screen.getByRole('heading', { name: /Progress|Postup/i });
    const scrollIntoView = vi.fn();
    const focus = vi.fn();
    progressHeading.scrollIntoView = scrollIntoView;
    progressHeading.focus = focus;

    fireEvent.click(screen.getByTestId('character-section-link-progress'));

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('renders identity, abilities, equipment, and progress', () => {
    render(
      <LocaleProvider>
        <CharacterScreen
          character={hero}
          characters={[hero]}
          spells={spells}
          maxLevel={3}
          xpPerLevel={100}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Grath' })).toBeInTheDocument();
    expect(screen.getByText(/The Underground River/)).toBeInTheDocument();
    expect(screen.getByTestId('character-still-open-objective')).toHaveAttribute('data-still-open', 'true');
    expect(screen.getByTestId('character-still-open-objective')).toHaveTextContent(
      /Find out what happened to the shrine bell/i,
    );
    expect(screen.getByText(/ability scores/i)).toBeInTheDocument();
    expect(screen.getAllByText('Mace').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/^40 \/ 100$/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Defense (AC)')).toBeInTheDocument();
    expect(screen.getByText('Experience (XP)')).toBeInTheDocument();
    expect(screen.getAllByText(/40 \/ 100 ZK/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Combat basics/i)).toBeInTheDocument();
    expect(screen.getByText(/Proficiency bonus/i)).toBeInTheDocument();
    expect(screen.getByText(/Strength · Constitution/)).toBeInTheDocument();
    expect(screen.getByText(/30 ft\./)).toBeInTheDocument();
    expect(screen.getByTestId('character-story-identity')).toHaveTextContent(/Protect someone who cannot protect themselves/i);
    expect(screen.getByTestId('character-story-identity')).toHaveTextContent(/I learned to read danger by listening to bells/i);
  });

  it('keeps still-open objective after combat interrupt on Character', () => {
    const onContinue = vi.fn();
    const midFight: Character = {
      ...hero,
      in_combat: true,
      combat_turn: 'player',
      combatant: {
        name: 'Goblin scout',
        hp: 7,
        max_hp: 7,
        armor_class: 13,
      },
      quest_flags: { bell_quest_accepted: true, bell_acquired: true },
    };
    render(
      <LocaleProvider>
        <CharacterScreen
          character={midFight}
          characters={[midFight]}
          spells={spells}
          maxLevel={3}
          xpPerLevel={100}
          onSelect={() => {}}
          onCreate={() => {}}
          onContinueAdventure={onContinue}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('character-combat-interrupt')).toHaveAttribute('data-in-combat', 'true');
    expect(screen.getByTestId('character-combat-interrupt')).toHaveTextContent(/Goblin scout/i);
    expect(screen.getByTestId('character-combat-interrupt')).toHaveTextContent(/7\/7/);
    expect(screen.getByTestId('character-return-to-fight')).toHaveTextContent(/Return to the fight|Vrátit se do boje/i);
    expect(screen.getByTestId('character-still-open-objective')).toHaveTextContent(
      /Return the bell to Caldus/i,
    );
    const identity = screen.getByTestId('character-combat-interrupt').parentElement;
    expect(identity).toBeTruthy();
    const interruptIdx = Array.from(identity!.children).indexOf(
      screen.getByTestId('character-combat-interrupt'),
    );
    const stillOpenIdx = Array.from(identity!.children).indexOf(
      screen.getByTestId('character-still-open-objective'),
    );
    expect(interruptIdx).toBeGreaterThanOrEqual(0);
    expect(stillOpenIdx).toBeGreaterThan(interruptIdx);
    fireEvent.click(screen.getByTestId('character-return-to-fight'));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('keeps hook order when character changes between null and a loaded hero', () => {
    const shell = (
      <LocaleProvider>
        <CharacterScreen
          character={null}
          characters={[]}
          spells={spells}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>
    );
    const { rerender: rtlRerender, unmount } = render(shell);
    expect(screen.getByRole('heading', { name: /Your adventurers/i })).toBeInTheDocument();

    rtlRerender(
      <LocaleProvider>
        <CharacterScreen
          character={hero}
          characters={[hero]}
          spells={spells}
          maxLevel={3}
          xpPerLevel={100}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Grath' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Inventory/i })).toBeInTheDocument();
    expect(screen.getByText(/ability scores/i)).toBeInTheDocument();

    rtlRerender(
      <LocaleProvider>
        <CharacterScreen
          character={null}
          characters={[]}
          spells={spells}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('heading', { name: /Your adventurers/i })).toBeInTheDocument();
    unmount();
  });

  it('groups modeled spells into cantrip and known spell chip grids', () => {
    const spellsList: Spell[] = [
      { name: 'Fire Bolt', level: 0, school: 'evocation', range: '120 feet', text: 'Zap.', effect_modeled: true },
      { name: 'Magic Missile', level: 1, school: 'evocation', range: '120 feet', text: 'Darts.', effect_modeled: true },
      { name: 'Shield', level: 1, school: 'abjuration', range: 'Self', text: 'Nope.', effect_modeled: false },
    ];
    const wiz: Character = {
      ...hero,
      character_class: 'wizard',
      known_spells: ['Fire Bolt', 'Magic Missile', 'Shield'],
      prepared_spells: ['Fire Bolt', 'Magic Missile', 'Shield'],
      spell_slots: { 1: 1 },
      max_spell_slots: { 1: 1 },
      spellcasting_ability: 'int',
    };
    render(
      <LocaleProvider>
        <CharacterScreen
          character={wiz}
          characters={[wiz]}
          spells={spellsList}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('list', { name: /Cantrips|Cantripty/i })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: /Known spells|Známá kouzla/i })).toBeInTheDocument();
    expect(screen.getAllByText('Fire Bolt').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Magic Missile').length).toBeGreaterThanOrEqual(1);
  });

  it('keeps a supported scene utility visible when no combat spell is ready', () => {
    const cleric: Character = {
      ...hero,
      character_class: 'cleric',
      known_spells: ['Detect Magic'],
      prepared_spells: ['Detect Magic'],
      spell_slots: { 1: 1 },
      max_spell_slots: { 1: 1 },
      spellcasting_ability: 'wis',
    };
    render(
      <LocaleProvider>
        <CharacterScreen
          character={cleric}
          characters={[cleric]}
          spells={[{ name: 'Detect Magic', level: 1, school: 'divination', range: 'Self', text: 'Sense magic.', effect_modeled: false }]}
          onSelect={() => {}}
          onCreate={() => {}}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('character-spell-scene-utility-list')).toHaveTextContent(/Detect Magic/);
    expect(screen.getByTestId('character-spell-scene-utility-list')).toHaveTextContent(/Scene utility|Scénická utilita/);
  });

  it('shows darkvision range in meters and narrative hint on the character sheet (cs)', () => {
    localStorage.setItem('app_locale', 'cs');
    const elf: Character = {
      ...hero,
      race: 'elf',
      race_features: {
        race: 'elf',
        darkvision_ft: 60,
        traits: [
          { id: 'darkvision', name: 'Darkvision', summary_en: 'Ambient light data.', modeled: true, deferred: false },
          {
            id: 'trance',
            name: 'Trance',
            summary_en: 'Four-hour meditation replaces sleep.',
            modeled: true,
            deferred: false,
          },
        ],
      },
    };
    render(
      <LocaleProvider>
        <CharacterScreen character={elf} characters={[elf]} spells={spells} onSelect={() => {}} onCreate={() => {}} />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('char-darkvision-lead')).toHaveTextContent(
      'Vidění ve tmě: 18 m. Zatím jen v příběhu — pravidla vidění se neuplatňují.',
    );
    expect(screen.getByText('Trans')).toBeInTheDocument();
    expect(screen.getByText('Čtyřhodinová meditace nahrazuje spánek.')).toBeInTheDocument();
  });
});
