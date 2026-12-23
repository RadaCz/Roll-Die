import type { Locale } from '../i18n';
import chapterCatalog from '../../../localization/chapter_one_display.json';
import { CREATURE_CS, displayCreature, displayLocation, displayInventoryLabel } from './gameDisplay';

const LOCATION_KEYS = Object.keys(chapterCatalog.locations);

function resolveLocationToken(token: string): string {
  const trimmed = token.trim();
  for (const key of LOCATION_KEYS) {
    if (trimmed === key || trimmed.toLowerCase() === key.toLowerCase()) {
      return key;
    }
  }
  const bare = trimmed.replace(/^the\s+/i, '');
  for (const key of LOCATION_KEYS) {
    const keyBare = key.replace(/^The\s+/i, '');
    if (bare.toLowerCase() === keyBare.toLowerCase()) {
      return key;
    }
  }
  return trimmed;
}

/** Player-facing journal action chip — engine/API action string stays English in DB. */
export function presentJournalAction(action: string, locale: Locale): string {
  const raw = action.trim();
  if (!raw || locale !== 'cs') return raw;
  const folded = raw.toLowerCase();

  if (folded === 'rest' || folded.startsWith('long rest') || folded.startsWith('short rest')) {
    return folded.includes('long') ? 'Dlouhý odpočinek' : folded.includes('short') ? 'Krátký odpočinek' : 'Odpočinek';
  }
  if (folded === 'use potion' || folded.startsWith('use healing')) {
    return 'Použít lektvar';
  }
  if (folded.startsWith('equip ')) {
    const item = raw.slice(6).trim();
    return `Vybavit: ${displayInventoryLabel(item, locale)}`;
  }

  const searchMatch = raw.match(/^(search|explore|investigate)\s+(.+)$/i);
  if (searchMatch) {
    const placeKey = resolveLocationToken(searchMatch[2]);
    const verb = searchMatch[1].toLowerCase() === 'explore' ? 'Prozkoumat' : 'Prohledat';
    return `${verb}: ${displayLocation(placeKey, locale)}`;
  }

  const attackMatch = raw.match(/^(attack|strike|hit)\s+(?:the\s+)?(.+)$/i);
  if (attackMatch) {
    const target = attackMatch[2].trim();
    const creature = displayCreature(target, locale);
    if (creature !== target || CREATURE_CS[target] || CREATURE_CS[target.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ')]) {
      return `Útok: ${creature}`;
    }
    return `Útok: ${displayCreature(target, locale)}`;
  }

  const travelMatch = raw.match(/^travel\s+to\s+(.+)$/i) ?? raw.match(/^go\s+to\s+(.+)$/i);
  if (travelMatch) {
    const placeKey = resolveLocationToken(travelMatch[1]);
    return `Cesta: ${displayLocation(placeKey, locale)}`;
  }

  if (folded === 'reveal the waterway stalker with light') {
    return 'Odhalit vodního otravce Světlem';
  }

  return raw;
}

/** Play/journal chip label — presentJournalAction plus scene t() fallback for CS commands. */
export function presentJournalActionLabel(
  action: string,
  locale: Locale,
  translate: (key: string) => string,
): string {
  const raw = action.trim();
  const presented = presentJournalAction(raw, locale);
  const key = presented.charAt(0).toUpperCase() + presented.slice(1);
  const translated = locale === 'cs' && presented === raw ? translate(key) : key;
  return translated === key ? presented : translated;
}
