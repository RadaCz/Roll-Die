import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';
import { LocaleProvider } from '../i18n';
import { AdventureScreen } from './AdventureScreen';
import type { Character } from '../types';
import '../styles.css';

const cellarHero: Character = {
  id: 'coach-1',
  name: 'Novice',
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
  location: 'The Whispering Cellar',
  in_combat: false,
  combatant: null,
  spell_slots: {},
  max_spell_slots: {},
  known_spells: [],
  prepared_spells: [],
  spellcasting_ability: '',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: true,
};

describe('explore dice onboarding coach', () => {
  const defaultInnerHeight = window.innerHeight;

  beforeEach(() => {
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 720 });
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: defaultInnerHeight,
    });
  });

  it('surfaces explore coach copy before the first exploration roll', () => {
    render(
      <LocaleProvider>
        <AdventureScreen
          character={cellarHero}
          events={[]}
          spells={[]}
          locations={[]}
          busy={false}
          error={null}
          narrationStatus={null}
          onAction={vi.fn()}
          onOpenSheet={vi.fn()}
        />
      </LocaleProvider>,
    );
    const tip = screen.getByTestId('explore-dice-onboarding');
    expect(tip).toContainElement(screen.getByTestId('play-first-turn-hint'));
    expect(tip.textContent?.match(/explore|survey|prozkoumat|průzkum/i)).not.toBeNull();
    expect(tip.closest('.play-chapter-foot')).not.toBeNull();
    expect(screen.getByTestId('play-foot-coaching')).toContainElement(tip);
    expect(tip.closest('.play-chapter-main')).toBeNull();
    fireEvent.click(tip.querySelector('button')!);
    expect(screen.queryByTestId('explore-dice-onboarding')).not.toBeInTheDocument();
    expect(screen.queryByTestId('play-first-turn-hint')).not.toBeInTheDocument();
    expect(screen.getByTestId('explore-dice-chip')).toBeInTheDocument();
  });

  it('keeps the first-session explore coach when a live cellar ScenePackage names a class tool', () => {
    const liveCellar: Character = {
      ...cellarHero,
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'the_whispering_cellar.default',
        location_id: 'The Whispering Cellar',
        ui_suggestions: [
          { interaction_id: 'cellar.inspect_panel', label_key: 'Inspect the cellar panel', action: 'inspect the cellar panel', priority: 80 },
          { interaction_id: 'cellar.panel_force', label_key: 'Force the cellar panel', action: 'force the cellar panel', priority: 70 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Whispering Cellar', priority: 10 },
        ],
        interactions: [
          {
            interaction_id: 'cellar.panel_force',
            label: 'Force the cellar panel',
            category: 'class',
            suggested_action_text: 'force the cellar panel',
          },
        ],
      },
    };
    render(
      <LocaleProvider>
        <AdventureScreen
          character={liveCellar}
          events={[]}
          spells={[]}
          locations={[]}
          busy={false}
          error={null}
          narrationStatus={null}
          onAction={vi.fn()}
          onOpenSheet={vi.fn()}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('explore-dice-onboarding')).toBeInTheDocument();
    expect(screen.getByTestId('play-first-turn-hint')).toBeInTheDocument();
  });
});
