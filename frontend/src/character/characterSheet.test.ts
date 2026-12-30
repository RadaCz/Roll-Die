import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import * as characterSheet from './characterSheet';
import {
  abilityModifier,
  canWieldInventoryItem,
  equippedWeaponInstance,
  formatModifier,
  formatSavingThrowProficiencies,
  inventoryCounts,
  inventoryPackItemNote,
  mutedBrassDustUseBlocked,
  potionUseBlocked,
  proficiencyBonus,
  formatExperienceDisplay,
  formatExperienceVitalsValue,
  xpProgress,
} from './characterSheet';

const hero: Character = {
  id: '1',
  name: 'A',
  race: 'human',
  character_class: 'fighter',
  level: 1,
  abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 8 },
  hp: 8,
  max_hp: 12,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 35,
  gold: 5,
  inventory: ['Longsword', 'Healing potion', 'Healing potion'],
  item_instances: [
    { instance_id: 'a', definition_id: 'longsword', name: 'Longsword', equipped: true, attack_bonus: 0 },
    { instance_id: 'b', definition_id: 'healing_potion', name: 'Healing potion', equipped: false, attack_bonus: 0 },
  ],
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

describe('characterSheet', () => {
  it('formats ability modifiers', () => {
    expect(abilityModifier(16)).toBe(3);
    expect(formatModifier(8)).toBe('-1');
  });

  it('mirrors engine proficiency bonus by level', () => {
    expect(proficiencyBonus(1)).toBe(2);
    expect(proficiencyBonus(5)).toBe(3);
  });

  it('formats saving throw proficiencies for display', () => {
    const line = formatSavingThrowProficiencies(['strength', 'constitution'], key => key);
    expect(line).toContain('Strength');
    expect(line).toContain('Constitution');
  });

  it('tracks XP progress when ruleset exposes xp_per_level', () => {
    expect(xpProgress(35, 100)).toEqual({ xp: 35, current: 35, threshold: 100, showBar: true });
    expect(xpProgress(35, null).showBar).toBe(false);
    expect(xpProgress(99, 100, true).showBar).toBe(false);
  });

  it('formats vitals vs display lines for cap and sub-cap levels', () => {
    const t = (s: string) => (s === 'ZK' ? 'ZK' : s);
    expect(formatExperienceVitalsValue(40, 100, false)).toBe('40 / 100');
    expect(formatExperienceVitalsValue(99, 100, true)).toBe('99');
    expect(formatExperienceDisplay(40, 100, false, t)).toBe('40 / 100 ZK');
    expect(formatExperienceDisplay(99, 100, true, t)).toBe('99 ZK');
  });

  it('does not export XP_PER_LEVEL constant', () => {
    expect('XP_PER_LEVEL' in characterSheet).toBe(false);
  });

  it('knows wieldable vs decorative weapons', () => {
    expect(canWieldInventoryItem('Longsword')).toBe(true);
    expect(canWieldInventoryItem('Longbow')).toBe(true);
    expect(canWieldInventoryItem('light crossbow')).toBe(true);
  });

  it('groups duplicate inventory labels', () => {
    expect(inventoryCounts(hero.inventory)).toEqual([
      { label: 'Healing potion', count: 2 },
      { label: 'Longsword', count: 1 },
    ]);
  });

  it('reads equipped weapon instance', () => {
    expect(equippedWeaponInstance(hero.item_instances)?.name).toBe('Longsword');
  });

  it('explains where an Echo shard is used instead of showing generic gear copy', () => {
    expect(inventoryPackItemNote('Echo shard')).toMatch(/Vault bells|Underground River/);
    expect(inventoryPackItemNote('Echo shard')).not.toMatch(/generic|Adventure gear/);
  });

  it('explains the five-white-to-one-green crafting step in the pack', () => {
    expect(inventoryPackItemNote('White shard')).toMatch(/five White shards/i);
    expect(inventoryPackItemNote('White shard')).toMatch(/Fuse white shards/i);
  });

  it('explains the action path for every special non-consumable pack item', () => {
    expect(inventoryPackItemNote('Shrine bell')).toMatch(/Return it to Caldus.*Play tab/i);
    expect(inventoryPackItemNote('Shrine goods ledger')).toMatch(/Goblin Market.*Caldus/i);
    expect(inventoryPackItemNote('Green shard')).toMatch(/five Green shards.*Imbue magic weapon/i);
    expect(inventoryPackItemNote('spark residue')).toMatch(/Green shard.*Imbue magic weapon/i);
    expect(inventoryPackItemNote('Shrine bell')).not.toMatch(/no equip or use action/i);
    expect(inventoryPackItemNote('Shrine goods ledger')).not.toMatch(/no equip or use action/i);
    expect(inventoryPackItemNote('Green shard')).not.toMatch(/no equip or use action/i);
    expect(inventoryPackItemNote('spark residue')).not.toMatch(/no equip or use action/i);
  });

  it('blocks potion when at full health', () => {
    expect(potionUseBlocked({ ...hero, hp: 12 })).toBe('You are already at full health.');
  });

  it('blocks potion on enemy combat turn', () => {
    expect(potionUseBlocked({ ...hero, in_combat: true, combat_turn: 'enemy' })).toMatch(/Wait for your turn/);
  });

  it('blocks potion after the combat action is already spent', () => {
    expect(potionUseBlocked({
      ...hero,
      in_combat: true,
      combat_turn: 'player',
      combat_flags: { action_used: true },
    })).toBe('You already used your action this turn.');
  });

  it('allows muted brass dust on the player combat turn', () => {
    expect(mutedBrassDustUseBlocked({
      ...hero,
      inventory: ['Muted brass dust'],
      in_combat: true,
      combat_turn: 'player',
    })).toBeNull();
  });

  it('blocks muted brass dust during the enemy turn or reaction window', () => {
    expect(mutedBrassDustUseBlocked({
      ...hero,
      inventory: ['Muted brass dust'],
      in_combat: true,
      combat_turn: 'enemy',
    })).toMatch(/Wait for your turn/);
    expect(mutedBrassDustUseBlocked({
      ...hero,
      inventory: ['Muted brass dust'],
      in_combat: true,
      combat_turn: 'reaction',
    })).toMatch(/Resolve the incoming attack/);
  });

  it('blocks muted brass dust after the combat action is already spent', () => {
    expect(mutedBrassDustUseBlocked({
      ...hero,
      inventory: ['Muted brass dust'],
      in_combat: true,
      combat_turn: 'player',
      combat_flags: { action_used: true },
    })).toBe('You already used your action this turn.');
  });
});
