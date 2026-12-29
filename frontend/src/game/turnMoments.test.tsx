import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../i18n';
import { LevelUpModal } from '../components/TurnMoments';
import type { Character, Spell } from '../types';
import { noticeFromLevelUp } from './turnMoments';

const character = (overrides: Partial<Character> = {}): Character => ({
  id: 'hero-1',
  name: 'Rada',
  race: 'halfling',
  character_class: 'cleric',
  level: 4,
  abilities: {
    strength: 10,
    dexterity: 14,
    constitution: 14,
    intelligence: 10,
    wisdom: 16,
    charisma: 12,
  },
  pending_ability_score_improvement: true,
  ...overrides,
} as Character);

const wizardSpellCatalog: Spell[] = [
  { name: 'Magic Missile', level: 1, school: 'evocation', range: '120 feet', text: 'Three darts of magical force strike their targets.', effect_modeled: true },
  { name: 'Shield', level: 1, school: 'abjuration', range: 'Self', text: 'A shimmering barrier protects you.', effect_modeled: true },
  { name: 'Sleep', level: 1, school: 'enchantment', range: '90 feet', text: 'Creatures fall into a magical slumber.', effect_modeled: true },
  { name: 'Mage Armor', level: 1, school: 'abjuration', range: 'Touch', text: 'Protective magic hardens your defenses.', effect_modeled: true },
];

function renderChoice(hero = character(), locale: 'en' | 'cs' = 'en') {
  localStorage.setItem('app_locale', locale);
  const onChoose = vi.fn();
  const onDismiss = vi.fn();
  render(
    <LocaleProvider>
      <LevelUpModal
        notice={null}
        character={hero}
        busy={false}
        choiceSaving={false}
        spells={wizardSpellCatalog}
        onChoose={onChoose}
        onDismiss={onDismiss}
      />
    </LocaleProvider>,
  );
  return { onChoose, onDismiss };
}

describe('LevelUpModal ability improvement', () => {
  beforeEach(() => localStorage.clear());

  it('restores a pending choice and submits a focused +2 through the action pipeline', () => {
    const { onChoose, onDismiss } = renderChoice();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /You reached level 4/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply growth' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Strength, score 10/ })).toBeEnabled();
    const wisdom = screen.getByRole('button', { name: 'Wisdom, score 16, modifier +3' });
    fireEvent.click(wisdom);
    expect(wisdom).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Apply growth' }));

    expect(onChoose).toHaveBeenCalledWith('Improve Wisdom by 2');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('supports two distinct +1 choices in Czech and respects the score cap', () => {
    const { onChoose } = renderChoice(character({
      abilities: {
        strength: 20,
        dexterity: 14,
        constitution: 14,
        intelligence: 10,
        wisdom: 15,
        charisma: 12,
      },
    }), 'cs');

    fireEvent.click(screen.getByRole('button', { name: 'Rozvíjej dvě (+1 ke každé)' }));
    expect(screen.getByRole('button', { name: /Síla, hodnota 20/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Moudrost, hodnota 15, modifikátor +2' }));
    expect(screen.getByRole('button', { name: 'Potvrdit růst' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Obratnost, hodnota 14, modifikátor +2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Potvrdit růst' }));

    expect(onChoose).toHaveBeenCalledWith('Zvyš Moudrost a Obratnost o 1');
  });

  it('shows the engine-confirmed stat and derived-resource changes', () => {
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{
            level: 4,
            hpGained: 4,
            levelUpGained: false,
            abilityScoreImprovements: [{
              ability: 'wisdom',
              before_score: 16,
              after_score: 18,
              before_modifier: 3,
              after_modifier: 4,
            }],
            constitutionHpGain: 4,
            armorClassBefore: 16,
            armorClassAfter: 17,
          }}
          character={character({ pending_ability_score_improvement: false })}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Growth applied' })).toBeInTheDocument();
    expect(screen.getByText('Wisdom increased from 16 (+3) to 18 (+4).')).toBeInTheDocument();
    expect(screen.getByText('Constitution increased maximum and current HP by 4.')).toBeInTheDocument();
    expect(screen.getByText('Defense changed from 16 to 17.')).toBeInTheDocument();
  });

  it('shows newly learned spells in English and translates their names in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{
            level: 2,
            hpGained: 6,
            newSpells: ['Magic Missile', 'Shield'],
            spellAcquisitionMode: 'spellbook',
            spellSlotSummary: 'L1×3',
          }}
          character={character({ pending_ability_score_improvement: false })}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText('Nová kouzla přidaná do tvé knihy kouzel: Magická střela, Magický štít.')).toBeInTheDocument();
  });

  it('lets a wizard choose the persisted spellbook offer in Czech', () => {
    const { onChoose } = renderChoice(character({
      character_class: 'wizard',
      level: 2,
      pending_ability_score_improvement: false,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor'],
      pending_spell_choice_count: 2,
    }), 'cs');

    expect(screen.getByRole('heading', { name: 'Nová úroveň 2' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Magická střela' }));
    fireEvent.click(screen.getByRole('button', { name: 'Magický štít' }));
    fireEvent.click(screen.getByRole('button', { name: 'Potvrdit kouzla v grimoáru' }));

    expect(onChoose).toHaveBeenCalledWith('Nauč se kouzla: Magic Missile a Shield');
  });

  it('explains each offered wizard spell before the player commits', () => {
    renderChoice(character({
      character_class: 'wizard',
      level: 2,
      pending_ability_score_improvement: false,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor'],
      pending_spell_choice_count: 2,
    }));

    expect(screen.getByText('Three darts of magical force strike their targets.')).toBeInTheDocument();
    expect(screen.getByText('A shimmering barrier protects you.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Magic Missile' })).toHaveAttribute('data-spell', 'Magic Missile');
  });

  it('explains the persisted follow-up choice when spellbook and ASI are both pending', () => {
    localStorage.setItem('app_locale', 'en');
    renderChoice(character({
      character_class: 'wizard',
      level: 4,
      pending_ability_score_improvement: true,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor'],
      pending_spell_choice_count: 2,
    }));

    expect(screen.getByText('After this, choose how to use your two ability points.')).toBeInTheDocument();
  });

  it('keeps the follow-up choice understandable after a Czech reload', () => {
    localStorage.setItem('app_locale', 'cs');
    renderChoice(character({
      character_class: 'wizard',
      level: 4,
      pending_ability_score_improvement: false,
      pending_expertise_choice: true,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor'],
      pending_spell_choice_count: 2,
    }), 'cs');

    expect(screen.getByText('Potom vyber další dvě dovednosti pro Odbornost.')).toBeInTheDocument();
  });

  it('handles a final single-spell offer without asking for a second choice', () => {
    const { onChoose } = renderChoice(character({
      character_class: 'wizard',
      level: 10,
      pending_ability_score_improvement: false,
      pending_spell_choice: true,
      pending_spell_choice_options: ['Cone of Cold'],
      pending_spell_choice_count: 1,
    }));

    expect(screen.getByText('Choose one spell for your spellbook.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cone of Cold' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply spellbook choices' }));

    expect(onChoose).toHaveBeenCalledWith('Learn spells: Cone of Cold');
  });

  it('clears the previous selection when the next persisted offer arrives', () => {
    localStorage.setItem('app_locale', 'en');
    const onChoose = vi.fn();
    const view = render(
      <LocaleProvider>
        <LevelUpModal
          notice={null}
          character={character({
            character_class: 'wizard',
            level: 2,
            pending_ability_score_improvement: false,
            pending_spell_choice: true,
            pending_spell_choice_options: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor'],
            pending_spell_choice_count: 2,
          })}
          busy={false}
          choiceSaving={false}
          onChoose={onChoose}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Magic Missile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Shield' }));
    expect(screen.getByText('Choose two different spells. 2/2')).toBeInTheDocument();

    view.rerender(
      <LocaleProvider>
        <LevelUpModal
          notice={null}
          character={character({
            character_class: 'wizard',
            level: 3,
            pending_ability_score_improvement: false,
            pending_spell_choice: true,
            pending_spell_choice_options: ['Invisibility', 'Misty Step', 'Scorching Ray', 'Sleep'],
            pending_spell_choice_count: 2,
          })}
          busy={false}
          choiceSaving={false}
          onChoose={onChoose}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText('Choose two different spells. 0/2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Invisibility' }));
    fireEvent.click(screen.getByRole('button', { name: 'Misty Step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply spellbook choices' }));
    expect(onChoose).toHaveBeenCalledWith('Learn spells: Invisibility and Misty Step');
  });

  it('keeps new spells and slots visible while an ASI choice is still pending', () => {
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{
            level: 4,
            hpGained: 4,
            newSpells: ['Magic Missile', 'Shield'],
            spellAcquisitionMode: 'prepared',
            spellSlotSummary: 'L1×4, L2×2',
          }}
          character={character()}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText('New spells prepared: Magic Missile, Shield.')).toBeInTheDocument();
    expect(screen.getByText('Spell slots: L1×4, L2×2.')).toBeInTheDocument();
  });
});

describe('noticeFromLevelUp', () => {
  it('creates a confirmation notice for a persisted ability choice without another level', () => {
    const before = character({ pending_ability_score_improvement: true, max_hp: 24 });
    const after = character({
      pending_ability_score_improvement: false,
      max_hp: 28,
      max_spell_slots: { '1': 4 },
    });
    const notice = noticeFromLevelUp(before, after, {
      ability_score_improvements: [{
        ability: 'constitution',
        before_score: 14,
        after_score: 16,
        before_modifier: 2,
        after_modifier: 3,
      }],
      constitution_hp_gain: 4,
      armor_class_before: 16,
      armor_class_after: 16,
    });

    expect(notice).toMatchObject({
      level: 4,
      levelUpGained: false,
      hpGained: 4,
      constitutionHpGain: 4,
      abilityScoreImprovements: [{ ability: 'constitution', before_score: 14, after_score: 16 }],
    });
    expect(notice).not.toHaveProperty('spellSlotSummary');
  });

  it('does not make a turn-moment notice for a pending choice alone', () => {
    const hero = character();
    expect(noticeFromLevelUp(hero, hero)).toBeNull();
  });

  it('carries the wizard spell offer into the level-up notice', () => {
    const hero = character({ pending_ability_score_improvement: false });
    const notice = noticeFromLevelUp(hero, { ...hero, level: 2 }, {
      new_level: 2,
      hp_gained: 6,
      spell_acquisition_mode: 'spellbook',
      spell_choice_options: ['Magic Missile', 'Shield'],
      spell_choice_count: 2,
    });
    expect(notice).toMatchObject({
      spellChoiceOptions: ['Magic Missile', 'Shield'],
      spellChoiceCount: 2,
    });
  });
});

describe('LevelUpModal rogue expertise', () => {
  beforeEach(() => localStorage.clear());

  it('submits two remaining proficient skills through the action pipeline', () => {
    const { onChoose } = renderChoice(character({
      character_class: 'rogue',
      level: 6,
      pending_ability_score_improvement: false,
      pending_expertise_choice: true,
      skill_proficiencies: ['Stealth', 'Sleight of Hand', 'Perception', 'Investigation'],
      expertise_skills: ['Stealth', 'Sleight of Hand'],
    }));

    expect(screen.getByRole('button', { name: 'Apply expertise' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Perception' }));
    fireEvent.click(screen.getByRole('button', { name: 'Investigation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply expertise' }));
    expect(onChoose).toHaveBeenCalledWith('Gain expertise in Perception and Investigation');
  });

  it('keeps the level-up reward summary visible while expertise is still pending', () => {
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{
            level: 6,
            hpGained: 5,
            levelUpGained: true,
            classFeatures: ['Expertise (choose two more proficient skills)'],
          }}
          character={character({
            character_class: 'rogue',
            pending_ability_score_improvement: false,
            pending_expertise_choice: true,
            skill_proficiencies: ['Stealth', 'Perception', 'Investigation'],
            expertise_skills: ['Stealth', 'Perception'],
          })}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByText('Maximum HP increased by 5.')).toBeInTheDocument();
    expect(screen.getByText('New abilities: Expertise (choose two more proficient skills).')).toBeInTheDocument();
  });

  it('explains how a newly gained modeled class feature works', () => {
    localStorage.setItem('app_locale', 'en');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{ level: 2, hpGained: 6, classFeatures: ['Action Surge'] }}
          character={character({
            character_class: 'fighter',
            level: 2,
            fighting_style: 'defense',
            action_surge_available: true,
          })}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByRole('region', { name: 'How the new abilities work' })).toBeInTheDocument();
    expect(screen.getByText(/Take one additional action this turn \(once per short rest\)/)).toBeInTheDocument();
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('localizes the same modeled feature explanation in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    render(
      <LocaleProvider>
        <LevelUpModal
          notice={{ level: 2, hpGained: 6, classFeatures: ['Action Surge'] }}
          character={character({
            character_class: 'fighter',
            level: 2,
            pending_ability_score_improvement: false,
            fighting_style: 'defense',
            action_surge_available: true,
          })}
          busy={false}
          choiceSaving={false}
          onChoose={() => {}}
          onDismiss={() => {}}
        />
      </LocaleProvider>,
    );

    expect(screen.getByRole('region', { name: 'Jak nové schopnosti fungují' })).toBeInTheDocument();
    expect(screen.getByText(/Proveď jednu další akci v tomto tahu/)).toBeInTheDocument();
  });
});
