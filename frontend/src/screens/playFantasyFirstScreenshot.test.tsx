import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { LocaleProvider } from '../i18n';
import { characterStub } from '../test/characterStub';
import type { ScenePackage } from '../types';
import { AdventureScreen } from './AdventureScreen';
import type { PlayScreenProps } from './sharedPlayUI';

function renderCs(ui: ReactElement) {
  localStorage.setItem('app_locale', 'cs');
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

afterEach(() => cleanup());

function freshCellarPkg(): ScenePackage {
  return {
    schema_version: 1,
    content_version: 'chapter_one_v1',
    scene_id: 'the_whispering_cellar.default',
    location_id: 'The Whispering Cellar',
    description_facts: ['Cold air slips from behind the sealed stone panel.'],
    npcs_present: [],
    objects: [
      {
        object_id: 'cellar_stone_panel',
        label: 'Stone panel',
        inspectable: true,
        state: 'sealed',
      },
    ],
    interactions: [],
    clues: [],
    quest_context: {},
    risks: [{ risk_id: 'cellar_panel_force_noise', summary: 'Noise may draw nearby threats.' }],
    ui_suggestions: [],
  };
}

describe('Fantasy first screenshot hierarchy (fresh CS cellar)', () => {
  it('orders hero HUD → location → plate → situation before composer coaching', () => {
    const character = characterStub({
      id: 'grath-fresh',
      name: 'Grath',
      character_class: 'fighter',
      level: 1,
      hp: 12,
      max_hp: 12,
      armor_class: 16,
      location: 'The Whispering Cellar',
      quest_flags: {},
      scene_package: freshCellarPkg(),
    });
    const props: PlayScreenProps = {
      character,
      events: [],
      spells: [],
      locations: [],
      busy: false,
      error: null,
      narrationStatus: null,
      onAction: vi.fn(),
      onOpenSheet: vi.fn(),
      onOpenQuests: vi.fn(),
      onOpenMap: vi.fn(),
    };

    renderCs(<AdventureScreen {...props} />);

    expect(screen.getByTestId('play-hero-monogram')).toHaveTextContent('G');
    expect(screen.getByTestId('play-hero-meta')).toHaveTextContent(/Bojovník|Fighter/i);
    expect(screen.getByTestId('play-hero-meta')).toHaveTextContent(/Úroveň 1|Level 1/i);
    expect(screen.getByTestId('play-hero-ac')).toHaveTextContent('16');

    const chain = [
      'play-hero-hud',
      'play-world-location',
      'play-scene-illustration',
      'adventure-scene-context',
    ].map(id => screen.getByTestId(id));

    for (let i = 0; i < chain.length - 1; i += 1) {
      expect(
        chain[i].compareDocumentPosition(chain[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }

    const composer = screen.getByPlaceholderText(/Co uděláš\?/i);
    const coaching = screen.getByTestId('play-foot-coaching');
    expect(
      chain[3].compareDocumentPosition(composer) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      composer.compareDocumentPosition(coaching) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.getByTestId('play-situation-objective-hint')).toHaveTextContent(
      /Prozkoumej Šeptající sklep|Explore the Whispering Cellar|kamennou desku|stone panel/i,
    );
    expect(screen.getByTestId('play-situation-risk')).toBeInTheDocument();
  });
});