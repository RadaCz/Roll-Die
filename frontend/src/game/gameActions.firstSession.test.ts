import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { firstSessionPlayHint } from './gameActions';
import type { Character } from '../types';
import { LocaleProvider, useI18n } from '../i18n';

const cellarHero: Character = {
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

describe('firstSessionPlayHint', () => {
  const t = (value: string) => value;

  it('guides new cellar heroes toward travel and the shrine', () => {
    const hint = firstSessionPlayHint(cellarHero, t);
    expect(hint).toMatch(/survey|cellar/i);
    expect(hint).toMatch(/shrine|Caldus/i);
    expect(hint).toMatch(/Travel/i);
  });

  it('orients corridor heroes toward the shrine on the first glance', () => {
    const hint = firstSessionPlayHint(
      { ...cellarHero, location: 'The Sunken Corridor' },
      t,
    );
    expect(hint).toMatch(/Shrine of the Forgotten/i);
    expect(hint).toMatch(/Travel/i);
  });

  it('names Fighter tools on the first cellar glance', () => {
    const hint = firstSessionPlayHint(cellarHero, t);
    expect(hint).toMatch(/Fighter/i);
    expect(hint).toMatch(/steel|Strength|force/i);
  });

  it('names Rogue tools on the first cellar glance', () => {
    const hint = firstSessionPlayHint({ ...cellarHero, character_class: 'rogue' }, t);
    expect(hint).toMatch(/Rogue/i);
    expect(hint).toMatch(/stealth|tools|Dexterity/i);
  });

  it('returns null in combat', () => {
    expect(firstSessionPlayHint({ ...cellarHero, in_combat: true }, t)).toBeNull();
  });

  it('orients after Green Hand coda toward Echo Ward offer at the shrine', () => {
    const hint = firstSessionPlayHint(
      {
        ...cellarHero,
        location: 'The Shrine of the Forgotten',
        quest_flags: {
          chapter_one_complete: true,
          green_hand_campaign_complete: true,
          echo_ward_quest_offered: true,
        },
      },
      t,
    );
    expect(hint).toMatch(/Ask Caldus about the Echo Ward/i);
    expect(hint).toMatch(/Green Hand coin/i);
  });

  function csTWrapper() {
    localStorage.setItem('app_locale', 'cs');
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(LocaleProvider, null, children);
    const { result } = renderHook(() => useI18n(), { wrapper });
    return result.current.t;
  }

  it('localizes the live first-session Whispering Cellar hint for CS', () => {
    const t = csTWrapper();
    const scene = {
      schema_version: 1,
      content_version: 'chapter_one_slice_v1',
      scene_id: 'cellar',
      location_id: cellarHero.location,
      ui_suggestions: [],
      interactions: [
        { interaction_id: 'cellar.panel_force', label: 'Force', category: 'manipulate' },
      ],
    };
    const hint = firstSessionPlayHint(
      { ...cellarHero, scene_package: scene },
      t,
    );
    expect(hint).toMatch(/Bojovník může desku vypáčit silou/i);
    expect(hint).toMatch(/prozkoumej sklep/i);
    expect(hint).toMatch(/cestovní čipy|svatyni/i);
    expect(hint).not.toMatch(/follow Travel toward the shrine/i);
    expect(hint).not.toMatch(/coins or danger —/i);
  });

  it('prefers the authored panel choice over generic survey when the scene offers it', () => {
    const hint = firstSessionPlayHint(
      {
        ...cellarHero,
        scene_package: {
          schema_version: 1,
          content_version: 'chapter_one_slice_v1',
          scene_id: 'cellar',
          location_id: cellarHero.location,
          ui_suggestions: [],
          interactions: [{ interaction_id: 'cellar.inspect_panel', label: 'Inspect the stone panel', category: 'inspect' }],
        },
      },
      t,
    );
    expect(hint).toMatch(/sealed stone panel/i);
    expect(hint).toMatch(/class approach|inspect it/i);
    expect(hint).not.toMatch(/tracks, coin, or danger/i);
  });

  it('localizes the first-session Sunken Corridor hint for CS', () => {
    const t = csTWrapper();
    const hint = firstSessionPlayHint(
      { ...cellarHero, location: 'The Sunken Corridor' },
      t,
    );
    expect(hint).toMatch(/Chodba svažuje ke Caldusovi/i);
    expect(hint).not.toMatch(/use Travel or a scene chip when you are ready/i);
  });

  it.each([
    ['fighter', 'cellar.panel_force', 'Strength'],
    ['rogue', 'cellar.panel_thieves_tools', "thieves' tools"],
    ['cleric', 'cellar.panel_guidance', 'Guidance'],
    ['wizard', 'cellar.panel_mage_hand', 'Mage Hand'],
  ])('only recommends the %s approach while the scene offers it', (klass, interaction, ability) => {
    const hero = { ...cellarHero, character_class: klass };
    const scene = {
      schema_version: 1, content_version: 'chapter_one_slice_v1',
      scene_id: 'cellar', location_id: hero.location, ui_suggestions: [],
    };
    const offered = [{ interaction_id: interaction, label: ability, category: 'manipulate' }];
    expect(firstSessionPlayHint({ ...hero, scene_package: { ...scene, interactions: offered } }, t))
      .toContain(ability);
    const spent = firstSessionPlayHint({ ...hero, scene_package: { ...scene, interactions: [] } }, t);
    expect(spent).not.toContain(ability);
    expect(spent).toContain('shrine');
  });
});
