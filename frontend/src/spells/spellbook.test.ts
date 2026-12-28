import { describe, expect, it } from 'vitest';
import type { Character, Spell } from '../types';
import {
  buildCastAction,
  castBlockReasonKey,
  callLightningStormActive,
  castSpellAction,
  detectMagicSceneModeled,
  heroModeledSpellRows,
  heroSpellRows,
  heroStoryOnlySpellRows,
  isCasterClass,
  modeledCombatSpells,
  slotAvailableForSpell,
  spellEffectModeledForPlay,
  spellCreationSupport,
  heroSceneUtilitySpellRows,
  spellEngineKind,
  spellPickerBlockReasonKey,
  spellPickerDamageBadge,
  spellSlotsRemainingAtOrAbove,
  spellsForPlayPicker,
} from './spellbook';

const spells: Spell[] = [
  { name: 'Fire Bolt', level: 0, school: 'evocation', range: '120 feet', text: '', effect_modeled: true },
  { name: 'Shield', level: 1, school: 'abjuration', range: 'Self', text: '', effect_modeled: false },
  { name: 'Magic Missile', level: 1, school: 'evocation', range: '120 feet', text: '', effect_modeled: true },
  { name: 'Detect Magic', level: 1, school: 'divination', range: 'Self', text: '', effect_modeled: false },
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
  known_spells: ['Fire Bolt', 'Shield', 'Magic Missile'],
  // SRD wizard: prepared subset of the spellbook (cantrips + leveled).
  prepared_spells: ['Fire Bolt', 'Shield', 'Magic Missile'],
  spellcasting_ability: 'int',
  difficulty: 'normal',
  tone: 'balanced',
  humor: 'rare',
  verbose: false,
};

const fighter: Character = { ...wizard, character_class: 'fighter', known_spells: [], prepared_spells: [], spell_slots: {}, max_spell_slots: {} };

describe('spellbook', () => {
  it('distinguishes scene utility from catalogue-only spells at creation', () => {
    expect(spellCreationSupport(spells[0])).toBe('modeled');
    expect(spellCreationSupport(spells[3])).toBe('scene_utility');
    expect(spellCreationSupport(spells[1])).toBe('reference_only');
  });

  it('keeps Detect Magic visible as a scene utility outside its active scene', () => {
    const cleric = { ...wizard, character_class: 'cleric', known_spells: ['Detect Magic'], prepared_spells: ['Detect Magic'] };
    expect(heroSceneUtilitySpellRows(cleric, [spells[3]])).toHaveLength(1);
    expect(heroStoryOnlySpellRows(cleric, [spells[3]])).toHaveLength(0);
  });

  it('detects caster vs martial', () => {
    expect(isCasterClass('wizard')).toBe(true);
    expect(isCasterClass('fighter')).toBe(false);
  });

  it('splits known modeled combat spells', () => {
    expect(modeledCombatSpells(wizard, spells).map(s => s.name)).toEqual(['Fire Bolt', 'Magic Missile']);
  });

  it('blocks non-modeled cast', () => {
    expect(castBlockReasonKey(wizard, spells[1], false)).toBe('not_modeled');
  });

  it('allows Detect Magic in Forgotten Crypt Echo Ward study scene', () => {
    const detect = spells[3];
    expect(castBlockReasonKey(wizard, detect, false)).toBe('not_learned');
    const cryptWizard: Character = {
      ...wizard,
      location: 'The Forgotten Crypt',
      prepared_spells: ['Detect Magic', 'Fire Bolt'],
      known_spells: ['Detect Magic', 'Fire Bolt', 'Shield', 'Magic Missile'],
      quest_flags: { echo_ward_quest_accepted: true },
    };
    expect(detectMagicSceneModeled(cryptWizard)).toBe(true);
    expect(spellEffectModeledForPlay(cryptWizard, detect)).toBe(true);
    expect(spellEngineKind(detect, cryptWizard)).toBe('utility');
    expect(castBlockReasonKey(cryptWizard, detect, false)).toBeNull();
    expect(heroModeledSpellRows(cryptWizard, spells).map(row => row.spell.name)).toContain('Detect Magic');
    expect(heroStoryOnlySpellRows(cryptWizard, spells).map(row => row.spell.name)).not.toContain('Detect Magic');
  });

  it('respects the engine reaction-only Shield contract', () => {
    const shield = { ...spells[1], effect_modeled: true };
    expect(castBlockReasonKey(wizard, shield, false)).toBe('reaction_only');
    const player: Character = { ...wizard, in_combat: true, combat_turn: 'player' };
    expect(castBlockReasonKey(player, shield, false)).toBe('reaction_only');
    const reaction: Character = { ...player, combat_turn: 'reaction' };
    expect(castBlockReasonKey(reaction, shield, false)).toBeNull();
    expect(castBlockReasonKey(reaction, spells[0], false)).toBe('reaction_window');
    expect(castBlockReasonKey({ ...reaction, spell_slots: {} }, shield, false)).toBe('no_slots');
  });

  it('builds targeted combat cast', () => {
    const inCombat = { ...wizard, in_combat: true, combat_turn: 'player', combatant: { name: 'Goblin', hp: 5, max_hp: 7, armor_class: 13 } };
    expect(buildCastAction(inCombat, 'Fire Bolt')).toBe('cast Fire Bolt at Goblin');
    expect(buildCastAction(inCombat, 'True Strike')).toBe('cast True Strike at Goblin');
    expect(castSpellAction('Magic Missile', 'Goblin')).toBe('cast Magic Missile at Goblin');
  });

  it('keeps new targeted and social spell contracts aligned with the engine', () => {
    const faerieFire: Spell = {
      name: 'Faerie Fire', level: 1, school: 'evocation', range: '60 feet', text: '', effect_modeled: true,
    };
    const charmPerson: Spell = {
      name: 'Charm Person', level: 1, school: 'enchantment', range: '30 feet', text: '', effect_modeled: true,
    };
    const inCombat = {
      ...wizard,
      in_combat: true,
      combat_turn: 'player',
      combatant: { name: 'Goblin scout', hp: 7, max_hp: 7, armor_class: 13 },
    } as Character;
    expect(spellEngineKind(faerieFire)).toBe('save');
    expect(buildCastAction(inCombat, 'Faerie Fire')).toBe('cast Faerie Fire at Goblin scout');
    expect(castBlockReasonKey(inCombat, faerieFire, false)).toBe('not_learned');

    const marketWizard = {
      ...wizard,
      location: 'The Goblin Market',
      known_spells: ['Charm Person'],
      prepared_spells: ['Charm Person'],
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_v1',
        scene_id: 'market.default',
        location_id: 'The Goblin Market',
        ui_suggestions: [],
        npcs_present: [{
          npc_id: 'nib',
          display_name: 'Nib',
          role: 'trader',
          talk_available: true,
        }],
      },
    } as Character;
    expect(buildCastAction(marketWizard, 'Charm Person')).toBe('cast Charm Person at Nib');
    expect(castBlockReasonKey(marketWizard, charmPerson, false)).toBeNull();
    expect(modeledCombatSpells({ ...marketWizard, in_combat: true }, [charmPerson])).toEqual([]);
  });

  it('does not offer Charm Person without a present NPC target', () => {
    const charmPerson: Spell = {
      name: 'Charm Person', level: 1, school: 'enchantment', range: '30 feet', text: '', effect_modeled: true,
    };
    const caster = {
      ...wizard,
      known_spells: ['Charm Person'],
      prepared_spells: ['Charm Person'],
    } as Character;
    expect(castBlockReasonKey(caster, charmPerson, false)).toBe('needs_npc_target');
  });

  it('keeps level-three modeled spells targetable and correctly typed in Play', () => {
    const combatCaster = {
      ...wizard,
      in_combat: true,
      combat_turn: 'player',
      combatant: { name: 'Bell Warden', hp: 40, max_hp: 40, armor_class: 14 },
      known_spells: ['Fireball', 'Lightning Bolt', 'Call Lightning', 'Hunger of Hadar'],
      prepared_spells: ['Fireball', 'Lightning Bolt', 'Call Lightning', 'Hunger of Hadar'],
      spell_slots: { 3: 1 },
      max_spell_slots: { 3: 1 },
    } as Character;
    const offensive: Spell[] = [
      { name: 'Fireball', level: 3, school: 'evocation', range: '150 feet', text: '', effect_modeled: true },
      { name: 'Lightning Bolt', level: 3, school: 'evocation', range: '100 feet', text: '', effect_modeled: true },
      { name: 'Call Lightning', level: 3, school: 'conjuration', range: '120 feet', text: '', effect_modeled: true },
      { name: 'Hunger of Hadar', level: 3, school: 'conjuration', range: '150 feet', text: '', effect_modeled: true },
    ];
    expect(offensive.map(spell => spellEngineKind(spell))).toEqual(['save', 'save', 'save', 'save']);
    expect(offensive.map(spell => buildCastAction(combatCaster, spell.name))).toEqual([
      'cast Fireball at Bell Warden',
      'cast Lightning Bolt at Bell Warden',
      'cast Call Lightning at Bell Warden',
      'cast Hunger of Hadar at Bell Warden',
    ]);
    expect(modeledCombatSpells(combatCaster, offensive).map(spell => spell.name)).toEqual(
      offensive.map(spell => spell.name).sort(),
    );

    const healing: Spell[] = [
      { name: 'Mass Healing Word', level: 3, school: 'evocation', range: '60 feet', text: '', effect_modeled: true },
      { name: 'Prayer of Healing', level: 2, school: 'evocation', range: '30 feet', text: '', effect_modeled: true },
      { name: 'Aid', level: 2, school: 'abjuration', range: '30 feet', text: '', effect_modeled: true },
    ];
    expect(healing.map(spell => spellEngineKind(spell))).toEqual(['healing', 'healing', 'utility']);
  });

  it('keeps native 4th- and 5th-level modeled spells targetable in Play', () => {
    const combatCaster = {
      ...wizard,
      in_combat: true,
      combat_turn: 'player',
      combatant: { name: 'Bell Warden', hp: 40, max_hp: 40, armor_class: 14 },
      known_spells: ['Blight', 'Cone of Cold', 'Mass Cure Wounds'],
      prepared_spells: ['Blight', 'Cone of Cold', 'Mass Cure Wounds'],
      spell_slots: { 4: 1, 5: 1 },
      max_spell_slots: { 4: 1, 5: 1 },
    } as Character;
    const offensive: Spell[] = [
      { name: 'Blight', level: 4, school: 'necromancy', range: '30 feet', text: '', effect_modeled: true },
      { name: 'Cone of Cold', level: 5, school: 'evocation', range: 'Self (60-foot cone)', text: '', effect_modeled: true },
    ];
    expect(offensive.map(spell => spellEngineKind(spell))).toEqual(['save', 'save']);
    expect(offensive.map(spell => buildCastAction(combatCaster, spell.name))).toEqual([
      'cast Blight at Bell Warden',
      'cast Cone of Cold at Bell Warden',
    ]);
    expect(modeledCombatSpells(combatCaster, offensive).map(spell => spell.name)).toEqual(
      offensive.map(spell => spell.name).sort(),
    );
    expect(spellEngineKind({ name: 'Mass Cure Wounds', level: 5, school: 'evocation', range: '60 feet', text: '', effect_modeled: true })).toBe('healing');
    expect(spellEngineKind({ name: 'Death Ward', level: 4, school: 'abjuration', range: 'Touch', text: '', effect_modeled: true })).toBe('utility');
    expect(spellEngineKind({ name: 'Greater Invisibility', level: 4, school: 'illusion', range: 'Touch', text: '', effect_modeled: true })).toBe('utility');
    expect(buildCastAction(combatCaster, 'Death Ward')).toBe('cast Death Ward');
    expect(buildCastAction(combatCaster, 'Greater Invisibility')).toBe('cast Greater Invisibility');
  });

  it('blocks composer spell pick when main action is spent', () => {
    const inCombat: Character = {
      ...wizard,
      in_combat: true,
      combat_turn: 'player',
      combat_flags: { action_used: true },
      combatant: { name: 'Goblin', hp: 5, max_hp: 7, armor_class: 13 },
    };
    expect(spellPickerBlockReasonKey(inCombat, spells[0], false)).toBe('action_spent');
  });

  it('reports slot availability', () => {
    expect(slotAvailableForSpell({ ...wizard, spell_slots: { 1: 0 } }, 1)).toBe(false);
    expect(slotAvailableForSpell(wizard, 0)).toBe(true);
  });

  it('sums spell slots at or above the spell level', () => {
    expect(spellSlotsRemainingAtOrAbove(wizard, 1)).toBe(2);
    expect(spellSlotsRemainingAtOrAbove({ ...wizard, spell_slots: { 1: 1, 2: 1 } }, 1)).toBe(2);
    expect(spellSlotsRemainingAtOrAbove(wizard, 0)).toBe(0);
  });

  it('keeps an active Call Lightning storm castable after its slot is spent', () => {
    const storm: Spell = {
      name: 'Call Lightning', level: 3, school: 'conjuration', range: '120 feet', text: '', effect_modeled: true,
    };
    const caster = {
      ...wizard,
      in_combat: true,
      combat_turn: 'player',
      concentration_spell: 'Call Lightning',
      concentration_effect: 'call_lightning',
      known_spells: ['Call Lightning'],
      prepared_spells: ['Call Lightning'],
      spell_slots: {},
      combatant: { name: 'Bell Warden', hp: 40, max_hp: 40, armor_class: 14 },
    } as Character;
    expect(callLightningStormActive(caster)).toBe(true);
    expect(castBlockReasonKey(caster, storm, false)).toBeNull();
    expect(callLightningStormActive({ ...caster, concentration_effect: 'bless' })).toBe(false);
    expect(castBlockReasonKey({ ...caster, concentration_effect: 'bless' }, storm, false)).toBe('no_slots');
  });

  it('lists hero spell rows', () => {
    expect(heroSpellRows(wizard, spells).map(r => r.spell.name)).toEqual(['Fire Bolt', 'Magic Missile', 'Shield']);
    expect(heroSpellRows(fighter, spells)).toHaveLength(0);
  });

  it('orders play picker spells with leveled spells before cantrips', () => {
    const names = spellsForPlayPicker(wizard, spells, false).map(spell => spell.name);
    expect(names).toEqual(['Magic Missile', 'Fire Bolt']);
  });

  it('splits modeled vs story-only spell rows', () => {
    expect(heroModeledSpellRows(wizard, spells).map(r => r.spell.name)).toEqual(['Fire Bolt', 'Magic Missile']);
    expect(heroStoryOnlySpellRows(wizard, spells).map(r => r.spell.name)).toEqual(['Shield']);
  });

  it('returns combat dice badges for modeled attack and save spells', () => {
    expect(spellPickerDamageBadge(spells[0])).toBe('1d10');
    expect(spellPickerDamageBadge(spells[0], wizard)).toBe('1d10');
    expect(spellPickerDamageBadge(spells[0], { ...wizard, level: 5 })).toBe('2d10');
    expect(spellPickerDamageBadge(
      { name: 'Sacred Flame', level: 0, school: 'evocation', range: '60 feet', text: '', effect_modeled: true },
      { ...wizard, character_class: 'cleric', level: 5 },
    )).toBe('2d8');
    expect(spellPickerDamageBadge(spells[2])).toBe('3d4+3');
    expect(spellPickerDamageBadge(spells[1])).toBeNull();
  });
});
