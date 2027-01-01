import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleProvider } from '../i18n';
import type { Character, JournalEvent } from '../types';
import { JournalChronicle } from './JournalChronicle';

const shareHero: Character = {
  id: '1',
  name: 'Test',
  race: 'human',
  character_class: 'fighter',
  level: 1,
  abilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 },
  hp: 10,
  max_hp: 10,
  armor_class: 10,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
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
};

const events: JournalEvent[] = [
  {
    id: 1,
    action: 'search cellar',
    result: 'You find chalk marks.',
    created_at: '2025-01-01T10:00:00Z',
  },
  {
    id: 2,
    action: 'inspect panel',
    result: 'The stone panel hums softly.',
    created_at: '2025-01-01T10:01:00Z',
  },
];

describe('JournalChronicle play feed', () => {
  it('folds prior beats when latestPrimary is set', () => {
    render(
      <LocaleProvider>
        <JournalChronicle events={events} mode="play" latestPrimary />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('play-earlier-beats-fold')).toBeInTheDocument();
    expect(screen.getByText(/The stone panel hums softly/)).toBeInTheDocument();
    expect(screen.queryByText(/You find chalk marks/)).not.toBeVisible();
  });

  it('does not put share on the play peek (journal page keeps share in beat head)', () => {
    render(
      <LocaleProvider>
        <JournalChronicle events={events} mode="play" latestPrimary character={shareHero} />
      </LocaleProvider>,
    );
    expect(screen.queryByTestId('play-latest-beat-share')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
  });

  it('shows share on journal page beats', () => {
    render(
      <LocaleProvider>
        <JournalChronicle events={events} mode="page" character={shareHero} />
      </LocaleProvider>,
    );
    expect(screen.getAllByRole('button', { name: 'Share' }).length).toBeGreaterThan(0);
  });

  it('labels narrative-only free text without presenting it as a resolved action', () => {
    render(
      <LocaleProvider>
        <JournalChronicle
          events={[{
            id: 3,
            action: 'I trace the old chalk line with my finger',
            result: 'The chalk flakes beneath your glove. Nothing in the rules changes yet.',
            created_at: '2025-01-01T10:02:00Z',
            resolution: { status: 'narrative_only', state_changed: false },
          }]}
          mode="play"
        />
      </LocaleProvider>,
    );

    expect(screen.getByTestId('journal-story-moment')).toHaveTextContent(/Story moment|Příběhový okamžik/);
    expect(screen.getByTestId('journal-story-moment')).toHaveTextContent(/No rules changed|Pravidla se zatím nezměnila/);
  });

  it('hides latest arrival prose already painted as scene atmosphere', () => {
    const atmosphere = 'Mara s lucernou varuje, že po kanálu něco kráčí.';
    render(
      <LocaleProvider>
        <JournalChronicle
          events={[{
            id: 4,
            action: 'travel to corridor',
            result: `${atmosphere}\n\nYou travel to The Sunken Corridor.\n${atmosphere}`,
            created_at: '2025-01-01T10:03:00Z',
          }]}
          mode="play"
          latestPrimary
          suppressLatestNarration={atmosphere}
        />
      </LocaleProvider>,
    );

    expect(screen.queryByText(atmosphere)).not.toBeInTheDocument();
    expect(screen.getByText(/You travel to The Sunken Corridor/)).toBeInTheDocument();
  });
});
