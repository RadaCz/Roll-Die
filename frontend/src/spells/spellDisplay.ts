import type { Locale } from '../i18n';
import { formatWizardSpeedFt } from '../character/wizardDisplay';
import chapterCatalog from '../../../localization/chapter_one_display.json';

const SPELL_RANGE_WORD_CS: Record<string, string> = {
  cone: 'kužel',
  cube: 'krychle',
  radius: 'okruh',
  line: 'linie',
  sphere: 'koule',
};

const SPELL_DESC_CS: Record<string, string> =
  (chapterCatalog as { spell_descriptions_cs?: Record<string, string> }).spell_descriptions_cs ?? {};

/** Canonical Czech spell labels shared by spellbook, combat and journal UI. */
const SPELL_NAMES_CS_CANONICAL: Record<string, string> = {
  'Burning Hands': 'Hořící ruce',
  'Fire Bolt': 'Ohnivá střela',
  'Magic Missile': 'Magická střela',
  'Mage Armor': 'Mágova zbroj',
  Shield: 'Magický štít',
};

/** SRD spell names localized in playtest-6 (engine actions stay EN). */
export const SPELL_NAMES_CS_KEYS = [
  'Acid Splash',
  'Chill Touch',
  'Dancing Lights',
  'Detect Magic',
  'Eldritch Blast',
  'Fire Bolt',
  'Light',
  'Mage Hand',
  'Mending',
  'Message',
  'Minor Illusion',
  'Poison Spray',
  'Prestidigitation',
  'Ray of Frost',
  'Shocking Grasp',
  'Burning Hands',
  'Faerie Fire',
  'Charm Person',
  'Mage Armor',
  'Magic Missile',
  'Misty Step',
  'Shield',
  'Sleep',
  'Scorching Ray',
  'Thunderwave',
  'Guidance',
  'Resistance',
  'Sacred Flame',
  'Spare the Dying',
  'Thaumaturgy',
  'Bless',
  'Cure Wounds',
  'Healing Word',
  'Shield of Faith',
  'Guiding Bolt',
  'Inflict Wounds',
  'Fireball',
  'Lightning Bolt',
  'Call Lightning',
  'Hunger of Hadar',
  'Mass Healing Word',
  'Blight',
  'Cone of Cold',
  'Mass Cure Wounds',
  'Prayer of Healing',
  'Aid',
  'Invisibility',
  'Death Ward',
  'Greater Invisibility',
  'Vicious Mockery',
] as const;

const SHIELD_SPELL_I18N_KEY = 'Spell · Shield';

export function displaySpellName(name: string, locale: Locale, t: (label: string) => string): string {
  if (locale !== 'cs') return name;
  const key = name === 'Shield' ? SHIELD_SPELL_I18N_KEY : name;
  const translated = t(key);
  if (translated !== key) return translated;
  const canonicalName = SPELL_NAMES_CS_CANONICAL[name];
  if (canonicalName) return canonicalName;
  const catalogName = (chapterCatalog as { spells?: Record<string, string> }).spells?.[name];
  return catalogName ?? name;
}

export function canonicalSpellNameCs(name: string): string {
  const trimmed = name.trim();
  const normalized = trimmed.replace(/\s+/g, ' ');
  return SPELL_NAMES_CS_CANONICAL[normalized]
    ?? (chapterCatalog as { spells?: Record<string, string> }).spells?.[normalized]
    ?? trimmed;
}

/** Match a player-entered spell name to the engine id, including Czech inflection. */
export function spellNameMatchesPlayerText(
  playerName: string,
  canonicalName: string,
  locale: Locale,
  t: (label: string) => string,
): boolean {
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase(locale);
  const normalizedPlayer = normalize(playerName);
  if (normalizedPlayer === normalize(canonicalName)) return true;
  const localized = displaySpellName(canonicalName, locale, t);
  if (normalizedPlayer === normalize(localized)) return true;
  if (locale !== 'cs') return false;

  // Keep the same conservative stem behavior as the backend spell matcher:
  // it accepts forms such as "ohnivou koulí" without turning arbitrary text
  // into a spell name.
  const stem = (token: string): string => {
    const folded = token.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const suffix of ['ami', 'emi', 'ymi', 'ou', 'om', 'em', 'um', 'u', 'a', 'e', 'i', 'o', 'y']) {
      if (folded.length > suffix.length + 2 && folded.endsWith(suffix)) {
        return folded.slice(0, -suffix.length);
      }
    }
    return folded;
  };
  const playerTokens = normalizedPlayer.split(' ');
  const localizedTokens = normalize(localized).split(' ');
  return playerTokens.length === localizedTokens.length
    && playerTokens.every((token, index) => stem(token) === stem(localizedTokens[index]));
}

export function shieldSpellI18nKey(): string {
  return SHIELD_SPELL_I18N_KEY;
}

/** Czech player-facing SRD blurbs for starting-list spells; engine text stays EN. */
export function displaySpellDescription(
  name: string,
  englishText: string,
  locale: Locale,
): string {
  if (locale !== 'cs' || !englishText.trim()) return englishText;
  const trimmed = name.trim();
  return SPELL_DESC_CS[trimmed] ?? englishText;
}

function normalizeRangeText(range: string): string {
  return range.trim().replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D‑‐]/g, '-');
}

/** SRD spell range (feet / touch / self areas) for grimoire and reference UI; engine strings stay EN. */
export function displaySpellRange(range: string | undefined, locale: Locale): string {
  const raw = range ?? '';
  if (locale !== 'cs' || !raw.trim()) return raw;
  const normalized = normalizeRangeText(raw);
  if (/^touch$/i.test(normalized)) return 'Dotek';
  if (/^self$/i.test(normalized)) return 'Já';

  const selfArea = /^self \((\d+)-foot ([a-z]+)(?: ([a-z]+))?\)$/i.exec(normalized);
  if (selfArea) {
    const feet = Number(selfArea[1]);
    const shape = SPELL_RANGE_WORD_CS[selfArea[2].toLowerCase()] ?? selfArea[2].toLowerCase();
    const extra = selfArea[3] ? ` ${SPELL_RANGE_WORD_CS[selfArea[3].toLowerCase()] ?? selfArea[3]}` : '';
    return `Já (${shape} ${formatWizardSpeedFt(feet, locale)}${extra})`;
  }

  const feetOnly = /^(\d+) feet$/i.exec(normalized);
  if (feetOnly) return formatWizardSpeedFt(Number(feetOnly[1]), locale);

  const mile = /^(\d+) mile$/i.exec(normalized);
  if (mile) return `${mile[1]}${Number(mile[1]) === 1 ? ' míle' : ' mil'}`;

  return raw;
}

export function displaySpellCastingTime(
  castingTime: string,
  locale: Locale,
  t: (label: string) => string,
): string {
  if (!castingTime.trim()) return castingTime;
  if (locale === 'cs') {
    const translated = t(castingTime.trim());
    if (translated !== castingTime.trim()) return translated;
  }
  return castingTime
    .replace(/_/g, ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase());
}
