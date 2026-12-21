import { describe, expect, it } from 'vitest';
import { playActionChips, resolveMarketShopChips } from './gameActions';
import type { Character } from '../types';

const enT = (s: string) => s;
const csLabels: Record<string, string> = {
  Buy: 'Koupit',
  Sell: 'Prodat',
  'Buy healing potion': 'Koupit lečivý lektvar',
  'Sell healing potion': 'Prodat lečivý lektvar',
};
const csT = (s: string) => csLabels[s] ?? s;

const base: Character = {
  id: '1',
  name: 'T',
  race: 'human',
  character_class: 'fighter',
  abilities: {},
  level: 1,
  hp: 10,
  max_hp: 10,
  armor_class: 14,
  mana: 0,
  max_mana: 0,
  xp: 0,
  gold: 20,
  inventory: [],
  location: 'The Goblin Market',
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

const marketOffers = {
  nib_shop_offers: [
    {
      kind: 'buy' as const,
      listing_key: 'healing_potion',
      action: 'buy healing potion',
      display_name: 'Healing Potion (2d4+2 HP)',
      price_gp: 45,
      afford: true,
    },
    {
      kind: 'buy' as const,
      listing_key: 'shortsword_plus_1',
      action: 'buy shortsword +1',
      display_name: 'Shortsword +1',
      price_gp: 95,
      afford: false,
    },
    {
      kind: 'sell' as const,
      listing_key: 'shortsword',
      action: 'sell shortsword',
      display_name: 'Shortsword',
      price_gp: 8,
      afford: true,
    },
    {
      kind: 'sell' as const,
      listing_key: 'chain_mail',
      action: 'sell chain mail',
      display_name: 'Chain mail',
      price_gp: 25,
      afford: true,
    },
    {
      kind: 'sell' as const,
      listing_key: 'shield',
      action: 'sell shield',
      display_name: 'Shield',
      price_gp: 5,
      afford: true,
    },
  ],
};

describe('resolveMarketShopChips', () => {
  it('surfaces engine gp prices from nib_shop_offers', () => {
    const chips = resolveMarketShopChips({ ...base, ...marketOffers }, enT);
    const potion = chips.find(c => c.action === 'buy healing potion');
    expect(potion?.priceGp).toBe(45);
    expect(potion?.afford).toBe(true);
    const blade = chips.find(c => c.action === 'buy shortsword +1');
    expect(blade?.priceGp).toBe(95);
    expect(blade?.afford).toBe(false);
  });

  it('offers buy at Goblin Market', () => {
    const chips = resolveMarketShopChips(base, enT);
    expect(chips.some(c => c.action === 'buy healing potion')).toBe(true);
  });

  it('offers sell when hero carries a potion', () => {
    const chips = resolveMarketShopChips(
      { ...base, inventory: ['healing potion'] },
      enT,
    );
    expect(chips.some(c => c.action === 'sell healing potion')).toBe(true);
  });

  it('offers sell for owned gear such as shortsword', () => {
    const chips = resolveMarketShopChips({ ...base, inventory: ['shortsword'] }, enT);
    expect(chips.some(c => c.action === 'sell shortsword')).toBe(true);
  });

  it('hides during combat', () => {
    expect(resolveMarketShopChips({ ...base, in_combat: true }, enT)).toEqual([]);
  });

  it('localizes buy/sell chip labels for Czech locale', () => {
    const chips = resolveMarketShopChips(
      {
        ...base,
        ...marketOffers,
        inventory: ['shortsword', 'chain mail', 'shield'],
      },
      csT,
      'cs',
    );
    expect(chips.find(c => c.action === 'buy healing potion')?.label).toBe('Koupit lečivý lektvar');
    expect(chips.find(c => c.action === 'buy shortsword +1')?.label).toBe('Koupit krátký meč +1');
    expect(chips.find(c => c.action === 'sell shortsword')?.label).toBe('Prodat krátký meč');
    expect(chips.find(c => c.action === 'sell chain mail')?.label).toBe('Prodat kroužková zbroj');
    expect(chips.find(c => c.action === 'sell shield')?.label).toBe('Prodat štít');
  });
});

describe('playActionChips market integration', () => {
  it('includes buy chip at market in legacy mode', () => {
    const chips = playActionChips(base, [], [], enT, false, false);
    expect(chips.some(c => c.action === 'buy healing potion')).toBe(true);
  });

  it('keeps sell chip when scene package fills the contextual cap', () => {
    const character: Character = {
      ...base,
      inventory: ['healing potion'],
      scene_package: {
        schema_version: 1,
        content_version: 'chapter_one_slice_v1',
        scene_id: 'market_test',
        location_id: 'The Goblin Market',
        ui_suggestions: [
          { interaction_id: 'market.ask_nib_bell', label_key: 'Ask Nib about the bell', action: 'ask Nib about the shrine bell; persuade', priority: 90 },
          { interaction_id: 'market.talk_nib', label_key: 'Talk to Nib', action: 'talk to Nib', priority: 80 },
          { interaction_id: 'market.stall_a', label_key: 'Browse stall', action: 'browse the stall', priority: 70 },
          { interaction_id: 'market.stall_b', label_key: 'Check ledger', action: 'check the ledger', priority: 60 },
          { interaction_id: 'explore.survey', label_key: 'Survey the area', action: 'search The Goblin Market', priority: 10 },
        ],
      },
    };
    const chips = playActionChips(character, [], [], enT, false, false);
    expect(chips.some(c => c.action === 'sell healing potion')).toBe(true);
  });
});