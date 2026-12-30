import { describe, expect, it } from 'vitest';
import { inventoryItemCategory, inventoryItemMeta } from './inventoryCatalog';

describe('inventoryItemCategory', () => {
  it('classifies weapons and consumables for inventory UI', () => {
    expect(inventoryItemCategory('healing potion')).toBe('consumable');
    expect(inventoryItemCategory('Muted brass dust')).toBe('consumable');
    expect(inventoryItemCategory('shortsword +1')).toBe('weapon');
    expect(inventoryItemCategory("traveler's clothes")).toBe('gear');
  });
});

describe('inventoryItemMeta echo residue', () => {
  it('names Echo shard, warning charm, and muted brass dust for inventory use', () => {
    expect(inventoryItemMeta('Echo shard').nameKey).toBe('Echo shard');
    expect(inventoryItemMeta('Echo shard').descriptionKey).toMatch(/Vault of Echoes/);
    expect(inventoryItemMeta('White shard').descriptionKey).toMatch(/Five white shards/);
    expect(inventoryItemMeta('Echo warning charm').nameKey).toBe('Echo warning charm');
    expect(inventoryItemMeta('Muted brass dust').nameKey).toBe('Muted brass dust');
  });
});

describe('inventoryItemMeta green shard', () => {
  it('explains both the stash source and the actual weapon cost', () => {
    expect(inventoryItemMeta('Green shard').descriptionKey).toBe(
      "Found in the captain's stash or crafted from spare gear. Five green shards fuse into a catalog item; one green shard and spark residue can imbue a weapon you already carry.",
    );
  });
});
