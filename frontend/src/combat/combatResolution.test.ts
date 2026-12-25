import { describe, expect, it } from 'vitest';
import { formatWizardSpeedFt } from '../character/wizardDisplay';
import {
  attackResolutionUsesSpellName,
  beatToChips,
  chipsFromResolution,
} from './combatResolution';
import type { TurnResolution, TurnResolutionBeat } from '../types';

describe('AC16-4 resolution chips', () => {
  it('builds attack chips from structured beats only', () => {
    const resolution: TurnResolution = {
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          attack_roll: { natural: 15, modifier: 5, total: 20 },
          target_ac: 13,
          outcome: 'hit',
          weapon: 'longsword',
          damage: { total: 8 },
        },
      ],
    };
    const chips = chipsFromResolution(resolution, 'cs');
    expect(chips.some(c => c.label.includes('dlouhý meč'))).toBe(true);
    expect(chips.some(c => c.label.includes('zásah'))).toBe(true);
    expect(chips.some(c => c.label.includes('poškození 8'))).toBe(true);
  });

  it('names the Magic Weapon bonus on the fight chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      weapon: 'shortsword',
      attack_roll: { natural: 14, modifier: 6, total: 20 },
      target_ac: 13,
      outcome: 'hit',
      item_attack_bonus: 1,
      item_damage_bonus: 1,
      item_damage_name: 'magic weapon',
      damage: { total: 7 },
    };
    expect(beatToChips(beat, 'en')[0]?.label).toContain('(d20 +6, weapon +1)');
    expect(beatToChips(beat, 'cs')[0]?.label).toContain('(k20 +6, zbraň +1)');
    expect(beatToChips(beat, 'en').some(c => c.label === 'Magic Weapon (+1 damage)')).toBe(true);
    expect(beatToChips(beat, 'cs').some(c => c.label === 'Magická zbraň (+1 poškození)')).toBe(true);
    const plain = beatToChips({ ...beat, item_attack_bonus: 0 }, 'en')[0]?.label ?? '';
    expect(plain).not.toContain('weapon +');
  });

  it('surfaces Acid Splash adjacent-target rider on the save chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Acid Splash',
      splash_secondary: true,
      success: false,
      damage: 6,
      dc: 15,
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'spell-acid-splash-secondary')).toBe(true);
    expect(en.some(c => c.label.includes('within 5 ft'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('5 stop'))).toBe(true);
  });

  it('surfaces True Strike utility and attack advantage chips', () => {
  const utility: TurnResolutionBeat = {
    kind: 'spell_utility',
    actor: 'hero',
    spell_name: 'True Strike',
    utility_effect: 'true_strike',
  };
  expect(beatToChips(utility, 'en').some(c => c.label.includes('next turn'))).toBe(true);
  const attack: TurnResolutionBeat = {
    kind: 'attack',
    actor: 'hero',
    attack_roll: { natural: 18, second_d20: 4, modifier: 5, total: 23, advantage: true },
    advantage_sources: ['true_strike'],
    target_ac: 18,
    outcome: 'hit',
    damage: { total: 6 },
  };
  expect(beatToChips(attack, 'en').some(c => c.id === 'attack-true-strike')).toBe(true);
  });

  it('surfaces Ray of Frost slow rider on the attack chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Ray of Frost',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 18,
      outcome: 'hit',
      ray_frost_slow: true,
      damage: { total: 6 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-ray-frost-slow')).toBe(true);
    expect(en.some(c => c.label.includes('−10 ft speed'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('10 stop'))).toBe(true);
  });

  it('surfaces Vicious Mockery disadvantage on a failed save chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Vicious Mockery',
      success: false,
      damage: 4,
      dc: 13,
      mockery_disadvantage: true,
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'spell-mockery-disadvantage')).toBe(true);
    expect(en.some(c => c.label.includes('disadvantage'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('nevýhoda'))).toBe(true);
  });

  it('surfaces Chill Touch healing block on a surviving hit', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Chill Touch',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 18,
      outcome: 'hit',
      chill_touch_healing_blocked: true,
      damage: { total: 6 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-chill-heal-block')).toBe(true);
    expect(en.some(c => c.label.includes('cannot regain HP'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('nezíská HP'))).toBe(true);
  });

  it('surfaces Shocking Grasp no-reactions rider on a surviving hit', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Shocking Grasp',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 18,
      outcome: 'hit',
      shocking_grasp_no_reactions: true,
      damage: { total: 6 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-shocking-no-reactions')).toBe(true);
    expect(en.some(c => c.label.includes('cannot take reactions'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('nemůže reagovat'))).toBe(true);
  });

  it('surfaces Eldritch Blast beam index on multi-beam attacks', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Eldritch Blast',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 18,
      outcome: 'hit',
      beam_index: 2,
      beam_total: 2,
      damage: { total: 5 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-eldritch-beam')).toBe(true);
    expect(en.some(c => c.label.includes('beam 2/2'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('paprsek 2/2'))).toBe(true);
  });

  it('surfaces Poison Spray constitution range rider on save damage', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Poison Spray',
      poison_spray: true,
      success: false,
      damage: 8,
      dc: 13,
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'spell-poison-spray')).toBe(true);
    expect(en.some(c => c.label.includes('Constitution save'))).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label.includes('Odolnost'))).toBe(true);
  });

  it('surfaces half damage roll on successful Dexterity save spells', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Burning Hands',
      success: true,
      damage: 7,
      damage_rolled: 14,
      half_damage_on_success: true,
      dc: 13,
      ability: 'dexterity',
    };
    const en = beatToChips(beat, 'en');
    const saveChip = en.find(c => c.id === 'spell-save');
    expect(saveChip?.label).toContain('half damage (14 → 7)');
    const cs = beatToChips(beat, 'cs');
    const csSave = cs.find(c => c.id === 'spell-save');
    expect(csSave?.label).toContain('polovina poškození (14 → 7)');
  });

  it('surfaces foe HP chip when lethal Inflict Wounds spell attack pins 0 HP on the beat', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Inflict Wounds',
      outcome: 'hit',
      damage: { total: 18 },
      enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'enemy-hp')).toBe(true);
    expect(en.some(c => c.label.includes('0/7'))).toBe(true);
  });

  it('surfaces foe HP chip when lethal Poison Spray pins 0 HP on the beat', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Poison Spray',
      poison_spray: true,
      success: false,
      damage: 12,
      enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'enemy-hp')).toBe(true);
    expect(en.some(c => c.label.includes('0/7'))).toBe(true);
  });

  it('surfaces foe HP chip when lethal Scorching Ray multi-attack pins 0 HP on the beat', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Scorching Ray',
      outcome: 'critical_hit',
      beam_index: 3,
      beam_total: 3,
      damage: { total: 12 },
      enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-eldritch-beam')).toBe(true);
    expect(en.some(c => c.id === 'enemy-hp')).toBe(true);
    expect(en.some(c => c.label.includes('0/7'))).toBe(true);
  });

  it('keeps earlier Scorching Ray beam chips when combat_beat_focus pins the last ray', () => {
    const resolution: TurnResolution = {
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          spell_name: 'Scorching Ray',
          outcome: 'hit',
          beam_index: 1,
          beam_total: 3,
          damage: { total: 6 },
          enemy: { name: 'Goblin scout', hp_current: 14, hp_max: 20 },
        },
        {
          kind: 'attack',
          actor: 'hero',
          spell_name: 'Scorching Ray',
          outcome: 'hit',
          beam_index: 2,
          beam_total: 3,
          damage: { total: 6 },
          enemy: { name: 'Goblin scout', hp_current: 8, hp_max: 20 },
        },
        {
          kind: 'attack',
          actor: 'hero',
          spell_name: 'Scorching Ray',
          outcome: 'hit',
          beam_index: 3,
          beam_total: 3,
          damage: { total: 6 },
          enemy: { name: 'Goblin scout', hp_current: 2, hp_max: 20 },
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 2 },
    };
    const heroChips = chipsFromResolution(resolution, 'en', { chipActor: 'hero' });
    expect(heroChips.some(c => c.label.includes('beam 1/3'))).toBe(true);
    expect(heroChips.some(c => c.label.includes('beam 2/3'))).toBe(true);
    expect(heroChips.some(c => c.label.includes('beam 3/3'))).toBe(true);
    expect(heroChips.some(c => c.label.includes('14/20'))).toBe(true);
    expect(heroChips.some(c => c.label.includes('2/20'))).toBe(true);
  });

  it('surfaces foe HP chip on lethal Eldritch Blast beam beats', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Eldritch Blast',
      outcome: 'hit',
      beam_index: 1,
      beam_total: 2,
      damage: { total: 7 },
      enemy: { name: 'Goblin scout', hp_current: 0, hp_max: 7 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-eldritch-beam')).toBe(true);
    expect(en.some(c => c.id === 'enemy-hp')).toBe(true);
    expect(en.some(c => c.label.includes('0/7'))).toBe(true);
  });

  it('surfaces Shocking Grasp metal-armor advantage on the attack chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      spell_name: 'Shocking Grasp',
      attack_roll: {
        natural: 18,
        second_d20: 4,
        modifier: 5,
        total: 23,
        advantage: true,
      },
      advantage_sources: ['shocking_grasp_metal'],
      target_ac: 18,
      outcome: 'hit',
      damage: { total: 6 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'attack-shocking-metal')).toBe(true);
    expect(en.some(c => c.label === 'Metal armor (advantage)')).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label === 'Kovová zbroj (výhoda)')).toBe(true);
  });

  it('surfaces Echo-shard Bell weakness advantage on the attack chip', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'hero',
      weapon: 'shortsword',
      attack_roll: {
        natural: 18,
        second_d20: 4,
        modifier: 5,
        total: 23,
        advantage: true,
      },
      advantage_sources: ['bell_weakness'],
      target_ac: 16,
      outcome: 'hit',
      damage: { total: 8 },
    };
    const en = beatToChips(beat, 'en');
    expect(en[0]?.label).toContain('(other 4; advantage)');
    expect(en.some(c => c.id === 'attack-bell-weakness')).toBe(true);
    expect(en.some(c => c.label === 'Bell weakness (advantage)')).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs[0]?.label).toContain('(druhý 4; výhoda)');
    expect(cs.some(c => c.label === 'Slabina zvonů (výhoda)')).toBe(true);
  });

  it('shows Fire Bolt as spell attack label, not a weapon', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      spell_name: 'Fire Bolt',
      attack_roll: { total: 14, modifier: 5, natural: 9 },
      target_ac: 13,
      outcome: 'hit',
      damage: { total: 6 },
    };
    expect(attackResolutionUsesSpellName(beat)).toBe(true);
    const chips = beatToChips(beat, 'cs');
    expect(chips[0]?.label.startsWith('Ohnivý paprsek:')).toBe(true);
    expect(chips[0]?.label).not.toMatch(/longsword|zbraň/i);
  });

  it('names Spare the Dying when it stabilizes and when it does nothing', () => {
    const stable = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Spare the Dying',
      utility_effect: 'stabilize',
    }, 'en');
    expect(stable[0]?.label).toBe('Spare the Dying: stable at 0 HP');
    const standing = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Spare the Dying',
      utility_effect: 'standing',
    }, 'en');
    expect(standing[0]?.label).toBe('Spare the Dying: no effect while you are standing');
  });

  it('names Light and Mage Hand on the turn outcome', () => {
    const light = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Light',
      utility_effect: 'perception',
    }, 'en');
    expect(light[0]?.label).toBe('Light: advantage on your next Perception check');
    const hand = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Mage Hand',
      utility_effect: 'dexterity',
    }, 'en');
    expect(hand[0]?.label).toBe('Mage Hand: advantage on your next Dexterity check');
  });

  it('names Aid max HP and a second cast that changes nothing', () => {
    const aid = beatToChips({
      kind: 'healing',
      spell_name: 'Aid',
      healing: 5,
      max_hp_bonus: 5,
    }, 'en');
    expect(aid[0]?.label).toBe('Aid: +5 max HP');
    const again = beatToChips({
      kind: 'healing',
      spell_name: 'Aid',
      healing: 0,
      already_active: true,
    }, 'en');
    expect(again[0]?.label).toBe('Aid: already bolstering you');
    const czech = beatToChips({
      kind: 'healing',
      spell_name: 'Aid',
      healing: 5,
      max_hp_bonus: 5,
    }, 'cs');
    expect(czech[0]?.label).toBe('Pomoc: +5 max. HP');
  });

  it('names Cure Wounds healing and leaves a potion line unnamed', () => {
    const cure = beatToChips({
      kind: 'healing',
      spell_name: 'Cure Wounds',
      healing: 7,
    }, 'en');
    expect(cure[0]?.label).toBe('Cure Wounds: +7 HP');
    const potion = beatToChips({
      kind: 'healing',
      healing: 4,
      hero: { hp_current: 9, hp_max: 12 },
    }, 'en');
    expect(potion[0]?.label).toBe('Healing +4');
    expect(potion.some(chip => chip.label === 'Hero: 9/12 HP')).toBe(true);
  });

  it('shows the source, rolled formula, and applied amount for shared bonus-damage beats', () => {
    const sneak = beatToChips({
      kind: 'damage',
      source: 'sneak_attack',
      damage: 4,
      damage_rolled: 4,
      roll: { dice: '1d6', rolls: [4], modifier: 0, total: 4 },
      enemy: { name: 'Bell Warden', hp_current: 23, hp_max: 40 },
    }, 'en');
    expect(sneak[0]?.label).toBe('Sneak Attack: +4 damage (1d6)');
    expect(sneak.some(chip => chip.label.includes('23/40 HP'))).toBe(true);

    const imbue = beatToChips({
      kind: 'damage',
      source: 'weapon_enchantment',
      spell_name: 'magic weapon',
      damage_type: 'force',
      damage: 3,
      damage_rolled: 4,
      roll: { dice: '1d4', rolls: [4], modifier: 0, total: 4 },
    }, 'cs');
    expect(imbue[0]?.label).toBe('Magická zbraň: +3 poškození (síla) (1d4) (hod 4 → 3)');
  });

  it('shows Second Wind healing, die formula, and the spent shared resource state', () => {
    const beat: TurnResolutionBeat = {
      kind: 'healing',
      source: 'second_wind',
      healing: 8,
      roll: { dice: '1d10', rolls: [5], modifier: 3, total: 8 },
      resource_id: 'second_wind',
      resource_available_after: false,
    };
    expect(beatToChips(beat, 'en')[0]?.label).toBe('Second Wind: +8 HP (1d10+3) · spent');
    expect(beatToChips(beat, 'cs')[0]?.label).toBe('Druhý dech: +8 ŽP (1d10+3) · vyčerpáno');
  });

  it('names Mage Armor AC on the turn outcome', () => {
    const on = beatToChips({
      kind: 'spell_mage_armor',
      spell_name: 'Mage Armor',
      applied: true,
      ac: 15,
    }, 'en');
    expect(on[0]?.label).toBe('Mage Armor: AC 15 (13 + DEX)');
    const blocked = beatToChips({
      kind: 'spell_mage_armor',
      spell_name: 'Mage Armor',
      applied: false,
      ac: 16,
    }, 'en');
    expect(blocked[0]?.label).toBe('Mage Armor: no effect while you wear armor');
  });

  it('names Bless and Shield of Faith on the turn outcome', () => {
    const bless = beatToChips({
      kind: 'spell_concentration',
      spell_name: 'Bless',
      concentration_effect: 'bless',
      bonus: 3,
    }, 'en');
    expect(bless[0]?.label).toBe('Bless: +3 to attacks and saving throws');
    const faith = beatToChips({
      kind: 'spell_concentration',
      spell_name: 'Shield of Faith',
      concentration_effect: 'shield_of_faith',
      ac: 18,
    }, 'en');
    expect(faith[0]?.label).toBe('Shield of Faith: +2 AC (AC 18)');
  });

  it('names a Sleep pool on the turn outcome', () => {
    const asleep = beatToChips({
      kind: 'spell_sleep',
      spell_name: 'Sleep',
      sleep_pool: 18,
      asleep: true,
      enemy: { name: 'Kobold skirmisher', hp_current: 5, hp_max: 5 },
    }, 'en');
    expect(asleep[0]?.label).toBe('Sleep: Kobold skirmisher falls asleep (18 HP pool)');
    const short = beatToChips({
      kind: 'spell_sleep',
      spell_name: 'Sleep',
      sleep_pool: 6,
      asleep: false,
      enemy: { name: 'Goblin scout', hp_current: 7, hp_max: 7 },
    }, 'en');
    expect(short[0]?.label).toBe('Sleep: 6 HP pool is not enough for Goblin scout');
  });

  it('keeps Acid Splash adjacent rider when combat_beat_focus pins the primary save beat', () => {
    const resolution: TurnResolution = {
      beats: [
        {
          kind: 'spell_damage',
          subtype: 'saving_throw',
          actor: 'hero',
          spell_name: 'Acid Splash',
          splash_secondary: true,
          success: false,
          damage: 2,
          dc: 14,
          enemy: { name: 'Goblin scout', hp_current: 5, hp_max: 7 },
        },
        {
          kind: 'spell_damage',
          subtype: 'saving_throw',
          actor: 'hero',
          spell_name: 'Acid Splash',
          success: false,
          damage: 3,
          dc: 14,
          enemy: { name: 'Hobgoblin soldier', hp_current: 8, hp_max: 11 },
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 1 },
    };
    const heroChips = chipsFromResolution(resolution, 'en', { chipActor: 'hero' });
    expect(heroChips.some(c => c.label.includes('Hobgoblin soldier'))).toBe(true);
    expect(heroChips.some(c => c.label.includes('Acid splashes an adjacent foe'))).toBe(true);
    expect(heroChips.filter(c => c.label.includes('Acid Splash: save')).length).toBe(1);
  });

  it('shows hero OA swing chips when focus pins the attack beat (not preamble)', () => {
    const resolution: TurnResolution = {
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'longsword',
          opportunity_attack: true,
          attack_roll: { natural: 15, modifier: 5, total: 20 },
          target_ac: 13,
          outcome: 'hit',
          damage: { total: 7 },
        },
        { kind: 'reaction', actor: 'hero', name: 'opportunity_attack' },
      ],
      combat_beat_focus: { last_hero_beat_index: 0 },
    };
    const heroChips = chipsFromResolution(resolution, 'en', { chipActor: 'hero' });
    expect(heroChips.some(c => c.label.toLowerCase().includes('longsword'))).toBe(true);
    expect(heroChips.some(c => c.label === 'Opportunity attack')).toBe(false);
  });

  it('pins hero chips when combat_beat_focus is set on a combined turn', () => {
    const resolution: TurnResolution = {
      beats: [
        {
          kind: 'attack',
          actor: 'hero',
          weapon: 'longsword',
          attack_roll: { natural: 18, modifier: 5, total: 23 },
          target_ac: 13,
          outcome: 'hit',
          damage: { total: 9 },
        },
        {
          kind: 'attack',
          actor: 'enemy',
          weapon: 'scimitar',
          attack_roll: { natural: 5, modifier: 4, total: 9 },
          target_ac: 16,
          outcome: 'miss',
        },
      ],
      combat_beat_focus: { last_hero_beat_index: 0, last_enemy_beat_index: 1 },
    };
    const heroChips = chipsFromResolution(resolution, 'en', { chipActor: 'hero' });
    expect(heroChips.some(c => c.label.toLowerCase().includes('longsword'))).toBe(true);
    expect(heroChips.some(c => c.label.toLowerCase().includes('scimitar'))).toBe(false);
    const foeChips = chipsFromResolution(resolution, 'en', { chipActor: 'enemy' });
    expect(foeChips.some(c => c.label.toLowerCase().includes('scimitar'))).toBe(true);
    expect(foeChips.some(c => c.label.toLowerCase().includes('longsword'))).toBe(false);
    const allChips = chipsFromResolution(resolution, 'en');
    expect(allChips.some(c => c.label.toLowerCase().includes('scimitar'))).toBe(true);
  });

  it('includes movement and shield reaction chips', () => {
    const resolution: TurnResolution = {
      beats: [
        { kind: 'movement', distance_ft: { from: 15, to: 5 } },
        { kind: 'reaction', name: 'shield', cast: true, ac: 19 },
      ],
    };
    const chips = chipsFromResolution(resolution, 'cs');
    const moveLabel = `${formatWizardSpeedFt(15, 'cs')} → ${formatWizardSpeedFt(5, 'cs')}`;
    expect(chips.some(c => c.label.includes(moveLabel))).toBe(true);
    expect(chips.some(c => c.label.includes('Štít seslán, OČ 19'))).toBe(true);
  });

  it('names Dueling on a fighter melee hit beat', () => {
    const chips = beatToChips({
      kind: 'attack',
      actor: 'hero',
      weapon: 'shortsword',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 13,
      outcome: 'hit',
      damage: { total: 9, dice: '1d6' },
      dueling_bonus: 2,
      enemy: { name: 'Shadow', hp_current: 7, hp_max: 16 },
    }, 'en');
    expect(chips.some(c => c.id === 'attack-dueling' && c.label === 'Dueling (+2 damage)')).toBe(true);
    const cs = beatToChips({
      kind: 'attack',
      actor: 'hero',
      weapon: 'shortsword',
      attack_roll: { natural: 15, modifier: 5, total: 20 },
      target_ac: 13,
      outcome: 'hit',
      damage: { total: 9, dice: '1d6' },
      dueling_bonus: 2,
    }, 'cs');
    expect(cs.some(c => c.label === 'Souboj (+2 poškození)')).toBe(true);
  });

  it('shows Uncanny Dodge applied damage, not the unhalved roll', () => {
    const beat: TurnResolutionBeat = {
      kind: 'attack',
      actor: 'enemy',
      attack_roll: { natural: 18, modifier: 4, total: 22 },
      target_ac: 14,
      outcome: 'hit',
      damage: { total: 7, applied: 3, dice: '1d8' },
    };
    const chips = beatToChips(beat, 'cs');
    expect(chips.some(c => c.label === 'poškození 3')).toBe(true);
    expect(chips.some(c => c.label === 'poškození 7')).toBe(false);

    const reaction: TurnResolutionBeat = {
      kind: 'reaction',
      name: 'uncanny_dodge',
      used: true,
      damage_rolled: 7,
      damage_applied: 3,
    };
    expect(beatToChips(reaction, 'cs')[0]?.label).toContain('Neuvěřitelný úhyb');
    expect(beatToChips(reaction, 'cs')[0]?.label).toContain('3');
  });

  it('renders the shared spell_effect beat with the same labels', () => {
    const cases: Array<{ beat: TurnResolutionBeat; label: string }> = [
      {
        beat: { kind: 'spell_effect', spell_name: 'Spare the Dying', utility_effect: 'stabilize' },
        label: 'Spare the Dying: stable at 0 HP',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Spare the Dying', utility_effect: 'standing' },
        label: 'Spare the Dying: no effect while you are standing',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Light', utility_effect: 'perception' },
        label: 'Light: advantage on your next Perception check',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Mage Hand', utility_effect: 'dexterity' },
        label: 'Mage Hand: advantage on your next Dexterity check',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Aid', healing: 5, max_hp_bonus: 5 },
        label: 'Aid: +5 max HP',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Aid', healing: 0, already_active: true },
        label: 'Aid: already bolstering you',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Cure Wounds', healing: 7 },
        label: 'Cure Wounds: +7 HP',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Mage Armor', applied: true, ac: 15 },
        label: 'Mage Armor: AC 15 (13 + DEX)',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Mage Armor', applied: false, ac: 16 },
        label: 'Mage Armor: no effect while you wear armor',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Bless', concentration_effect: 'bless', bonus: 3 },
        label: 'Bless: +3 to attacks and saving throws',
      },
      {
        beat: {
          kind: 'spell_effect',
          spell_name: 'Shield of Faith',
          concentration_effect: 'shield_of_faith',
          ac: 18,
        },
        label: 'Shield of Faith: +2 AC (AC 18)',
      },
      {
        beat: {
          kind: 'spell_effect',
          spell_name: 'Sleep',
          sleep_pool: 18,
          asleep: true,
          enemy: { name: 'Kobold skirmisher', hp_current: 5, hp_max: 5 },
        },
        label: 'Sleep: Kobold skirmisher falls asleep (18 HP pool)',
      },
      {
        beat: {
          kind: 'spell_effect',
          spell_name: 'Sleep',
          sleep_pool: 6,
          asleep: false,
          enemy: { name: 'Goblin scout', hp_current: 7, hp_max: 7 },
        },
        label: 'Sleep: 6 HP pool is not enough for Goblin scout',
      },
      {
        beat: { kind: 'spell_effect', spell_name: 'Detect Magic', utility_effect: 'not_modeled' },
        label: 'Detect Magic: effect not yet modeled',
      },
      {
        beat: {
          kind: 'spell_effect',
          spell_name: 'Charm Person',
          target: 'Mara',
          social_advantage: true,
        },
        label: 'Charm Person: advantage on your next Persuasion, Deception, or Intimidation check with Mara',
      },
    ];
    for (const row of cases) {
      expect(beatToChips(row.beat, 'en')[0]?.label).toBe(row.label);
    }
    expect(beatToChips({ kind: 'healing', healing: 4 }, 'en')[0]?.label).toBe('Healing +4');
  });

  it('shows doubled spell damage as vulnerability, not a flat total', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      spell_name: 'Sacred Flame',
      success: false,
      damage: 8,
      damage_rolled: 4,
      vulnerability: 'radiant',
    };
    const chips = beatToChips(beat, 'en');
    expect(chips.some(c => c.label === 'Sacred Flame: save fail, vulnerable to radiant (4 → 8)')).toBe(true);
  });

  it('shows the selected saving die and every shared modifier source', () => {
    const beat: TurnResolutionBeat = {
      kind: 'saving_throw',
      ability: 'wisdom',
      dc: 20,
      success: true,
      roll: {
        natural: 16,
        second_d20: 8,
        modifier: 6,
        total: 22,
        advantage: true,
        modifier_breakdown: [
          { source: 'ability', value: 2 },
          { source: 'proficiency', value: 2 },
          { source: 'bless', value: 2 },
        ],
      },
    };

    expect(beatToChips(beat, 'en')[0]?.label).toBe(
      'wisdom save: 16 (other 8; advantage) +2 wisdom +2 proficiency +2 Bless = 22 vs DC 20 — success',
    );
    expect(beatToChips(beat, 'cs')[0]?.label).toContain('16 (druhý 8; výhoda)');
    expect(beatToChips(beat, 'cs')[0]?.label).toContain('+2 Požehnání = 22 vs ST 20 — úspěch');
  });

  it('shows disadvantage without inventing a Bless bonus', () => {
    const beat: TurnResolutionBeat = {
      kind: 'saving_throw',
      ability: 'dexterity',
      dc: 12,
      success: false,
      roll: {
        natural: 4,
        second_d20: 17,
        modifier: 3,
        total: 7,
        disadvantage: true,
        modifier_breakdown: [{ source: 'ability', value: 3 }],
      },
    };

    expect(beatToChips(beat, 'en')[0]?.label).toBe(
      'dexterity save: 4 (other 17; disadvantage) +3 dexterity = 7 vs DC 12 — failure',
    );
    expect(beatToChips(beat, 'en')[0]?.label).not.toMatch(/Bless/i);
    expect(beatToChips(beat, 'cs')[0]?.label).toContain('4 (druhý 17; nevýhoda)');
    expect(beatToChips(beat, 'cs')[0]?.label).not.toMatch(/Požehnání/i);
  });

  it('surfaces hero HP chip on standalone saving_throw beats', () => {
    const beat: TurnResolutionBeat = {
      kind: 'saving_throw',
      source_id: 'bell_warden_bell_chorus',
      ability: 'wisdom',
      dc: 13,
      success: false,
      roll: { natural: 6, modifier: 1, total: 7 },
      hero: { hp_current: 4, hp_max: 22 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'save')).toBe(true);
    expect(en.some(c => c.id === 'hero-hp' && c.label === 'Hero: 4/22 HP')).toBe(true);
  });

  it('surfaces hero HP chip when spell save damage pins post-roll vitals', () => {
    const beat: TurnResolutionBeat = {
      kind: 'spell_damage',
      subtype: 'saving_throw',
      actor: 'hero',
      spell_name: 'Poison Spray',
      poison_spray: true,
      success: false,
      damage: 8,
      dc: 13,
      hero: { hp_current: 0, hp_max: 18 },
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'spell-save')).toBe(true);
    expect(en.some(c => c.id === 'hero-hp' && c.label === 'Hero: 0/18 HP')).toBe(true);
  });

  it('surfaces forced movement without opportunity attack on movement beats', () => {
    const beat: TurnResolutionBeat = {
      kind: 'movement',
      actor: 'enemy',
      distance_ft: { from: 5, to: 15 },
      provokes_opportunity_attack: false,
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.id === 'movement-no-oa')).toBe(true);
    expect(en.some(c => c.label === 'Forced move — no opportunity attack')).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label === 'Vynucený pohyb — bez OA')).toBe(true);
  });

  it('surfaces player teleport without opportunity attack on movement beats', () => {
    const beat: TurnResolutionBeat = {
      kind: 'movement',
      actor: 'player',
      distance_ft: { from: 5, to: 35 },
      provokes_opportunity_attack: false,
    };
    const en = beatToChips(beat, 'en');
    expect(en.some(c => c.label === 'Teleport — no opportunity attack')).toBe(true);
    const cs = beatToChips(beat, 'cs');
    expect(cs.some(c => c.label === 'Teleport — bez OA')).toBe(true);
  });

  it('renders combat hide stealth check beats', () => {
    const success = beatToChips({
      kind: 'hide',
      actor: 'hero',
      stealth_total: 14,
      dc: 12,
      success: true,
      cunning_action: true,
    }, 'en');
    expect(success[0]?.label).toContain('Cunning Action: Hide');
    expect(success[0]?.label).toContain('Stealth 14 vs DC 12');

    const fail = beatToChips({
      kind: 'hide',
      actor: 'hero',
      stealth_total: 9,
      dc: 12,
      success: false,
      cunning_action: false,
    }, 'cs');
    expect(fail[0]?.label).toContain('Skrýt');
    expect(fail[0]?.label).toContain('odhalen');
  });

  it('does not invent Hide DC when beat omits dc', () => {
    const chips = beatToChips({
      kind: 'hide',
      actor: 'hero',
      stealth_total: 14,
      success: true,
      cunning_action: true,
    }, 'en');
    expect(chips[0]?.label).toContain('Stealth 14');
    expect(chips[0]?.label).not.toMatch(/vs DC|vs ST/i);
  });

  it('appends engine post-effect HP on hide beats', () => {
    const chips = beatToChips({
      kind: 'hide',
      actor: 'hero',
      stealth_total: 14,
      dc: 12,
      success: true,
      enemy: { name: 'Goblin scout', hp_current: 4, hp_max: 7 },
      hero: { hp_current: 18, hp_max: 22 },
    }, 'en');
    expect(chips.some(c => c.id === 'enemy-hp' && c.label.includes('4/7'))).toBe(true);
    expect(chips.some(c => c.id === 'hero-hp' && c.label.includes('18/22'))).toBe(true);
  });

  it('maps Detect Magic scene chips from engine scene field', () => {
    const bells = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Detect Magic',
      utility_effect: 'detect_magic',
      scene: 'vault_bells',
    }, 'en');
    expect(bells[0]?.label).toMatch(/maps the bell rhythm/i);

    const redundant = beatToChips({
      kind: 'spell_utility',
      spell_name: 'Detect Magic',
      utility_effect: 'detect_magic',
      scene: 'vault_redundant',
    }, 'cs');
    expect(redundant[0]?.label).toMatch(/rytmus zvonů už znáš/i);
  });

  it('renders dash_action and cunning_dash movement-grant beats', () => {
    const sprint: TurnResolutionBeat = {
      kind: 'dash_action',
      actor: 'hero',
      movement_granted_ft: 30,
    };
    expect(beatToChips(sprint, 'en')[0]?.label).toBe('Sprint — +30 ft. movement this turn');
    expect(beatToChips(sprint, 'cs')[0]?.label).toContain('Sprint');
    const cunning: TurnResolutionBeat = {
      kind: 'cunning_dash',
      actor: 'hero',
      movement_granted_ft: 30,
    };
    expect(beatToChips(cunning, 'en')[0]?.label).toContain('Cunning Action: Dash');
    expect(beatToChips(cunning, 'cs')[0]?.label).toContain('Lstivá akce: Sprint');
  });

  it('renders action_surge beat for CombatMoment', () => {
    const chips = beatToChips({ kind: 'action_surge', actor: 'hero', extra_action: true }, 'cs');
    expect(chips[0]?.label).toBe('Příval akce — další akce v tomto kole');
  });

  it('renders preserve_life and turn_undead class beats', () => {
    const heal = beatToChips({
      kind: 'preserve_life',
      actor: 'hero',
      healing: 5,
      pool_hp: 10,
      hero: { hp_current: 10, hp_max: 20 },
    }, 'cs');
    expect(heal[0]?.label).toContain('Zachovat život: +5 ŽP');
    expect(heal.some(c => c.id === 'hero-hp')).toBe(true);

    const turn = beatToChips({
      kind: 'turn_undead',
      actor: 'hero',
      dc: 13,
      roll_total: 8,
      save_succeeded: false,
      turned: true,
      target: 'Skeleton',
      enemy: { name: 'Skeleton', hp_current: 12, hp_max: 12 },
    }, 'cs');
    expect(turn[0]?.label).toContain('vs ST 13');
    expect(turn[0]?.label).toContain('obrácen');
  });

  it('renders Detect Magic sense_magic without perception fallback', () => {
    const chips = beatToChips({
      kind: 'spell_effect',
      spell_name: 'Detect Magic',
      utility_effect: 'sense_magic',
      range_ft: 30,
    }, 'cs');
    expect(chips[0]?.label).toContain('magické aury');
    expect(chips[0]?.label).not.toMatch(/vnímání/i);
  });

  it('never returns empty chips for pinned combat beat kinds', () => {
    const fixtures: TurnResolutionBeat[] = [
      { kind: 'attack', actor: 'hero', attack_roll: { total: 15, modifier: 5 }, target_ac: 14, outcome: 'hit', damage: { total: 4, applied: 4 } },
      { kind: 'saving_throw', actor: 'hero', ability: 'dexterity', dc: 12, success: false, roll: { total: 9, modifier: 2 } },
      { kind: 'check', actor: 'hero', skill: 'Stealth', dc: 12, success: true, roll: { total: 14, modifier: 4 } },
      { kind: 'healing', actor: 'hero', healing: 5, source: 'second_wind', hero: { hp_current: 10, hp_max: 20 } },
      { kind: 'dash_action', actor: 'hero', movement_granted_ft: 30 },
      { kind: 'hide', actor: 'hero', stealth_total: 12, dc: 12, success: true },
      { kind: 'action_surge', actor: 'hero', extra_action: true },
      { kind: 'disengage', actor: 'hero' },
      { kind: 'defend', actor: 'hero' },
      { kind: 'flee', actor: 'hero', success: true, roll: { total: 14, modifier: 0 }, dc: 10 },
      { kind: 'reaction', actor: 'hero', name: 'opportunity_attack' },
      { kind: 'spell_damage', actor: 'hero', subtype: 'auto_hit', spell_name: 'Fire Bolt', damage: 3 },
      { kind: 'spell_effect', actor: 'hero', spell_name: 'Detect Magic', sense_magic: true },
    ];
    for (const beat of fixtures) {
      for (const locale of ['en', 'cs'] as const) {
        expect(beatToChips(beat, locale).length, `${beat.kind} ${locale}`).toBeGreaterThan(0);
      }
    }
  });

  it('renders skill check beats for CombatMoment (matches TurnDelta stakes)', () => {
    const beat: TurnResolutionBeat = {
      kind: 'check',
      actor: 'hero',
      skill: 'Athletics',
      roll: { natural: 12, modifier: 2, total: 14 },
      dc: 12,
      success: true,
    };
    expect(beatToChips(beat, 'en')[0]).toMatchObject({
      id: 'check',
      label: 'Athletics 14 vs DC 12 — success',
      tone: 'hit',
    });
    expect(beatToChips(beat, 'cs')[0]?.label).toBe('Athletics 14 proti ST 12 — úspěch');
  });
});
