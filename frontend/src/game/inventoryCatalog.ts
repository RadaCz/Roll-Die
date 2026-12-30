export interface InventoryItemMeta {
  icon: string;
  nameKey: string;
  descriptionKey: string;
}

const RULES: Array<{ match: (key: string) => boolean; meta: InventoryItemMeta }> = [
  {
    match: key => key.includes('shortsword') && key.includes('+1'),
    meta: {
      icon: '🗡️',
      nameKey: 'Shortsword +1',
      descriptionKey: 'Shortsword +1: +1 to attack rolls. 1d6 piercing damage (finesse).',
    },
  },
  {
    match: key => key === 'scimitar',
    meta: {
      icon: '🗡️',
      nameKey: 'Scimitar',
      descriptionKey: 'The bandit\'s one-handed blade. 1d6 slashing. Spare gear you can dismantle.',
    },
  },
  {
    match: key => key.includes('shortsword') || key.includes('longsword') || key.includes('rapier'),
    meta: {
      icon: '🗡️',
      nameKey: 'Shortsword',
      descriptionKey: 'One-handed blade. 1d6 piercing damage; martial characters fight with full proficiency.',
    },
  },
  {
    match: key => key.includes('longbow'),
    meta: { icon: '🏹', nameKey: 'Longbow', descriptionKey: 'Ranged weapon. Uses Dexterity for attack and damage.' },
  },
  {
    match: key => key.includes('bow') || key.includes('crossbow'),
    meta: { icon: '🏹', nameKey: 'Ranged weapon', descriptionKey: 'Ranged weapon. Uses Dexterity for attack and damage.' },
  },
  {
    match: key => key.includes('dagger'),
    meta: { icon: '🗡️', nameKey: 'Dagger', descriptionKey: 'Light blade. 1d4 piercing; finesse and throwable.' },
  },
  {
    match: key => key.includes('mace'),
    meta: { icon: '🔨', nameKey: 'Mace', descriptionKey: 'Simple bludgeon. 1d6 bludgeoning damage.' },
  },
  {
    match: key => key.includes('potion'),
    meta: {
      icon: '🧪',
      nameKey: 'Healing potion',
      descriptionKey: 'Healing potion: drink to restore 2d4+2 HP (one use).',
    },
  },
  {
    match: key => key === 'echo shard',
    meta: {
      icon: '🔹',
      nameKey: 'Echo shard',
      descriptionKey:
        'Use once at the Vault of Echoes to reveal the Bell Warden\'s weakness, or at the Underground River to part the black water. The shard is consumed.',
    },
  },
  {
    match: key => key === 'white shard',
    meta: {
      icon: '▫️',
      nameKey: 'White shard',
      descriptionKey:
        'Crafting material from dismantled spare gear. Five white shards fuse into one green shard.',
    },
  },
  {
    match: key => key.includes('echo warning charm') || key === 'echo warning charm',
    meta: {
      icon: '🪬',
      nameKey: 'Echo warning charm',
      descriptionKey:
        'Present to Caldus at the Shrine of the Forgotten for a pilgrim blessing and Soft Ledger hush-sign.',
    },
  },
  {
    match: key => key.includes('muted brass dust'),
    meta: {
      icon: '🌫️',
      nameKey: 'Muted brass dust',
      descriptionKey: 'Use for advantage on your next Stealth check — one quiet crossing.',
    },
  },
  {
    match: key => key.includes('spark residue'),
    meta: {
      icon: '✨',
      nameKey: 'Spark residue',
      descriptionKey: 'One spark residue and one green shard can imbue a weapon you already carry.',
    },
  },
  {
    match: key => key.includes('shrine goods ledger'),
    meta: {
      icon: '📒',
      nameKey: 'Shrine goods ledger',
      descriptionKey: 'Bandit proof of stolen shrine goods. Nib or Caldus can still use these pages.',
    },
  },
  {
    match: key => key.includes('green shard'),
    meta: {
      icon: '💚',
      nameKey: 'Green shard',
      descriptionKey: 'Found in the captain\'s stash or crafted from spare gear. Five green shards fuse into a catalog item; one green shard and spark residue can imbue a weapon you already carry.',
    },
  },
  {
    match: key => key.includes('bell'),
    meta: {
      icon: '🔔',
      nameKey: 'Shrine bell',
      descriptionKey: 'A stolen shrine bell. Caldus at the Shrine of the Forgotten will reward its return.',
    },
  },
  {
    match: key => key.includes('chain mail'),
    meta: {
      icon: '🛡️',
      nameKey: 'Chain mail',
      descriptionKey: 'Heavy armor. AC 16 when worn (Strength 13). No Dexterity bonus.',
    },
  },
  {
    match: key => key.includes('scale mail'),
    meta: {
      icon: '🛡️',
      nameKey: 'Scale mail',
      descriptionKey: 'Medium armor. AC 14 + Dexterity modifier (max +2).',
    },
  },
  {
    match: key => key.includes('studded'),
    meta: {
      icon: '🛡️',
      nameKey: 'Studded leather',
      descriptionKey: 'Light armor. AC 12 + full Dexterity modifier.',
    },
  },
  {
    match: key => key.includes('leather armor'),
    meta: {
      icon: '🛡️',
      nameKey: 'Leather armor',
      descriptionKey: 'Light armor. AC 11 + full Dexterity modifier.',
    },
  },
  {
    match: key => key.includes('clothes'),
    meta: {
      icon: '🎽',
      nameKey: 'Travel gear',
      descriptionKey: 'Adventuring clothes. No armor bonus.',
    },
  },
  {
    match: key => key.includes('shield'),
    meta: { icon: '🛡️', nameKey: 'Shield', descriptionKey: 'Shield or buckler. Extra protection when equipped.' },
  },
];

const DEFAULT_META: InventoryItemMeta = {
  icon: '🎒',
  nameKey: 'Adventuring gear',
  descriptionKey: 'Equipment carried on the road. Details may unfold as the story progresses.',
};

export function inventoryItemMeta(rawLabel: string): InventoryItemMeta & { displayName: string } {
  const key = rawLabel.toLowerCase().trim();
  const rule = RULES.find(entry => entry.match(key));
  const meta = rule?.meta ?? DEFAULT_META;
  return { ...meta, displayName: rawLabel };
}

export type InventoryCategory = 'weapon' | 'consumable' | 'gear';

export function inventoryItemCategory(rawLabel: string): InventoryCategory {
  const key = rawLabel.toLowerCase().trim();
  if (key.includes('potion') || key.includes('lektvar') || key.includes('muted brass dust')) return 'consumable';
  if (
    key.includes('sword')
    || key.includes('dagger')
    || key.includes('mace')
    || key.includes('rapier')
    || key.includes('bow')
    || key.includes('crossbow')
    || key.includes('javelin')
    || key.includes('spear')
    || key.includes('handaxe')
    || key.includes('quarterstaff')
  ) {
    return 'weapon';
  }
  return 'gear';
}
