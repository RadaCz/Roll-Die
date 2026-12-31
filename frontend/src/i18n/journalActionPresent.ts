import { englishAuthoredActionLabel, type Locale } from '../i18n';
import chapterCatalog from '../../../localization/chapter_one_display.json';
import { CREATURE_CS, displayCreature, displayLocation, displayInventoryLabel } from './gameDisplay';

const LOCATION_KEYS = Object.keys(chapterCatalog.locations);

const CONVERSATION_ACTION_ALIASES: Array<{ pattern: RegExp; labelKey: string }> = [
  { pattern: /^talk to caldus about the bell warden$/i, labelKey: 'Tell Caldus the Warden fell' },
  { pattern: /^talk to caldus about the vault(?: of echoes)?$/i, labelKey: 'Ask Caldus about the Vault' },
  { pattern: /^talk to caldus about the bandit ledger$/i, labelKey: 'Show the bandit ledger to Caldus' },
  { pattern: /^talk to caldus about the brass manifests$/i, labelKey: 'Show Caldus the brass manifests' },
  { pattern: /^talk to caldus about the crate seals$/i, labelKey: 'Show Caldus the broken-moon crate seals' },
  { pattern: /^talk to caldus about the river seals$/i, labelKey: 'Show Caldus the river silt seals' },
  { pattern: /^talk to caldus about the silt-heart stilled$/i, labelKey: 'Tell Caldus the silt-heart stilled' },
  { pattern: /^talk to caldus about ending the green hand brass war$/i, labelKey: 'Close the Green Hand war with Caldus' },
  { pattern: /^talk to caldus about the echo ward$/i, labelKey: 'Ask Caldus about the Echo Ward' },
  { pattern: /^ask caldus about the green hand tolls$/i, labelKey: 'Ask Caldus about the Green Hand tolls' },
  { pattern: /^ask caldus about the market brass rumor$/i, labelKey: 'Ask Caldus about the market brass rumor' },
  { pattern: /^ask caldus about the vault tag$/i, labelKey: 'Ask Caldus about the vault shrine tag' },
  { pattern: /^ask caldus about the echo ward$/i, labelKey: 'Ask Caldus about the Echo Ward' },
  { pattern: /^tell caldus how you quelled the ferry silt breach$/i, labelKey: 'Tell Caldus the ferry is quiet' },
  { pattern: /^ask caldus about the snapped ferry lantern$/i, labelKey: 'Ask Caldus about the snapped ferry lantern' },
  { pattern: /^tell caldus pilgrims can walk without a lantern$/i, labelKey: 'Tell Caldus pilgrims can walk without a lantern' },
  { pattern: /^ask caldus about the kobold threat under the ferry stones$/i, labelKey: 'Ask Caldus about the ferry threat' },
  { pattern: /^ask nib about the shrine bell;\s*persuade$/i, labelKey: 'Persuade Nib' },
  { pattern: /^ask nib about the shrine bell;\s*bluff$/i, labelKey: 'Bluff Nib' },
  { pattern: /^ask nib about the shrine bell;\s*threaten$/i, labelKey: 'Threaten Nib' },
  { pattern: /^trade the shrine goods ledger to nib for the shrine bell$/i, labelKey: 'Trade the bandit ledger for the shrine bell' },
  { pattern: /^confront nib with the broken-moon brass token$/i, labelKey: 'Confront Nib with the broken-moon token' },
  { pattern: /^present the echo warning charm$/i, labelKey: 'Present the Echo warning charm to Caldus' },
  { pattern: /^ask about the pilgrim hush$/i, labelKey: 'Give the pilgrim hush-sign at the ledger' },
  { pattern: /^talk to mara about the river crossing$/i, labelKey: 'Talk to Mara about the river crossing' },
];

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
  const folded = trimmed.toLocaleLowerCase('cs');
  for (const key of LOCATION_KEYS) {
    const entry = (chapterCatalog.locations as Record<string, string | Record<string, string>>)[key];
    const labels = typeof entry === 'string' ? [entry] : Object.values(entry);
    for (const label of labels) {
      const bareLabel = label.replace(/^(?:do|na|k|v|ve|u)\s+/i, '');
      if (label.toLocaleLowerCase('cs') === folded || bareLabel.toLocaleLowerCase('cs') === folded) {
        return key;
      }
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
    const target = searchMatch[2].trim();
    if (/^(?:the\s+)?brass manifests$/i.test(target)) {
      return 'Prohledat mosazné manifesty';
    }
    if (/^(?:the\s+)?crate seals$/i.test(target)) {
      return 'Prohlédnout pečeti na bedně';
    }
    const placeKey = resolveLocationToken(target);
    const verb = searchMatch[1].toLowerCase() === 'explore' ? 'Prozkoumat' : 'Prohledat';
    return `${verb}: ${displayLocation(placeKey, locale)}`;
  }

  // ScenePackage keeps authored intent in English, but these Chapter One
  // investigation beats are shown as journal actions as well. Keep the
  // player-facing action label localized even when the event predates the
  // newer catalog-label path.
  if (folded === 'inspect the wet footprints' || folded === 'study the wet footprints') {
    return 'Prozkoumat mokré stopy';
  }
  if (folded === 'inspect the brass token in the silt' || folded === 'study the brass token in the silt') {
    return 'Prozkoumat mosazný žeton v bahně';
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

  const travelMatch =
    raw.match(/^travel\s+to\s+(.+)$/i)
    ?? raw.match(/^go\s+to\s+(.+)$/i)
    ?? raw.match(/^cestov(?:at|uji|uju)\s+(?:do|na|k)\s+(.+)$/i)
    ?? raw.match(/^cestuj\s+(?:do|na|k)\s+(.+)$/i);
  if (travelMatch) {
    const placeKey = resolveLocationToken(travelMatch[1]);
    const named = displayLocation(placeKey, locale);
    if (named !== placeKey) return `Cesta: ${named}`;
    const foldedPlace = travelMatch[1].trim().toLowerCase();
    if (foldedPlace.includes('tábora banditů') || foldedPlace.includes('tabora banditu')) {
      return 'Cesta: Tábor loupežníků';
    }
    return `Cesta: ${named}`;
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
  const askMatch = raw.match(/^ask\s+(.+?)\s+about\s+(.+)$/i)
    ?? raw.match(/^ask\s+about\s+(.+)$/i)
    ?? raw.match(/^zeptat\s+se\s+na\s+(.+)$/i);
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
  if (folded === 'claim the shrine pilgrim favor' || folded === 'claim the pilgrim favor') {
    return 'Vyzvednout poutnický dar u Nibova stánku';
  }
  if (folded === 'persuade rell to drop the toll') {
    return 'Přesvědčit Rella, ať pustí mýto';
  }
  if (folded === 'persuade vex to stop the brass wagons') {
    return 'Přesvědčit Vexe, ať zastaví mosazné vozy';
  }
  if (folded === 'negotiate a deal about the green hand brass') {
    return 'Domluvit obchod o mosazi Zelené ruky';
  }
  if (folded === 'pay the scavengers off') {
    return 'Vyplatit sběrače';
  }
  if (folded === 'investigate the crate seals' || folded === 'search the crate seals') {
    return 'Prohlédnout pečeti na bedně';
  }
  if (folded === 'disarm the glyph trap') {
    return 'Zneškodnit glyfovou past';
  }
  if (folded === 'bind the echo ward') {
    return 'Svázat Ozvěnovou stráž';
  }
  if (folded === 'silence the echo ward with intimidation') {
    return 'Umlčet Ozvěnovou stráž zastrašením';
  }
  if (folded === 'attack the echo ward' || folded === 'attack echo ward') {
    return 'Útok: Ozvěnová stráž';
  }
  const asiMatch = raw.match(/^Zvyš\s+(Síla|Obratnost|Odolnost|Inteligence|Moudrost|Charisma)(?:\s+a\s+(Síla|Obratnost|Odolnost|Inteligence|Moudrost|Charisma))?\s+o\s+([12])$/i);
  if (asiMatch) {
    const first = asiMatch[1] === 'Síla' ? 'Sílu' : asiMatch[1];
    if (asiMatch[2]) {
      const second = asiMatch[2] === 'Síla' ? 'Sílu' : asiMatch[2];
      return `Zvyš ${first} a ${second} o ${asiMatch[3]}`;
    }
    return `Zvyš ${first} o ${asiMatch[3]}`;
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
  const [baseTopic, approach] = topic.split(/\s*;\s*/, 2);
  const folded = baseTopic.trim().toLowerCase();
  const topics: Record<string, string> = {
    'the bell warden': 'Strážci zvonu',
    "the warden's tolls": 'mýtu Strážce',
    'the shrine bell': 'chrámovém zvonu',
    'the stolen shrine bell': 'ukradeném chrámovém zvonu',
    'the green hand tolls': 'mýto Zelené ruky',
    'the green hand toll': 'mýto Zelené ruky',
    'the green hand courier': 'běžci Zelené ruky',
    'ending the green hand brass war': 'ukončení mosazné války Zelené ruky',
    'the vault of echoes': 'Komnatě ozvěn',
    'the echo ward': 'Ozvěnové stráži',
    'the toll price': 'ceně mýta',
    'crate hush price': 'cenu za umlčení bedny',
    'the crate hush price': 'cenu za umlčení bedny',
  };
  const localized = topics[folded] ?? baseTopic.trim();
  const approachLabels: Record<string, string> = {
    persuade: 'přesvědčovat',
    bluff: 'blafovat',
    threaten: 'zastrašovat',
  };
  const localizedApproach = approach ? approachLabels[approach.trim().toLowerCase()] : undefined;
  return localizedApproach ? `${localized} — ${localizedApproach}` : localized;
}

/** Play/journal chip label — presentJournalAction plus scene t() fallback for CS commands. */
export function presentJournalActionLabel(
  action: string,
  locale: Locale,
  translate: (key: string) => string,
): string {
  const raw = action.trim();
  if (locale === 'en') {
    const authoredEn = englishAuthoredActionLabel(raw);
    if (authoredEn) return authoredEn;
  }
  // ScenePackage NPC actions are stored in English, but many of them also have
  // an authored catalog label in i18n. Prefer that exact label before the
  // generic presenter parses the topic. This keeps the journal and the action
  // chip on one conversation contract (for example, both must say "mosazný
  // žeton", never the raw English topic "the brass token"). Travel and other
  // open-intent actions intentionally keep their established presenter below.
  if (/^(?:ask|talk|speak|tell|present|trade|confront)\s/i.test(raw)) {
    const authoredKey = raw.charAt(0).toUpperCase() + raw.slice(1);
    const aliasKey = CONVERSATION_ACTION_ALIASES.find(({ pattern }) => pattern.test(raw))?.labelKey;
    for (const candidate of [aliasKey, authoredKey]) {
      if (!candidate) continue;
      const authoredLabel = translate(candidate);
      if (authoredLabel !== candidate) return authoredLabel;
    }
  }
  const presented = presentJournalAction(raw, locale);
  const key = presented.charAt(0).toUpperCase() + presented.slice(1);
  const chipLabel = translate(key);
  if (chipLabel !== key) return chipLabel;
  return presented;
}
