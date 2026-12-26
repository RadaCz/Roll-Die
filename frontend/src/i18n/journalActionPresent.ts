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

  const talkMatch = raw.match(/^(talk|speak)\s+to\s+(.+?)(?:\s+about\s+(.+))?$/i);
  if (talkMatch) {
    const who = localizeNpcName(talkMatch[2], 'ins');
    const topic = talkMatch[3] ? ` o ${localizeTalkTopic(talkMatch[3])}` : '';
    return `Promluvit s ${who}${topic}`;
  }
  const askMatch = raw.match(/^ask\s+(.+?)\s+about\s+(.+)$/i) ?? raw.match(/^ask\s+about\s+(.+)$/i);
  if (askMatch) {
    if (askMatch.length === 2 || !askMatch[2]) {
      return `Zeptat se na ${localizeTalkTopic(askMatch[1])}`;
    }
    return `Zeptat se ${localizeNpcName(askMatch[1], 'gen')} na ${localizeTalkTopic(askMatch[2])}`;
  }
  if (folded === 'pay the green hand toll' || folded === 'pay the toll') {
    return 'Zaplatit mýto Zelené ruky';
  }
  if (folded === 'advance 15 ft' || folded.startsWith('advance ')) {
    return 'Přiblížit se';
  }
  if (folded === 'end turn') {
    return 'Konec tahu';
  }
  if (folded === 'second wind') {
    return 'Druhý dech';
  }
  if (folded === 'action surge') {
    return 'Akční vlna';
  }
  if (folded.startsWith('step back') || folded.startsWith('retreat ')) {
    return 'Ustoupit';
  }
  if (folded === 'read the soft ledger') {
    return 'Přečíst měkkou účetní knihu';
  }

  return raw;
}

function localizeNpcName(name: string, grammaticalCase: 'ins' | 'gen'): string {
  const folded = name.trim().toLowerCase();
  if (folded.startsWith('caldus')) return grammaticalCase === 'ins' ? 'Caldusem' : 'Calduse';
  if (folded.startsWith('mara') || folded === 'mary') return grammaticalCase === 'ins' ? 'Marou' : 'Mary';
  if (folded.startsWith('nib')) return grammaticalCase === 'ins' ? 'Nibem' : 'Niba';
  if (folded.startsWith('rell')) return grammaticalCase === 'ins' ? 'Relkem' : 'Rella';
  return name.trim();
}

function localizeTalkTopic(topic: string): string {
  const folded = topic.trim().toLowerCase();
  const topics: Record<string, string> = {
    'the bell warden': 'Strážci zvonu',
    'the shrine bell': 'chrámovém zvonu',
    'the stolen shrine bell': 'ukradeném chrámovém zvonu',
    'the green hand tolls': 'mýto Zelené ruky',
    'the green hand toll': 'mýto Zelené ruky',
    'the green hand courier': 'běžci Zelené ruky',
    'ending the green hand brass war': 'ukončení mosazné války Zelené ruky',
    'the echo ward': 'Ozvěnové stráži',
    'the toll price': 'ceně mýta',
  };
  return topics[folded] ?? topic.trim();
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
