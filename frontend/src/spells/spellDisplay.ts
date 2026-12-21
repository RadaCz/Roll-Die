import type { Locale } from '../i18n';
import chapterCatalog from '../../../localization/chapter_one_display.json';

const SPELL_DESC_CS: Record<string, string> =
  (chapterCatalog as { spell_descriptions_cs?: Record<string, string> }).spell_descriptions_cs ?? {};

/** SRD spell names localized in playtest-6 (engine actions stay EN). */
export const SPELL_NAMES_CS_KEYS = [
  'Acid Splash',
  'Chill Touch',
  'Dancing Lights',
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
  'Mage Armor',
  'Magic Missile',
  'Shield',
  'Sleep',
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
] as const;

const SHIELD_SPELL_I18N_KEY = 'Spell · Shield';

export function displaySpellName(name: string, locale: Locale, t: (label: string) => string): string {
  if (locale !== 'cs') return name;
  const key = name === 'Shield' ? SHIELD_SPELL_I18N_KEY : name;
  const translated = t(key);
  return translated !== key ? translated : name;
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