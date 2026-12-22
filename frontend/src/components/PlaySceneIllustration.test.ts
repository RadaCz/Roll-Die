import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { locationPlateSrc, sceneKindFromLocation } from './PlaySceneIllustration';

/** Chapter One + Green Hand map nodes — inventory for location art (see design/location-art/README.md). */
const CHAPTER_ONE_PLAY_INVENTORY: Array<{
  location: string;
  sceneKind: ReturnType<typeof sceneKindFromLocation>;
  plate: string | null;
}> = [
  {
    location: 'The Whispering Cellar',
    sceneKind: 'cellar',
    plate: '/locations/whispering-cellar.webp',
  },
  { location: 'The Sunken Corridor', sceneKind: 'river', plate: '/locations/sunken-corridor.webp' },
  { location: 'The Underground River', sceneKind: 'river', plate: '/locations/underground-river.webp' },
  { location: 'The Shrine of the Forgotten', sceneKind: 'shrine', plate: '/locations/shrine-forgotten.webp' },
  { location: 'The Goblin Market', sceneKind: 'market', plate: '/locations/goblin-market.webp' },
  { location: 'The Bandit Camp', sceneKind: 'bandit', plate: '/locations/bandit-camp.webp' },
  { location: 'The Vault of Echoes', sceneKind: 'crypt', plate: '/locations/vault-of-echoes.webp' },
  { location: 'The Forgotten Crypt', sceneKind: 'crypt', plate: '/locations/forgotten-crypt.webp' },
  { location: "The Bell Warden's Pit", sceneKind: 'crypt', plate: '/locations/bell-warden-pit.webp' },
  { location: 'The Moonbroken Landing', sceneKind: 'landing', plate: '/locations/moonbroken-landing.webp' },
  { location: 'The Soft Ledger Cut', sceneKind: 'ledger', plate: '/locations/soft-ledger-cut.webp' },
  { location: 'The North Brass Yard', sceneKind: 'brass', plate: '/locations/north-brass-yard.webp' },
  { location: 'The Broken Moon Wharf', sceneKind: 'wharf', plate: '/locations/broken-moon-wharf.webp' },
];

describe('locationPlateSrc', () => {
  it('maps Whispering Cellar to the painted WebP plate', () => {
    expect(sceneKindFromLocation('The Whispering Cellar')).toBe('cellar');
    expect(locationPlateSrc('The Whispering Cellar')).toBe('/locations/whispering-cellar.webp');
    expect(locationPlateSrc('Šepotící sklep')).toBe('/locations/whispering-cellar.webp');
  });

  it('maps every Chapter One location to its own existing painted WebP', () => {
    for (const row of CHAPTER_ONE_PLAY_INVENTORY) {
      expect(sceneKindFromLocation(row.location)).toBe(row.sceneKind);
      expect(locationPlateSrc(row.location)).toBe(row.plate);
      if (!row.plate) throw new Error(`${row.location} is missing its painted plate.`);
      expect(existsSync(resolve(process.cwd(), 'public', row.plate.slice(1)))).toBe(true);
    }
    const painted = CHAPTER_ONE_PLAY_INVENTORY.filter(row => row.plate);
    expect(painted).toHaveLength(13);
    expect(new Set(painted.map(row => row.plate)).size).toBe(13);
  });

  it('prefers a canonical location-name plate over the shared sceneKind fallback', () => {
    expect(locationPlateSrc('The Whispering Cellar')).toBe('/locations/whispering-cellar.webp');
    expect(locationPlateSrc('The Sunken Corridor')).toBe('/locations/sunken-corridor.webp');
  });
});

const GREEN_HAND_CONTINUATION: Array<{
  location: string;
  sceneKind: ReturnType<typeof sceneKindFromLocation>;
}> = [
  { location: 'The Moonbroken Landing', sceneKind: 'landing' },
  { location: 'The Soft Ledger Cut', sceneKind: 'ledger' },
  { location: 'The North Brass Yard', sceneKind: 'brass' },
  { location: 'The Broken Moon Wharf', sceneKind: 'wharf' },
];

describe('Green Hand continuation plates', () => {
  it('maps each continuation hub to a distinct painted WebP plate', () => {
    const kinds = new Set<string>();
    for (const row of GREEN_HAND_CONTINUATION) {
      expect(sceneKindFromLocation(row.location)).toBe(row.sceneKind);
      kinds.add(row.sceneKind);
      const plate = locationPlateSrc(row.location);
      expect(plate).toMatch(/^\/locations\/.+\.webp$/);
      expect(existsSync(resolve(process.cwd(), 'public', plate!.slice(1)))).toBe(true);
    }
    expect(kinds.size).toBe(GREEN_HAND_CONTINUATION.length);
  });
});
