import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleProvider } from '../i18n';
import type { Character, Spell } from '../types';
import { CharacterSpellChipGrid } from './CharacterSpellChipGrid';
import { heroModeledSpellRows } from '../spells/spellbook';

const spells: Spell[] = [
  { name: 'Fire Bolt', level: 0, school: 'evocation', range: '120 feet', text: 'Zap.', effect_modeled: true },
  { name: 'Magic Missile', level: 1, school: 'evocation', range: '120 feet', text: 'Darts.', effect_modeled: true },
];

const wizard: Character = {
  id: '1',
  name: 'M',
  race: 'human',
  character_class: 'wizard',
  level: 1,
  abilities: {},
  hp: 8,
  max_hp: 8,
  armor_class: 12,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 0,
  inventory: [],
  location: 'Cellar',
  in_combat: false,
  spell_slots: { 1: 2 },
  max_spell_slots: { 1: 2 },
  known_spells: ['Fire Bolt', 'Magic Missile'],
  prepared_spells: ['Fire Bolt', 'Magic Missile'],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
  saving_throw_proficiencies: ['intelligence', 'wisdom'],
  speed: 30,
};

describe('CharacterSpellChipGrid', () => {
  it('renders cantrip and leveled chips with cost meta', () => {
    const rows = heroModeledSpellRows(wizard, spells);
    const cantrips = rows.filter(r => r.spell.level === 0);
    render(
      <LocaleProvider>
        <CharacterSpellChipGrid
          title="Cantrips"
          rows={cantrips}
          character={wizard}
          locale="en"
          t={(k) => k}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('list', { name: 'Cantrips' })).toBeInTheDocument();
    expect(screen.getByText('Fire Bolt')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
    expect(screen.getByText('Cantrip · Evocation')).toBeInTheDocument();
    expect(screen.getByText('Ready now')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Fire Bolt.*Ready now.*Cantrip — no spell slot/i })).toBeInTheDocument();
  });

  it('states when a leveled spell is visible but not currently castable', () => {
    const blockedWizard: Character = {
      ...wizard,
      spell_slots: { 1: 0 },
      max_spell_slots: { 1: 2 },
    };
    const rows = heroModeledSpellRows(blockedWizard, spells).filter(row => row.spell.level > 0);

    render(
      <LocaleProvider>
        <CharacterSpellChipGrid
          title="Known spells"
          rows={rows}
          character={blockedWizard}
          locale="en"
          t={(k) => k}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText('Not ready')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Magic Missile.*Not ready.*level 1 spell slot/i })).toBeInTheDocument();
  });
});
