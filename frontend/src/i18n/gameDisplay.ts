import type { Locale } from '../i18n';
import { localizeCombatRangeDenialLine } from '../combat/combatRangeDenialJournal';
import chapterCatalog from '../../../localization/chapter_one_display.json';
import { canonicalSpellNameCs } from '../spells/spellDisplay';

type LocationEntry = string | {
  nom: string;
  gen?: string;
  gen_cs?: string;
  loc?: string;
  acc?: string;
  ins?: string;
  dat?: string;
  in_cs?: string;
};

function locationNom(key: string): string {
  const entry = (chapterCatalog.locations as Record<string, LocationEntry>)[key];
  if (!entry) return key;
  return typeof entry === 'string' ? entry : entry.nom;
}

/** Canonical engine location id → Czech display label (UI only). Synced with localization/chapter_one_display.json */
export const LOCATION_CS: Record<string, string> = Object.fromEntries(
  Object.keys(chapterCatalog.locations).map(key => [key, locationNom(key)]),
);

const LOCATION_SHORT: Record<string, { en: string; cs: string }> = {
  'The Whispering Cellar': { en: 'Cellar', cs: 'Sklep' },
  'The Sunken Corridor': { en: 'Corridor', cs: 'Chodba' },
  'The Shrine of the Forgotten': { en: 'Shrine', cs: 'Svatyně' },
  'The Goblin Market': { en: 'Market', cs: 'Trh' },
  'The Bandit Camp': { en: 'Camp', cs: 'Tábor' },
  'The Vault of Echoes': { en: 'Vault', cs: 'Ozvěny' },
  'The Forgotten Crypt': { en: 'Crypt', cs: 'Krypta' },
  'The Underground River': { en: 'River', cs: 'Řeka' },
  "The Bell Warden's Pit": { en: 'Pit', cs: 'Jáma' },
  'The Moonbroken Landing': { en: 'Landing', cs: 'Přístaviště' },
  'The Soft Ledger Cut': { en: 'Ledger Cut', cs: 'Měkký výřez' },
  'The North Brass Yard': { en: 'Brass Yard', cs: 'Mosazný dvůr' },
  'The Broken Moon Wharf': { en: 'Broken Moon Wharf', cs: 'Molo zlomeného měsíce' },
};

/** Canonical engine creature id → Czech display label. Synced with localization/chapter_one_display.json */
export const CREATURE_CS: Record<string, string> = {
  ...(chapterCatalog.creatures as Record<string, string>),
  'bandit captain': 'Velitel loupežníků',
  'Bandit captain': 'Velitel loupežníků',
  'Alerted bandit captain': 'Poplachovaný velitel loupežníků',
  Shadow: 'Stín',
  'Echo Ward': 'Ozvěnová stráž',
};

const CREATURE_GEN_CS: Record<string, string> = {
  'Koboldí záškodník': 'Koboldího záškodníka',
  'Poplachovaný velitel loupežníků': 'Poplachovaného velitele loupežníků',
  'Velitel loupežníků': 'Velitele loupežníků',
  Stín: 'Stínu',
  'Strážce zvonu': 'Strážce zvonu',
  'Ozvěnová stráž': 'Ozvěnové stráže',
};

// Match a complete creature name once. In particular, "orc" is not a part
// of "force", and the shorter Goblin alias must not retranslate "Gobliní".
const sceneNames = new Map(Object.entries(CREATURE_CS).map(([name, label]) => [name.toLowerCase(), label]));
for (const [location, label] of Object.entries(LOCATION_CS)) {
  sceneNames.set(location.toLowerCase(), label);
  sceneNames.set(location.replace(/^The /, '').toLowerCase(), label);
}
const sceneNamePattern = new RegExp(
  '(^|[^\\p{L}\\p{N}_])('
    + [...sceneNames.keys()].sort((a, b) => b.length - a.length)
      .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    + ')(?![\\p{L}\\p{N}_])',
  'giu',
);

const ITEM_LABEL_CS: Record<string, string> = {
  shortsword: 'krátký meč',
  'shortsword +1': 'krátký meč +1',
  longsword: 'dlouhý meč',
  longbow: 'dlouhý luk',
  dagger: 'dýka',
  mace: 'palcát',
  rapier: 'rapír',
  'healing potion': 'léčivý lektvar',
  "traveler's clothes": 'cestovní oblečení',
  'leather armor': 'kožená zbroj',
  'shrine bell': 'chrámový zvon',
  'echo shard': 'střep ozvěny',
  shield: 'štít',
  shortbow: 'krátký luk',
  'light crossbow': 'lehká kuše',
  'heavy crossbow': 'těžká kuše',
  handaxe: 'ruční sekera',
  spear: 'kopí',
  javelin: 'oštěp',
  quarterstaff: 'hůl',
  'studded leather': 'kůže s cvočky',
  'scale mail': 'šupinová zbroj',
  'chain mail': 'kroužková zbroj',
  "artisan's tools": 'řemeslnické nářadí',
  'common clothes': 'obyčejné oblečení',
  'iron pot': 'železný hrnec',
  shovel: 'lopata',
  'pouch with 10 gp': 'měšec s 10 zl',
  ...(chapterCatalog.items as Record<string, string>),
};

const WEAPON_INSTRUMENTAL_CS: Record<string, string> = {
  shortsword: 'krátkým mečem',
  'shortsword +1': 'krátkým mečem +1',
  longsword: 'dlouhým mečem',
  longbow: 'dlouhým lukem',
  dagger: 'dýkou',
  mace: 'palcátem',
  rapier: 'rapírem',
};

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

export function displayLocation(canonical: string, locale: Locale): string {
  if (locale !== 'cs') return canonical;
  return LOCATION_CS[canonical] ?? canonical;
}

function locationCatalogEntry(canonical: string): LocationEntry | undefined {
  const locations = chapterCatalog.locations as Record<string, LocationEntry>;
  return locations[canonical] ?? locations[`The ${canonical}`];
}

export function displayLocationGen(canonical: string, locale: Locale): string {
  if (locale !== 'cs') return canonical;
  const entry = locationCatalogEntry(canonical.trim());
  if (!entry) return displayLocation(canonical, locale);
  if (typeof entry === 'string') return entry;
  if (entry.gen_cs) return entry.gen_cs;
  const gen = entry.gen?.trim();
  if (!gen) return entry.nom;
  return gen[0].toUpperCase() + gen.slice(1);
}

function rewriteCsStoredPlaceCases(line: string): string {
  const locations = chapterCatalog.locations as Record<string, LocationEntry>;
  let output = line;
  const entries = Object.entries(locations)
    .map(([canonical, entry]) => {
      const nom = typeof entry === 'string' ? entry : entry.nom;
      return { canonical, nom, gen: displayLocationGen(canonical, 'cs') };
    })
    .filter(entry => entry.nom && entry.gen && entry.nom !== entry.gen)
    .sort((left, right) => right.nom.length - left.nom.length);
  for (const entry of entries) {
    output = output.split(`Cestuješ do místa ${entry.nom}`).join(`Cestuješ do ${entry.gen}`);
    output = output.split(`od ${entry.nom}`).join(`od ${entry.gen}`);
  }
  for (const [nom, gen] of Object.entries(CREATURE_GEN_CS).sort((left, right) => right[0].length - left[0].length)) {
    output = output.replace(new RegExp(`od ${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'gu'), `od ${gen}`);
  }
  const placeIns = Object.entries(locations)
    .map(([canonical, entry]) => {
      if (typeof entry === 'string' || !entry.in_cs) return null;
      return { canonical, nom: entry.nom, inCs: entry.in_cs };
    })
    .filter((entry): entry is { canonical: string; nom: string; inCs: string } => Boolean(entry))
    .sort((left, right) => right.canonical.length - left.canonical.length);
  for (const entry of placeIns) {
    const headed = entry.inCs[0].toUpperCase() + entry.inCs.slice(1);
    output = output.split(`V ${entry.canonical}`).join(headed);
    output = output.split(`v ${entry.canonical}`).join(entry.inCs);
    output = output.split(`V ${entry.nom}`).join(headed);
    output = output.split(`v ${entry.nom}`).join(entry.inCs);
  }
  return output
    .replace(/Táboře banditů/g, 'Táboře loupežníků')
    .replace(/Táborem banditů/g, 'Táborem loupežníků')
    .replace(/Tábora banditů/g, 'Tábora loupežníků')
    .replace(/Tábor banditů/g, 'Tábor loupežníků');
}

export function displayLocationShort(canonical: string, locale: Locale): string {
  const short = LOCATION_SHORT[canonical];
  if (short) return short[locale];
  const full = displayLocation(canonical, locale);
  if (locale !== 'cs') return full.replace(/^The /, '').replace(/'/g, '');
  return full;
}

export function displayArrivalBeat(beat: string, locale: Locale): string {
  if (locale !== 'cs' || !beat.trim()) return beat;
  const mapped = (chapterCatalog as { arrival_beats_cs?: Record<string, string> }).arrival_beats_cs?.[beat.trim()];
  if (mapped) return mapped;
  return presentKnownNarrationLine(beat, locale);
}

/** Localized label for the read-only, engine-authored choice summaries in scene context. */
export function displaySceneApproachesHeading(locale: Locale): string {
  return locale === 'cs' ? 'Možnosti postupu' : 'Ways forward';
}

export function displayCreature(name: string, locale: Locale): string {
  if (locale !== 'cs') return name;
  return CREATURE_CS[name] ?? CREATURE_CS[name.trim()] ?? name;
}

function creatureGenitive(name: string): string {
  return CREATURE_GEN_CS[name] ?? name;
}

function localizeClassFeatureNames(features: string): string {
  return features
    .split(/\s*,\s*/)
    .map(name => {
      const mapped = {
        'action surge': 'Akční vlna',
        'extra attack': 'Extra útok',
        'second wind': 'Druhý dech',
      }[name.trim().toLowerCase()];
      return mapped ?? localizeMechanicsLine(name.trim(), 'cs');
    })
    .join(', ');
}

function localizeAbilityName(ability: string): string {
  return {
    strength: 'Sílu',
    dexterity: 'Obratnost',
    constitution: 'Odolnost',
    intelligence: 'Inteligenci',
    wisdom: 'Moudrost',
    charisma: 'Charisma',
  }[ability.toLowerCase()] ?? ability;
}

/** SRD encounter planner monster id — generic Czech labels, not campaign combat names. */
const ENCOUNTER_PLANNER_MONSTER_CS: Record<string, string> = {
  kobold: 'Kobold',
  goblin: 'Goblin',
  wolf: 'Vlk',
  bandit: 'Bandita',
  ghoul: 'Ghúl',
  ogre: 'Obr',
};

export function displayEncounterPlannerMonster(id: string, locale: Locale): string {
  if (locale !== 'cs') {
    const trimmed = id.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return ENCOUNTER_PLANNER_MONSTER_CS[normalizeKey(id)] ?? id;
}

export function displayInventoryLabel(canonical: string, locale: Locale): string {
  if (locale !== 'cs') return canonical;
  const key = normalizeKey(canonical);
  return ITEM_LABEL_CS[key] ?? canonical;
}

export function displaySpell(name: string, locale: Locale): string {
  if (locale !== 'cs') return name;
  return canonicalSpellNameCs(name);
}

/** Weapon label from resolution beats (may include “thrown …” or English item keys). */
export function displayWeaponLabel(weapon: string, locale: Locale): string {
  if (locale !== 'cs') return weapon;
  const trimmed = weapon.trim();
  if (/^your weapon$/i.test(trimmed)) return 'tvoje zbraň';
  const thrown = /^thrown\s+/i.test(trimmed);
  const core = thrown ? trimmed.replace(/^thrown\s+/i, '') : trimmed;
  const label = displayInventoryLabel(core, locale);
  if (thrown) return `hozená ${label}`;
  return label;
}

const ABILITY_ABBREV_CS: Record<string, string> = {
  strength: 'SIL',
  dexterity: 'OBR',
  constitution: 'ODL',
  intelligence: 'INT',
  wisdom: 'MDR',
  charisma: 'CHA',
};

export function displayAbilityAbbrev(ability: string | undefined, locale: Locale): string {
  if (!ability?.trim()) return '';
  if (locale !== 'cs') return ability;
  const key = ability.trim().toLowerCase();
  return ABILITY_ABBREV_CS[key] ?? ability;
}

function combatResultCs(result: string): string {
  const lower = result.toLowerCase();
  if (lower.includes('critical hit')) return 'kritický zásah';
  if (lower.includes('critical miss')) return 'kritické minutí';
  if (lower.includes('miss')) return 'minutí';
  if (lower.includes('hit')) return 'zásah';
  return result;
}

/** Exact engine event and discovery lines → Czech (presentation only; DB stays EN). */
const DISCOVERY_BODY_CS: Record<string, string> = {
  'You do not know Guidance — try crossing without the spell or use another approach.': 'Kouzlo Guidance neznáš — zkus přejít bez něj nebo zvol jiný postup.',
  'You do not know Guidance — force the chains without the spell or choose another approach.': 'Kouzlo Guidance neznáš — zkus vynutit řetězy bez něj nebo zvol jiný postup.',
  'Secure the ferry chain': 'Zajistit přívozní řetěz',
  'Secure the ferry chain with Guidance': 'Zajistit přívozní řetěz Vedením',
  'Carefully balance along the chain': 'Opatrně přejít po řetězu',
  'Balance the ferry chain with Guidance': 'Přejít přívozní řetěz Vedením',
  'Part the water with the Echo shard': 'Rozestoupit vodu střepem ozvěny',
  'Follow the waterway to the Underground River': 'Následovat tok vody do Podzemní řeky',
  "Rustic hospitality — Mara's bond eases the waterway stalker's lash (Dexterity / Perception DC −2 when you face it).":
    'Lidová pohostinnost — Marino pouto zmírňuje úder vodního otravce (ST Obratnost / Vnímání −2 při střetu).',
  "Temple shelter — the shrine's network remembers the thief's route.":
    'Útočiště chrámu — síť svatyně si pamatuje trasu zloděje.',
  "Your underworld contact confirms the bell passed through Nib's stall.":
    'Kontakt z podsvětí potvrzuje, že zvon prošel Nibovým stánkem.',
  "Vault lore — the Warden's toll and the Bell Chorus are inscribed in the echoing stone.":
    'Nauka o kryptě — mýto Strážce a Sbor zvonů jsou vyryté v kameni plném ozvěn.',
  'Military bearing — camp layout softens sneaking past sentries (Stealth DC −2 while that layout holds).':
    'Vojenský postoj — uspořádání tábora usnadňuje proplížení kolem stráží (ST Plížení −2, dokud plán platí).',
  "Hermit insight — the river's broken chain softens Athletics / Acrobatics crossings (DC −2 while that memory holds).":
    'Poustevnický vhled — zlomený říční řetěz usnadňuje přechody Atletikou / Akrobacií (ST −2, dokud vzpomínka trvá).',
  "The vault's first descent tests every pilgrim. A kobold scout darts from the bell-chains — the vault still defends itself.":
    'První sestup do krypty prověří každého poutníka. Z řetězů zvonů vyrazí koboldí průzkumník — krypta se stále brání.',
  'A singed bounty notice offers gold for proof that bandits fenced shrine goods to the Goblin Market.':
    'Ohořelý plakát nabízí zlato za důkaz, že loupežníci prodávali chrámové zboží na Gobliním trhu.',
  "Mara's pilgrim pier ferry tip.":
    'Marino doporučení k poutnickému molu.',
  'A nameless sarcophagus lid bears claw marks from the inside. An echo shard glows behind brittle warding magic — you cannot simply grab it.':
    'Víko bezejmenného sarkofágu nese stopy drápů zevnitř. Za křehkou ochrannou magií září střep ozvěny — nemůžeš ho jen tak popadnout.',
  'An echo shard glows behind a cracked sarcophagus, sealed by brittle warding magic — you cannot simply grab it.':
    'Za prasklým sarkofágem září střep ozvěny, uzavřený křehkou ochrannou magií — nemůžeš ho jen tak popadnout.',
  'A failed Athletics attempt leaves the chain loose without damage. A balancing slip costs 1d6 damage.': 'Neúspěšný pokus Atletikou nechá řetěz volný, ale nezpůsobí zranění. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Your last attempt left the chain loose; Mara will remember the setback. A balancing slip costs 1d6 damage.': 'Po posledním pokusu zůstal řetěz volný; Mara si nezdar zapamatuje. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Athletics miss costs no HP; if unassisted, one retry with Guidance remains. Balance slip costs 1d6 HP.': 'Neúspěch Atletikou neubere životy; pokud neuspěješ bez Vedení, zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Athletics miss costs no HP; if unassisted, one retry with Guidance remains. Balance slip costs 1d6 HP. Echo shard: consumed if used.': 'Neúspěch Atletikou neubere životy; pokud neuspěješ bez Vedení, zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
  'Athletics miss with active Guidance costs no HP; this approach is spent. Balance slip costs 1d6 HP.': 'Neúspěch Atletikou s aktivním Vedením neubere životy; tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Athletics miss with active Guidance costs no HP; this approach is spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.': 'Neúspěch Atletikou s aktivním Vedením neubere životy; tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
  'Athletics miss costs no HP; this approach is spent. Balance slip costs 1d6 HP.': 'Neúspěch Atletikou neubere životy a tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Athletics miss costs no HP; this approach is spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.': 'Neúspěch Atletikou neubere životy a tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
  'Chain loose; one Guidance retry remains. Balance slip costs 1d6 HP.': 'Řetěz zůstává volný; zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Chain loose; one Guidance retry remains. Balance slip costs 1d6 HP. Echo shard: consumed if used.': 'Řetěz zůstává volný; zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
  'Chain loose; Athletics spent. Balance slip costs 1d6 HP.': 'Řetěz zůstává volný; Atletika už další pokus nemá. Uklouznutí při balancování způsobí zranění za 1k6.',
  'Chain loose; Athletics spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.': 'Řetěz zůstává volný; Atletika už další pokus nemá. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
  'The ferry chain is already secured to the stone.': 'Řetěz přívozu už je připevněný ke kameni.',
  'The crossing is already open; lashing the ferry again will not change it.': 'Přechod už je otevřený; další přivazování řetězu nic nezmění.',
  'You lash the chain to a cracked pillar. The current still whispers, but the ferry line holds.': 'Přivážeš řetěz k popraskanému sloupu. Proud dál ševelí, ale cesta přes vodu drží.',
  'The secured crossing opens a safer path toward the Forgotten Crypt — Mara will want to hear this.': 'Zajištěný přechod otevírá bezpečnější cestu do Zapomenuté krypty — Mara se o tom bude chtít dozvědět.',
  'Your knot slips in the wet dark. You pull back soaked and shaken — the chain is still loose in the current.': 'Uzel ti v mokré tmě povolí. Stáhneš se promočený a otřesený; řetěz zůstává v proudu volný.',
  'The chain is still loose. Adjust the knot and try again, or choose another way across — Mara will remember that the ferry fought you.': 'Řetěz zůstává volný. Uprav uzel a zkus to znovu, nebo zvol jinou cestu přes vodu — Mara si zapamatuje, že přívoz vzdoroval.',
  'Another unassisted Athletics attempt will not hold the chain. Use Guidance once, balance across at 1d6 risk, or use an Echo shard if you carry one.': 'Další pokus bez Vedení řetěz neudrží. Použij jednou Vedení, přejdi přes řetěz s rizikem zranění za 1k6, nebo použij střep ozvěny, pokud ho máš.',
  'The Athletics approach is spent. Balance across at 1d6 risk or use an Echo shard if you carry one.': 'Atletika už další pokus nemá. Přejdi po řetězu s rizikem zranění za 1k6, nebo použij střep ozvěny, pokud ho máš.',
  'The chain is still loose. One Athletics retry with Guidance remains; a miss spends that approach. Balance across at 1d6 risk or use an Echo shard if you carry one. Mara will remember the setback.': 'Řetěz zůstává volný. Zbývá jeden pokus Atletikou s Vedením; neúspěch tento postup vyčerpá. Přejít řetěz můžeš s rizikem zranění za 1k6, případně použij střep ozvěny, pokud ho máš. Mara si nezdar zapamatuje.',
  'The chain is still loose. This Athletics approach is spent. Balance across at 1d6 risk or use an Echo shard if you carry one. Mara will remember the setback.': 'Řetěz zůstává volný. Atletika už další pokus nemá. Přejít řetěz můžeš s rizikem zranění za 1k6, případně použij střep ozvěny, pokud ho máš. Mara si nezdar zapamatuje.',
  'Athletics check: a miss leaves the chain loose without damage; you may try again. Success secures a safer crossing.': 'Atletika: neúspěch nechá řetěz volný, ale nezpůsobí zranění; můžeš to zkusit znovu. Úspěch zajistí bezpečnější přechod.',
  'Guidance adds 1d4 to Athletics and requires concentration; a miss leaves the chain loose without damage, success secures a safer crossing.': 'Vedení přidá k Atletice 1k4 a vyžaduje soustředění; neúspěch nechá řetěz volný bez zranění, úspěch zajistí bezpečnější přechod.',
  'An unassisted miss costs no HP; one retry with Guidance remains. A guided miss spends Athletics.': 'Neúspěch bez Vedení tě nezraní; zbývá jeden pokus s Vedením. Neúspěch s Vedením Atletiku vyčerpá.',
  'A miss with active Guidance costs no HP; this Athletics attempt is spent.': 'Neúspěch s aktivním Vedením tě nezraní; tento pokus Atletikou je vyčerpaný.',
  'A miss loosens the knot without HP loss; this Athletics attempt is spent.': 'Neúspěch povolí uzel, ale nevezme životy; tento pokus Atletikou je vyčerpaný.',
  'One retry with Guidance remains (+1d4; concentration). A miss spends Athletics.': 'Zbývá jeden pokus s Vedením (+1k4; soustředění). Neúspěch Atletiku vyčerpá.',
  'Guidance adds 1d4 and uses concentration. A miss spends Athletics.': 'Vedení přidá 1k4 a vyžaduje soustředění. Neúspěch Atletiku vyčerpá.',
  'Acrobatics check crosses without securing the chain; a slip deals 1d6 damage. You can try again or choose another way.': 'Akrobacií přejdeš bez zajištění řetězu; uklouznutí způsobí zranění za 1k6. Můžeš to zkusit znovu nebo zvolit jinou cestu.',
  'Guidance adds 1d4 to Acrobatics and requires concentration; a slip still deals 1d6 damage.': 'Vedení přidá k Akrobacii 1k4 a vyžaduje soustředění; uklouznutí přesto způsobí zranění za 1k6.',
  'No check is needed; the Echo shard is consumed to open the crossing.': 'Není třeba házet; střep ozvěny se spotřebuje a otevře přechod.',
  'You already balanced across the ferry chain — the crypt route is open to you.': 'Po řetězu už jsi přešel — cesta do krypty je otevřená.',
  'The crossing is already yours; another balance attempt will not change it.': 'Přechod už máš za sebou; další pokus o přechod nic nezmění.',
  'You edge along the slick links and reach the far stones without lashing the ferry down.': 'Opatrně přejdeš po kluzkých článcích a dostaneš se na protější břeh, aniž bys řetěz zajišťoval.',
  'The crypt side is reachable — Mara will recognize a careful crossing when she sees you dry.': 'Cesta ke kryptě je volná — Mara pozná, že ses dostal na druhý břeh bezpečně.',
  'You haul yourself back to the near bank. You can try the balance again, secure the chain with Athletics, or find another way.': 'Vytáhneš se zpět na bližší břeh. Můžeš přechod zkusit znovu, zajistit řetěz Atletikou, nebo najít jinou cestu.',
  'You haul yourself back to the near bank. You can retry the balance (each slip deals 1d6 damage) or secure the chain with Athletics.': 'Vytáhneš se zpět na bližší břeh. Můžeš přechod zkusit znovu (každé uklouznutí způsobí zranění za 1k6) nebo zajistit řetěz Atletikou.',
  'You haul yourself back to the near bank. Retry the balance (each slip deals 1d6 damage) or use your one Guidance retry.': 'Vytáhneš se zpět na bližší břeh. Zkus znovu balancovat (každé uklouznutí způsobí zranění za 1k6), nebo jednou použij Vedení.',
  'You haul yourself back to the near bank. Retry the balance (each slip deals 1d6 damage) or spend an Echo shard.': 'Vytáhneš se zpět na bližší břeh. Zkus znovu balancovat (každé uklouznutí způsobí zranění za 1k6), nebo spotřebuj střep ozvěny.',
  'You haul yourself back to the near bank. You can retry the balance; each slip deals 1d6 damage.': 'Vytáhneš se zpět na bližší břeh. Můžeš zkusit přechod znovu; každé uklouznutí způsobí zranění za 1k6.',
  "The shard's resonance already parted this stretch — the insight is spent.": 'Ozvěna střepu už tuto část řeky rozestoupila — jeho síla je vyčerpaná.',
  'The crossing is already open; the echo shard is not needed here.': 'Přechod už je otevřený; střep ozvěny tu nepotřebuješ.',
  'You need an Echo shard in your pack to resonate with the black water.': 'K rezonanci s černou vodou potřebuješ v batohu střep ozvěny.',
  'You press the Echo shard to the ferry links. The water shudders aside in a brief corridor of silence.': 'Přitiskneš střep ozvěny k řetězu přívozu. Voda se zachvěje a na okamžik ustoupí, až vznikne tichá cesta.',
  "The Echo shard crumbles to dust — spent on the crossing rather than the vault's bells.": 'Střep ozvěny se rozpadne na prach — spotřeboval jsi ho na přechod místo na zvony v kryptě.',
  'The crypt side stands clear. Mara will hear how you parted the current.': 'Cesta ke kryptě je volná. Mara se dozví, jak jsi rozestoupil proud.',
  "The ferry chain you secured strains against the current. Water breaks against the anchor stone, but the way across holds.":
    "Řetěz přívozu, který jsi zajistil, se napíná v proudu. Voda se tříští o kotevní kámen, ale cesta na druhý břeh drží.",
  "Water beads on the slick stones where you found your footing. You recognize the narrow way across to the crypt.":
    "Na kluzkých kamenech, kde jsi našel pevnou půdu pod nohama, se třpytí kapky vody. Poznáváš úzkou cestu ke kryptě.",
  "Pale traces of the Echo shard mark the crossing you opened. The black current murmurs beside the path to the crypt.":
    "Bledé stopy střepu ozvěny značí přechod, který jsi otevřel. Černý proud ševelí podél cesty ke kryptě.",
  "The current claws at the broken ferry chain. The stones are still slick where you slipped; the far bank remains out of reach.":
    "Proud lomcuje přetrženým řetězem přívozu. Kameny, na nichž jsi uklouzl, jsou stále kluzké; protější břeh zůstává nedosažitelný.",
  "The Bell Warden has fallen. Its bells are silent; no further battle preparation is needed.":
    "Strážce zvonu padl. Jeho zvony umlkly; další příprava na boj už není potřeba.",
  "The Bell Warden has fallen. The silent bells mark your victory.":
    "Strážce zvonu padl. Umlklé zvony připomínají tvé vítězství.",
  "The Bell Warden has fallen. The pit is quiet.":
    "Strážce zvonu padl. V jámě vládne ticho.",
  "You do not know Detect Magic. The wards remain untouched.":
    "Kouzlo Detekce magie neovládáš. Magické ochrany zůstávají nedotčené.",
  'Fresh tracks cross the dust and lead toward the sunken corridor.':
    'Čerstvé stopy kříží prach a vedou k potopené chodbě.',
  'Fresh tracks cross the wet stone toward the shrine light ahead.':
    'Čerstvé stopy křižují mokrý kámen ke světlu svatyně vpředu.',
  'Wet footprints lead toward a pale light beneath the shrine doors.':
    'Mokré otisky míří k bledému světlu pod dveřmi svatyně.',
  'Cookfire smoke hangs under the cave lip; a ledger scrap flutters by a crate.':
    'Kouř z ohniště visí pod okrajem jeskyně; u bedny vlaje útržek ledgeru.',
  'Hanging bells shiver above a cold spiral pit.':
    'Visící zvony se chvějí nad studenou spirálovou jámou.',
  'Black water still whispers past the stone, but the corridor feels like a road already walked — the shrine light ahead no longer holds the chapter\'s question.':
    'Černá voda stále šeptá kolem kamene, ale chodba už působí jako prošlá cesta — světlo svatyně vpředu už nedrží otázku kapitoly.',
  'Wet stone remembers hurried boots. The shrine light ahead waits for brass that already changed hands.':
    'Mokrý kámen pamatuje spěšné boty. Světlo svatyně vpředu čeká na mosaz, která už změnila majitele.',
  'Fresh draft from the cellar panel cools the flooded passage; wet footprints still trail toward the shrine light ahead.':
    'Čerstvý průvan z panelu sklepa chladí zaplavenou chodbu; mokré stopy stále vedou ke světlu svatyně vpředu.',
  'Hanging bells hang quieter now. The spiral pit remembers the Warden\'s fall, and every echo comes back thinner.':
    'Visící zvony teď zní tišeji. Spirálová jáma pamatuje pád Strážce a každá ozvěna se vrací tenčí.',
  'Broken bells hang from rusted chains. Empty shackles mark where the captive scribe slipped free — the pit rim still waits below.':
    'Rozbité zvony visí na zrezivělých řetězech. Prázdná pouta značí, kde písař unikl — okraj jámy stále čeká dole.',
  'Broken bells hang from rusted chains. A distant scrape answers from the prisoner you left — the Warden\'s pit still waits below.':
    'Rozbité zvony visí na zrezivělých řetězech. Vzdálené škrábání odpovídá z vězně, kterého jsi nechal — jáma Strážce stále čeká dole.',
  'Damp stone amplifies every footstep; the unlocked descent hums like a held breath.':
    'Vlhký kámen zesiluje každý krok; odemčený sestup hučí jako zadržený dech.',
  'Collapsed biers and cracked skulls keep their quiet. The burial rite\'s wrongness feels finished — only dust answers now.':
    'Zřícené márnice a popraskané lebky drží ticho. Křivda pohřebního rituálu působí uzavřeně — teď odpovídá jen prach.',
  'Collapsed biers lean toward the vault route. Cold draft from the unlocked echo chamber stirs bone dust across the floor.':
    'Zřícené márnice se naklánějí k cestě do komnaty. Studený průvan z odemčené ozvěnové síně víří kostní prach po podlaze.',
  'Black water still tugs at your boots, but the current no longer pulls toward an unanswered shrine theft.':
    'Černá voda ti stále tahá za boty, ale proud už netáhne k nezodpovězené krádeži zvonu.',
  'The underground current slides past mossy stone — the shrine bell\'s trail has already left this waterway behind.':
    'Podzemní proud klouže kolem mechovitého kamene — stopa chrámového zvonu už tuhle vodní cestu opustila.',
  'Black water whispers past echoing stone; the current tugs at your boots.':
    'Černá voda šeptá kolem ozvěnovitého kamene; proud ti tahá za boty.',
  'Collapsed biers and cracked skulls remember a burial rite gone wrong.':
    'Zřícené márnice a popraskané lebky pamatují pohřební rituál, který se zvrtl.',
  'Chalk scrapes mark a frantic route down the pit rim — the freed vault scribe passed this way.':
    'Škrábance křídou značí zběsilou cestu po okraji jámy — tudy prošel osvobozený písař z komnaty.',
  'Chalk scrapes mark a frantic route down the pit rim — the freed vault scribe passed this way. Below, the Bell Warden stirs, bells rattling as if searching for a voice that already escaped.':
    'Škrábance křídou značí zběsilou cestu po okraji jámy — tudy prošel osvobozený písař z komnaty. Dole se hýbe Strážce zvonu a zvony řinčí, jako by hledaly hlas, který už unikl.',
  'A second set of chains scrapes somewhere above the pit — the vault prisoner you left behind still answers when the Bell Warden\'s bells toll. The Warden itself stirs in the ring of scorched stone.':
    'Druhá sada řetězů skřípe někde nad jámou — vězeň z komnaty, kterého jsi nechal, stále odpovídá, když Strážce zvoní. Sám Strážce se hýbe v kruhu vypáleného kamene.',
  'The pit is quiet. Shackled bells hang still where the Bell Warden fell.':
    'Jáma je tichá. Spoutané zvony visí nehybně tam, kde padl Strážce zvonu.',
  'Boot prints cross the shrine dust and continue toward a crowded bazaar.':
    'Otisky bot procházejí prachem svatyně a míří k rušnému tržišti.',
  "A trail of copper scales vanishes behind the market's shuttered stalls.":
    'Stopy měděných šupin mizí za zataženými stánky trhu.',
  'Bell scratches mark a spiral path deeper into the vault.':
    'Škrábance od zvonů vyznačují spirálovitou cestu hlouběji do komnaty.',
  'The pit floor is scorched in a ring around a shattered brazier.':
    'Dno jámy je vypálené kruhem kolem rozbitého ohniště.',
  'Bone dust swirls in a draft from deeper niches.':
    'Kostní prach se víří v průvanu z hlubších výklenků.',
  'Cookfire smoke stains the tree line above hidden tents.':
    'Kouř z ohniště kazí obzor nad skrytými stany.',
  'Cold water trails toward a tunnel mouth slick with moss.':
    'Studená voda stéká k ústí chodby pokryté mechem.',
  'Caldus waits by the cracked altar — the brass road from landing to river is broken, and he will close the Green Hand war when you report.':
    'Caldus čeká u popraskaného oltáře — mosazná cesta od přístaviště k řece je zlomená a válku Zelené ruky uzavře, až podáš hlášení.',
  'Caldus keeps the returned bell steady — he named you a quiet hand after the brass war closed, and the shrine favors word and coin over blood.':
    'Caldus drží vrácený zvon pevně — po uzavření mosazné války tě nazval tichou rukou a svatyně dává přednost slovu a minci před krví.',
  'The shrine feels settled after Caldus closed the Green Hand brass war — false tolls and fenced shrine metal are done.':
    'Svatyně působí uklidněně, když Caldus uzavřel mosaznou válku Zelené ruky — falešné mýto i překupnictví chrámového kovu skončily.',
  'Brass-fed memory hums through the niches. An Echo Ward stirs here — study it, reveal it with Detect Magic if you know the spell, or risk the floor glyph blind.':
    'Nikami hučí mosazí živená paměť. Ozvěnová stráž se tu probouzí — prostuduj ji, odhal kouzlem Detekce magie, pokud ho znáš, nebo riskuj glyf na podlaze naslepo.',
  'Echo Ward haunt':
    'Ozvěnová stráž',
  'Echo Ward haunt · warded':
    'Ozvěnová stráž · ochráněná',
  'Echo Ward haunt · tamed':
    'Ozvěnová stráž · zneškodněná',
  'A brass-fed glyph trap rings under the ward. Disarm it with thieves\' tools, Mage Hand, or careful hands before you bind, silence, or fight the haunt.':
    'Pod Ozvěnovou stráží zní mosazí živená glyfová past. Než ozvěnu svážeš, umlčíš nebo vyzveš v boji, zneškodni ji zlodějským nářadím, Mágovou rukou nebo opatrnými rukama.',
  'Study the Echo Ward in the niche — Investigation or Arcana before you touch the glyph trap.':
    'Prostuduj Ozvěnovou stráž ve výklenku — Pátrání nebo Mystika, než se dotkneš glyfové pasti.',
  'Study the haunt, reveal it with Detect Magic if you know the spell, then tame the glyph trap.':
    'Prostuduj přízrak, odhal ho Detekcí magie, pokud kouzlo znáš, a pak zneškodni glyfovou past.',
  'The glyph trap sits on the floor. Do you disarm it, lift it with Mage Hand, pick it with thieves\' tools, or only study the Echo Ward?':
    'Glyfová past leží na podlaze. Zneškodníš ji, zvedneš Mágovou rukou, vypáčíš zlodějským nářadím, nebo nejdřív jen prostuduješ Ozvěnovou stráž?',
  'Disarm the glyph trap — Dexterity, thieves\' tools, or careful magic.':
    'Zneškodni glyfovou past — Obratnost, zlodějské nářadí nebo opatrná magie.',
  'Zkouška (Dexterity) — tvůj pokus dopadne úspěšně.':
    'Zkouška (Obratnost) — tvůj pokus dopadne úspěšně.',
  'Zkouška (Dexterity) dopadne neúspěšně.':
    'Zkouška (Obratnost) dopadne neúspěšně.',
  'A disarmed pressure glyph waits under brass dust. The Echo Ward still hums — bind the pain as warning, silence it, or call the haunt to steel.':
    'Pod mosazným prachem čeká zneškodněný tlakový glyf. Ozvěnová stráž stále hučí — svaž bolest jako varování, umlč ji, nebo povolej přízrak k oceli.',
  'Detect Magic: brass-fed necromantic auras crawl over a pressure glyph on the crypt floor — a haunt bound to memory, not coin.':
    'Detekce magie: po tlakovém glyfu na podlaze krypty lezou nekromantické aury živené mosazí — přízrak spoutaný vzpomínkou, ne mincemi.',
  'You map the Echo Ward fully. Disarm the glyph before you bind or silence the echo — or trigger it and fight the shadow.':
    'Ozvěnovou stráž zmapuješ celou. Než ozvěnu spoutáš nebo umlčíš, zneškodni glyf — nebo ho spusť a bojuj se stínem.',
  "You do not know Detect Magic — the Echo Ward's auras stay unread.":
    'Detekci magie neznáš — aury Ozvěnové stráže zůstávají nepřečtené.',
  "You give Caldus's pilgrim hush-sign. A Soft Ledger runner unbars a chalk side door — not a price cut, a path.":
    'Předáš Caldusovo poutnické znamení ticha. Běžec z Měkkého výřezu odjistí křídové boční dveře — ne slevu, ale cestu.',
  'They name a quiet pier contact who still moves river folk after Green Hand brass cooled — ask Mara about the pilgrim pier when you next need a safe crossing tip.':
    'Jmenují tichý kontakt na molu, který pořád pomáhá říčním lidem po ochlazení mosazi Zelené ruky — až budeš příště potřebovat bezpečný přechod, zeptej se Mary na poutnické molo.',
  'The hush-sign is spent; the side door stays marked on your memory.':
    'Znamení ticha je spotřebované; boční dveře zůstávají zapsané v tvé paměti.',
  'Caldus names the Echo Ward: desecrated shrine brass woke a memory-haunt in the Forgotten Crypt.':
    'Caldus pojmenuje Ozvěnovou stráž: znesvěcená chrámová mosaz probudila paměťového přízraka v Zapomenuté kryptě.',
  'Study the ward (Investigation or Arcana), cast Detect Magic if you know it, disarm its glyph trap with care or Mage Hand, then bind the echo (keep the pain as warning) or silence it (erase the memory). Magic and careful hands matter — not hush gold.':
    'Prostuduj ochranu (Pátrání nebo Mystika), sesli Detekci magie, pokud ji znáš, opatrně nebo Mágovou rukou zneškodni glyfovou past a pak ozvěnu svaž (bolest zůstane varováním), nebo ji umlč (vzpomínka zmizí). Rozhoduje magie a opatrné ruce — ne úplatek za ticho.',
  'Travel to The Forgotten Crypt when ready.':
    'Až budeš připraven, vydej se do Zapomenuté krypty.',
  'The brass echo resists study. You can still attempt to disarm the glyph trap, cast Detect Magic if you know it, or confront the haunt.':
    'Mosazná ozvěna vzdoruje studiu. Pořád můžeš zneškodnit glyfovou past, seslat Detekci magie, pokud ji znáš, nebo se přízraku postavit.',
  'You map the Echo Ward: a brass-fed haunt bound to a pressure glyph on the crypt floor.':
    'Ozvěnovou stráž zmapuješ: mosazí živený přízrak je spoutaný tlakovým glyfem na podlaze krypty.',
  'Disarm the trap before you bind or silence the echo — or trigger it and fight the shadow.':
    'Než ozvěnu spoutáš nebo umlčíš, zneškodni past — nebo ji spusť a bojuj se stínem.',
  'Mage Hand lifts the pressure plate clear of the brass pins.':
    'Mágova ruka zvedne tlakovou desku z mosazných kolíků.',
  'Trained thieves\' tools click the glyph pins safe.':
    'Vycvičené zlodějské nářadí bezpečně odcvakne kolíky glyfu.',
  'Careful fingers still the pressure glyph.':
    'Opatrné prsty znehybní tlakový glyf.',
  'The Echo Ward still hums — bind or silence it.':
    'Ozvěnová stráž stále hučí — svaž ji, nebo umlč.',
  'The glyph flares — a brass-fed shadow tears free from the crypt wall!':
    'Glyf vyšlehne — ze stěny krypty se vyrve mosazí živený stín!',
  'The glyph trap still arms the floor — disarm it or risk triggering the haunt first.':
    'Glyfová past pořád připravuje podlahu — zneškodni ji, nebo riskuj, že přízrak spustíš jako první.',
  'You bind the brass echo into a quiet ward — the pain remains as warning, not a weapon.':
    'Spoutáš mosaznou ozvěnu do tiché ochrany — bolest zůstane varováním, ne zbraní.',
  'Pilgrims will hear a soft brass hum and remember why shrine metal must not be fenced.':
    'Poutníci uslyší tiché mosazné hučení a vzpomenou si, proč se chrámový kov nemá překupčit.',
  'The haunt slips your rite. Silence or steel may still end it.':
    'Přízrak ti z rituálu vyklouzne. Umlčení nebo ocel ho ještě mohou ukončit.',
  'The echo already refused your binding — silence it or fight.':
    'Ozvěna tvé svázání už odmítla — umlč ji, nebo bojuj.',
  'You silence the Echo Ward — the memory of desecrated brass goes dark.':
    'Umlčíš Ozvěnovou stráž — vzpomínka na znesvěcenou mosaz zhasne.',
  'The crypt is quieter. Caldus will mourn the warning that will not be heard again.':
    'Krypta je tišší. Caldus bude truchlit za varováním, které už nikdo neuslyší.',
  'The echo already refused silence — bind it or fight.':
    'Ozvěna už umlčení odmítla — svaž ji, nebo bojuj.',
  'You call the brass haunt out — a shadow peels from the crypt niches.':
    'Vyzveš mosazného přízraka — z výklenků krypty se odloupne stín.',
  'The Forgotten Crypt settles. The Green Hand brass war\'s magical wake is answered.':
    'Zapomenutá krypta se uklidní. Magický dozvuk mosazné války Zelené ruky je zodpovězen.',
  'You break from the crypt haunt. The Echo Ward still waits — bind, silence, or fight again.':
    'Ustoupíš od přízraku v kryptě. Ozvěnová stráž stále čeká — znovu ji svaž, umlč, nebo bojuj.',
  'The brass shadow leaves you broken. Recover, then return to bind, silence, or fight.':
    'Mosazný stín tě nechá zkrvaveného. Vzpamatuj se a vrať se svázat, umlčet, nebo vyzvat ho k boji.',
  'The brass-fed shadow tears apart. The Echo Ward falls silent under steel.':
    'Mosazí živený stín se roztrhne. Ozvěnová stráž pod ocelí ztichne.',
  'You already mapped the brass-fed haunt: a pressure glyph mid-floor feeds the Echo Ward. Disarm carefully, or the shadow will tear free.':
    'Mosazí živený přízrak už máš zmapovaný: tlakový glyf uprostřed podlahy živí Ozvěnovou stráž. Zneškodni ho opatrně, jinak se stín utrhne.',
  'Black water tugs toward the crypt route. Caldus charged you with the Echo Ward — study the brass-fed haunt before you bind, silence, or call it out in steel.':
    'Černá voda táhne k cestě do krypty. Caldus ti svěřil Ozvěnovou stráž — nejdřív prostuduj mosazí živený přízrak, než ho svážeš, umlčíš, nebo vyzveš ocelí.',
  'Caldus listens to the whole brass road — landing, ledger, yard, pier, camp, and river.':
    'Caldus vyslechne celou mosaznou cestu — přístaviště, účetní knihu, dvůr, molo, tábor i řeku.',
  'The Green Hand war ends here. No more false tolls, no more shrine brass under broken moons.':
    'Válka Zelené ruky tu končí. Žádné další falešné mýto, žádná chrámová mosaz pod zlomenými měsíci.',
  'Caldus breathes easier — words and coin broke the brass road more often than steel. Nib softens; the shrine names you a quiet hand.':
    'Caldusovi se uleví — slova a mince zlomily mosaznou cestu častěji než ocel. Nib změkne; svatyně tě nazývá tichou rukou.',
  'Caldus counts the steel on your road with a hard eye — Nib will keep Green Hand heat on your purse, and camp runners will remember the blood.':
    'Caldus počítá ocel na tvé cestě tvrdým pohledem — Nib udrží žár Zelené ruky na tvém měšci a táboroví běžci si budou pamatovat krev.',
  'Caldus weighs a mixed ledger — some quiet, some steel. The market stays wary; the shrine still pays a fair bounty.':
    'Caldus zváží smíšenou účetní knihu — trochu ticha, trochu oceli. Trh zůstane ostražitý, ale svatyně pořád vyplatí férovou odměnu.',
  'He presses a pilgrim healing draught into your pack — not brass scrap, but a tool for the road ahead.':
    'Vtiskne ti do batohu poutnický léčivý nápoj — ne mosazný šrot, ale nástroj pro další cestu.',
  'Scraped Muted brass dust clings to your blade — the haunt ended in steel, not rite.':
    'Na čepeli ulpí setřený němý mosazný prach — přízrak skončil ocelí, ne rituálem.',
  'Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, not binding rope or hush-rite.':
    'Setřený mosazný prach se leskne tam, kde přízrak padl — ocel utišila Ozvěnovou stráž, ne svazující pouto ani rituál ticha.',
  'Scraped brass dust ghosts the slick stones — steel ended the haunt below, and the river carries that blade-work back toward Caldus.':
    'Setřený mosazný prach straší na kluzkých kamenech — ocel ukončila přízrak dole a řeka nese tu práci čepele zpět ke Caldusovi.',
  'The crypt is oddly mute. Where the Echo Ward sang, only cold stone answers — the warning memory is gone.':
    'Krypta je zvláštně němá. Tam, kde zpívala Ozvěnová stráž, odpovídá jen studený kámen — varovná vzpomínka je pryč.',
  "Mara's lantern steadies. She already heard the shrine bells quiet — Caldus knows the Bell Warden fell.":
    'Mařina lucerna se ustálí. Už slyšela, že zvony svatyně ztichly — Caldus ví, že Strážce zvonu padl.',
  'Mara names the pulse at last: the silt-heart under the ferry stones — slower now that the crypt warning is gone.':
    'Mara konečně pojmenuje tep: bahenní srdce pod kameny přívozu — pomalejší teď, když kryptové varování zmizelo.',
  'Walk the corridor to the Underground River if you want the water to remember what you did in the crypt.':
    'Projdi chodbou k Podzemní řece, pokud chceš, aby si voda pamatovala, co jsi udělal v kryptě.',
  'Brass foam gathers at the chain anchor — steel already ended one haunt, and the silt-heart tests whether blade-work is your only tongue here.':
    'U kotvy řetězu se sbírá mosazná pěna — ocel už ukončila jeden přízrak a bahenní srdce zkouší, jestli je tu tvým jediným jazykem práce čepele.',
  "You catch the silt-heart's rhythm — not scavenger coin this time, but the haunt your crypt rite left jealous in the mud.":
    'Zachytíš rytmus bahenního srdce — tentokrát to není mince sběračů, ale přízrak, který tvůj kryptový obřad nechal v bahně žárlit.',
  'An echo-touched remnant turns below; listen again to name what the crypt steel changed, or strike before it climbs.':
    'Dole se otáčí zbytek zasažený ozvěnou; znovu poslouchej, abys pojmenoval, co změnila kryptová ocel, nebo udeř, než vyleze.',
  'The pulse slips once, then doubles — foam gathers at the chain anchor and something brass-eyed tests whether you still hear your own warning.':
    'Tep jednou ujede a pak se zdvojnásobí — u kotvy řetězu se sbírá pěna a něco s mosaznýma očima zkouší, jestli ještě slyšíš vlastní varování.',
  'Listen again while the rhythm is named, or strike before the remnant climbs.':
    'Znovu poslouchej, dokud je rytmus pojmenovaný, nebo udeř, než zbytek vyleze.',
  "Nib's Soft Ledger cut listens too — the ferry stones are not done counting your Echo rite.":
    'Nibův výřez měkké účetní knihy taky naslouchá — kameny přívozu ještě neskončily s počítáním tvého obřadu ozvěny.',
  'Caldus still wants river proof sealed before pilgrims lose the bell\'s hum.':
    'Caldus pořád chce zapečetěný říční důkaz, než poutníci přijdou o bzukot zvonu.',
  'Brass foam boils up — an echo-touched scavenger remnant claws out of the silt-heart, angry that steel already ended the crypt warning.':
    'Mosazná pěna vře — z bahenního srdce se vydrápe zbytek sběrače zasažený ozvěnou, rozzlobený, že ocel už ukončila kryptové varování.',
  'You strike the churning silt — something small and brass-eyed surges up to meet the blade.':
    'Udeříš do vířícího bahna — něco malého s mosaznýma očima vyrazí vstříc čepeli.',
  'You map how the silt-heart borrows your crypt outcome — the current eases when you name what changed.':
    'Zmapuješ, jak si bahenní srdce půjčuje výsledek z krypty — proud povolí, když pojmenuješ, co se změnilo.',
  'The pulse keeps turning — steel may be the only language it answers now.':
    'Tep se pořád točí — ocel může být jediný jazyk, kterému teď odpoví.',
  'Steel ends the echo-touched scavenger — the silt-heart foams once, then stills.':
    'Ocel ukončí sběrače zasaženého ozvěnou — bahenní srdce jednou zpění a pak ztichne.',
  'Washed shrine brass yields 10 gp from the settling silt.':
    'Smytá chrámová mosaz vydá 10 zl z usazujícího se bahna.',
  'Caldus listens to how the Underground River finally matched your crypt rite.':
    'Caldus vyslechne, jak Podzemní řeka konečně sladila tvůj kryptový obřad.',
  'Steel ended the echo-touched remnant — he closes the ledger without asking whose blade warmed the foam, and warns that market gossip will taste of wet brass awhile.':
    'Ocel ukončila zbytek zasažený ozvěnou — uzavře knihu, aniž by se ptal, čí čepel zahřála pěnu, a varuje, že tržní klepy ještě chvíli budou chutnat mokrou mosazí.',
  'Bound warning memory matched the ferry stones — he marks the pilgrim bell hum in the shrine ledger and refuses another scavenger brawl.':
    'Svázaná varovná vzpomínka sladila kameny přívozu — zapíše poutnický zvon do svatynní knihy a odmítne další rvačku se sběrači.',
  "Crypt hush bought the crossing — he closes the river ledger knowing Nib's cut went cold when the silt-heart slept under your muted steps.":
    'Kryptové ticho koupilo přechod — uzavře říční knihu s vědomím, že Nibův výřez vychladl, když bahenní srdce usnulo pod tvými ztlumenými kroky.',
  'The named silt-heart went still after your Echo Ward — he scratches the last Green Hand brass trail from the river pages.':
    'Pojmenované bahenní srdce utichlo po tvé Ozvěnové stráži — vyškrtne z říčních stránek poslední mosaznou stopu Zelené ruky.',
  'Caldus pays 10 gp for closing the river ledger at the shrine coffer.':
    'Caldus vyplatí 10 zl za uzavření říční účetní knihy ze svatynní pokladny.',
  'Caldus pays 15 gp for closing the river ledger at the shrine coffer.':
    'Caldus vyplatí 15 zl za uzavření říční účetní knihy ze svatynní pokladny.',
  'Caldus pays 14 gp for closing the river ledger at the shrine coffer.':
    'Caldus vyplatí 14 zl za uzavření říční účetní knihy ze svatynní pokladny.',
  "Smugglers are not the only pilgrims' worry now — walk a quiet watch in the Sunken Corridor before Nib's fence rumor hardens. Mara will read wet chalk if you ask about the pier.":
    'Pašeráci už nejsou jedinou starostí poutníků — projdi tichou hlídku v Potopené chodbě, než se Nibova plotová fáma zatvrdí. Mara přečte mokrou křídu, pokud se zeptáš na molo.',
  'You gain 60 XP for closing the river ledger with Caldus.':
    'Získáváš 60 XP za uzavření říční účetní knihy s Caldusem.',
  'You trace fresh wet chalk where pilgrims cut across the flood — a scrap of honest brass and runner gossip (8 gp) proves the corridor still breathes under the war\'s end.':
    'Sleduješ čerstvou mokrou křídu tam, kde poutníci křižují povodeň — útržek poctivé mosazi a klepy běžců (8 zl) dokazují, že chodba pod koncem války pořád dýchá.',
  "Nib's fence will want this rumor at the Goblin Market when you are ready for coin, not steel.":
    'Nibův plot bude chtít tuto fámu na Gobliním trhu, až budeš připraven na mince, ne na ocel.',
  "Mara's lantern catches your eye — ask her about the pilgrim pier while the chalk is still wet.":
    'Mařina lucerna ti zachytí pohled — zeptej se jí na poutní molo, dokud je křída ještě mokrá.',
  'The flood hides who\'s still using the corridor — you mark the risk, but the chalk stays unread. Try the market fence line or ask Mara before the watch hardens.':
    'Povodeň skrývá, kdo chodbu pořád užívá — označíš riziko, ale křída zůstane nepřečtená. Zkus tržní plotovou linii, nebo se zeptej Mary, než se hlídka zatvrdí.',
  "You gain 45 XP for walking Caldus's pilgrim watch.":
    'Získáváš 45 XP za projití Caldusovy poutnické hlídky.',
  'You are already at the playable level cap.':
    'Už jsi na hratelném stropu úrovně.',
  "Nib's stall still glitters, but post-war pilgrims buy wet brass rumors — shrine brass stopped moving through the silt, and his fence still sells the leftover talk.":
    'Nibův stánek pořád třpytí, ale pováleční poutníci kupují mokré mosazné fámy — chrámová mosaz přestala putovat bahnem a jeho plot pořád prodává zbylé klepy.',
  'Nib taps the loose fence board behind his stall — post-war pilgrims still buy rumors written in wet brass chalk.':
    'Nib poklepe na uvolněné prkno plotu za stánkem — pováleční poutníci pořád kupují fámy psané mokrou mosaznou křídou.',
  "Wet brass chalk still rides your pack — Caldus at the shrine must burn the rumor line before pilgrims pay Nib's fence tax again.":
    'Mokrá mosazná křída pořád jede v batohu — Caldus ve svatyni musí spálit řádek fámy, než poutníci znovu zaplatí Nibovu plotovou daň.',
  'Nib leans close over the stall — pilgrim-watch gossip still rides the market air.':
    'Nib se nakloní blíž nad stánek — klepy z poutnické hlídky pořád visí ve vzduchu trhu.',
  'Runners whisper that shrine brass stopped moving through the silt, but loose fence chalk behind his boards still sells rumors to anyone with coin.':
    'Běžci šeptají, že chrámová mosaz přestala putovat bahnem, ale uvolněná plotová křída za jeho prkny pořád prodává fámy každému s mincí.',
  "He heard you walked Caldus's corridor watch — his claws still, but not surprised you traced wet chalk before asking him.":
    'Slyšel, že jsi prošel Caldusovu hlídku v chodbě — drápy má klidné, ale nepřekvapí ho, že jsi sledoval mokrou křídu, než ses ho zeptal.',
  'He taps the loose fence board behind his stall — post-war pilgrims still buy rumors written in wet brass chalk.':
    'Poklepe na uvolněné prkno plotu za stánkem — pováleční poutníci pořád kupují fámy psané mokrou mosaznou křídou.',
  "You gain 25 XP for hearing Nib's market fence line.":
    'Získáváš 25 XP za vyslechnutí Nibovy tržní plotové linie.',
  'Behind Nib\'s stall you peel a sliver of wet brass chalk — still warm with pilgrim gossip that shrine brass died in the silt, even though the Green Hand river is closed.':
    'Za Nibovým stánkem sloupneš úlomek mokré mosazné křídy — pořád teplý poutnickými klepy, že chrámová mosaz zemřela v bahně, i když je řeka Zelené ruky uzavřená.',
  'Rust flakes on the chalk smell like the steel that ended your Echo Ward.':
    'Rezavé vločky na křídě voní ocelí, která ukončila tvou Ozvěnovou stráž.',
  'Bound warning memory makes the chalk hum faintly — Caldus should read it before market runners copy it.':
    'Svázaná varovná vzpomínka nechá křídu slabě bzučet — Caldus by ji měl přečíst, než ji tržní běžci opíšou.',
  'Crypt-quiet steps let you lift the chalk without a nail snag — pilgrims will not hear you prying.':
    'Kryptově tiché kroky ti dovolí zvednout křídu bez zachycení o hřebík — poutníci tě při páčení neuslyší.',
  'Honest brass dust in the groove is worth 12 gp to a shrine clerk.':
    'Poctivý mosazný prach v drážce má pro svatynního písaře cenu 12 zl.',
  'A rusted nail bites your glove (−1 HP) — the chalk smears unread, but you know it is still there.':
    'Rezavý hřebík kousne do rukavice (−1 život) — křída se rozmaže nepřečtená, ale víš, že tam pořád je.',
  'The pick slips — the chalk stays hidden until you try again with a steadier hand.':
    'Paklíč sklouzne — křída zůstane skrytá, dokud to nezkusíš znovu jistější rukou.',
  'You have no Green Hand courier mark to show. Nib\'s fence runners want a real brand, tools, or a careful search — not an empty claim.':
    'Nemáš kurýrský znak Zelené ruky, který bys mohl ukázat. Nibovi plotoví běžci chtějí skutečnou značku, nářadí nebo opatrné hledání — ne prázdné tvrzení.',
  'You do not know Guidance — search the board with plain care or another approach.':
    'Neznáš Vedení — prohledej prkno obyčejnou opatrností nebo jiným přístupem.',
  'The real courier mark eases the fence runners.':
    'Skutečný kurýrský znak uklidní plotové běžce.',
  'Fence runners still flinch from the landing steel — the board is harder to lift.':
    'Plotoví běžci se pořád trhnou před ocelí z přistání — prkno se zvedá hůř.',
  "The courier lie is still being tested — Nib's fence does not loosen for a bluff.":
    'Kurýrská lež se pořád zkouší — Nibův plot se kvůli blafu neuvolní.',
  "Quiet landing trust loosens Nib's fence a notch.":
    'Tichá důvěra z přistání uvolní Nibův plot o kousek.',
  'You gain 30 XP for securing Nib\'s wet brass chalk.':
    'Získáváš 30 XP za zajištění Nibovy mokré mosazné křídy.',
  'Caldus scrapes the wet brass chalk into the shrine ledger and burns the rumor line pilgrims were copying.':
    'Caldus seškrábne mokrou mosaznou křídu do svatynní knihy a spálí řádek fámy, který poutníci opisovali.',
  'Bound warning memory matches the chalk scrape — he notes your Echo mercy kept the fence board from waking kobold claws twice.':
    'Svázaná varovná vzpomínka sladí škrábanec křídy — zapíše, že tvá ozvěnová milost nenechala prkno plotu dvakrát probudit koboldí drápy.',
  'He hears how crypt silence let you lift the chalk without market steel — Nib\'s runners lose their headline by morning.':
    'Slyší, jak ti kryptové ticho dovolilo zvednout křídu bez tržní oceli — Nibovi běžci přijdou o titulek do rána.',
  'Steel that ended the Echo Ward still tastes in the chalk — Caldus pays the gossip bounty without asking whose blade warmed the foam.':
    'Ocel, která ukončila Ozvěnovou stráž, je v křídě pořád cítit — Caldus vyplatí odměnu za klepy, aniž by se ptal, čí čepel zahřála pěnu.',
  'The Green Hand river is closed; the last fence chalk dies here so honest pilgrims stop paying rumor tax.':
    'Řeka Zelené ruky je uzavřená; poslední plotová křída tu umírá, aby poctiví poutníci přestali platit daň z fám.',
  'Caldus pays 18 gp from the coffer and tells you the shrine road is yours until a real threat names itself — not another brass ledger.':
    'Caldus vyplatí 18 zl z pokladny a řekne ti, že svatynní cesta je tvoje, dokud se nepojmenuje skutečná hrozba — ne další mosazná kniha.',
  'You gain 45 XP for sealing the market gossip with Caldus.':
    'Získáváš 45 XP za zapečetění tržních klepů s Caldusem.',
  'Ash from the burned chalk drifts toward the ferry stones — Caldus hears kobold claws scratching silt under the crossing where rumor tax hid their nest.':
    'Popel ze spálené křídy vane ke kamenům přívozu — Caldus slyší koboldí drápy škrábat bahno pod přechodem, kde daň z fám skrývala jejich hnízdo.',
  'Objective: travel to the Underground River and scout the breach before pilgrims cross blind.':
    'Cíl: dojdi k Podzemní řece a prozkoumej průlom, než poutníci přejdou naslepo.',
  "Caldus burned the rumor chalk — kobold claws still stir under the ferry stones, and pilgrims need the threat named.":
    'Caldus spálil fámovou křídu — koboldí drápy se pořád hýbou pod kameny přívozu a poutníci potřebují hrozbu pojmenovat.',
  "Caldus burned Nib's rumor chalk — kobold claws still scratch silt under the ferry stones. Pilgrims need the river scouted before they cross blind.":
    'Caldus spálil Nibovu fámovou křídu — koboldí drápy pořád škrábou bahno pod kameny přívozu. Poutníci potřebují řeku prozkoumat, než přejdou naslepo.',
  'Caldus keeps the burned chalk ash by the ledger — the ferry nest is open, and the shrine waits on how you quiet the kobolds under the stones.':
    'Caldus drží popel ze spálené křídy u knihy — přívozní hnízdo je otevřené a svatyně čeká, jak utišíš koboldy pod kameny.',
  'The ferry nest is quiet, but Caldus still needs the shrine word of how you quelled the silt breach.':
    'Přívozní hnízdo utichlo, ale Caldus pořád potřebuje svatynní slovo o tom, jak jsi bahenní průlom utišil.',
  "Nib's fence went quiet after Caldus burned the rumor chalk — shrine brass talk no longer sells, but ferry pilgrims still fear claws in the silt.":
    'Nibův plot ztichl, když Caldus spálil fámovou křídu — řeči o chrámové mosazi už nejdou na odbyt, ale přívozní poutníci se pořád bojí drápů v bahně.',
  'The corridor still breathes toward the Underground River — kobold claws scratch under the ferry stones after the rumor chalk burned.':
    'Chodba pořád dýchá k Podzemní řece — koboldí drápy škrábou pod kameny přívozu, když fámová křída shořela.',
  'The silt-heart is still, but kobold claws scratch under the ferry stones — the burned rumor chalk woke a nest pilgrims still cross above.':
    'Bahenní srdce utichlo, ale koboldí drápy škrábou pod kameny přívozu — spálená fámová křída probudila hnízdo, nad nímž poutníci pořád přecházejí.',
  'The tunnel under the ferry chain is open — kobolds wait in the nest that rumor tax hid.':
    'Tunel pod přívozním řetězem je otevřený — koboldi čekají v hnízdě, které daň z fám skrývala.',
  'The ferry stones are quiet again — the kobold nest slept after you quelled the silt breach.':
    'Kameny přívozu znovu ztichly — koboldí hnízdo usnulo, když jsi bahenní průlom utišil.',
  'Mara traces wet claw marks along the chain stones — kobolds dug behind the gossip board while Nib sold fence chalk.':
    'Mara sleduje mokré stopy drápů podél kamenů řetězu — koboldi kopali za fámovým prknem, zatímco Nib prodával plotovou křídu.',
  'She marks which ferry link still hides their tunnel mouth; your next river scout should read easier.':
    'Označí, který přívozní článek pořád skrývá ústí jejich tunelu; příští říční průzkum by se měl číst snáz.',
  'Your pilgrim watch already logged runner gossip — she folds that into her chalk map.':
    'Tvá poutnická hlídka už zapsala klepy běžců — ona je zanese do své křídové mapy.',
  'Silt clouds the tunnel mouth — try again when Mara or Caldus briefed you better.':
    'Bahno zakrývá ústí tunelu — zkus to znovu, až tě Mara nebo Caldus lépe poučí.',
  'Under the ferry chain you find a silt tunnel — kobolds hiss over shrine chalk they stole when market gossip masked their digging.':
    'Pod přívozním řetězem najdeš bahenní tunel — koboldi syčí nad chrámovou křídou, kterou ukradli, když tržní klepy maskovaly jejich kopání.',
  'Deal, buy them off, or fight before pilgrims cross.':
    'Smlouvej, vyplať je, nebo bojuj, než poutníci přejdou.',
  'Steel already woke this silt once — claws stay restless; stealth alone will not sleep them.':
    'Ocel tohle bahno už jednou probudila — drápy zůstávají neklidné; samotná nenápadnost je neusne.',
  'The nest will not bargain — your crypt silence still rings in their chalk-scratched ears.':
    'Hnízdo nebude smlouvat — tvé kryptové ticho jim pořád zní v uších poškrábaných křídou.',
  'Your bound echo warning can ward the mouth if Religion still answers at the ferry stones.':
    'Tvé svázané ozvěnové varování může ochránit ústí, pokud Náboženství u kamenů přívozu pořád odpoví.',
  'Kobolds rake the tunnel mouth with rusted picks over stolen shrine chalk.':
    'Koboldi hrabou ústí tunelu rezavými krumpáči nad ukradenou chrámovou křídou.',
  'The kobold nest breaks — stolen shrine chalk spills into the black water.':
    'Koboldí hnízdo se láme — ukradená chrámová křída se sype do černé vody.',
  'You gain 15 gp from their silt cache.':
    'Získáváš 15 zl z jejich bahenní skrýše.',
  'You gain 55 XP for quelling the ferry silt breach (fought).':
    'Získáváš 55 XP za utišení bahenního průlomu u přívozu (bojem).',
  'The Underground River ferry stones go still — Caldus can tell pilgrims the real threat slept.':
    'Kameny přívozu na Podzemní řece ztichnou — Caldus může poutníkům říct, že skutečná hrozba usnula.',
  'You break from the ferry chain. The silt tunnel still breathes — return with words, coin, or steel.':
    'Ustoupíš od přívozního řetězu. Bahenní tunel pořád dýchá — vrať se se slovy, mincemi, nebo ocelí.',
  'You break from the ferry chain. The silt tunnel still breathes — return with words, coin, hush, or steel.':
    'Ustoupíš od přívozního řetězu. Bahenní tunel pořád dýchá — vrať se se slovy, mincemi, utišením, nebo ocelí.',
  'Caldus writes how the real claws under the ferry stones slept after the gossip chalk burned.':
    'Caldus zapíše, jak skutečné drápy pod kameny přívozu usnuly, když klepová křída shořela.',
  'You name the steel that broke the nest — he thanks you while remarking how loud claws echoed.':
    'Pojmenuješ ocel, která hnízdo zlomila — poděkuje ti a poznamená, jak hlasitě drápy duněly.',
  'You bargained the nest into silence — he marks the deal in the shrine book without sermon.':
    'Smlouváním jsi hnízdo utišil — zapíše dohodu do svatynní knihy bez kázání.',
  'You admit the kobolds took coin to drag chalk deeper — he sighs but accepts a quiet chain.':
    'Přiznáš, že koboldi vzali mince, aby křídu zatáhli hlouběji — povzdechne si, ale přijme tichý řetěz.',
  'You describe hushing the nest without a claw finding stone — he bows because pilgrims cross without hearing a fight.':
    'Popíšeš, jak jsi hnízdo utišil, aniž by dráp našel kámen — ukloní se, protože poutníci přejdou bez boje.',
  'You show him the bound echo ward still humming on the chain link — he marks the tunnel sealed without sermon or shouted steel.':
    'Ukážeš mu svázanou ozvěnovou ochranu, která pořád bzučí na článku řetězu — označí tunel jako zapečetěný bez kázání a bez křičené oceli.',
  'You tell him the tunnel sleeps — he closes the claw rumor in the pilgrim ferry ledger.':
    'Řekneš mu, že tunel spí — uzavře klepy o drápech v poutnické přívozní knize.',
  'He asks you to stand one honest watch at the crossing — pilgrims read fear in empty chains.':
    'Požádá tě, ať jednou poctivě hlídáš přechod — poutníci čtou strach v prázdných řetězech.',
  'You gain 30 XP for telling Caldus the ferry is quiet.':
    'Získáváš 30 XP za to, že jsi Caldusovi řekl, že přívoz ztichl.',
  'Caldus closed the claw rumor in the ferry ledger — he asked you to stand one honest watch at the quiet crossing.':
    'Caldus uzavřel klepy o drápech v přívozní knize — požádal tě, ať jednou poctivě hlídáš tichý přechod.',
  'The corridor still breathes toward a quiet ferry — Caldus at the shrine still needs the word of how the nest slept.':
    'Chodba pořád dýchá k tichému přívozu — Caldus ve svatyni pořád potřebuje slovo o tom, jak hnízdo usnulo.',
  'The corridor still leads to a quiet ferry — Caldus asked you to stand one honest watch at the crossing.':
    'Chodba pořád vede k tichému přívozu — Caldus tě požádal, ať jednou poctivě hlídáš přechod.',
  "Nib's fence stays quiet after the ferry nest slept — pilgrims still talk, but the claw rumor lost its heat.":
    'Nibův plot zůstává tichý, když přívozní hnízdo usnulo — poutníci pořád mluví, ale klepy o drápech ztratily žár.',
  'Caldus closed the quiet ferry watch — a hawker at Nib\'s stall still sells claw fright the nest already slept.':
    'Caldus uzavřel tichou přívozní hlídku — šiřitel u Nibova stánku pořád prodává strach z drápů, i když hnízdo už usnulo.',
  'Caldus closed the rumor tax — Nib\'s fence still wants one honest scheme against the brass chalk smugglers.':
    'Caldus uzavřel daň z fám — Nibův plot pořád chce jeden poctivý plán proti pašerákům mosazné křídy.',
  'Caldus keeps the brass road closed — Mara in the corridor can still name leftover pilgrim fear, and the river still wants a buyer search.':
    'Caldus drží mosaznou cestu uzavřenou — Mara v chodbě pořád může pojmenovat zbylý poutnický strach a řeka pořád chce hledání kupců.',
  'Caldus keeps the brass road closed — Mara already named leftover pilgrim fear, and the river still wants a buyer search.':
    'Caldus drží mosaznou cestu uzavřenou — Mara už pojmenovala zbylý poutnický strach a řeka pořád chce hledání kupců.',
  'Caldus keeps the brass road closed — leftover pilgrim fear is named and the river showed no buyers. Empty ferry chains still worry pilgrims.':
    'Caldus drží mosaznou cestu uzavřenou — zbylý poutnický strach je pojmenovaný a řeka neukázala žádné kupce. Prázdné přívozní řetězy pořád trápí poutníky.',
  "Caldus keeps the brass road closed — leftover fear is named and the river showed no buyers, but Nib's fence still wants a leftover gossip case.":
    'Caldus drží mosaznou cestu uzavřenou — zbylý strach je pojmenovaný a řeka neukázala žádné kupce, ale Nibův plot pořád chce případ zbylých klepů.',
  'Caldus keeps the brass road closed — the river already showed no buyers, and Mara in the corridor can still name leftover pilgrim fear.':
    'Caldus drží mosaznou cestu uzavřenou — řeka už neukázala žádné kupce a Mara v chodbě pořád může pojmenovat zbylý poutnický strach.',
  'Nib\'s fence still hides a hawker selling claw fright — Caldus sealed the real threat, but rumor tax still walks the stall.':
    'Nibův plot pořád skrývá šiřitele, který prodává strach z drápů — Caldus zapečetil skutečnou hrozbu, ale daň z fám pořád chodí stánkem.',
  'Nib\'s board still carries brass chalk ghosts — invent a scheme against the remaining smuggler path.':
    'Nibova tabule pořád nese duchy mosazné křídy — vymysli plán proti zbývající pašerácké stezce.',
  'Nib\'s board only carries pilgrim fear now — the brass road is closed, and leftover chalk ghosts are not fresh runners.':
    'Nibova tabule teď nese jen poutnický strach — mosazná cesta je uzavřená a zbylí duchové křídy nejsou noví běžci.',
  'The corridor still leads toward the Goblin Market — a hawker at Nib\'s fence still sells ferry claw rumors.':
    'Chodba pořád vede k Goblinímu trhu — šiřitel u Nibova plotu pořád prodává přívozní klepy o drápech.',
  'The corridor still leads to Nib\'s market fence — the brass chalk trail wants one honest invent.':
    'Chodba pořád vede k Nibovu tržnímu plotu — stopa mosazné křídy chce jeden poctivý vymyšlený plán.',
  'Black water still whispers past the stone. Mara in this corridor can still name the deeper pulse under the ferry stones, where Green Hand brass still washes.':
    'Černá voda pořád šeptá kolem kamene. Mara v této chodbě pořád může pojmenovat hlubší tep pod kameny přívozu, kde se pořád smývá mosaz Zelené ruky.',
  'Caldus keeps the returned bell near the altar — a faint brass hum still warns pilgrims. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Caldus drží vrácený zvon u oltáře — slabé mosazné hučení pořád varuje poutníky. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Caldus tends the shrine in a silence that unsettles him — the Echo Ward went dark in the crypt. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Caldus pečuje o svatyni v tichu, které ho znepokojuje — Ozvěnová stráž v kryptě zhasla. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Caldus rubs a nick on the returned bell — steel ended the Echo Ward, and Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Caldus tře vryp na vráceném zvonu — ocel ukončila Ozvěnovou stráž a Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Nib\'s stall still glitters — pilgrims still whisper about a bound warning charm, and Mara still hears a deeper pulse at the Underground River.':
    'Nibův pult se pořád leskne — poutníci pořád šeptají o svázaném varovném amuletu a Mara pořád slyší hlubší tep u Podzemní řeky.',
  'Nib\'s stall still glitters — muted brass from the hushed crypt haunt is not his price chalk, and Mara still hears a deeper pulse at the Underground River.':
    'Nibův pult se pořád leskne — ztlumená mosaz z umlčeného kryptového strašidla není jeho cenová křída a Mara pořád slyší hlubší tep u Podzemní řeky.',
  'Nib\'s stall still glitters — muted brass from the crypt haunt you broke in steel is not his price chalk, and Mara still hears a deeper pulse at the Underground River.':
    'Nibův pult se pořád leskne — ztlumená mosaz z kryptového strašidla, které jsi zlomil ocelí, není jeho cenová křída a Mara pořád slyší hlubší tep u Podzemní řeky.',
  'The crypt floor glyph is quiet under a bound brass hum — a pilgrim warning, not a weapon. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Kryptový podlahový glyf je tichý pod svázaným mosazným hučením — poutnické varování, ne zbraň. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'The crypt is oddly mute. Where the Echo Ward sang, only cold stone answers — Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Krypta je zvláštně němá. Tam, kde zpívala Ozvěnová stráž, odpovídá jen studený kámen — Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, not binding rope or hush-rite. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Setřený mosazný prach se leskne tam, kde přízrak padl — ocel utišila Ozvěnovou stráž, ne svazující pouto ani rituál ticha. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'The current runs clearer — word already crossed that you bound the crypt haunt. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Proud teče čistěji — slovo už přešlo, že jsi svázal kryptové strašidlo. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Black water slaps the stones in an odd hush — the Echo Ward went mute in the crypt. Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Černá voda pleská o kameny v podivném tichu — Ozvěnová stráž v kryptě zmlkla. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'Scraped brass dust ghosts the slick stones — steel ended the haunt below, and Mara in the corridor still hears a deeper pulse under the ferry stones.':
    'Setřený mosazný prach straší na kluzkých kamenech — ocel ukončila přízrak dole a Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.',
  'The corridor still breathes toward Mara — pilgrims still fear empty ferry chains after the brass road closed.':
    'Chodba pořád dýchá k Maře — poutníci se pořád bojí prázdných přívozních řetězů, když se mosazná cesta uzavřela.',
  'The corridor still breathes under Mara\'s named fear — empty ferry chains after the brass road closed, not living claws.':
    'Chodba pořád dýchá pod Mařiným pojmenovaným strachem — prázdné přívozní řetězy po uzavření mosazné cesty, ne živé drápy.',
  'The ferry stones stay quiet — leftover brass buyers already quit, and a search still names the closed road.':
    'Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a hledání pořád jmenuje uzavřenou cestu.',
  'The ferry stones stay quiet — leftover brass buyers already quit, and the snapped lantern hook still marks where runners left.':
    'Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a zlomený hák lucerny pořád označuje, odkud běžci odešli.',
  'Caldus keeps the brass road closed — leftover pilgrim fear is named and the snapped ferry lantern still waits on the river hook.':
    'Caldus drží mosaznou cestu uzavřenou — zbylý poutnický strach je pojmenovaný a zlomená přívozní lucerna pořád čeká na říčním háku.',
  'Caldus keeps the brass road closed — a quiet ferry lantern now hangs on the snapped hook, and empty chains read as empty.':
    'Caldus drží mosaznou cestu uzavřenou — tichá přívozní lucerna teď visí na zlomeném háku a prázdné řetězy se čtou jako prázdné.',
  'Caldus keeps the brass road closed — pilgrims still hesitate at empty ferry chains after you left the snapped lantern unlit.':
    'Caldus drží mosaznou cestu uzavřenou — poutníci pořád váhají u prázdných přívozních řetězů, když jsi nechal zlomenou lucernu nezapálenou.',
  'The ferry stones stay quiet — leftover brass buyers already quit, and the snapped lantern hook still wants a quiet lamp.':
    'Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a zlomený hák lucerny pořád chce tichou lampu.',
  'A quiet lantern hangs on the snapped ferry hook — empty chains read as empty, not hiding claws.':
    'Tichá lucerna visí na zlomeném přívozním háku — prázdné řetězy se čtou jako prázdné, ne jako úkryt drápů.',
  'The snapped ferry hook stays dark — pilgrims still hesitate at empty chains after you left the lantern unlit.':
    'Zlomený přívozní hák zůstává temný — poutníci pořád váhají u prázdných řetězů, když jsi lucernu nechal nezapálenou.',
  'The corridor still breathes under Mara\'s named fear — a quiet ferry lantern now hangs on the river hook, and empty chains read as empty.':
    'Chodba pořád dýchá pod Mařiným pojmenovaným strachem — tichá přívozní lucerna teď visí na říčním háku a prázdné řetězy se čtou jako prázdné.',
  'The corridor still breathes under Mara\'s named fear — empty ferry chains after you left the snapped lantern unlit.':
    'Chodba pořád dýchá pod Mařiným pojmenovaným strachem — prázdné přívozní řetězy, když jsi nechal zlomenou lucernu nezapálenou.',
  'Nib\'s board is quiet — the brass road is closed, and a quiet ferry lantern now hangs on the river hook.':
    'Nibova tabule je tichá — mosazná cesta je uzavřená a tichá přívozní lucerna teď visí na říčním háku.',
  'Nib\'s board still carries pilgrim fear — empty ferry chains after you left the snapped lantern unlit.':
    'Nibova tabule pořád nese poutnický strach — prázdné přívozní řetězy, když jsi nechal zlomenou lucernu nezapálenou.',
  'Scraped brass dust still glints where the haunt fell — a quiet ferry lantern hangs on the far-bank hook, not in this crypt.':
    'Setřený mosazný prach se pořád leskne tam, kde přízrak padl — tichá přívozní lucerna visí na háku protějšího břehu, ne v této kryptě.',
  'Scraped brass dust still glints where the haunt fell — empty ferry chains still worry pilgrims after you left the lantern unlit.':
    'Setřený mosazný prach se pořád leskne tam, kde přízrak padl — prázdné přívozní řetězy pořád trápí poutníky, když jsi lucernu nechal nezapálenou.',
  'Scraped brass dust still glints where the haunt fell — the brass road is closed, and leftover pilgrim fear lives on the far bank, not in this crypt.':
    'Setřený mosazný prach se pořád leskne tam, kde přízrak padl — mosazná cesta je uzavřená a zbylý poutnický strach žije na protějším břehu, ne v této kryptě.',
  'You already searched the quiet ferry chain — leftover buyers quit, and the snapped lantern hook still marks where runners left.':
    'Tichý přívozní řetěz jsi už prohledal — zbylí kupci skončili a zlomený hák lucerny pořád označuje, odkud běžci odešli.',
  'You hold the ferry stones until a pilgrim bell passes without clutching the rail.':
    'Držíš kameny přívozu, dokud poutnický zvon neprojde, aniž by se někdo chytil zábradlí.',
  'You lean on the warmed stone where steel already rang — pilgrims trust the crossing because your guard is visible, not hidden.':
    'Opřeš se o zahřátý kámen, kde už ocel zvonila — poutníci věří přechodu, protože tvá hlídka je vidět, ne schovaná.',
  'Your Expertise reads claw grease on the third chain link — pilgrims never see the scrape you memorized for the next rumormonger.':
    'Tvá odbornost čte mastnotu drápů na třetím článku řetězu — poutníci nikdy neuvidí škrábanici, kterou sis zapamatoval pro dalšího šiřitele fám.',
  'Your Expertise reads claw grease on the third chain link — pilgrims never see the scrape you memorized for the next rumormonger. Prepared chips stay available; you can also describe a quieter scheme in free text.':
    'Tvá odbornost čte mastnotu drápů na třetím článku řetězu — poutníci nikdy neuvidí škrábanici, kterou sis zapamatoval pro dalšího šiřitele fám. Připravené čipy zůstávají k dispozici; tišší plán můžeš také popsat volným textem.',
  'You murmur a pilgrim blessing over the wet chalk — duty steadies the chain more than another sermon.':
    'Zamumláš poutnické požehnání nad mokrou křídou — povinnost zpevní řetěz víc než další kázání.',
  'You chalk three runes under the ferry lip — proof for yourself that the nest\'s echo stayed asleep.':
    'Nakreslíš tři runy pod okraj přívozu — důkaz pro sebe, že ozvěna hnízda zůstala spát.',
  'You pace the stones once — the crossing holds because someone living still cares to watch it.':
    'Jednou projdeš kameny — přechod drží, protože někdo živý ho pořád hlídá.',
  'The campaign stays open — keep playing with free text on Normal if you want the narrator to braid class strengths into what you invent next.':
    'Kampaň zůstává otevřená — hraj dál volným textem v režimu Normal, pokud chceš, aby vypravěč vplétal silné stránky třídy do toho, co vymyslíš dál.',
  'The campaign stays open — keep using prepared chips or describe a class-shaped approach in free text; the engine will resolve it.':
    'Kampaň zůstává otevřená — používej připravené čipy, nebo popiš přístup podle své třídy volným textem; engine ho vyhodnotí.',
  'Steel in your voice empties his chalk tray — Nib pays you the confiscated rumor coin (18 gp) and the fence goes cold on claw talk.':
    'Ocel v hlase mu vyprázdní křídový tác — Nib ti vyplatí zabavené fámové mince (18 zl) a plot ztichne od řečí o drápech.',
  'The hawker ducks behind Nib\'s boards — you still know the grease scrape from the ferry watch; try again.':
    'Šiřitel se schová za Nibova prkna — mastnou škrábanici z přívozní hlídky pořád znáš; zkus to znovu.',
  'You gain 45 XP for stinging the ferry rumormonger.':
    'Získáváš 45 XP za úder na přívozního šiřitele fám.',
  'The brass road is closed — on Normal, free text still resolves through the engine if you invent schemes; Lite stays on prepared chips.':
    'Mosazná cesta je uzavřená — v režimu Normal volný text pořád prochází enginem, pokud vymýšlíš plány; Lite zůstává u připravených čipů.',
  'The brass road is closed — Lite and Normal both resolve free text through the engine.':
    'Mosazná cesta je uzavřená — Lite i Normal řeší volný text přes engine.',
  'You tie the brass chalk smear to a repeat runner — Nib pays 12 gp to keep the fence quiet and points you at the lantern path they use after dark.':
    'Spojíš šmouhu mosazné křídy s opakovaným běžcem — Nib ti vyplatí 12 zl, aby plot zůstal tichý, a ukáže lucernovou stezku, kterou po setmění užívají.',
  'Your grease read maps the runner cache under the third fence nail — Nib slides you 12 gp hush coin and names which lantern path they use after dark.':
    'Tvé čtení mastnoty zmapuje skrýš běžců pod třetím hřebíkem plotu — Nib ti podá 12 zl za ticho a jmenuje lucernovou stezku, kterou po setmění užívají.',
  'The wet chalk trail frays behind Nib\'s boards — your ferry read still matters; try another angle.':
    'Mokrá křídová stopa se za Nibovými prkny třepí — tvé čtení přívozu pořád platí; zkus jiný úhel.',
  'You gain 20 XP for casing the brass chalk trail.':
    'Získáváš 20 XP za prověření stopy mosazné křídy.',
  'Invent your next move still holds — travel chips stay honest, or keep describing schemes in free text.':
    'Vymysli další tah pořád platí — cestovní čipy zůstávají poctivé, nebo dál popisuj plány volným textem.',
  'Nib\'s board only carries pilgrim fear now — no brass moving, just wet chalk ghosts and honest ferry watch.':
    'Nibova tabule teď nese jen poutnický strach — žádná mosaz se nehýbe, jen duchové mokré křídy a poctivá přívozní hlídka.',
  'You pin the lantern hook and hoof-scrape Nib still bills — stand at the Underground River and scout or listen; that read eases by one step while runners remember you cased the fence.':
    'Připneš lucernový hák a stopu kopyt, které Nib pořád účtuje — stůj u Podzemní řeky a prozkoumej nebo naslouchej; to čtení se uvolní o krok, dokud si běžci pamatují, že jsi plot prověřil.',
  'The brass road stays closed; you still own travel chips and every honest scheme in free text.':
    'Mosazná cesta zůstává uzavřená; pořád máš cestovní čipy a každý poctivý plán ve volném textu.',
  'No fresh buyers — only silted hoof-prints and a snapped ferry lantern hook where runners quit after Caldus burned the gossip chalk.':
    'Žádní noví kupci — jen zanesené stopy kopyt a zlomený přívozní lucernový hák tam, kde běžci skončili, když Caldus spálil klepovou křídu.',
  'Mara names what pilgrims still fear: empty ferry chains and fence chalk that pretends claws remain.':
    'Mara jmenuje, čeho se poutníci pořád bojí: prázdné přívozní řetězy a plotovou křídu, která předstírá, že drápy zůstaly.',
  'She says Caldus sealed the real threat — at the ferry chain, scout and listen checks ease by one while pilgrims still trust empty hooks.':
    'Říká, že Caldus zapečetil skutečnou hrozbu — u přívozního řetězu se testy průzkumu a naslouchání uvolní o krok, dokud poutníci pořád věří prázdným hákům.',
  'Mara already named the pilgrim fear — empty ferry chains and fence chalk pretending claws remain.':
    'Mara už pojmenovala poutnický strach — prázdné přívozní řetězy a plotová křída, která předstírá, že drápy zůstaly.',
  'Stand at the Underground River and scout or listen; her worry eases those reads by one step.':
    'Stůj u Podzemní řeky a prozkoumej nebo naslouchej; její starost ty čtení uvolní o krok.',
  'Mara withholds the pilgrim worry — try asking what still frightens them on the shrine road.':
    'Mara zadrží poutnickou starost — zkus se zeptat, čeho se pořád bojí na svatynní cestě.',
  'Black water hides who still trades brass — try another angle or ask Mara what pilgrims fear.':
    'Černá voda skrývá, kdo pořád obchoduje s mosazí — zkus jiný úhel, nebo se zeptej Mary, čeho se poutníci bojí.',
  'Black water hides who still trades brass — try another angle at the crossing.':
    'Černá voda skrývá, kdo pořád obchoduje s mosazí — zkus jiný úhel na přechodu.',
  'Black water stays quiet — leftover buyers already quit; the snapped lantern hook still marks where runners left.':
    'Černá voda zůstává tichá — zbylí kupci už skončili; zlomený hák lucerny pořád značí, kudy běžci odešli.',
  'Black water stays quiet — leftover buyers already quit, and the hung ferry lantern still holds.':
    'Černá voda zůstává tichá — zbylí kupci už skončili a zavěšená přívozní lucerna pořád drží.',
  'Black water stays quiet — leftover buyers already quit, and the snapped ferry hook stays dark.':
    'Černá voda zůstává tichá — zbylí kupci už skončili a zlomený přívozní hák zůstává temný.',
  'Runners still duck when you lean too obvious — invent a quieter read on Nib\'s fence.':
    'Běžci se pořád schovají, když se opřeš příliš zjevně — vymysli tišší čtení Nibova plotu.',
  'You already cased the runner cache; today\'s read still lands — travel chips stay honest, or keep inventing in free text.':
    'Skrýš běžců už jsi prověřil; dnešní čtení pořád sedí — cestovní čipy zůstávají poctivé, nebo dál vymýšlej volným textem.',
  'Trace a tighter scheme if you want Nib\'s hush coin to name a lantern path.':
    'Sleduj těsnější plán, pokud chceš, aby Nibovo úplatné zlato jmenovalo lucernovou stezku.',
  'Leftover brass buyers trade under the ferry chain at the Underground River':
    'Zbylí mosazní kupci obchodují pod přívozním řetězem u Podzemní řeky',
  'Travel to the Underground River on the map or chip row, then search or listen for buyers in free text.':
    'Cestuj k Podzemní řece na mapě nebo v řadě čipů a pak ve volném textu hledej nebo naslouchej kupcům.',
  'Invent your next move still holds; Normal resolves the skill check once you stand at the crossing.':
    'Vymysli další tah pořád platí; Normal vyhodnotí test dovednosti, až budeš stát na přechodu.',
  'Invent your next move still holds; Lite and Normal both resolve the skill check once you stand at the crossing.':
    'Vymysli další tah pořád platí; Lite i Normal vyhodnotí test dovednosti, až budeš stát na přechodu.',
  'Caldus keeps the river ledger open by the altar — the silt-heart is still, and the shrine pages still need the word of how your Echo rite ended in the mud.':
    'Caldus drží říční účetní knihu otevřenou u oltáře — bahenní srdce utichlo a svatynní stránky pořád potřebují slovo o tom, jak tvůj obřad ozvěny skončil v bahně.',
  "Caldus closed the river ledger — he named a quiet pilgrim watch in the Sunken Corridor before Nib's fence rumor hardens at market.":
    'Caldus uzavřel říční účetní knihu — jmenoval tichou poutnickou hlídku v Potopené chodbě, než se Nibova plotová fáma na trhu zatvrdí.',
  'Caldus closed the Green Hand river — Nib\'s market fence still carries wet brass gossip from the silt, and the shrine will burn that line when you bring proof.':
    'Caldus uzavřel řeku Zelené ruky — Nibův tržní plot pořád nese mokré mosazné klepy z bahna a svatyně ten řádek spálí, až přineseš důkaz.',
  'Wet chalk still streaks the flood stones. Caldus named a pilgrim watch here before market gossip hardens at the Goblin Market.':
    'Mokrá křída pořád pruhuje kameny povodně. Caldus tu jmenoval poutnickou hlídku, než se tržní klepy na Gobliním trhu zatvrdí.',
  "The corridor still breathes under the closed river war — Nib's fence at the Goblin Market wants the runner gossip the chalk still remembers.":
    'Chodba pod uzavřenou říční válkou pořád dýchá — Nibův plot na Gobliním trhu chce klepy běžců, které si křída pořád pamatuje.',
  'Black water still whispers past the stone. The silt-heart is still — Caldus at the shrine still needs the river word before the ledger can close.':
    'Černá voda pořád šeptá kolem kamene. Bahenní srdce utichlo — Caldus ve svatyni pořád potřebuje říční slovo, než se kniha může uzavřít.',
  'Black water still whispers past the stone. Mara named the silt-heart under the ferry stones — the Underground River still wants an answer.':
    'Černá voda pořád šeptá kolem kamene. Mara pojmenovala bahenní srdce pod kameny přívozu — Podzemní řeka pořád chce odpověď.',
  "The silt-heart lies still under the chain anchor — your crypt hush crossed Nib's Soft Ledger cut, and even the black water stopped counting pilgrims aloud.":
    'Bahenní srdce leží tiše pod kotvou řetězu — tvé kryptové ticho přešlo Nibův výřez měkké účetní knihy a i černá voda přestala nahlas počítat poutníky.',
  "The ferry stones carry a faint bell hum — bound warning memory sealed the silt-heart, and Caldus's pilgrims already whisper about the current that listens back.":
    'Kameny přívozu nesou slabý zvonový bzukot — svázaná varovná vzpomínka uzavřela bahenní srdce a Caldusovi poutníci už šeptají o proudu, který naslouchá zpět.',
  'Brass foam stains the slick stones where steel ended the echo-touched remnant — the silt-heart is still, and Green Hand gossip drifts back toward Nib\'s stall.':
    'Mosazná pěna barví kluzké kameny tam, kde ocel ukončila zbytek zasažený ozvěnou — bahenní srdce utichlo a klepy Zelené ruky se vrací k Nibovu stánku.',
  'Black water slaps the stones without waking another haunt — the silt-heart matched the silence you bought in the crypt.':
    'Černá voda plácá o kameny, aniž by probudila další přízrak — bahenní srdce sladilo ticho, které jsi koupil v kryptě.',
  'The named silt-heart no longer turns below the crossing — only the open crypt route and shrine roads still pull travelers onward.':
    'Pojmenované bahenní srdce se pod přechodem už netočí — dál táhnou poutníky jen otevřená kryptová cesta a svatynní silnice.',
  'You gain 40 XP for answering the silt-heart echo (steel).':
    'Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (ocelí).',
  'You gain 40 XP for answering the silt-heart echo (study).':
    'Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (studiem).',
  'You gain 40 XP for answering the silt-heart echo (memory).':
    'Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (vzpomínkou).',
  'You gain 40 XP for answering the silt-heart echo (quiet).':
    'Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (tichem).',
  'The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant waits for another listen or steel.':
    'Bahenní srdce drží rytmus, který jsi zachytil — sbírá se pěna a zbytek zasažený ozvěnou čeká na další naslouchání nebo ocel.',
  'Brass foam boils at the chain anchor — the silt-heart doubled when your first listen slipped, and something brass-eyed may climb if you hesitate.':
    'U kotvy řetězu vře mosazná pěna — bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo, a něco s mosaznýma očima může vylézt, pokud zaváháš.',
  'The named silt-heart still turns below the crossing — something in the mud remembers your Echo rite.':
    'Pojmenované bahenní srdce se pod přechodem pořád točí — něco v bahně si pamatuje tvůj obřad ozvěny.',
  'The shadow leaves a pinch of spark residue. Together with one green shard, it can imbue a weapon you already carry.':
    'Stín po sobě zanechá špetku jiskrového zbytku. Spolu s jedním zeleným střepem jím lze očarovat zbraň, kterou už neseš.',
  "A green shard rests under the coins. Five green shards can become a catalog item; one green shard and a shadow's spark residue can imbue a weapon you already carry.":
    'Pod mincemi leží zelený střep. Pět zelených střepů může vytvořit katalogový předmět; jeden zelený střep a jiskrový zbytek ze stínu mohou očarovat zbraň, kterou už neseš.',
  'Dueling (+2 damage).':
    'Souboj (+2 poškození).',
  "Scratches around a stone panel mark the cellar's hidden passage.":
    'Škrábance kolem kamenného panelu označují skrytý průchod sklepa.',
  "You gain 15 XP for uncovering the cellar's hidden passage.":
    'Získáváš 15 XP za objevení skrytého průchodu ve sklepě.',
  "You work the stone pins with thieves' tools.":
    'Zlodějským nářadím uvolňuješ kamenné pojistky.',
  'A brass token stamped with a broken moon lies in the silt.':
    'V bahně leží mosazný žeton s otiskem rozbitého měsíce.',
  'The broken moon is a Goblin Market fence mark — Mara knows the stamp, and Nib will flinch if you press him with it.':
    'Zlomený měsíc je značka plotu na Gobliním trhu — Mara zná pečeť a Nib ucukne, když ho s ní zatlačíš.',
  'Ask Mara about the brass token, or follow the mark toward the Goblin Market.':
    'Zeptej se Mary na mosazný žeton, nebo sleduj značku směrem na Gobliní trh.',
  'An offering bowl hides a map fragment marked with a green hand.':
    'Obětní mísa skrývá fragment mapy označený zelenou rukou.',
  'Nib, a goblin trader, claims the stolen shrine bell changed hands at this market.':
    'Gobliní kupec Nib tvrdí, že ukradený chrámový zvon se na tomto trhu prodal dál.',
  "A rusted key ring holds a shrine tag that reads 'return what was stolen'.":
    'Rezavý svazek klíčů nese štítek chrámu: „Vrať, co bylo ukradeno.“',
  'You already returned the shrine brass — Caldus will still recognize this vault tag as proof.':
    'Chrámovou mosaz už jsi vrátil — Caldus tento štítek z krypty stále uzná jako důkaz.',
  "A rusted key ring holds a shrine tag that reads 'return what was stolen'. You already returned the shrine brass — Caldus will still recognize this vault tag as proof.":
    'Rezavý svazek klíčů nese štítek chrámu: „Vrať, co bylo ukradeno.“ Chrámovou mosaz už jsi vrátil — Caldus tento štítek z krypty stále uzná jako důkaz.',
  "Carved into the wall: 'The Warden keeps tolls even in death.'":
    'Vyryto ve zdi: „Strážce vybírá mýto i po smrti.“',
  'A nameless sarcophagus lid bears claw marks from the inside.':
    'Víko bezejmenného sarkofágu nese stopy drápů zevnitř.',
  'A bounty notice lists stolen shrine goods headed for the market.':
    'Odměna na plakátu uvádí ukradené chrámové věci mířící na trh.',
  'A ferry chain hangs broken; something dragged it into the dark.':
    'Zdvižný řetěz je přetržený; něco ho táhlo do tmy.',
  'Danger follows the waterway.': 'Nebezpečí sleduje tok vody.',
  'Something heavy sloshes against the stones downstream.':
    'Něco těžkého šplouchá o kameny po proudu.',
  "Nib's stall smells of tarnished brass — gossip says a shrine bell changed hands here.":
    'Nibův stánek páchl po matné mosazi — povídá se, že tu změnil majitele chrámový zvon.',
  'Speak with Caldus at the shrine before pressing Nib about theft — take the brass rumor to him for sanction.':
    'Než se u Niba zmíníš o krádeži, promluv s Caldusem ve svatyni — přines mu klepy o mosazi, ať ti povolí pátrání.',
  'Behind a cracked sarcophagus you find an echo shard and 15 gold from a forgotten burial.':
    'Za prasklým sarkofágem najdeš střep ozvěny a 15 zlatých z dávno zapomenutého pohřbu.',
  'You gain 10 XP for uncovering the relic.':
    'Získáváš 10 XP za nalezení relikvie.',
  'You gain 50 XP for uncovering the vault route.':
    'Získáváš 50 XP za odhalení cesty do krypta.',
  "You gain 85 XP for surviving the vault's first descent.":
    'Získáváš 85 XP za přežití prvního sestupu do krypta.',
  'You agree to recover the stolen shrine bell. Caldus says Nib at the Goblin Market may know where it went.':
    'Souhlasíš, že získáš ukradený chrámový zvon. Caldus říká, že Nib na Gobliním trhu možná ví, kam zmizel.',
  'His sanction cools the market heat — Nib\'s potion surcharge for unsanctioned brass gossip ends.':
    'Jeho souhlas zklidní trh — Nib už nepřipočítává přirážku za lektvary kvůli neoprávněným klepům o mosazi.',
};

// Discovery facts are authored in the shared localization catalog as well as
// in this presentation map. Keep the catalog as the fallback source so a new
// campaign discovery cannot silently reappear as English in the Czech journal
// just because this UI convenience map has not been copied yet.
const DISCOVERY_CATALOG_CS = (chapterCatalog as {
  discovery_events_cs?: Record<string, string>;
}).discovery_events_cs ?? {};

const BELL_WARDEN_LEVEL_BLOCK =
  /^(.+) is beyond your current experience \(you are level (\d+); reach at least level (\d+) by winning fights and exploring before you attack\)\.?$/i;

const MECHANIC_PATTERNS_CS: Array<[RegExp, string | ((...args: string[]) => string)]> = [
  [
    /^Perception check:? (\d+) vs DC (\d+) [-—] (success|failure)\.?(.*)$/i,
    (total, dc, outcome, detail) => {
      const verdict = outcome.toLowerCase() === 'success' ? 'úspěch' : 'neúspěch';
      const localizedDetail = detail
        .replace(/ \(Light — advantage\)/gi, ' (Světlo — výhoda)')
        .replace(/Halfling Lucky: 1 → (\d+)\./gi, 'Šťastný půlčík: 1 → $1.')
        .replace(/Guidance \+(\d+) \(the spell ends\)\./gi, 'Vedení +$1 (kouzlo končí).')
        .replace(
          / \(Mara's bond — wet stones she showed you ease the dodge\)/gi,
          ' (Mářino pouto — mokré kameny, které ti ukázala, usnadní záchranu)',
        );
      return `Test Vnímání: ${total} proti ST ${dc} — ${verdict}.${localizedDetail}`;
    },
  ],
  [
    /^(Persuasion|Deception|Intimidation) check: (\d+) vs DC (\d+) [-—] (success|failure|úspěch|neúspěch)\.?(.*)$/i,
    (skill, total, dc, outcome, detail) => {
      const skillName = {
        persuasion: 'Přesvědčování',
        deception: 'Klamání',
        intimidation: 'Zastrašování',
      }[skill.toLowerCase()] ?? skill;
      const verdict = /^(?:success|úspěch)$/i.test(outcome.trim()) ? 'úspěch' : 'neúspěch';
      const localizedDetail = detail
        .replace(/Halfling Lucky: 1 → (\d+)\./gi, 'Šťastný půlčík: 1 → $1.')
        .replace(/Guidance \+(\d+) \(the spell ends\)\./gi, 'Vedení +$1 (kouzlo končí).');
      return `Test ${skillName}: ${total} proti ST ${dc} — ${verdict}.${localizedDetail}`;
    },
  ],
  [
    /^Choose how to approach Nib: (.+)\. A failed approach is spent; a bluff or threat ends any later ledger bargain\.$/i,
    (approaches) => {
      const localized = approaches
        .replace(/\breason\b/gi, 'přesvědčit')
        .replace(/\bbluff\b/gi, 'blafovat')
        .replace(/\bthreaten\b/gi, 'zastrašit')
        .replace(/\bshow proof\b/gi, 'předložit důkaz');
      return `Zvol přístup k Nibovi: ${localized}. Neúspěšný přístup se vyčerpá; blafování nebo hrozba zruší možnost pozdější dohody o účetní knize.`;
    },
  ],
  [
    /^That approach is spent\. Survey the cellar to learn how the tracks open the panel without a roll\.$/i,
    'Tento postup je vyčerpaný. Prozkoumej sklep a zjisti, jak desku otevřít podle stop bez hodu.',
  ],
  [
    /^That approach is spent\. Use the cellar tracks to open the panel without another roll\.$/i,
    'Tento postup je vyčerpaný. Použij stopy ve sklepě a otevři desku bez dalšího hodu.',
  ],
  [
    /^The panel does not budge; the stone remains sealed\. That approach is spent\.$/i,
    'Deska se ani nehne a kámen zůstává uzavřený. Tento postup je vyčerpaný.',
  ],
  [
    /^The pins slip back into place — the panel remains closed\. That approach is spent\.$/i,
    'Kolíky zapadnou zpět a deska zůstává zavřená. Tento postup je vyčerpaný.',
  ],
  [
    /^LEVEL UP! You are now level (\d+)\. Your maximum and current HP increase by (\d+)\.$/i,
    (level, hp) => `POSTUP! Nyní jsi na ${level}. úrovni. Maximum i aktuální životy se zvýšily o ${hp}.`,
  ],
  [
    /^New class features: Ability Score Improvement \(choose \+2 or \+1\/\+1\)\.$/i,
    'Nová schopnost: můžeš rozdělit 2 body vlastností (+2 k jedné, nebo +1 ke dvěma).',
  ],
  [
    /^New class features: (.+)\.$/i,
    (_features) => `Nové schopnosti: ${localizeClassFeatureNames(_features)}.`,
  ],
  [/^Action Surge$/i, 'Akční vlna'],
  [/^Extra Attack$/i, 'Extra útok'],
  [/^Second Wind$/i, 'Druhý dech'],
  [
    /^Choose how to use your two ability points: \+2 to one ability or \+1 to each of two different abilities \(maximum 20\)\.$/i,
    'Rozděl 2 body vlastností: +2 k jedné schopnosti, nebo +1 ke dvěma různým (maximum 20).',
  ],
  [
    /^Choose how to use your two ability points before taking another turn\.$/i,
    'Nejdřív rozděl 2 body vlastností — pak můžeš pokračovat v dalším tahu.',
  ],
  [
    /^New spells learned or prepared: (.+)\.$/i,
    (spells) => `Nová kouzla: ${spells}.`,
  ],
  [
    /^Future progression \(not yet available in combat\): (.+)\.$/i,
    (deferred) => `Budoucí postup (zatím ne v boji): ${deferred}.`,
  ],
  [
    /^Quest accepted: silence the false tolls at the Moonbroken Landing\.$/i,
    'Úkol přijat: utiš falešné mýto u Přístaviště zlomeného měsíce.',
  ],
  [
    /^You travel to (.+)\.$/i,
    (place) => `Cestuješ do ${displayLocationGen(place, 'cs')}.`,
  ],
  [
    /^(.+?) is defeated\. You gain (\d+) XP\.?$/i,
    (name, amount) => `${displayCreature(name.trim(), 'cs')} je poražen. Získáváš ${amount} XP.`,
  ],
  [
    /^(.+?) is defeated\.?$/i,
    (name) => `${displayCreature(name.trim(), 'cs')} je poražen.`,
  ],
  [
    /^You are already at the playable level cap\.?$/i,
    'Už jsi na hratelném stropu úrovně.',
  ],
  [
    /^You gain (\d+) XP(?: for (.+?))?\.?$/i,
    (amount, reason) => {
      if (!reason) return `Získáváš ${amount} XP.`;
      const localized = localizeMechanicsLine(reason, 'cs');
      return `Získáváš ${amount} XP za ${localized.replace(/\.$/, '')}.`;
    },
  ],
  [
    /^You return the shrine bell to Caldus and receive (\d+) gold pieces\.?$/i,
    (gold) => `Vrátíš chrámový zvon Caldusovi a dostaneš ${gold} zlatých.`,
  ],
  [/^returning (?:the )?shrine bell$/i, 'vrácení chrámového zvonu'],
  [
    /^Strength Drain: your Strength drops by (\d+) \(now (\d+)\)\.$/i,
    (loss, now) => `Vysátí Síly: Síla klesá o ${loss} (teď ${now}).`,
  ],
  [
    /^Your Strength is gone — the shadow's touch kills you\.$/i,
    'Síla je pryč — dotek stínu tě zabíjí.',
  ],
  [
    /^Your (strength|dexterity|constitution|intelligence|wisdom|charisma) returns to (\d+)\.$/i,
    (ability, score) => {
      const labels: Record<string, string> = {
        strength: 'Síla',
        dexterity: 'Obratnost',
        constitution: 'Odolnost',
        intelligence: 'Inteligence',
        wisdom: 'Moudrost',
        charisma: 'Charisma',
      };
      return `Tvoje ${labels[ability.toLowerCase()] ?? ability} se vrací na ${score}.`;
    },
  ],
  [
    /^Caldus notices the magic weapon still resting on your (.+)\.$/i,
    (weapon) =>
      `Caldus si všímá magické zbraně, kterou stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^Caldus notices the enchantment still resting on your (.+)\.$/i,
    (weapon) =>
      `Caldus si všímá očarování, které stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^Caldus notices the weapon you crafted still at your side, your (.+)\.$/i,
    (weapon) =>
      `Caldus si všímá zbraně, kterou jsi vyrobil a stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^Nib's eyes stick on the magic weapon still resting on your (.+)\.$/i,
    (weapon) =>
      `Nibovi utkví pohled na magické zbrani, kterou stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^Nib's eyes stick on the enchantment still resting on your (.+)\.$/i,
    (weapon) =>
      `Nibovi utkví pohled na očarování, které stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^Nib's eyes stick on the weapon you crafted still at your side, your (.+)\.$/i,
    (weapon) =>
      `Nibovi utkví pohled na zbrani, kterou jsi vyrobil a stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the vault's first descent, the magic weapon still resting on your (.+) catches the bell-light\.$/i,
    (weapon) =>
      `Při prvním sestupu do krypty chytá světlo zvonů magická zbraň, kterou stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the vault's first descent, the enchantment still resting on your (.+) catches the bell-light\.$/i,
    (weapon) =>
      `Při prvním sestupu do krypty chytá světlo zvonů očarování, které stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the vault's first descent, the weapon you crafted still at your side, your (.+), catches the bell-light\.$/i,
    (weapon) =>
      `Při prvním sestupu do krypty chytá světlo zvonů zbraň, kterou jsi vyrobil a stále neseš: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^The magic weapon still resting on your (.+) is still in your hand beside the captive\.$/i,
    (weapon) =>
      `Magická zbraň, kterou stále neseš, je pořád v ruce vedle vězně: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^The enchantment still resting on your (.+) is still in your hand beside the captive\.$/i,
    (weapon) =>
      `Očarování, které stále neseš, je pořád v ruce vedle vězně: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^The weapon you crafted still at your side, your (.+), is still in your hand beside the captive\.$/i,
    (weapon) =>
      `Zbraň, kterou jsi vyrobil a stále neseš, je pořád v ruce vedle vězně: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On this survey, the magic weapon still resting on your (.+) is still at your side\.$/i,
    (weapon) =>
      `Při tomhle průzkumu je magická zbraň, kterou stále neseš, pořád po tvém boku: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On this survey, the enchantment still resting on your (.+) is still at your side\.$/i,
    (weapon) =>
      `Při tomhle průzkumu je očarování, které stále neseš, pořád po tvém boku: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On this survey, the weapon you crafted still at your side, your (.+), is still with you\.$/i,
    (weapon) =>
      `Při tomhle průzkumu je zbraň, kterou jsi vyrobil a stále neseš, pořád s tebou: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the pit's rim, the magic weapon still resting on your (.+) is still at your side\.$/i,
    (weapon) =>
      `Na okraji jámy je magická zbraň, kterou stále neseš, pořád po tvém boku: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the pit's rim, the enchantment still resting on your (.+) is still at your side\.$/i,
    (weapon) =>
      `Na okraji jámy je očarování, které stále neseš, pořád po tvém boku: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    /^On the pit's rim, the weapon you crafted still at your side, your (.+), is still with you\.$/i,
    (weapon) =>
      `Na okraji jámy je zbraň, kterou jsi vyrobil a stále neseš, pořád s tebou: ${displayInventoryLabel(weapon, 'cs')}.`,
  ],
  [
    BELL_WARDEN_LEVEL_BLOCK,
    (_name, current, needed) =>
      `${displayCreature('Bell Warden', 'cs')} je na tvoji současnou zkušenost příliš nebezpečný (jsi úroveň ${current}; dosáhni alespoň úrovně ${needed} vítěznými souboji a průzkumem, než zaútočíš).`,
  ],
  [
    /^The Bell Warden waits in the Bell Warden's Pit\. Travel to the pit before you challenge it\.$/,
    () =>
      `${displayCreature('Bell Warden', 'cs')} čeká v Jámě strážce zvonu. Nejdřív tam dojdi přes mapu, až ho budeš chtít vyzvat.`,
  ],
  [
    /^The Bell Warden's Pit is sealed until you unlock the Vault route with Caldus\.$/,
    () => 'Jáma strážce zvonu je zamčená, dokud u Calduse neodemkneš cestu do Komnaty ozvěn.',
  ],
  [
    /^That route is not open\. Nearby destinations:\s*(.+)\.?$/i,
    (destinations) => `Tahle cesta není otevřená. Blízké cíle: ${destinations}.`,
  ],
  [
    /^No one here answers to that\. Name an NPC \(Caldus, Nib\) or use a suggested conversation chip\.?$/i,
    'Nikdo tady na to neodpoví. Pojmenuj NPC (Caldus, Nib) nebo použij nabízený čip rozhovoru.',
  ],
  [
    /^You cannot parley while blades are drawn\.?$/i,
    'Během boje nelze vyjednávat.',
  ],
  [
    /^([A-Za-z]+) is not here\. Try (The .+?)(?:\.)?$/i,
    (npc, home) => `${npc} tu není. Zkus ${displayLocation(home, 'cs')}.`,
  ],
  [
    /^No one answers\.?$/i,
    'Nikdo neodpovídá.',
  ],
  [
    /^That quest step cannot be resolved here\.?$/i,
    'Tento krok úkolu tady nejde vyřešit.',
  ],
  [
    /^Nib keeps his distance\. The shrine bell affair is closed\.(.*)$/i,
    (_rest) => `Nib si drží odstup. Záležitost s chrámovým zvonem je uzavřená.${_rest || ''}`,
  ],
  [
    /^Nib smells unsanctioned brass gossip — healing potions are (\d+) gp \(\+(\d+) gp heat\) until Caldus trusts the recovery\.$/,
    (price, surcharge) =>
      `Nib cítí neschválené klepy o mosazi — léčivé lektvary stojí ${price} zl (+${surcharge} zl přirážka), dokud Caldus neposvětí záchranu zvonu.`,
  ],
  [
    /^Caldus smiles quietly\. The vault route is open; the Bell Warden still waits in the pit\.$/i,
    'Caldus se tiše usměje. Cesta do krypta je otevřená; Strážce zvonu stále čeká v jámě.',
  ],
  [
    /^Caldus is ready to reveal the vault — ask him about the vault of echoes to hear the path\.$/i,
    'Caldus je připraven odhalit kryptu — zeptej se ho na Komnatu ozvěn, ať uslyšíš cestu.',
  ],
  [
    /^That action cannot be resolved here\. Try a clearer command or a UI chip\.?$/i,
    'Tuhle akci tady nejde provést. Zkus jasnější příkaz nebo čip v UI.',
  ],
  [
    /^No enemy is in front of you\. Explore the area or wait for a threat to appear\.?$/i,
    'Před tebou není nepřítel. Prozkoumej okolí, nebo počkej, až se objeví hrozba.',
  ],
  [
    /^Attack with (.+?): (\d+) \(d20\s*\+(\d+)\) vs AC (\d+) — (critical miss|miss|hit|critical hit)\.?$/i,
    (weapon, total, mod, ac, result) => {
      const wKey = normalizeKey(weapon);
      const instr = WEAPON_INSTRUMENTAL_CS[wKey] ?? displayInventoryLabel(weapon, 'cs');
      return `Útok ${instr}: ${total} (k20+${mod}) proti OZ ${ac} — ${combatResultCs(result)}.`;
    },
  ],
  [
    /^Attack with (.+?): (\d+) \(d20\s*\+(\d+)\) — (critical miss|miss|hit|critical hit)\.?$/i,
    (weapon, total, mod, result) => {
      const wKey = normalizeKey(weapon);
      const instr = WEAPON_INSTRUMENTAL_CS[wKey] ?? displayInventoryLabel(weapon, 'cs');
      return `Útok ${instr}: ${total} (k20+${mod}) — ${combatResultCs(result)}.`;
    },
  ],
  [/Exploration roll: (\d+) on a six-sided die\.(.*)/i, 'Průzkum: $1 na šestistranné kostce.$2'],
  [
    /^You explore the area but find no immediate threat\.?$/i,
    'Prohledáváš okolí, ale nezahlédneš bezprostřední hrozbu.',
  ],
  [/^You find nothing new here\.?$/i, 'Nenacházíš nic nového.'],
  [
    /^You already logged these tracks here; nothing new stands out\.?$/i,
    'Tyto stopy už znáš — nic nového tě neupoutá.',
  ],
  [
    /^You already logged these clue here; nothing new stands out\.?$/i,
    'Tuto stopu už máš zapsanou — nic nového tě neupoutá.',
  ],
  [
    /^You already logged these clues here; nothing new stands out\.?$/i,
    'Tyto stopy už znáš — nic nového tě neupoutá.',
  ],
  [
    /^You find (\d+) gold pieces tucked beneath loose stones \(a one-time find here\)\.?$/i,
    'Najdeš $1 zlatých pod volnými kameny (v této lokaci jen jednou).',
  ],
  [
    /^You pick over stones and debris, but this area has no loose coin left to find\.?$/i,
    'Prohledáváš kamení a sutiny, ale v této oblasti už nenajdeš volné mince.',
  ],
  [
    /^You take a moment to catch your breath\. No new threat appears\.?$/i,
    'Na chvíli zastavíš a oddychneš. Žádná nová hrozba se neobjeví.',
  ],
  [
    /^You pause to watch and listen\. Searching again so soon reveals nothing new\.?$/i,
    'Zastavíš se a nasloucháš. Hledat znovu tak brzy nic nového neodhalí.',
  ],
  [
    /^You broke away from the fight — surveying again so soon will not find a new threat\.?$/i,
    'Unikl jsi z boje — prohledávat znovu tak brzy žádnou novou hrozbu neodhalí.',
  ],
  [
    /^The fight just ended — surveying again so soon will not find a new threat\.?$/i,
    'Souboj právě skončil — prohledávat znovu tak brzy žádnou novou hrozbu neodhalí.',
  ],
  [
    /^Surveying again so soon will not check for a new threat\.?$/i,
    'Prohledávat znovu tak brzy neověří novou hrozbu.',
  ],
  [
    /^You are hurt — take a short rest here, or a long rest at the Cellar, shrine, or market\.?$/i,
    'Jsi zraněný — dopřej si zde krátký odpočinek, nebo dlouhý odpočinek ve sklepě, svatyni či na trhu.',
  ],
  [
    /^You are hurt — take a long rest here to recover fully\.?$/i,
    'Jsi zraněný — dopřej si zde dlouhý odpočinek a obnov se plně.',
  ],
  [
    /^You are hurt — retreat to the Cellar, shrine, or market for a long rest before pressing deeper\.?$/i,
    'Jsi zraněný — stáhni se do sklepa, svatyně nebo na trh na dlouhý odpočinek, než půjdeš hlouběji.',
  ],
  [
    /^You already took a short rest\. Take a long rest at the Cellar, shrine, or market before another short rest\.?$/i,
    'Už jsi měl krátký odpočinek. Dopřej si dlouhý odpočinek ve sklepě, svatyni či na trhu, než znovu krátce odpočineš.',
  ],
  [
    /^(.+)'s (.+) hits you for (\d+)\. Your HP: (\d+)\/(\d+)\.?$/i,
    (name, _label, dmg, hp, max) =>
      `${displayCreature(name, 'cs')} tě zasáhne za ${dmg}. Tvoje HP: ${hp}/${max}.`,
  ],
  [
    /^(.+) hits you for (\d+)\. Your HP: (\d+)\/(\d+)\.?$/i,
    (name, dmg, hp, max) => `${displayCreature(name, 'cs')} tě zasáhne za ${dmg}. Tvoje HP: ${hp}/${max}.`,
  ],
  [
    /^Combat shift — The Bell Chorus: the (?:Bell Warden|Strážce zvonu)'s shackled bells ring in a deafening chorus!?$/i,
    'Změna boje — Sbor zvonů: spoutané zvony Strážce zvonu zazní ohlušujícím sborem!',
  ],
  [
    /^The Silent Guardian gives way to a resonant assault — cover your ears and brace your will\.?$/i,
    'Tichý strážce ustoupí zvučnému útoku — zakryj si uši a seber vůli.',
  ],
  [
    /^You enter a four-hour trance instead of sleeping\. You are already at full health and all spell slots are restored\.?$/i,
    'Místo spánku vstoupíš do čtyřhodinového transu. Máš plné zdraví a všechny kouzelné sloty jsou obnovené.',
  ],
  [
    /^You enter a four-hour trance instead of sleeping\. (.+)$/i,
    'Místo spánku vstoupíš do čtyřhodinového transu. $1',
  ],
  [
    /^You take a long rest and recover (\d+) HP\.?$/i,
    'Dopřeješ si dlouhý odpočinek a obnovíš $1 HP.',
  ],
  [
    /^The creature has not attacked yet\. Choose your next action\.?$/i,
    'Tvor zatím neútočil. Zvol další akci.',
  ],
  [
    /^You cannot take a short rest while a fight is raging\.?$/i,
    'Během boje nelze krátký odpočinek.',
  ],
  [
    /^You already caught your breath recently\. Take a long rest in a safe camp to recover fully\.?$/i,
    'Nedávno jsi už oddychoval. Pro plné obnovení si dopřej dlouhý odpočinek v bezpečném táboře.',
  ],
  [
    /^You finish a short rest\. (.+)$/i,
    'Dokončíš krátký odpočinek. $1',
  ],
  [
    /^You are already at full health — a short rest changes nothing\.?$/i,
    'Máš plné zdraví — krátký odpočinek nic nezmění.',
  ],
  [
    /^You take a short rest and recover (\d+) HP\. Your HP: (\d+)\/(\d+)\.?$/i,
    'Krátký odpočinek: obnovíš $1 životů. Životy: $2/$3.',
  ],
  [
    /^You drink a healing potion and recover (\d+) HP\. Your HP: (\d+)\/(\d+)\.?$/i,
    'Vypiješ léčivý lektvar a obnovíš $1 životů. Životy: $2/$3.',
  ],
  [
    /^Hit die: 1d(\d+) \+ Constitution\.?$/i,
    'Kostka životů: 1k$1 + Odolnost.',
  ],
  [
    /^You cannot rest while a fight is still raging\.?$/i,
    'Dokud zuří boj, nemůžeš odpočívat.',
  ],
  [
    /^You cannot take a long rest here — the ruins are too exposed\. Retreat to the Whispering Cellar, the shrine, or Nib's market\.?$/i,
    'Tady nelze dlouhý odpočinek — ruiny jsou příliš vystavené. Vrať se do Šeptajícího sklepa, ke svatyni nebo na Gobliní trh.',
  ],
  [
    /^You cannot take a long rest here — the ruins are too exposed\. Take a short rest if you still can, or retreat to the Whispering Cellar, the shrine, or Nib's market for a long rest\.?$/i,
    'Tady nelze dlouhý odpočinek — ruiny jsou příliš vystavené. Dopřej si krátký odpočinek, pokud ještě můžeš, nebo se vrať do Šeptajícího sklepa, ke svatyni či na Gobliní trh na dlouhý odpočinek.',
  ],
  [
    /^You are already at full health and all spell slots are restored\.?$/i,
    'Máš plné zdraví a všechny kouzelné sloty jsou obnovené.',
  ],
  [
    /^You take a long rest and recover (\d+) HP; all spell slots are restored\.?$/i,
    'Dlouhý odpočinek: obnovíš $1 životů; všechny kouzelné sloty jsou doplněné.',
  ],
  [
    /^You take a long rest and recover (\d+) HP\. Long rest restores (\d+) Hit Die\. Hit Dice left: (\d+) of (\d+)\.?$/i,
    'Dlouhý odpočinek: obnovíš $1 životů. Obnoví se $2 kostka životů. Zbývá kostek životů: $3 z $4.',
  ],
  [
    /^You take a long rest and recover (\d+) HP\.?$/i,
    'Dlouhý odpočinek: obnovíš $1 životů.',
  ],
  [/Intelligence check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test inteligence: $1 proti ST $2 — $3.'],
  [/Wisdom check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test moudrosti: $1 proti ST $2 — $3.'],
  [/Charisma check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test charismy: $1 proti ST $2 — $3.'],
  [/Strength check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test síly: $1 proti ST $2 — $3.'],
  [/Dexterity check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test obratnosti: $1 proti ST $2 — $3.'],
  [/Constitution check: (\d+) vs DC (\d+) [-—] (success|failure)\.?/i, 'Test výdrže: $1 proti ST $2 — $3.'],
  [
    /^(Athletics|Acrobatics) check (\d+) vs DC (\d+) [-—] (success|failure)\.(.*)$/i,
    (skill, total, dc, outcome, detail) => {
      const skillName = skill.toLowerCase() === 'athletics' ? 'Atletiky' : 'Akrobacie';
      const verdict = outcome.toLowerCase() === 'success' ? 'úspěch' : 'neúspěch';
      const localizedDetail = detail
        .replace(/Halfling Lucky: 1 → (\d+)\./gi, 'Šťastný půlčík: 1 → $1.')
        .replace(/Guidance \+(\d+) \(the spell ends\)\./gi, 'Vedení +$1 (kouzlo končí).')
        .replace(/hermit insight — the broken chain's telltale grip/gi, 'poustevnický vhled — bezpečný úchop zlomeného řetězu');
      return `Test ${skillName}: ${total} proti ST ${dc} — ${verdict}.${localizedDetail}`;
    },
  ],
  [
    /^(Investigation|Athletics|Stealth|Religion|History|Nature|Medicine|Survival|Animal Handling|Insight|Sleight of Hand|Arcana) check: (\d+) vs DC (\d+) [-—] (success|failure)\.?(.*)$/i,
    (skill, total, dc, outcome, detail) => {
      const skillName = {
        investigation: 'Pátrání',
        athletics: 'Atletika',
        stealth: 'Nenápadnost',
        religion: 'Náboženství',
        history: 'Historie',
        nature: 'Příroda',
        medicine: 'Lékařství',
        survival: 'Přežití',
        'animal handling': 'Zacházení se zvířaty',
        insight: 'Vhled',
        'sleight of hand': 'Šikovnost',
        arcana: 'Mystika',
      }[skill.toLowerCase()] ?? skill;
      const verdict = outcome.toLowerCase() === 'success' ? 'úspěch' : 'neúspěch';
      const localizedDetail = detail
        .replace(/Halfling Lucky: 1 → (\d+)\./gi, 'Šťastný půlčík: 1 → $1.')
        .replace(/Guidance \+(\d+) \(the spell ends\)\./gi, 'Vedení +$1 (kouzlo končí).');
      return `Test ${skillName}: ${total} proti ST ${dc} — ${verdict}.${localizedDetail}`;
    },
  ],
  [
    /^You slip into the current and slam against the stones\. You take (\d+) damage\. Your HP: (\d+)\/(\d+)\.?$/i,
    (damage, hp, maxHp) => `Proud tě strhne a udeříš o kameny. Utrpíš ${damage} poškození. Životy: ${hp}/${maxHp}.`,
  ],
  [
    /Saving throw — (\w+)\. DC (\d+)\.?/i,
    (ability, dc) => `Záchranný hod — ${localizeAbilityName(ability)}. ST ${dc}.`,
  ],
  [
    /(.+) saving throw — (\w+)\. DC (\d+)/i,
    (label, ability, dc) => `${label} — záchranný hod na ${localizeAbilityName(ability)}. ST ${dc}.`,
  ],
  [
    /Roll (\d+)(?:\/(\d+) \((advantage|disadvantage)\))? ([+\-]?\d+) total save modifier = (\d+) — (success|failure)/i,
    (natural, second, mode, modifier, total, outcome) => {
      const dice = second
        ? `${natural}/${second} (${mode === 'advantage' ? 'výhoda' : 'nevýhoda'})`
        : natural;
      const verdict = outcome === 'success' ? 'úspěch' : 'neúspěch';
      return `Hod ${dice} ${modifier} celkový bonus záchrany = ${total} — ${verdict}`;
    },
  ],
  [/Roll (\d+) \+ (-?\d+) save = (\d+) — (success|failure)/i, 'Hod $1 + $2 = $3 — $4.'],
  [/You are paralyzed \(incapacitated\)\./i, 'Jsi paralyzovaný (neschopný jednat).'],
  [/The target loses focus — disadvantage on its next attack roll\./i,
    'Cíl ztrácí soustředění — nevýhoda na příští útok.'],
  [/Roll (\d+) \+ (-?\d+) ability(?: \+(\d+) proficiency)? = (\d+) — (success|failure)/i,
    'Hod $1 + $2 síla$3 = $4 — $5.'],
  [/Attack roll: (.*)/i, 'Útočný hod: $1'],
  [
    /^Damage (\d+)(?: \(([^)]+)\))?; (.+) has (\d+)\/(\d+) HP\.?$/i,
    (amount, dice, name, hp, maxHp) => {
      const foe = displayCreature(name, 'cs');
      const dicePart = dice
        ? ` (${dice.replace(/(\d+)d(\d+)/gi, '$1k$2').replace(/\bmodifier\b/gi, 'úprava')})`
        : '';
      return `Poškození ${amount}${dicePart}; ${foe} má ${hp}/${maxHp} životů.`;
    },
  ],
  [
    /^Damage (\d+)(?: \(([^)]+)\))? —(?: the )?(.+) has (\d+)(?:\/(\d+))? HP(?: left)?\.?$/i,
    (amount, dice, name, hp, maxHp) => {
      const foe = displayCreature(name, 'cs');
      const dicePart = dice
        ? ` (${dice.replace(/(\d+)d(\d+)/gi, '$1k$2').replace(/\bmodifier\b/gi, 'úprava')})`
        : '';
      const hpPart = maxHp ? `${hp}/${maxHp}` : hp;
      return `Poškození ${amount}${dicePart}; ${foe} má ${hpPart} životů.`;
    },
  ],
  [/^Damage (\d+)(.*)$/i, 'Poškození: $1$2'],
  [/^(.+) takes (\d+) damage\.?$/i, '$1 utrpí $2 poškození.'],
  [/^An enemy appears: (.+?)\.?$/i, (foe) => `Objevuje se nepřítel: ${displayCreature(foe, 'cs')}.`],
  [
    /^Initiative: you (\d+) \(DEX\), (.+) (\d+) \(DEX\)\. You act first\.?$/i,
    (you, foe, foeRoll) =>
      `Iniciativa: ty ${you} (OBR), ${displayCreature(foe, 'cs')} ${foeRoll} (OBR). Hraješ první.`,
  ],
  [
    /^Initiative: you (\d+) \(DEX\), (.+) (\d+) \(DEX\)\. (.+) acts first\.?$/i,
    (you, foe, foeRoll, actor) =>
      `Iniciativa: ty ${you} (OBR), ${displayCreature(foe, 'cs')} ${foeRoll} (OBR). ${displayCreature(actor, 'cs')} jedná první.`,
  ],
  [/^Initiative: (.*)$/i, 'Iniciativa: $1'],
  [
    /^You (advance|retreat) (\d+) ft — now (\d+) ft from (.+)\. Movement remaining: (\d+) ft\.?$/i,
    (verb, steps, distance, foe, remaining) => {
      const move = verb.toLowerCase() === 'retreat' ? 'Ustoupíš' : 'Přiblížíš se';
      return `${move} o ${steps} stop — teď ${distance} stop od ${creatureGenitive(displayCreature(foe, 'cs'))}. Zbývá pohyb: ${remaining} stop.`;
    },
  ],
  [
    /^(.+)'s ranged attack misses\.?$/i,
    (foe) => `${displayCreature(foe, 'cs')} mine střelou.`,
  ],
  [
    /^(.+)'s ranged attack hits you for (\d+)\. Your HP: (\d+)\/(\d+)\.?$/i,
    (foe, dmg, hp, maxHp) =>
      `${displayCreature(foe, 'cs')} tě zasáhne střelou za ${dmg}. Tvoje HP: ${hp}/${maxHp}.`,
  ],
  [
    /^(.+)'s attack misses\.?$/i,
    (foe) => `${displayCreature(foe, 'cs')} mine.`,
  ],
  [
    /^(.+)'s disadvantaged attack misses\. You keep your guard\.?$/i,
    (foe) => `${foe} mine i s nevýhodou. Držíš kryt.`,
  ],
  [
    /^(.+)'s attack misses despite advantage against you\.?$/i,
    (foe) => `${foe} mine i přes výhodu proti tobě.`,
  ],
  [/^Quest complete\.?$/i, 'Úkol splněn.'],
  [
    /^Chapter complete: the shrine's bells fall silent\. You claim (\d+) gold from the vault and earn a clear route back to the surface\.?$/i,
    (gold) =>
      `Kapitola dokončena: zvony svatyně utichnou. Získáš ${gold} zlata z krypty a volnou cestu zpět na povrch.`,
  ],
  [
    /^Return to Caldus at (?:the Shrine of the Forgotten|Svatyně zapomenutých) — he will want to hear how the Warden fell, and what still stirs beneath the quiet\.?$/i,
    'Vrať se ke Caldusovi do Svatyně zapomenutých — bude chtít slyšet, jak Strážce padl a co se ještě hýbe pod tichem.',
  ],
  [
    /^Caldus pays a shrine bounty of (\d+) gp for ending the Green Hand brass war\.?$/i,
    (gp) => `Caldus vyplatí odměnu svatyně ${gp} zl za ukončení mosazné války Zelené ruky.`,
  ],
  [
    /^(Hide|Cunning Action: Hide) — you melt into cover \(Stealth (\d+)\)\. Your next strike has advantage\.(.*)$/i,
    (_label, total, note) =>
      `Schováš se (Nenápadnost ${total}). Příští útok máš s výhodou.${note}`,
  ],
  [
    /^(Hide|Cunning Action: Hide) — you fail to find cover \(Stealth (\d+)\)\. You are exposed\.(.*)$/i,
    (_label, total, note) =>
      `Nedaří se ti schovat (Nenápadnost ${total}). Jsi odhalený.${note}`,
  ],
  [
    /^Until the start of your next turn, attacks against you by enemies you can see have disadvantage, and your Dexterity saving throws have advantage\.?$/i,
    'Do začátku tvého dalšího tahu mají útoky nepřátel, které vidíš, nevýhodu a tvé záchranné hody na Obratnost mají výhodu.',
  ],
  [/^There is no shop here\.?$/i, 'Tady žádný obchod není.'],
  [/^closing the Green Hand campaign$/i, 'ukončení tažení Zelené ruky'],
  [/^resolving the Echo Ward \((bound|silenced|fought)\)$/i, (_path) => 'vyřešení Ozvěnové stráže'],
  [/^securing proof of the stolen shrine goods$/i, 'zajištění důkazu o ukradeném chrámovém zboží'],
  [/^Combat opens at (\d+) ft\.?$/i, (distance) => `Boj začíná na ${distance} stop.`],
  [/^Choose your next action\.?$/i, 'Zvol další akci.'],
  [/^You end your turn\.?$/i, 'Ukončíš tah.'],
  [
    /^Second Wind restores (\d+) HP \(([^)]+)\)\. Your HP: (\d+)\/(\d+)\.?$/i,
    (gained, dice, hp, maxHp) =>
      `Druhý dech obnoví ${gained} životů (${dice.replace(/d/gi, 'k')}). Tvoje HP: ${hp}/${maxHp}.`,
  ],
  [/^Second Wind is available again\.?$/i, 'Druhý dech je znovu k dispozici.'],
  [/^Action Surge! You can take another action this turn\.?$/i, 'Akční vlna! V tomto tahu můžeš provést další akci.'],
  [/^Hit Dice left: (\d+) of (\d+)\.?$/i, 'Zbývá kostek životů: $1 z $2.'],
  [
    /^Defeated in combat\. You black out and wake at (.+) with 1 HP \((\d+)\/(\d+)\)\.?$/i,
    (place, hp, maxHp) =>
      `Porážka v boji. Omdlíš a probudíš se v ${displayLocation(place, 'cs')} s 1 životem (${hp}/${maxHp}).`,
  ],
  [
    /^A wall of sound rolls from the pit — Wisdom save \(DC (\d+)\) to keep your footing as the chorus hits\.?$/i,
    (dc) => `Z jámy se valí stěna zvuku — záchranný hod na Moudrost (ST ${dc}), abys udržel rovnováhu, když sbor udeří.`,
  ],
  [/^Bell Chorus — Wisdom saving throw!?$/i, 'Sbor zvonů — záchranný hod na Moudrost!'],
  [
    /^You grit through the reverberation; your mind stays sharp\.?$/i,
    'Vydržíš doznívání; mysl ti zůstane ostrá.',
  ],
  [/^The kobold spits alchemical froth — dodge or burn!?$/i, 'Kobold plivne alchymistickou pěnu — uhni, nebo shoříš!'],
  [/^You avoid the worst of the spittle\. You take no damage\.?$/i, 'Vyhneš se nejhoršímu z plivance. Neutrpíš žádné poškození.'],
  [/^You avoid the worst of the spittle\.?$/i, 'Vyhneš se nejhoršímu z plivance.'],
  [
    /^Opportunity attack — (.+) lashes out as you withdraw\.?$/i,
    (foe) => `Útok příležitosti — ${displayCreature(foe, 'cs')} udeří, když ustupuješ.`,
  ],
];

function localizeDiscoveryLine(line: string): string {
  const trimmed = line.trim();
  const match = /^New discovery:\s*(.+)$/i.exec(trimmed);
  if (!match) return trimmed;
  const body = match[1].trim();
  const cs = DISCOVERY_BODY_CS[body] ?? DISCOVERY_CATALOG_CS[body] ?? body;
  return `Nový nález: ${cs}`;
}

/**
 * Localize a single engine event line for journal/combat UI (facts unchanged in DB).
 */
export function presentEngineEventLine(line: string, locale: Locale): string {
  if (locale !== 'cs' || !line.trim()) return line;
  const trimmed = line.trim();
  if (/^New discovery:/i.test(trimmed)) return localizeDiscoveryLine(line);
  if (DISCOVERY_BODY_CS[trimmed] || DISCOVERY_CATALOG_CS[trimmed]) {
    return DISCOVERY_BODY_CS[trimmed] ?? DISCOVERY_CATALOG_CS[trimmed];
  }
  const knownNarration = presentKnownNarrationLine(trimmed, locale);
  if (knownNarration !== trimmed) {
    return rewriteLeftoverCzechSkillProse(localizeEmbeddedSceneNames(knownNarration, locale));
  }
  const arrival = displayArrivalBeat(trimmed, locale);
  if (arrival !== trimmed) return arrival;
  const leftover = rewriteLeftoverCzechSkillProse(trimmed);
  if (leftover !== trimmed) return leftover;
  return rewriteLeftoverCzechSkillProse(localizeMechanicsLine(line, locale));
}

/**
 * Present a multi-line engine narration without changing the persisted facts.
 * Combat results can combine authored prose and mechanic lines in one block;
 * each line must go through the same catalog/mechanics presentation path.
 */
export function presentEngineNarration(text: string, locale: Locale): string {
  if (locale !== 'cs' || !text.trim()) return text;
  return text
    .split('\n')
    .flatMap(line => {
      if (!line.trim()) return [line];
      // Lite narration can flatten the authored prose and the following
      // engine facts into one paragraph. Split only on known event starts so
      // ordinary story sentences keep their original wording.
      const clauses = line.trim().split(
        /\s+(?=(?:New discovery:|An enemy appears:|Combat opens at\s+\d+\s+ft\.|Initiative:|Choose your next action\.?|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][^.\n]*?'s (?:ranged )?attack (?:misses|hits you for)\b))/u,
      );
      return clauses.map(clause => presentEngineEventLine(clause, locale));
    })
    .join('\n');
}

export function rewriteLeftoverCzechSkillProse(line: string): string {
  const attempt = line.match(/^Pokus o (.+) selže\.?$/i);
  if (attempt) {
    const action = leftoverActionCs(attempt[1]);
    return action ? `Pokus ${action} selže.` : line;
  }
  const careful = line.match(/^Pozorně (.+) — okamžik ti přeje\.?$/i);
  if (careful) {
    const action = leftoverActionCs(careful[1]);
    return action ? `Pozorně ${action} — okamžik ti přeje.` : line;
  }
  const trying = line.match(/^Zkoušíš (.+), ale pokus se nepovede\.?$/i);
  if (trying) {
    const action = leftoverActionCs(trying[1]);
    return action ? `Zkoušíš ${action}, ale pokus se nepovede.` : line;
  }
  const unknown = line.match(/^Zkoušíš: ([^.]+)\./);
  if (unknown) {
    const foldedUnknown = unknown[1].toLowerCase();
    const action = leftoverActionCs(unknown[1])
      ?? (
        foldedUnknown.includes('tábora banditů') || foldedUnknown.includes('tábora loupežníků')
          ? 'cestu do Tábora loupežníků'
          : null
      );
    if (action) return line.replace(`Zkoušíš: ${unknown[1]}.`, `Zkoušíš: ${action}.`);
  }
  return line;
}

function leftoverActionCs(action: string): string | null {
  const folded = action.trim().toLowerCase();
  const mapped: Record<string, string> = {
    'persuade rell to drop the toll': 'přesvědčit Rella, ať pustí mýto',
    'negotiate a deal about the green hand brass': 'domluvit obchod o mosazi Zelené ruky',
    'disarm the glyph trap': 'zneškodnit glyfovou past',
    'bind the echo ward': 'svázat Ozvěnovou stráž',
    'bind the ozvěnová stráž': 'svázat Ozvěnovou stráž',
    'silence the echo ward with intimidation': 'umlčet Ozvěnovou stráž zastrašením',
    'pay the scavengers off': 'vyplatit sběrače',
  };
  return mapped[folded] ?? null;
}

const CHAPTER_ONE_KNOWN_LINES_CS: Record<string, string> = {
  "Caldus's ledger briefing still holds: the first Bell Chorus Wisdom save will be DC 11 instead of 13.":
    'Caldusova rada z účetní knihy stále platí: první záchranný hod na Moudrost proti Sboru zvonů bude mít ST 11 místo 13.',
  "Caldus listens as you recount the pit carving — 'The Warden keeps tolls even in death.'":
    'Caldus poslouchá, jak popisuješ nápis z jámy — „Strážce vybírá mýto i po smrti.“',
  'He hums the Bell Chorus rhythm the Warden will force at half strength, tapping the beat until you can hold it.':
    'Caldus brouká rytmus Sboru zvonů, který Strážce v poloviční síle vnutí, a vyťukává takt, dokud ho neudržíš.',
  'This should ease your first Wisdom save against the Bell Chorus; it will not guarantee success, only a fairer chance.':
    'To by mělo ulehčit tvůj první záchranný hod na Moudrost proti Sboru zvonů; úspěch to nezaručí, jen ti dá férovější šanci.',
  'In the Vault of Echoes you may still choose optional aid — free the captive to blunt the Warden\'s first reaction, or spend an Echo shard on the bells for advantage on your first strike. Neither is required.':
    'V Komnatě ozvěn si stále můžeš zvolit nepovinnou pomoc — osvoboď vězně a otup první reakci Strážce, nebo utrať střep ozvěny na zvony a získej výhodu při prvním úderu. Nic z toho není povinné.',
  'Study the toll carving on the pit wall for Bell Chorus lore, then face the Bell Warden when you are ready.':
    'Prostuduj nápis s mýtem na stěně jámy kvůli nauce o Sboru zvonů a pak se postav Strážci zvonu, až budeš připraven.',
  'The carving warned how the Chorus feeds on sound — face the Bell Warden when you are ready.':
    'Rytina varovala, jak se Sbor živí zvukem — až budeš připraven, postav se Strážci zvonu.',
  "Return to the Bell Warden's Pit — you already studied the toll carving; face the Warden when ready.":
    'Vrať se do Jámy strážce zvonu — nápis s mýtem už jsi prostudoval; až budeš připraven, postav se Strážci.',
  'Face the Strážce zvonu when ready — the toll carving has already warned you of the Chorus.':
    'Až budeš připraven, postav se Strážci zvonu — nápis s mýtem tě už varoval před Sborem.',
  "Wall carving: Warden keeps tolls · carved":
    'Rytina na stěně: Strážce vybírá mýto · prozkoumaná',
  "Wall carving: Warden keeps tolls · prozkoumaná":
    'Rytina na stěně: Strážce vybírá mýto · prozkoumaná',
  'Shackled bells rattle on rusted chains across the pit.':
    'Spoutané zvony řinčí na zrezivělých řetězech napříč jámou.',
  'Broken moon tokens glitter in the silt. Rell watches the toll rope — survey the pier, talk him down, pay, or cut the rope with steel.':
    'Žetony rozlomeného měsíce se třpytí v bahně. Rell hlídá mýtné lano — prozkoumej molo, přemluv ho, zaplať, nebo lano přeřízni ocelí.',
  'Rell keeps one hand on the rope. Your last persuasion failed — only gold or steel will clear the Moonbroken pier now.':
    'Rell drží jednu ruku na laně. Poslední přesvědčování selhalo — Přístaviště zlomeného měsíce teď otevře jen zlato nebo ocel.',
  'The toll rope sags slack — Rell let you pass, whether by words or gold. Green-hand chalk still marks crates bound for the ledger cut.':
    'Mýtné lano ochable visí — Rell tě nechal projít, ať už díky slovům, nebo zlatu. Křída Zelené ruky pořád označuje bedny mířící do účetního výřezu.',
  "Black water slaps pilings under a faded broken-moon mark. Sera's crate is gone — the last Green Hand pier run closed.":
    'Černá voda pleská do pilot pod vybledlou značkou zlomeného měsíce. Serina bedna je pryč — poslední molo Zelené ruky je uzavřené.',
  'Wax seals match the Soft Ledger scrap in your notes. The warehouse crate waits for Caldus unless you already reported.':
    'Voskové pečeti odpovídají útržku z měkké účetní knihy v poznámkách. Bedna ve skladu čeká na Calduse, pokud už jsi nepodal zprávu.',
  'Wet boot prints circle the warehouse door. Ambush steel already met you — Sera still guards the last crate by pay, words, or proof.':
    'Mokré stopy bot obkružují dveře skladu. Ocel přepadení už tě přivítala — Sera pořád hlídá poslední bednu; zaplať, mluv, nebo přines důkaz.',
  'Sera keeps her hand on the crate nails. Persuasion failed — pay pier gold, investigate seals, or fight for the broken-moon proof.':
    'Sera drží ruku na hřebících bedny. Přesvědčování selhalo — zaplať za molo, prozkoumej pečeti, nebo bojuj o důkaz zlomeného měsíce.',
  'Broken-moon chalk marks a warehouse above black water. Sera heard the landing was threatened — her crate price and patience both run harder.':
    'Křída zlomeného měsíce značí sklad nad černou vodou. Sera slyšela, že přístavišti někdo vyhrožoval — cena bedny i její trpělivost jsou vyšší.',
  'Broken-moon chalk marks a warehouse above black water. Sera has heard a courier story from the landing and will test it before she bargains.':
    'Křída zlomeného měsíce značí sklad nad černou vodou. Sera slyšela kurýrní historku z přístaviště a před smlouváním ji prověří.',
  'Ash cools in abandoned cookfires. The runner you spared is long gone — only the empty drill-yard remembers that mercy after the Bell Warden fell.':
    'Popel v opuštěných ohništích chladne. Běžec, kterému jsi ušetřil život, je dávno pryč — milost po pádu Strážce zvonu si pamatuje už jen prázdné cvičiště.',
  'Ash cools where hard justice left a colder camp. The corner that held a wounded runner stays empty under the quiet after the Vault.':
    'Popel chladne tam, kde tvrdá spravedlnost zanechala ještě chladnější tábor. Kout, v němž ležel zraněný běžec, zůstává prázdný v tichu po Komnatě.',
  "Cookfires are dead. The ledger is gone from this yard — the market and shrine already felt that theft, and the Warden's silence seals the chapter.":
    'Ohniště vyhasla. Kniha z tohoto dvora zmizela — trh i svatyně už pocítily tu krádež a Strážcovo ticho uzavírá kapitolu.',
  "The bandit yard is quiet under the chapter's end. Wind picks at cold ash where drills once rattled.":
    'Loupežnické cvičiště je pod koncem kapitoly tiché. Vítr rozhrabává studený popel tam, kde kdysi řinčel výcvik.',
  "Cookfires smolder untended. The captain's drill-yard is empty — a false-bottom cot still waits if you returned for the abandoned stash.":
    'Ohniště bez dozoru doutnají. Kapitánovo cvičiště je prázdné — pokud se vrátíš pro opuštěnou kořist, pořád čeká lůžko s dvojitým dnem.',
  "Cookfires smolder untended. The captain's drill-yard is empty — whoever held the shrine ledger is gone, and the camp knows it.":
    'Ohniště bez dozoru doutnají. Kapitánovo cvičiště je prázdné — kdokoli držel svatynní knihu, je pryč a tábor to ví.',
  'Sentries pace with drawn steel. Rough laughter has thinned — the camp knows an outsider slipped through.':
    'Hlídky přecházejí s tasenou ocelí. Hrubý smích utichl — tábor ví, že dovnitř proklouzl cizinec.',
  "The captain's tent is still watched. Soft approaches already failed — steel may be the only way left to the shrine goods ledger.":
    'Kapitánův stan je pořád hlídaný. Měkké přístupy už selhaly — ocel možná zůstává jedinou cestou ke knize svatynního zboží.',
  "Caldus listens past the quiet bell — dock steel at the broken-moon pier still echoes in pilgrim whispers.":
    'Caldus naslouchá za tichem zvonu — ocel z mola zlomeného měsíce stále doznívá v šeptání poutníků.',
  'Caldus weighs copied broken-moon seals by the altar — the last pier crate closed before bandit runners chased the brass inland.':
    'Caldus u oltáře zvažuje opsané pečetě zlomeného měsíce — poslední bedna na molu se uzavřela dřív, než táboroví běžci zahnali mosaz do vnitrozemí.',
  'Caldus tends the shrine knowing the Broken Moon Wharf went dark — the north brass road broke at the pier before the river mud stirred.':
    'Caldus hlídá svatyni s vědomím, že Molo zlomeného měsíce ztichlo — severní mosazná cesta se zlomila na molu dřív, než se pohnulo říční bahno.',
  'Soft-bound Green Hand ledger · wet ink':
    'Měkká účetní kniha Zelené ruky · mokrý inkoust',
  'Soft-bound Green Hand ledger · read':
    'Měkká účetní kniha Zelené ruky · přečtená',
  "Damp culvert air; a courier's chalk still frames the narrow cut. The soft-bound ledger waits if you mean to read it.":
    'Vlhký vzduch z kanálu; křída kurýra stále lemuje úzký výřez. Měkká účetní kniha čeká, pokud ji chceš pročíst.',
  'Brass stacks hide their manifests — try words, coin, or steel.':
    'Mosazné hromady skrývají manifesty — zkus slova, mince, nebo ocel.',
  "Vex's hobgoblin grin hardens. Persuasion already failed — pay hush gold, copy manifests for Caldus, or call steel.":
    'Vexův hobití škleb ztuhne. Přesvědčování už selhalo — zaplať za mlčení, opiš manifesty pro Calduse, nebo přivolej ocel.',
  'Vex laughs. Coin or steel — not empty courtesy.':
    'Vex se zasměje. Mince nebo ocel — ne prázdná zdvořilost.',
  'New discovery: Carved into the wall: \'The Warden keeps tolls even in death.\'':
    'Nový nález: Ve zdi je vyryto: „Strážce vybírá mýto i po smrti.“',
  'A rusted key ring near the bells holds a shrine tag — inspect it before the Pit costs more.':
    'U zvonů leží zrezivělý svazek klíčů se svatynním štítkem — prohlédni ho, než tě vstup do Jámy vyjde dráž.',
  'Caldus thanks you and warns that the bell thief fled toward The Vault of Echoes beneath the corridor. The Bell Warden still guards the pit.':
    'Caldus ti poděkuje a varuje, že zloděj zvonu uprchl Potopenou chodbou ke Komnatě ozvěn. Strážce zvonu stále hlídá jámu.',
  'He urges you to brave the vault first — you will need experience before the pit.':
    'Naléhá, abys nejdřív prošel Komnatou ozvěn — před vstupem do jámy potřebuješ zkušenosti.',
  "You leave the offering untouched. The shrine feels right somehow. Caldus's trust may buy pilgrim charity at Nib's market stall later.":
    'Necháš oběť nedotčenou. Svatyně působí správně. Caldusova důvěra ti později může u Nibova stánku přinést poutnický dar.',
  "You remind Nib that Caldus trusts pilgrims who leave the cracked altar alone.":
    'Připomeneš Nibovi, že Caldus věří poutníkům, kteří nechávají popraskaný oltář na pokoji.',
  'He grudgingly counts 8 gp from a tin labeled for shrine travelers.':
    'Neochotně odpočítá 8 zl z plechovky označené pro poutníky ke svatyni.',
  'Respect at the altar bought you real market coin — not only kinder words from Caldus.':
    'Úcta k oltáři ti vynesla skutečné mince z trhu — nejen laskavější slova od Calduse.',
  "Mara's lantern steadies. She already heard the shrine bells quiet — Caldus knows the Bell Warden fell.":
    "Mařina lucerna se ustálí. Už slyšela, že zvony svatyně ztichly — Caldus ví, že Strážce zvonu padl.",
  "Mara names the pulse at last: the silt-heart under the ferry stones — slower now that the crypt warning is gone.":
    "Mara konečně pojmenuje tep: bahenní srdce pod kameny přívozu — pomalejší teď, když kryptové varování zmizelo.",
  "Mara names the pulse at last: a silt-heart under the ferry stones — jealous of the warning you silenced in the crypt.":
    "Mara konečně pojmenuje tep: bahenní srdce pod kameny přívozu — žárlí na varování, které jsi v kryptě umlčel.",
  "Walk the corridor to the Underground River if you want the water to remember what you did in the crypt.":
    "Projdi chodbou k Podzemní řece, pokud chceš, aby si voda pamatovala, co jsi udělal v kryptě.",
  "Spend muted brass dust on Play before the next Stealth beat that cannot echo, or walk the waterway if something still stirs in the silt.":
    "Utrať ztlumený mosazný prach na Hře před dalším krokem Nenápadnosti, který nesmí ozvěnu, nebo projdi vodní cestu, pokud se v bahně ještě něco hýbe.",
  "Scraped brass dust ghosts the slick stones — steel ended the haunt below, and the river carries that blade-work back toward Caldus.":
    "Setřený mosazný prach straší na kluzkých kamenech — ocel ukončila přízrak dole a řeka nese tu práci čepele zpět ke Caldusovi.",
  "Brass foam gathers at the chain anchor — steel already ended one haunt, and the silt-heart tests whether blade-work is your only tongue here.":
    "U kotvy řetězu se sbírá mosazná pěna — ocel už ukončila jeden přízrak a bahenní srdce zkouší, jestli je tu tvým jediným jazykem práce čepele.",
  "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant waits for another listen or steel.":
    "Bahenní srdce drží rytmus, který jsi zachytil — sbírá se pěna a zbytek zasažený ozvěnou čeká na další naslouchání nebo ocel.",
  "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant waits for bound memory, your Echo charm, or steel.":
    "Bahenní srdce drží rytmus, který jsi zachytil — sbírá se pěna a zbytek zasažený ozvěnou čeká na svázanou vzpomínku, amulet ozvěny, nebo ocel.",
  "The silt-heart keeps the rhythm you caught — foam gathers, and the echo-touched remnant waits for a quiet crossing or muted brass dust.":
    "Bahenní srdce drží rytmus, který jsi zachytil — sbírá se pěna a zbytek zasažený ozvěnou čeká na tichý přechod nebo ztlumený mosazný prach.",
  "The silt-heart drums under the ferry stones — bound crypt memory still rides the current, and the pulse asks whether pilgrims hear it again.":
    "Bahenní srdce bubnuje pod kameny přívozu — svázaná kryptová vzpomínka pořád jede s proudem a tep se ptá, jestli ho poutníci znovu uslyší.",
  "Black water slaps the stones in a jealous hush — the silt-heart turns where you erased the crypt warning, hungry for a quiet answer.":
    "Černá voda plácá o kameny v žárlivém tichu — bahenní srdce se otáčí tam, kde jsi smazal kryptové varování, a hladoví po tiché odpovědi.",
  "Brass foam boils at the chain anchor — the silt-heart doubled when your first listen slipped, and something brass-eyed may climb if you hesitate.":
    "U kotvy řetězu vře mosazná pěna — bahenní srdce se zdvojnásobilo, když ti první naslouchání ujelo, a něco s mosaznýma očima může vylézt, pokud zaváháš.",
  "The named silt-heart still turns below the crossing — something in the mud remembers your Echo rite.":
    "Pojmenované bahenní srdce se pod přechodem pořád točí — něco v bahně si pamatuje tvůj obřad ozvěny.",
  "You catch the silt-heart's rhythm — not scavenger coin this time, but the haunt your crypt rite left jealous in the mud.":
    "Zachytíš rytmus bahenního srdce — tentokrát to není mince sběračů, ale přízrak, který tvůj kryptový obřad nechal v bahně žárlit.",
  "An echo-touched remnant turns below; listen again to name what the crypt steel changed, or strike before it climbs.":
    "Dole se otáčí zbytek zasažený ozvěnou; znovu poslouchej, abys pojmenoval, co změnila kryptová ocel, nebo udeř, než vyleze.",
  "An echo-touched remnant turns below; answer it with bound memory, your Echo charm, or steel.":
    "Dole se otáčí zbytek zasažený ozvěnou; odpověz svázanou vzpomínkou, amuletem ozvěny, nebo ocelí.",
  "An echo-touched remnant turns below; answer it with a quiet crossing or muted brass dust.":
    "Dole se otáčí zbytek zasažený ozvěnou; odpověz tichým přechodem nebo ztlumeným mosazným prachem.",
  "An echo-touched remnant turns below; listen again, or strike what rises from the mud.":
    "Dole se otáčí zbytek zasažený ozvěnou; znovu poslouchej, nebo udeř na to, co stoupá z bahna.",
  "The pulse slips once, then doubles — foam gathers at the chain anchor and something brass-eyed tests whether you still hear your own warning.":
    "Tep jednou ujede a pak se zdvojnásobí — u kotvy řetězu se sbírá pěna a něco s mosaznýma očima zkouší, jestli ještě slyšíš vlastní varování.",
  "Listen again while the rhythm is named, or strike before the remnant climbs.":
    "Znovu poslouchej, dokud je rytmus pojmenovaný, nebo udeř, než zbytek vyleze.",
  "Listen again while the rhythm is named, or answer with bound memory or steel.":
    "Znovu poslouchej, dokud je rytmus pojmenovaný, nebo odpověz svázanou vzpomínkou či ocelí.",
  "Listen again while the rhythm is named, or spend muted brass dust before the quiet crossing.":
    "Znovu poslouchej, dokud je rytmus pojmenovaný, nebo utrať ztlumený mosazný prach před tichým přechodem.",
  "Nib's Soft Ledger cut listens too — the ferry stones are not done counting your Echo rite.":
    "Nibův výřez měkké účetní knihy taky naslouchá — kameny přívozu ještě neskončily s počítáním tvého obřadu ozvěny.",
  "Caldus still wants river proof sealed before pilgrims lose the bell's hum.":
    "Caldus pořád chce zapečetěný říční důkaz, než poutníci přijdou o bzukot zvonu.",
  "Brass foam boils up — an echo-touched scavenger remnant claws out of the silt-heart, angry that steel already ended the crypt warning.":
    "Mosazná pěna vře — z bahenního srdce se vydrápe zbytek sběrače zasažený ozvěnou, rozzlobený, že ocel už ukončila kryptové varování.",
  "You strike the churning silt — something small and brass-eyed surges up to meet the blade.":
    "Udeříš do vířícího bahna — něco malého s mosaznýma očima vyrazí vstříc čepeli.",
  "You map how the silt-heart borrows your crypt outcome — the current eases when you name what changed.":
    "Zmapuješ, jak si bahenní srdce půjčuje výsledek z krypty — proud povolí, když pojmenuješ, co se změnilo.",
  "The pulse keeps turning — steel may be the only language it answers now.":
    "Tep se pořád točí — ocel může být jediný jazyk, kterému teď odpoví.",
  "The silt-heart answers your bound warning — memory rides the black water like a pilgrim bell.":
    "Bahenní srdce odpoví na tvé svázané varování — vzpomínka jede po černé vodě jako poutnický zvon.",
  "It settles without kobold claws; Caldus will feel the hum you kept.":
    "Uklidní se bez koboldích drápů; Caldus ucítí bzukot, který jsi udržel.",
  "The pulse slips your grasp — steel or a hushed step may still calm it.":
    "Tep ti vyklouzne — ocel nebo tichý krok ho ještě mohou uklidnit.",
  "You slip through the silt-heart's rhythm without waking another haunt — the silence you bought in the crypt buys this crossing too.":
    "Proklouzneš rytmem bahenního srdce, aniž bys probudil další přízrak — ticho, které jsi koupil v kryptě, koupí i tento přechod.",
  "The pulse ripples anyway — try the quiet crossing again, or spend muted brass dust if you still carry it.":
    "Tep se přesto zavlní — zkus znovu tichý přechod, nebo utrať ztlumený mosazný prach, pokud ho ještě neseš.",
  "The crossing hush crosses Nib's cut on the ledger — market heat eases a finger-width.":
    "Ticho přechodu přejde Nibův výřez v knize — tržní napětí povolí o šířku prstu.",
  "Steel ends the echo-touched scavenger — the silt-heart foams once, then stills.":
    "Ocel ukončí sběrače zasaženého ozvěnou — bahenní srdce jednou zpění a pak ztichne.",
  "Washed shrine brass yields 10 gp from the settling silt.":
    "Smytá chrámová mosaz vydá 10 zl z usazujícího se bahna.",
  "You gain 40 XP for answering the silt-heart echo (steel).":
    "Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (ocelí).",
  "You gain 40 XP for answering the silt-heart echo (study).":
    "Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (studiem).",
  "You gain 40 XP for answering the silt-heart echo (memory).":
    "Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (vzpomínkou).",
  "You gain 40 XP for answering the silt-heart echo (quiet).":
    "Získáváš 40 XP za zodpovězení ozvěny bahenního srdce (tichem).",
  "Caldus listens to how the Underground River finally matched your crypt rite.":
    "Caldus vyslechne, jak Podzemní řeka konečně sladila tvůj kryptový obřad.",
  "Steel ended the echo-touched remnant — he closes the ledger without asking whose blade warmed the foam, and warns that market gossip will taste of wet brass awhile.":
    "Ocel ukončila zbytek zasažený ozvěnou — uzavře knihu, aniž by se ptal, čí čepel zahřála pěnu, a varuje, že tržní klepy ještě chvíli budou chutnat mokrou mosazí.",
  "Bound warning memory matched the ferry stones — he marks the pilgrim bell hum in the shrine ledger and refuses another scavenger brawl.":
    "Svázaná varovná vzpomínka sladila kameny přívozu — zapíše poutnický zvon do svatynní knihy a odmítne další rvačku se sběrači.",
  "Crypt hush bought the crossing — he closes the river ledger knowing Nib's cut went cold when the silt-heart slept under your muted steps.":
    "Kryptové ticho koupilo přechod — uzavře říční knihu s vědomím, že Nibův výřez vychladl, když bahenní srdce usnulo pod tvými ztlumenými kroky.",
  "The named silt-heart went still after your Echo Ward — he scratches the last Green Hand brass trail from the river pages.":
    "Pojmenované bahenní srdce utichlo po tvé Ozvěnové stráži — vyškrtne z říčních stránek poslední mosaznou stopu Zelené ruky.",
  "Caldus pays 10 gp for closing the river ledger at the shrine coffer.":
    "Caldus vyplatí 10 zl za uzavření říční účetní knihy ze svatynní pokladny.",
  "Caldus pays 15 gp for closing the river ledger at the shrine coffer.":
    "Caldus vyplatí 15 zl za uzavření říční účetní knihy ze svatynní pokladny.",
  "Caldus pays 14 gp for closing the river ledger at the shrine coffer.":
    "Caldus vyplatí 14 zl za uzavření říční účetní knihy ze svatynní pokladny.",
  "Smugglers are not the only pilgrims' worry now — walk a quiet watch in the Sunken Corridor before Nib's fence rumor hardens. Mara will read wet chalk if you ask about the pier.":
    "Pašeráci už nejsou jedinou starostí poutníků — projdi tichou hlídku v Potopené chodbě, než se Nibova plotová fáma zatvrdí. Mara přečte mokrou křídu, pokud se zeptáš na molo.",
  "You gain 60 XP for closing the river ledger with Caldus.":
    "Získáváš 60 XP za uzavření říční účetní knihy s Caldusem.",
  "You trace fresh wet chalk where pilgrims cut across the flood — a scrap of honest brass and runner gossip (8 gp) proves the corridor still breathes under the war's end.":
    "Sleduješ čerstvou mokrou křídu tam, kde poutníci křižují povodeň — útržek poctivé mosazi a klepy běžců (8 zl) dokazují, že chodba pod koncem války pořád dýchá.",
  "Nib's fence will want this rumor at the Goblin Market when you are ready for coin, not steel.":
    "Nibův plot bude chtít tuto fámu na Gobliním trhu, až budeš připraven na mince, ne na ocel.",
  "Mara's lantern catches your eye — ask her about the pilgrim pier while the chalk is still wet.":
    "Mařina lucerna ti zachytí pohled — zeptej se jí na poutní molo, dokud je křída ještě mokrá.",
  "The flood hides who's still using the corridor — you mark the risk, but the chalk stays unread. Try the market fence line or ask Mara before the watch hardens.":
    "Povodeň skrývá, kdo chodbu pořád užívá — označíš riziko, ale křída zůstane nepřečtená. Zkus tržní plotovou linii, nebo se zeptej Mary, než se hlídka zatvrdí.",
  "You gain 45 XP for walking Caldus's pilgrim watch.":
    "Získáváš 45 XP za projití Caldusovy poutnické hlídky.",
  "You are already at the playable level cap.":
    "Už jsi na hratelném stropu úrovně.",
  "Nib leans close over the stall — pilgrim-watch gossip still rides the market air.":
    "Nib se nakloní blíž nad stánek — klepy z poutnické hlídky pořád visí ve vzduchu trhu.",
  "Runners whisper that shrine brass stopped moving through the silt, but loose fence chalk behind his boards still sells rumors to anyone with coin.":
    "Běžci šeptají, že chrámová mosaz přestala putovat bahnem, ale uvolněná plotová křída za jeho prkny pořád prodává fámy každému s mincí.",
  "He heard you walked Caldus's corridor watch — his claws still, but not surprised you traced wet chalk before asking him.":
    "Slyšel, že jsi prošel Caldusovu hlídku v chodbě — drápy má klidné, ale nepřekvapí ho, že jsi sledoval mokrou křídu, než ses ho zeptal.",
  "He taps the loose fence board behind his stall — post-war pilgrims still buy rumors written in wet brass chalk.":
    "Poklepe na uvolněné prkno plotu za stánkem — pováleční poutníci pořád kupují fámy psané mokrou mosaznou křídou.",
  "You gain 25 XP for hearing Nib's market fence line.":
    "Získáváš 25 XP za vyslechnutí Nibovy tržní plotové linie.",
  "Behind Nib's stall you peel a sliver of wet brass chalk — still warm with pilgrim gossip that shrine brass died in the silt, even though the Green Hand river is closed.":
    "Za Nibovým stánkem sloupneš úlomek mokré mosazné křídy — pořád teplý poutnickými klepy, že chrámová mosaz zemřela v bahně, i když je řeka Zelené ruky uzavřená.",
  "Rust flakes on the chalk smell like the steel that ended your Echo Ward.":
    "Rezavé vločky na křídě voní ocelí, která ukončila tvou Ozvěnovou stráž.",
  "Bound warning memory makes the chalk hum faintly — Caldus should read it before market runners copy it.":
    "Svázaná varovná vzpomínka nechá křídu slabě bzučet — Caldus by ji měl přečíst, než ji tržní běžci opíšou.",
  "Crypt-quiet steps let you lift the chalk without a nail snag — pilgrims will not hear you prying.":
    "Kryptově tiché kroky ti dovolí zvednout křídu bez zachycení o hřebík — poutníci tě při páčení neuslyší.",
  "Honest brass dust in the groove is worth 12 gp to a shrine clerk.":
    "Poctivý mosazný prach v drážce má pro svatynního písaře cenu 12 zl.",
  "A rusted nail bites your glove (−1 HP) — the chalk smears unread, but you know it is still there.":
    "Rezavý hřebík kousne do rukavice (−1 život) — křída se rozmaže nepřečtená, ale víš, že tam pořád je.",
  "The pick slips — the chalk stays hidden until you try again with a steadier hand.":
    "Paklíč sklouzne — křída zůstane skrytá, dokud to nezkusíš znovu jistější rukou.",
  "You have no Green Hand courier mark to show. Nib's fence runners want a real brand, tools, or a careful search — not an empty claim.":
    "Nemáš kurýrský znak Zelené ruky, který bys mohl ukázat. Nibovi plotoví běžci chtějí skutečnou značku, nářadí nebo opatrné hledání — ne prázdné tvrzení.",
  "You do not know Guidance — search the board with plain care or another approach.":
    "Neznáš Vedení — prohledej prkno obyčejnou opatrností nebo jiným přístupem.",
  "The real courier mark eases the fence runners.":
    "Skutečný kurýrský znak uklidní plotové běžce.",
  "Fence runners still flinch from the landing steel — the board is harder to lift.":
    "Plotoví běžci se pořád trhnou před ocelí z přistání — prkno se zvedá hůř.",
  "The courier lie is still being tested — Nib's fence does not loosen for a bluff.":
    "Kurýrská lež se pořád zkouší — Nibův plot se kvůli blafu neuvolní.",
  "Quiet landing trust loosens Nib's fence a notch.":
    "Tichá důvěra z přistání uvolní Nibův plot o kousek.",
  "You gain 30 XP for securing Nib's wet brass chalk.":
    "Získáváš 30 XP za zajištění Nibovy mokré mosazné křídy.",
  "Caldus scrapes the wet brass chalk into the shrine ledger and burns the rumor line pilgrims were copying.":
    "Caldus seškrábne mokrou mosaznou křídu do svatynní knihy a spálí řádek fámy, který poutníci opisovali.",
  "Bound warning memory matches the chalk scrape — he notes your Echo mercy kept the fence board from waking kobold claws twice.":
    "Svázaná varovná vzpomínka sladí škrábanec křídy — zapíše, že tvá ozvěnová milost nenechala prkno plotu dvakrát probudit koboldí drápy.",
  "He hears how crypt silence let you lift the chalk without market steel — Nib's runners lose their headline by morning.":
    "Slyší, jak ti kryptové ticho dovolilo zvednout křídu bez tržní oceli — Nibovi běžci přijdou o titulek do rána.",
  "Steel that ended the Echo Ward still tastes in the chalk — Caldus pays the gossip bounty without asking whose blade warmed the foam.":
    "Ocel, která ukončila Ozvěnovou stráž, je v křídě pořád cítit — Caldus vyplatí odměnu za klepy, aniž by se ptal, čí čepel zahřála pěnu.",
  "The Green Hand river is closed; the last fence chalk dies here so honest pilgrims stop paying rumor tax.":
    "Řeka Zelené ruky je uzavřená; poslední plotová křída tu umírá, aby poctiví poutníci přestali platit daň z fám.",
  "Caldus pays 18 gp from the coffer and tells you the shrine road is yours until a real threat names itself — not another brass ledger.":
    "Caldus vyplatí 18 zl z pokladny a řekne ti, že svatynní cesta je tvoje, dokud se nepojmenuje skutečná hrozba — ne další mosazná kniha.",
  "You gain 45 XP for sealing the market gossip with Caldus.":
    "Získáváš 45 XP za zapečetění tržních klepů s Caldusem.",
  "Ash from the burned chalk drifts toward the ferry stones — Caldus hears kobold claws scratching silt under the crossing where rumor tax hid their nest.":
    "Popel ze spálené křídy vane ke kamenům přívozu — Caldus slyší koboldí drápy škrábat bahno pod přechodem, kde daň z fám skrývala jejich hnízdo.",
  "Objective: travel to the Underground River and scout the breach before pilgrims cross blind.":
    "Cíl: dojdi k Podzemní řece a prozkoumej průlom, než poutníci přejdou naslepo.",
  "Caldus burned the rumor chalk — kobold claws still stir under the ferry stones, and pilgrims need the threat named.":
    "Caldus spálil fámovou křídu — koboldí drápy se pořád hýbou pod kameny přívozu a poutníci potřebují hrozbu pojmenovat.",
  "Caldus burned Nib's rumor chalk — kobold claws still scratch silt under the ferry stones. Pilgrims need the river scouted before they cross blind.":
    "Caldus spálil Nibovu fámovou křídu — koboldí drápy pořád škrábou bahno pod kameny přívozu. Poutníci potřebují řeku prozkoumat, než přejdou naslepo.",
  "Caldus keeps the burned chalk ash by the ledger — the ferry nest is open, and the shrine waits on how you quiet the kobolds under the stones.":
    "Caldus drží popel ze spálené křídy u knihy — přívozní hnízdo je otevřené a svatyně čeká, jak utišíš koboldy pod kameny.",
  "The ferry nest is quiet, but Caldus still needs the shrine word of how you quelled the silt breach.":
    "Přívozní hnízdo utichlo, ale Caldus pořád potřebuje svatynní slovo o tom, jak jsi bahenní průlom utišil.",
  "Nib's fence went quiet after Caldus burned the rumor chalk — shrine brass talk no longer sells, but ferry pilgrims still fear claws in the silt.":
    "Nibův plot ztichl, když Caldus spálil fámovou křídu — řeči o chrámové mosazi už nejdou na odbyt, ale přívozní poutníci se pořád bojí drápů v bahně.",
  "The corridor still breathes toward the Underground River — kobold claws scratch under the ferry stones after the rumor chalk burned.":
    "Chodba pořád dýchá k Podzemní řece — koboldí drápy škrábou pod kameny přívozu, když fámová křída shořela.",
  "The silt-heart is still, but kobold claws scratch under the ferry stones — the burned rumor chalk woke a nest pilgrims still cross above.":
    "Bahenní srdce utichlo, ale koboldí drápy škrábou pod kameny přívozu — spálená fámová křída probudila hnízdo, nad nímž poutníci pořád přecházejí.",
  "The tunnel under the ferry chain is open — kobolds wait in the nest that rumor tax hid.":
    "Tunel pod přívozním řetězem je otevřený — koboldi čekají v hnízdě, které daň z fám skrývala.",
  "The ferry stones are quiet again — the kobold nest slept after you quelled the silt breach.":
    "Kameny přívozu znovu ztichly — koboldí hnízdo usnulo, když jsi bahenní průlom utišil.",
  "Mara traces wet claw marks along the chain stones — kobolds dug behind the gossip board while Nib sold fence chalk.":
    "Mara sleduje mokré stopy drápů podél kamenů řetězu — koboldi kopali za fámovým prknem, zatímco Nib prodával plotovou křídu.",
  "She marks which ferry link still hides their tunnel mouth; your next river scout should read easier.":
    "Označí, který přívozní článek pořád skrývá ústí jejich tunelu; příští říční průzkum by se měl číst snáz.",
  "Your pilgrim watch already logged runner gossip — she folds that into her chalk map.":
    "Tvá poutnická hlídka už zapsala klepy běžců — ona je zanese do své křídové mapy.",
  "Silt clouds the tunnel mouth — try again when Mara or Caldus briefed you better.":
    "Bahno zakrývá ústí tunelu — zkus to znovu, až tě Mara nebo Caldus lépe poučí.",
  "Under the ferry chain you find a silt tunnel — kobolds hiss over shrine chalk they stole when market gossip masked their digging.":
    "Pod přívozním řetězem najdeš bahenní tunel — koboldi syčí nad chrámovou křídou, kterou ukradli, když tržní klepy maskovaly jejich kopání.",
  "Deal, buy them off, or fight before pilgrims cross.":
    "Smlouvej, vyplať je, nebo bojuj, než poutníci přejdou.",
  "Steel already woke this silt once — claws stay restless; stealth alone will not sleep them.":
    "Ocel tohle bahno už jednou probudila — drápy zůstávají neklidné; samotná nenápadnost je neusne.",
  "The nest will not bargain — your crypt silence still rings in their chalk-scratched ears.":
    "Hnízdo nebude smlouvat — tvé kryptové ticho jim pořád zní v uších poškrábaných křídou.",
  "Your bound echo warning can ward the mouth if Religion still answers at the ferry stones.":
    "Tvé svázané ozvěnové varování může ochránit ústí, pokud Náboženství u kamenů přívozu pořád odpoví.",
  "Kobolds rake the tunnel mouth with rusted picks over stolen shrine chalk.":
    "Koboldi hrabou ústí tunelu rezavými krumpáči nad ukradenou chrámovou křídou.",
  "The kobold nest breaks — stolen shrine chalk spills into the black water.":
    "Koboldí hnízdo se láme — ukradená chrámová křída se sype do černé vody.",
  "You gain 15 gp from their silt cache.":
    "Získáváš 15 zl z jejich bahenní skrýše.",
  "You gain 55 XP for quelling the ferry silt breach (fought).":
    "Získáváš 55 XP za utišení bahenního průlomu u přívozu (bojem).",
  "The Underground River ferry stones go still — Caldus can tell pilgrims the real threat slept.":
    "Kameny přívozu na Podzemní řece ztichnou — Caldus může poutníkům říct, že skutečná hrozba usnula.",
  "You break from the ferry chain. The silt tunnel still breathes — return with words, coin, or steel.":
    "Ustoupíš od přívozního řetězu. Bahenní tunel pořád dýchá — vrať se se slovy, mincemi, nebo ocelí.",
  "You break from the ferry chain. The silt tunnel still breathes — return with words, coin, hush, or steel.":
    "Ustoupíš od přívozního řetězu. Bahenní tunel pořád dýchá — vrať se se slovy, mincemi, utišením, nebo ocelí.",
  "Caldus writes how the real claws under the ferry stones slept after the gossip chalk burned.":
    "Caldus zapíše, jak skutečné drápy pod kameny přívozu usnuly, když klepová křída shořela.",
  "You name the steel that broke the nest — he thanks you while remarking how loud claws echoed.":
    "Pojmenuješ ocel, která hnízdo zlomila — poděkuje ti a poznamená, jak hlasitě drápy duněly.",
  "You bargained the nest into silence — he marks the deal in the shrine book without sermon.":
    "Smlouváním jsi hnízdo utišil — zapíše dohodu do svatynní knihy bez kázání.",
  "You admit the kobolds took coin to drag chalk deeper — he sighs but accepts a quiet chain.":
    "Přiznáš, že koboldi vzali mince, aby křídu zatáhli hlouběji — povzdechne si, ale přijme tichý řetěz.",
  "You describe hushing the nest without a claw finding stone — he bows because pilgrims cross without hearing a fight.":
    "Popíšeš, jak jsi hnízdo utišil, aniž by dráp našel kámen — ukloní se, protože poutníci přejdou bez boje.",
  "You show him the bound echo ward still humming on the chain link — he marks the tunnel sealed without sermon or shouted steel.":
    "Ukážeš mu svázanou ozvěnovou ochranu, která pořád bzučí na článku řetězu — označí tunel jako zapečetěný bez kázání a bez křičené oceli.",
  "You tell him the tunnel sleeps — he closes the claw rumor in the pilgrim ferry ledger.":
    "Řekneš mu, že tunel spí — uzavře klepy o drápech v poutnické přívozní knize.",
  "He asks you to stand one honest watch at the crossing — pilgrims read fear in empty chains.":
    "Požádá tě, ať jednou poctivě hlídáš přechod — poutníci čtou strach v prázdných řetězech.",
  "You gain 30 XP for telling Caldus the ferry is quiet.":
    "Získáváš 30 XP za to, že jsi Caldusovi řekl, že přívoz ztichl.",
  "Caldus closed the claw rumor in the ferry ledger — he asked you to stand one honest watch at the quiet crossing.":
    "Caldus uzavřel klepy o drápech v přívozní knize — požádal tě, ať jednou poctivě hlídáš tichý přechod.",
  "The corridor still breathes toward a quiet ferry — Caldus at the shrine still needs the word of how the nest slept.":
    "Chodba pořád dýchá k tichému přívozu — Caldus ve svatyni pořád potřebuje slovo o tom, jak hnízdo usnulo.",
  "The corridor still leads to a quiet ferry — Caldus asked you to stand one honest watch at the crossing.":
    "Chodba pořád vede k tichému přívozu — Caldus tě požádal, ať jednou poctivě hlídáš přechod.",
  "Nib's fence stays quiet after the ferry nest slept — pilgrims still talk, but the claw rumor lost its heat.":
    "Nibův plot zůstává tichý, když přívozní hnízdo usnulo — poutníci pořád mluví, ale klepy o drápech ztratily žár.",
  "Caldus closed the quiet ferry watch — a hawker at Nib's stall still sells claw fright the nest already slept.":
    "Caldus uzavřel tichou přívozní hlídku — šiřitel u Nibova stánku pořád prodává strach z drápů, i když hnízdo už usnulo.",
  "Caldus closed the rumor tax — Nib's fence still wants one honest scheme against the brass chalk smugglers.":
    "Caldus uzavřel daň z fám — Nibův plot pořád chce jeden poctivý plán proti pašerákům mosazné křídy.",
  "Caldus keeps the brass road closed — Mara in the corridor can still name leftover pilgrim fear, and the river still wants a buyer search.":
    "Caldus drží mosaznou cestu uzavřenou — Mara v chodbě pořád může pojmenovat zbylý poutnický strach a řeka pořád chce hledání kupců.",
  "Caldus keeps the brass road closed — Mara already named leftover pilgrim fear, and the river still wants a buyer search.":
    "Caldus drží mosaznou cestu uzavřenou — Mara už pojmenovala zbylý poutnický strach a řeka pořád chce hledání kupců.",
  "Caldus keeps the brass road closed — leftover pilgrim fear is named and the river showed no buyers. Empty ferry chains still worry pilgrims.":
    "Caldus drží mosaznou cestu uzavřenou — zbylý poutnický strach je pojmenovaný a řeka neukázala žádné kupce. Prázdné přívozní řetězy pořád trápí poutníky.",
  "Caldus keeps the brass road closed — leftover fear is named and the river showed no buyers, but Nib's fence still wants a leftover gossip case.":
    "Caldus drží mosaznou cestu uzavřenou — zbylý strach je pojmenovaný a řeka neukázala žádné kupce, ale Nibův plot pořád chce případ zbylých klepů.",
  "Caldus keeps the brass road closed — the river already showed no buyers, and Mara in the corridor can still name leftover pilgrim fear.":
    "Caldus drží mosaznou cestu uzavřenou — řeka už neukázala žádné kupce a Mara v chodbě pořád může pojmenovat zbylý poutnický strach.",
  "Nib's fence still hides a hawker selling claw fright — Caldus sealed the real threat, but rumor tax still walks the stall.":
    "Nibův plot pořád skrývá šiřitele, který prodává strach z drápů — Caldus zapečetil skutečnou hrozbu, ale daň z fám pořád chodí stánkem.",
  "Nib's board still carries brass chalk ghosts — invent a scheme against the remaining smuggler path.":
    "Nibova tabule pořád nese duchy mosazné křídy — vymysli plán proti zbývající pašerácké stezce.",
  "Nib's board only carries pilgrim fear now — the brass road is closed, and leftover chalk ghosts are not fresh runners.":
    "Nibova tabule teď nese jen poutnický strach — mosazná cesta je uzavřená a zbylí duchové křídy nejsou noví běžci.",
  "The corridor still leads toward the Goblin Market — a hawker at Nib's fence still sells ferry claw rumors.":
    "Chodba pořád vede k Goblinímu trhu — šiřitel u Nibova plotu pořád prodává přívozní klepy o drápech.",
  "The corridor still leads to Nib's market fence — the brass chalk trail wants one honest invent.":
    "Chodba pořád vede k Nibovu tržnímu plotu — stopa mosazné křídy chce jeden poctivý vymyšlený plán.",
  "Black water still whispers past the stone. Mara in this corridor can still name the deeper pulse under the ferry stones, where Green Hand brass still washes.":
    "Černá voda pořád šeptá kolem kamene. Mara v této chodbě pořád může pojmenovat hlubší tep pod kameny přívozu, kde se pořád smývá mosaz Zelené ruky.",
  "Caldus keeps the returned bell near the altar — a faint brass hum still warns pilgrims. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Caldus drží vrácený zvon u oltáře — slabé mosazné hučení pořád varuje poutníky. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Caldus tends the shrine in a silence that unsettles him — the Echo Ward went dark in the crypt. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Caldus pečuje o svatyni v tichu, které ho znepokojuje — Ozvěnová stráž v kryptě zhasla. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Caldus rubs a nick on the returned bell — steel ended the Echo Ward, and Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Caldus tře vryp na vráceném zvonu — ocel ukončila Ozvěnovou stráž a Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Nib's stall still glitters — pilgrims still whisper about a bound warning charm, and Mara still hears a deeper pulse at the Underground River.":
    "Nibův pult se pořád leskne — poutníci pořád šeptají o svázaném varovném amuletu a Mara pořád slyší hlubší tep u Podzemní řeky.",
  "Nib's stall still glitters — muted brass from the hushed crypt haunt is not his price chalk, and Mara still hears a deeper pulse at the Underground River.":
    "Nibův pult se pořád leskne — ztlumená mosaz z umlčeného kryptového strašidla není jeho cenová křída a Mara pořád slyší hlubší tep u Podzemní řeky.",
  "Nib's stall still glitters — muted brass from the crypt haunt you broke in steel is not his price chalk, and Mara still hears a deeper pulse at the Underground River.":
    "Nibův pult se pořád leskne — ztlumená mosaz z kryptového strašidla, které jsi zlomil ocelí, není jeho cenová křída a Mara pořád slyší hlubší tep u Podzemní řeky.",
  "The crypt floor glyph is quiet under a bound brass hum — a pilgrim warning, not a weapon. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Kryptový podlahový glyf je tichý pod svázaným mosazným hučením — poutnické varování, ne zbraň. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "The crypt is oddly mute. Where the Echo Ward sang, only cold stone answers — Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Krypta je zvláštně němá. Tam, kde zpívala Ozvěnová stráž, odpovídá jen studený kámen — Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, not binding rope or hush-rite. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Setřený mosazný prach se leskne tam, kde přízrak padl — ocel utišila Ozvěnovou stráž, ne svazující pouto ani rituál ticha. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "The current runs clearer — word already crossed that you bound the crypt haunt. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Proud teče čistěji — slovo už přešlo, že jsi svázal kryptové strašidlo. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Black water slaps the stones in an odd hush — the Echo Ward went mute in the crypt. Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Černá voda pleská o kameny v podivném tichu — Ozvěnová stráž v kryptě zmlkla. Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "Scraped brass dust ghosts the slick stones — steel ended the haunt below, and Mara in the corridor still hears a deeper pulse under the ferry stones.":
    "Setřený mosazný prach straší na kluzkých kamenech — ocel ukončila přízrak dole a Mara v chodbě pořád slyší hlubší tep pod kameny přívozu.",
  "The corridor still breathes toward Mara — pilgrims still fear empty ferry chains after the brass road closed.":
    "Chodba pořád dýchá k Maře — poutníci se pořád bojí prázdných přívozních řetězů, když se mosazná cesta uzavřela.",
  "The corridor still breathes under Mara's named fear — empty ferry chains after the brass road closed, not living claws.":
    "Chodba pořád dýchá pod Mařiným pojmenovaným strachem — prázdné přívozní řetězy po uzavření mosazné cesty, ne živé drápy.",
  "The ferry stones stay quiet — leftover brass buyers already quit, and a search still names the closed road.":
    "Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a hledání pořád jmenuje uzavřenou cestu.",
  "The ferry stones stay quiet — leftover brass buyers already quit, and the snapped lantern hook still marks where runners left.":
    "Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a zlomený hák lucerny pořád označuje, odkud běžci odešli.",
  "Caldus keeps the brass road closed — leftover pilgrim fear is named and the snapped ferry lantern still waits on the river hook.":
    "Caldus drží mosaznou cestu uzavřenou — zbylý poutnický strach je pojmenovaný a zlomená přívozní lucerna pořád čeká na říčním háku.",
  "Caldus keeps the brass road closed — a quiet ferry lantern now hangs on the snapped hook, and empty chains read as empty.":
    "Caldus drží mosaznou cestu uzavřenou — tichá přívozní lucerna teď visí na zlomeném háku a prázdné řetězy se čtou jako prázdné.",
  "Caldus keeps the brass road closed — pilgrims still hesitate at empty ferry chains after you left the snapped lantern unlit.":
    "Caldus drží mosaznou cestu uzavřenou — poutníci pořád váhají u prázdných přívozních řetězů, když jsi nechal zlomenou lucernu nezapálenou.",
  "The ferry stones stay quiet — leftover brass buyers already quit, and the snapped lantern hook still wants a quiet lamp.":
    "Kameny přívozu zůstávají tiché — zbylí mosazní kupci už skončili a zlomený hák lucerny pořád chce tichou lampu.",
  "A quiet lantern hangs on the snapped ferry hook — empty chains read as empty, not hiding claws.":
    "Tichá lucerna visí na zlomeném přívozním háku — prázdné řetězy se čtou jako prázdné, ne jako úkryt drápů.",
  "The snapped ferry hook stays dark — pilgrims still hesitate at empty chains after you left the lantern unlit.":
    "Zlomený přívozní hák zůstává temný — poutníci pořád váhají u prázdných řetězů, když jsi lucernu nechal nezapálenou.",
  "The corridor still breathes under Mara's named fear — a quiet ferry lantern now hangs on the river hook, and empty chains read as empty.":
    "Chodba pořád dýchá pod Mařiným pojmenovaným strachem — tichá přívozní lucerna teď visí na říčním háku a prázdné řetězy se čtou jako prázdné.",
  "The corridor still breathes under Mara's named fear — empty ferry chains after you left the snapped lantern unlit.":
    "Chodba pořád dýchá pod Mařiným pojmenovaným strachem — prázdné přívozní řetězy, když jsi nechal zlomenou lucernu nezapálenou.",
  "Nib's board is quiet — the brass road is closed, and a quiet ferry lantern now hangs on the river hook.":
    "Nibova tabule je tichá — mosazná cesta je uzavřená a tichá přívozní lucerna teď visí na říčním háku.",
  "Nib's board still carries pilgrim fear — empty ferry chains after you left the snapped lantern unlit.":
    "Nibova tabule pořád nese poutnický strach — prázdné přívozní řetězy, když jsi nechal zlomenou lucernu nezapálenou.",
  "Scraped brass dust still glints where the haunt fell — a quiet ferry lantern hangs on the far-bank hook, not in this crypt.":
    "Setřený mosazný prach se pořád leskne tam, kde přízrak padl — tichá přívozní lucerna visí na háku protějšího břehu, ne v této kryptě.",
  "Scraped brass dust still glints where the haunt fell — empty ferry chains still worry pilgrims after you left the lantern unlit.":
    "Setřený mosazný prach se pořád leskne tam, kde přízrak padl — prázdné přívozní řetězy pořád trápí poutníky, když jsi lucernu nechal nezapálenou.",
  "The crypt side remains open to you.":
    "Strana krypty ti zůstává otevřená.",
  "You already crossed these links — the crypt side remains open to you.":
    "Tyto články už jsi přešel — strana krypty ti zůstává otevřená.",
  "No fresh buyers — a quiet lantern already hangs on the snapped ferry hook, and empty chains read as empty.":
    "Žádní noví kupci — tichá lucerna už visí na zlomeném přívozním háku a prázdné řetězy se čtou jako prázdné.",
  "No fresh buyers — the snapped ferry hook stays dark after you left the lantern unlit.":
    "Žádní noví kupci — zlomený přívozní hák zůstává temný, když jsi lucernu nechal nezapálenou.",
  "Caldus names what leftover fear still is: empty ferry chains and a snapped lantern hook. Buy a lamp from Nib, repair scrap at the river, or tell him pilgrims can walk without it.":
    "Caldus pojmenuje, čím zbylý strach pořád je: prázdné přívozní řetězy a zlomený lucernový hák. Kup lampu od Niba, oprav šrot u řeky, nebo mu řekni, že poutníci můžou jít bez ní.",
  "Nib wraps a squat ferry lantern and takes 6 gp. Hang it on the snapped hook at the Underground River.":
    "Nib zabalí podsaditou přívozní lucernu a vezme 6 zl. Zavěs ji na zlomený hák u Podzemní řeky.",
  "A quiet lantern hangs on the snapped ferry hook — pilgrims can see the empty chains are empty, not hiding claws.":
    "Tichá lucerna visí na zlomeném přívozním háku — poutníci vidí, že prázdné řetězy jsou prázdné, ne úkryt drápů.",
  "You tell Caldus pilgrims can walk the ferry without a lantern. He nods, but empty chains still make them hesitate after dark.":
    "Řekneš Caldusovi, že poutníci můžou přívoz projít bez lucerny. Přikývne, ale prázdné řetězy je po setmění pořád nechávají váhat.",
  "You hold back and do nothing — the game state is unchanged.":
    "Zůstaneš stát a nic neuděláš — stav hry se nemění.",
  "Caldus glances toward the river road — he heard a quiet ferry lantern now holds on the snapped hook, and empty chains read as empty.":
    "Caldus pohlédne k říční cestě — slyšel, že tichá přívozní lucerna teď drží na zlomeném háku a prázdné řetězy se čtou jako prázdné.",
  "Caldus keeps the brass road closed — he heard you left the snapped ferry lantern unlit, and pilgrims still hesitate at empty chains.":
    "Caldus drží mosaznou cestu uzavřenou — slyšel, že jsi nechal zlomenou přívozní lucernu nezapálenou a poutníci pořád váhají u prázdných řetězů.",
  "She heard a quiet ferry lantern now hangs on the snapped hook — pilgrims can see the empty chains are empty.":
    "Slyšela, že tichá přívozní lucerna teď visí na zlomeném háku — poutníci vidí, že prázdné řetězy jsou prázdné.",
  "She still hears pilgrims hesitate at empty ferry chains after you left the lantern unlit.":
    "Pořád slyší, jak poutníci váhají u prázdných přívozních řetězů, když jsi lucernu nechal nezapálenou.",
  "He heard a quiet lantern now hangs on the snapped ferry hook — leftover claw rumors lost their dark.":
    "Slyšel, že tichá lucerna teď visí na zlomeném přívozním háku — zbylé drápové šeptandy přišly o tmu.",
  "He heard you left the snapped ferry lantern unlit — empty chains still worry pilgrim purses after dark.":
    "Slyšel, že jsi nechal zlomenou přívozní lucernu nezapálenou — prázdné řetězy po setmění pořád trápí poutnické měšce.",
  "You gain 25 XP for hanging the quiet ferry lantern.":
    "Získáváš 25 XP za zavěšení tiché přívozní lucerny.",
  "Scraped brass dust still glints where the haunt fell — the brass road is closed, and leftover pilgrim fear lives on the far bank, not in this crypt.":
    "Setřený mosazný prach se pořád leskne tam, kde přízrak padl — mosazná cesta je uzavřená a zbylý poutnický strach žije na protějším břehu, ne v této kryptě.",
  "You already searched the quiet ferry chain — leftover buyers quit, and the snapped lantern hook still marks where runners left.":
    "Tichý přívozní řetěz jsi už prohledal — zbylí kupci skončili a zlomený hák lucerny pořád označuje, odkud běžci odešli.",
  "You hold the ferry stones until a pilgrim bell passes without clutching the rail.":
    "Držíš kameny přívozu, dokud poutnický zvon neprojde, aniž by se někdo chytil zábradlí.",
  "You lean on the warmed stone where steel already rang — pilgrims trust the crossing because your guard is visible, not hidden.":
    "Opřeš se o zahřátý kámen, kde už ocel zvonila — poutníci věří přechodu, protože tvá hlídka je vidět, ne schovaná.",
  "Your Expertise reads claw grease on the third chain link — pilgrims never see the scrape you memorized for the next rumormonger.":
    "Tvá odbornost čte mastnotu drápů na třetím článku řetězu — poutníci nikdy neuvidí škrábanici, kterou sis zapamatoval pro dalšího šiřitele fám.",
  "You murmur a pilgrim blessing over the wet chalk — duty steadies the chain more than another sermon.":
    "Zamumláš poutnické požehnání nad mokrou křídou — povinnost zpevní řetěz víc než další kázání.",
  "You chalk three runes under the ferry lip — proof for yourself that the nest's echo stayed asleep.":
    "Nakreslíš tři runy pod okraj přívozu — důkaz pro sebe, že ozvěna hnízda zůstala spát.",
  "You pace the stones once — the crossing holds because someone living still cares to watch it.":
    "Jednou projdeš kameny — přechod drží, protože někdo živý ho pořád hlídá.",
  "The campaign stays open — keep playing with free text on Normal if you want the narrator to braid class strengths into what you invent next.":
    "Kampaň zůstává otevřená — hraj dál volným textem v režimu Normal, pokud chceš, aby vypravěč vplétal silné stránky třídy do toho, co vymyslíš dál.",
  "Steel in your voice empties his chalk tray — Nib pays you the confiscated rumor coin (18 gp) and the fence goes cold on claw talk.":
    "Ocel v hlase mu vyprázdní křídový tác — Nib ti vyplatí zabavené fámové mince (18 zl) a plot ztichne od řečí o drápech.",
  "The hawker ducks behind Nib's boards — you still know the grease scrape from the ferry watch; try again.":
    "Šiřitel se schová za Nibova prkna — mastnou škrábanici z přívozní hlídky pořád znáš; zkus to znovu.",
  "You gain 45 XP for stinging the ferry rumormonger.":
    "Získáváš 45 XP za úder na přívozního šiřitele fám.",
  "The brass road is closed — on Normal, free text still resolves through the engine if you invent schemes; Lite stays on prepared chips.":
    "Mosazná cesta je uzavřená — v režimu Normal volný text pořád prochází enginem, pokud vymýšlíš plány; Lite zůstává u připravených čipů.",
  "The brass road is closed — Lite and Normal both resolve free text through the engine.":
    "Mosazná cesta je uzavřená — Lite i Normal řeší volný text přes engine.",
  "You tie the brass chalk smear to a repeat runner — Nib pays 12 gp to keep the fence quiet and points you at the lantern path they use after dark.":
    "Spojíš šmouhu mosazné křídy s opakovaným běžcem — Nib ti vyplatí 12 zl, aby plot zůstal tichý, a ukáže lucernovou stezku, kterou po setmění užívají.",
  "Your grease read maps the runner cache under the third fence nail — Nib slides you 12 gp hush coin and names which lantern path they use after dark.":
    "Tvé čtení mastnoty zmapuje skrýš běžců pod třetím hřebíkem plotu — Nib ti podá 12 zl za ticho a jmenuje lucernovou stezku, kterou po setmění užívají.",
  "The wet chalk trail frays behind Nib's boards — your ferry read still matters; try another angle.":
    "Mokrá křídová stopa se za Nibovými prkny třepí — tvé čtení přívozu pořád platí; zkus jiný úhel.",
  "You gain 20 XP for casing the brass chalk trail.":
    "Získáváš 20 XP za prověření stopy mosazné křídy.",
  "Invent your next move still holds — travel chips stay honest, or keep describing schemes in free text.":
    "Vymysli další tah pořád platí — cestovní čipy zůstávají poctivé, nebo dál popisuj plány volným textem.",
  "Nib's board only carries pilgrim fear now — no brass moving, just wet chalk ghosts and honest ferry watch.":
    "Nibova tabule teď nese jen poutnický strach — žádná mosaz se nehýbe, jen duchové mokré křídy a poctivá přívozní hlídka.",
  "You pin the lantern hook and hoof-scrape Nib still bills — stand at the Underground River and scout or listen; that read eases by one step while runners remember you cased the fence.":
    "Připneš lucernový hák a stopu kopyt, které Nib pořád účtuje — stůj u Podzemní řeky a prozkoumej nebo naslouchej; to čtení se uvolní o krok, dokud si běžci pamatují, že jsi plot prověřil.",
  "The brass road stays closed; you still own travel chips and every honest scheme in free text.":
    "Mosazná cesta zůstává uzavřená; pořád máš cestovní čipy a každý poctivý plán ve volném textu.",
  "No fresh buyers — only silted hoof-prints and a snapped ferry lantern hook where runners quit after Caldus burned the gossip chalk.":
    "Žádní noví kupci — jen zanesené stopy kopyt a zlomený přívozní lucernový hák tam, kde běžci skončili, když Caldus spálil klepovou křídu.",
  "Mara names what pilgrims still fear: empty ferry chains and fence chalk that pretends claws remain.":
    "Mara jmenuje, čeho se poutníci pořád bojí: prázdné přívozní řetězy a plotovou křídu, která předstírá, že drápy zůstaly.",
  "She says Caldus sealed the real threat — at the ferry chain, scout and listen checks ease by one while pilgrims still trust empty hooks.":
    "Říká, že Caldus zapečetil skutečnou hrozbu — u přívozního řetězu se testy průzkumu a naslouchání uvolní o krok, dokud poutníci pořád věří prázdným hákům.",
  "Mara already named the pilgrim fear — empty ferry chains and fence chalk pretending claws remain.":
    "Mara už pojmenovala poutnický strach — prázdné přívozní řetězy a plotová křída, která předstírá, že drápy zůstaly.",
  "Stand at the Underground River and scout or listen; her worry eases those reads by one step.":
    "Stůj u Podzemní řeky a prozkoumej nebo naslouchej; její starost ty čtení uvolní o krok.",
  "Mara withholds the pilgrim worry — try asking what still frightens them on the shrine road.":
    "Mara zadrží poutnickou starost — zkus se zeptat, čeho se pořád bojí na svatynní cestě.",
  "Black water hides who still trades brass — try another angle or ask Mara what pilgrims fear.":
    "Černá voda skrývá, kdo pořád obchoduje s mosazí — zkus jiný úhel, nebo se zeptej Mary, čeho se poutníci bojí.",
  "Black water hides who still trades brass — try another angle at the crossing.":
    "Černá voda skrývá, kdo pořád obchoduje s mosazí — zkus jiný úhel na přechodu.",
  "Black water stays quiet — leftover buyers already quit; the snapped lantern hook still marks where runners left.":
    "Černá voda zůstává tichá — zbylí kupci už skončili; zlomený hák lucerny pořád značí, kudy běžci odešli.",
  "Black water stays quiet — leftover buyers already quit, and the hung ferry lantern still holds.":
    "Černá voda zůstává tichá — zbylí kupci už skončili a zavěšená přívozní lucerna pořád drží.",
  "Black water stays quiet — leftover buyers already quit, and the snapped ferry hook stays dark.":
    "Černá voda zůstává tichá — zbylí kupci už skončili a zlomený přívozní hák zůstává temný.",
  "Runners still duck when you lean too obvious — invent a quieter read on Nib's fence.":
    "Běžci se pořád schovají, když se opřeš příliš zjevně — vymysli tišší čtení Nibova plotu.",
  "You already cased the runner cache; today's read still lands — travel chips stay honest, or keep inventing in free text.":
    "Skrýš běžců už jsi prověřil; dnešní čtení pořád sedí — cestovní čipy zůstávají poctivé, nebo dál vymýšlej volným textem.",
  "Trace a tighter scheme if you want Nib's hush coin to name a lantern path.":
    "Sleduj těsnější plán, pokud chceš, aby Nibovo úplatné zlato jmenovalo lucernovou stezku.",
  "Leftover brass buyers trade under the ferry chain at the Underground River":
    "Zbylí mosazní kupci obchodují pod přívozním řetězem u Podzemní řeky",
  "Travel to the Underground River on the map or chip row, then search or listen for buyers in free text.":
    "Cestuj k Podzemní řece na mapě nebo v řadě čipů a pak ve volném textu hledej nebo naslouchej kupcům.",
  "Invent your next move still holds; Normal resolves the skill check once you stand at the crossing.":
    "Vymysli další tah pořád platí; Normal vyhodnotí test dovednosti, až budeš stát na přechodu.",
  "Invent your next move still holds; Lite and Normal both resolve the skill check once you stand at the crossing.":
    "Vymysli další tah pořád platí; Lite i Normal vyhodnotí test dovednosti, až budeš stát na přechodu.",
  "You break from the silt-heart surge — the echo-touched remnant still churns below the ferry stones.":
    "Ustoupíš z přívalu bahenního srdce — zbytek zasažený ozvěnou se pod kameny přívozu pořád zmítá.",
  "The remnant drags itself back under the silt. Catch your breath, then try again.":
    "Zbytek se odtáhne zpět pod bahno. Popadni dech a zkus to znovu.",
  "A Green Hand runner recognizes a paying customer. They offer a sealed tip for 2 gp later — customer, not enemy — and say the Soft Ledger Cut opens for coin, not steel.":
    "Běžec Zelené ruky tě pozná jako platícího zákazníka. Později nabídne zapečetěný tip za 2 zl — zákazník, ne nepřítel — a řekne, že Výřez měkké účetní knihy se otevírá za mince, ne za ocel.",
  "You open the soft-bound ledger under chalk light. Shrine brass routes crawl north without false bells.":
    "Otevřeš měkce vázanou knihu pod světlem křídy. Trasy chrámové mosazi míří na sever bez falešných zvonů.",
  "The pages name The North Brass Yard — Vex's fence stacks the stolen shrine metal there.":
    "Stránky jmenují Severní mosazný dvůr — Vexův překupník tam skládá ukradený chrámový kov.",
  "Customer rates list hush gold for Vex — coin still buys a quieter deal than steel.":
    "Zákaznické sazby uvádějí Vexovo úplatečné zlato — mince pořád koupí tišší dohodu než ocel.",
  "Objective: travel to The North Brass Yard and end Vex's brass racket — negotiate, buy hush, investigate for Caldus, or fight.":
    "Cíl: vydej se na Severní mosazný dvůr a ukonči Vexův mosazný kšeft — vyjednávej, zaplať mlčení, vyšetři pro Calduse, nebo bojuj.",
  "Wagon ruts pack green-hand chalk around stacked shrine brass.":
    "Kola vozů zadupala křídu Zelené ruky kolem naskládané chrámové mosazi.",
  "Vex watches alarms and manifests — disable, deal, investigate, or fight.":
    "Vex hlídá poplachy a manifesty — zneškodni je, jednej, vyšetřuj, nebo bojuj.",
  "Vex has heard the pier was threatened — deal harder, show no empty brand, or fight.":
    "Vex slyšel, že molo bylo ohroženo — jednej tvrději, neukazuj prázdnou značku, nebo bojuj.",
  "Vex will test a courier brand that never came with a true introduction.":
    "Vex vyzkouší kurýrní značku, která nikdy nepřišla se skutečným představením.",
  "The culvert still smells of ink and brass dust. The ledger named Vex's yard — wagon ruts packed with green-hand chalk lead north.":
    "Kanál pořád voní inkoustem a mosazným prachem. Kniha jmenovala Vexův dvůr — koleje vozů s křídou Zelené ruky vedou na sever.",
  "Broken-moon chalk marks a warehouse above black water. Sera guards shrine brass in a pier crate — bargain, buy, investigate, or steel.":
    "Křída zlomeného měsíce značí sklad nad černou vodou. Sera hlídá chrámovou mosaz v bedně na molu — smlouvej, kup, vyšetřuj, nebo tas ocel.",
  "You count out 12 gp. Vex pockets the hush and orders the north brass wagons stopped.":
    "Odpočítáš 12 zl. Vex schová úplatek a nařídí zastavit severní vozy s mosazí.",
  "Customer rates from the Soft Ledger kept the price honest.":
    "Zákaznické sazby z měkké účetní knihy udržely cenu poctivou.",
  "You gain 75 XP for ending the Green Hand brass racket (bought).":
    "Získáváš 75 ZK za ukončení mosazného kšeftu Zelené ruky (vykoupením).",
  "The Green Hand's north brass road is broken for now — Caldus will want word at the shrine.":
    "Severní mosazná cesta Zelené ruky je prozatím zlomená — Caldus bude chtít zprávu ve svatyni.",
  "A Soft Ledger scrap still names one pier warehouse: The Broken Moon Wharf — the last shrine-brass crate under a broken-moon mark.":
    "Útržek z měkké účetní knihy pořád jmenuje jeden sklad na molu: Molo zlomeného měsíce — poslední bedna chrámové mosazi pod značkou zlomeného měsíce.",
  "Objective: travel to The Broken Moon Wharf. Negotiate with Sera, buy the crate hush, investigate seals for Caldus, or fight — your Vex path changes the pier.":
    "Cíl: vydej se na Molo zlomeného měsíce. Vyjednávej se Serou, zaplať mlčení za bednu, vyšetři pečetě pro Calduse, nebo bojuj — tvůj postup proti Vexovi mění molo.",
  "You count out 12 gp. The captain's second pockets the heat and waves the tents quiet.":
    "Odpočítáš 12 zl. Zástupce kapitána schová výpalné a mávne, ať stany ztichnou.",
  "You gain 40 XP for settling the Bandit Camp Green Hand fallout (paid).":
    "Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře banditů (zaplacením).",
  "settling the Bandit Camp Green Hand fallout (paid)":
    "vyřízení dopadů Zelené ruky v Táboře banditů (zaplacením)",
  "You gain 40 XP for settling the Bandit Camp Green Hand fallout (deal).":
    "Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře banditů (dohodou).",
  "You gain 40 XP for settling Tábor loupežníků Green Hand fallout (deal).":
    "Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře banditů (dohodou).",
  "settling the Bandit Camp Green Hand fallout (deal)":
    "vyřízení dopadů Zelené ruky v Táboře banditů (dohodou)",
  "settling Tábor loupežníků Green Hand fallout (deal)":
    "vyřízení dopadů Zelené ruky v Táboře banditů (dohodou)",
  "You gain 40 XP for settling the Bandit Camp Green Hand fallout (fought).":
    "Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře banditů (bojem).",
  "settling the Bandit Camp Green Hand fallout (fought)":
    "vyřízení dopadů Zelené ruky v Táboře banditů (bojem)",
  'You gain 10 gp from the deal.':
    'Získáváš 10 zl za dohodu.',
  'You gain 10 gp from the camp purse.':
    'Získáváš 10 zl z táborového měšce.',
  "The Echo Ward still hums — bind or silence it.":
    "Ozvěnová stráž stále hučí — svaž ji, nebo umlč.",
  "The Ozvěnová stráž still hums — bind or silence it.":
    "Ozvěnová stráž stále hučí — svaž ji, nebo umlč.",
  "Then his voice changes. The bell you returned hums wrong at night — an Echo Ward stirs in the Forgotten Crypt, fed by desecrated shrine brass. That is not Green Hand coin-work. Ask him about the Echo Ward when you are ready.":
    "Pak se mu změní hlas. Vrácený zvon v noci hučí špatně — v Zapomenuté kryptě se hýbe Ozvěnová stráž, živená znesvěcenou chrámovou mosazí. To není práce mincí Zelené ruky. Až budeš chtít, zeptej se ho na Ozvěnovou stráž.",
  "Then his voice changes. The bell you returned hums wrong at night — an Echo Ward stirs in Zapomenutá krypta, fed by desecrated shrine brass. That is not Green Hand coin-work. Ask him about the Echo Ward when you are ready.":
    "Pak se mu změní hlas. Vrácený zvon v noci hučí špatně — v Zapomenuté kryptě se hýbe Ozvěnová stráž, živená znesvěcenou chrámovou mosazí. To není práce mincí Zelené ruky. Až budeš chtít, zeptej se ho na Ozvěnovou stráž.",
  "Camp scrap still names brass that never reached the pier — it washes The Underground River where kobold scavengers pick shrine marks from the silt.":
    "Táborový šrot pořád jmenuje mosaz, která se na molo nedostala — vyplavuje ji Podzemní řeka, kde koboldí sběrači loví chrámové značky z nánosu.",
  "Objective: from the Goblin Market, travel to the Shrine of the Forgotten, then the Sunken Corridor, then the Underground River — bargain, buy them off, recover seals for Caldus, or fight.":
    "Cíl: z Gobliního trhu jdi do Svatyně zapomenutých, pak Potopenou chodbou k Podzemní řece — smlouvej, vyplať je, získej pečetě pro Calduse, nebo bojuj.",
  "Nib sells charms under pier gossip — the Broken Moon Wharf crate closed, and broken-moon brass stopped walking his fences.":
    "Nib prodává amulety mezi řečmi o molu — bedna na Mole zlomeného měsíce je uzavřená a mosaz zlomeného měsíce už nechodí přes jeho ploty.",
  "Caldus tends the shrine knowing Molo zlomeného měsíce went dark — the north brass road broke at the pier before the river mud stirred.":
    "Caldus hlídá svatyni s vědomím, že Molo zlomeného měsíce ztichlo — severní mosazná cesta se zlomila na molu dřív, než se pohnulo říční bahno.",
  "Market noise goes on; Nib hawks charms under the quiet after Caldus heard the Bell Warden fell.":
    "Hluk trhu pokračuje; Nib vychvaluje amulety v tichu poté, co Caldus slyšel, že Strážce zvonu padl.",
  "Market noise goes on. Nib sells charms under the quiet after the Vault, still measuring you for the ledger bargain he closed.":
    "Hluk trhu pokračuje. Nib prodává amulety v tichu po Komnatě a pořád tě měří kvůli dohodě o knize, kterou uzavřel.",
  "Market noise goes on, but Nib keeps glancing toward the shrine — news of the Vault silence has reached him.":
    "Hluk trhu pokračuje, ale Nib pořád pokukuje ke svatyni — zpráva o tichu v Komnatě se k němu donesla.",
  "investigate the crate seals":
    "prohlédnout pečeti na bedně",
  "Wax seals smear — try words, coin, or steel.":
    "Voskové pečeti se rozmažou — zkus slova, mince, nebo ocel.",
  "THE CRATE SEALS":
    "PEČETI NA BEDNĚ",
  "Sera names crate hush without warmth: 10 gp buys the last broken-moon crate (customer rate from the Soft Ledger).. A real social attempt is DC 13. Say you pay if you agree, investigate the seals, or draw steel.":
    "Sera bez vřelosti jmenuje cenu za mlčení: 10 zl koupí poslední bednu zlomeného měsíce (zákaznická sazba z měkké účetní knihy). Skutečný sociální pokus má SO 13. Řekni, že platíš, pokud souhlasíš, vyšetři pečeti, nebo tas ocel.",
  "You count out 10 gp. Sera pockets the hush and unlocks the broken-moon crate for quiet scrap.":
    "Odpočítáš 10 zl. Sera schová úplatek a odemkne bednu zlomeného měsíce kvůli tichému šrotu.",
  "You count out 10 gp. The scavengers melt into the tunnels and leave the silt crate.":
    "Odpočítáš 10 zl. Sběrači zmizí v tunelech a nechají bednu v nánosu.",
  "You gain 35 XP for settling the river brass scavengers (paid).":
    "Získáváš 35 ZK za vyřízení říčních sběračů mosazi (zaplacením).",
  "settling the river brass scavengers (paid)":
    "vyřízení říčních sběračů mosazi (zaplacením)",
  "You gain 35 XP for settling the river brass scavengers (deal).":
    "Získáváš 35 ZK za vyřízení říčních sběračů mosazi (dohodou).",
  "settling the river brass scavengers (deal)":
    "vyřízení říčních sběračů mosazi (dohodou)",
  "You gain 35 XP for settling the river brass scavengers (fought).":
    "Získáváš 35 ZK za vyřízení říčních sběračů mosazi (bojem).",
  "settling the river brass scavengers (fought)":
    "vyřízení říčních sběračů mosazi (bojem)",
  "You gain 35 XP for settling the river brass scavengers (recovered).":
    "Získáváš 35 ZK za vyřízení říčních sběračů mosazi (vyzvednutím).",
  "settling the river brass scavengers (recovered)":
    "vyřízení říčních sběračů mosazi (vyzvednutím)",
  'You gain 6 gp from the shared silt purse.':
    'Získáváš 6 zl ze společného měšce z nánosu.',
  'You gain 12 gp from the river cache.':
    'Získáváš 12 zl z říční skrýše.',
  "The Underground River silt goes quiet — no more Green Hand brass in the current.":
    "Nános Podzemní řeky ztichne — v proudu už není mosaz Zelené ruky.",
  "The Green Hand brass road is broken from landing to river — Caldus at the Shrine of the Forgotten will close this war with real consequences.":
    "Mosazná cesta Zelené ruky je zlomená od přístaviště k řece — Caldus ve Svatyni zapomenutých tuto válku uzavře se skutečnými následky.",
  "Caldus reads the manifests. Relief and iron settle in his voice.":
    "Caldus si přečte manifesty. V jeho hlase se usadí úleva a železo.",
  "He pays 15 gp from the shrine coffer for ending the north brass racket.":
    "Ze svatynní pokladny ti vyplatí 15 zl za ukončení severního mosazného kšeftu.",
  "Caldus reads the broken-moon seals. The shrine coffer answers.":
    "Caldus si přečte pečetě zlomeného měsíce. Svatynní pokladna odpoví.",
  "He pays 12 gp for closing the last Green Hand pier crate.":
    "Vyplatí ti 12 zl za uzavření poslední bedny Zelené ruky na molu.",
  "He pays 12 gp for closing the river brass ledger.":
    "Vyplatí ti 12 zl za uzavření říční účetní knihy s mosazí.",
  "Objective: return to Caldus. How you settled tolls, yard, pier, camp, and river shapes the shrine's judgment.":
    "Cíl: vrať se ke Caldusovi. To, jak jsi vyřídil mýto, dvůr, molo, tábor a řeku, utváří úsudek svatyně.",
  "Customer rates from the Soft Ledger kept the pier price honest.":
    "Zákaznické sazby z měkké účetní knihy udržely cenu na molu poctivou.",
  "You gain 50 XP for closing the Broken Moon Wharf crate (bought).":
    "Získáváš 50 ZK za uzavření bedny na Mole zlomeného měsíce (vykoupením).",
  "You gain 50 XP for closing the Broken Moon Wharf crate (exposed).":
    "Získáváš 50 ZK za uzavření bedny na Mole zlomeného měsíce (odhalením).",
  "You gain 50 XP for closing the Broken Moon Wharf crate (paid).":
    "Získáváš 50 ZK za uzavření bedny na Mole zlomeného měsíce (zaplacením).",
  "You gain 50 XP for closing the Broken Moon Wharf crate (fought).":
    "Získáváš 50 ZK za uzavření bedny na Mole zlomeného měsíce (bojem).",
  "The last Green Hand shrine-brass crate is settled — the broken-moon pier goes quiet.":
    "Poslední bedna chrámové mosazi Zelené ruky je vyřízená — molo zlomeného měsíce ztichne.",
  "Camp runners already whisper that the Green Hand pier went quiet — the Bandit Camp will want a word about the brass that used to move through their tents.":
    "Táboroví běžci už šeptají, že molo Zelené ruky ztichlo — Tábor loupežníků bude chtít slovo o mosazi, která dřív procházela jejich stany.",
  "A camp second draws steel at the cookfire — steel on the pier made this tent a trap!":
    "Zástupce kapitána u ohniště tasí ocel — ocel na molu z tohoto stanu udělala past!",
  "The captain's second steps out with a drawn blade. The Bandit Camp becomes a fight.":
    "Zástupce kapitána vystoupí s tasenou čepelí. Tábor loupežníků se mění v boj.",
  "You break from the tents. The camp still wants its Green Hand cut — return to negotiate, pay heat, or fight again.":
    "Ustoupíš ze stanů. Tábor pořád chce svůj podíl Zelené ruky — vrať se vyjednávat, zaplatit výpalné, nebo znovu bojovat.",
  "The captain's second leaves you broken. Recover, then return with coin, words, or steel.":
    "Zástupce kapitána tě nechá zkrvaveného. Vzpamatuj se a vrať se s mincemi, slovy, nebo ocelí.",
  "The captain's second falls. You take a purse that once rode Green Hand brass.":
    "Zástupce kapitána padne. Vezmeš měšec, který kdysi putoval s mosazí Zelené ruky.",
  "You cut a quiet share: the camp stops chasing Green Hand brass and slides you a runner purse.":
    "Vyjednáš tichý podíl: tábor přestane lovit mosaz Zelené ruky a podstrčí ti měšec běžců.",
  "Camp mercy from the wounded runner still opens doors at these tents.":
    "Milosrdenství pro zraněného běžce ti u těchto stanů pořád otevírá dveře.",
  "The second already refused your deal once — coin or steel remain.":
    "Zástupce už tvou dohodu jednou odmítl — zbývají mince, nebo ocel.",
  "The captain's second keeps a hand on their purse. Coin or steel may still settle it.":
    "Zástupce kapitána drží ruku na měšci. Mince nebo ocel to ještě mohou vyřešit.",
  "The Bandit Camp stops hunting Green Hand brass — for now.":
    "Tábor loupežníků přestane lovit mosaz Zelené ruky — prozatím.",
  "Objective: travel to The Bandit Camp. Cut a deal, pay camp heat, or fight the captain's second.":
    "Cíl: vydej se do Tábora loupežníků. Uzavři dohodu, zaplať táborové výpalné, nebo bojuj se zástupcem kapitána.",
  "Dock toughs spring from behind stacked crates — Green Hand heat made this pier a trap!":
    "Přístavní rváči vyskočí zpoza naskládaných beden — žár Zelené ruky z tohoto mola udělal past!",
  "Sera draws a short blade. The Broken Moon Wharf becomes a fight.":
    "Sera vytáhne krátkou čepel. Molo zlomeného měsíce se mění v boj.",
  "You break from the wharf. The last brass crate still waits — return to negotiate, buy hush, investigate, or fight again.":
    "Ustoupíš z mola. Poslední bedna s mosazí pořád čeká — vrať se vyjednávat, zaplatit mlčení, pátrat, nebo znovu bojovat.",
  "Sera's toughs leave you broken. Recover, then return with coin, words, or steel.":
    "Serini rváči tě nechají zkrvaveného. Vzpamatuj se a vrať se s mincemi, slovy, nebo ocelí.",
  "Sera falls among broken-moon crates. You pry the last shrine-brass purse free.":
    "Sera padne mezi bednami zlomeného měsíce. Vypáčíš poslední měšec chrámové mosazi.",
  "Sera exhales and slides the broken-moon crate aside — no more shrine brass leaves this pier.":
    "Sera vydechne a posune bednu zlomeného měsíce — z tohoto mola už žádná chrámová mosaz neodpluje.",
  "Word that Vex stepped back opens her ledger faster.":
    "Zpráva, že Vex ustoupil, jí rychleji otevírá účetní knihu.",
  "A debt-runner signal from camp mercy softens her stance.":
    "Signál dlužného běžce z tábora, kterému jsi prokázal milost, změkčí její postoj.",
  "Sera already refused your words once — coin, seals, or steel remain.":
    "Sera už tvá slova jednou odmítla — zbývají mince, pečetě, nebo ocel.",
  "Sera keeps a hand on the crate lid. Coin, seals, or steel may still move her.":
    "Sera drží ruku na víku bedny. Mince, pečetě, nebo ocel s ní ještě mohou pohnout.",
  "Vex's manifests taught you the seal pattern — the crate opens cleaner.":
    "Vexovy manifesty tě naučily vzor pečetí — bedna se otevírá snáz.",
  "You copy the broken-moon crate seals — enough for Caldus to close the pier ledger.":
    "Opíšeš pečetě z bedny zlomeného měsíce — Caldusovi to stačí k uzavření účtu mola.",
  "Take the seals to Caldus at the Shrine of the Forgotten.":
    "Odnes pečetě Caldusovi do Svatyně zapomenutých.",
  "Camp heat is settled — scrap still names brass washing The Underground River.":
    "Táborové napětí je vyřešené — útržek pořád jmenuje mosaz, která se vyplavuje v Podzemní řece.",
  "Kobold scavengers spring from the black water — Green Hand steel made this silt a trap!":
    "Koboldí sběrači vyskočí z černé vody — ocel Zelené ruky z tohoto nánosu udělala past!",
  "Kobold scavengers hiss and draw rusted shivs over a half-sunk brass crate.":
    "Koboldí sběrači zasyčí a nad napůl potopenou mosaznou bednou tasí rezavé kudly.",
  "You break from the black water. The silt crate still waits — return to bargain, pay, recover, or fight.":
    "Ustoupíš od černé vody. Bedna v nánosu pořád čeká — vrať se smlouvat, zaplatit, vyzvednout pečetě, nebo bojovat.",
  "The scavengers leave you broken on the bank. Recover, then return with coin, words, or steel.":
    "Sběrači tě nechají zkrvaveného na břehu. Vzpamatuj se a vrať se s mincemi, slovy, nebo ocelí.",
  "The scavengers scatter. You pry shrine-marked brass from the silt crate.":
    "Sběrači se rozprchnou. Z bedny v nánosu vypáčíš mosaz se značkou svatyně.",
  "The scavengers already refused your bargain once — coin, recovery, or steel remain.":
    "Sběrači už tvou nabídku jednou odmítli — zbývají mince, vyzvednutí pečetí, nebo ocel.",
  "The scavengers clutch the silt crate. Coin, recovery for Caldus, or steel may still move them.":
    "Sběrači svírají bednu v nánosu. Mince, vyzvednutí pro Calduse, nebo ocel s nimi ještě mohou pohnout.",
  "You bargain the scavengers off the crate — they keep scrap; shrine marks stay with you.":
    "Vyjednáš se sběrači odchod od bedny — šrot si nechají, chrámové značky zůstanou tobě.",
  "Silt clouds the marks — try words, coin, or steel.":
    "Nános zakalí značky — zkus slova, mince, nebo ocel.",
  "You lift shrine-marked seals from the silt crate — enough for Caldus to close the river ledger.":
    "Z bedny v nánosu vyzvedneš pečetě se značkou svatyně — Caldusovi stačí k uzavření říčního účtu.",
  "Caldus reads the silt-stained seals. The shrine coffer answers.":
    "Caldus si přečte pečetě potřísněné nánosem. Svatynní pokladna odpoví.",
  "closing the Broken Moon Wharf crate (bought)":
    "uzavření bedny na Mole zlomeného měsíce (vykoupením)",
  "closing Molo zlomeného měsíce crate (bought)":
    "uzavření bedny na Mole zlomeného měsíce (vykoupením)",
  "closing the Broken Moon Wharf crate (exposed)":
    "uzavření bedny na Mole zlomeného měsíce (odhalením)",
  "closing Molo zlomeného měsíce crate (exposed)":
    "uzavření bedny na Mole zlomeného měsíce (odhalením)",
  "closing the Broken Moon Wharf crate (paid)":
    "uzavření bedny na Mole zlomeného měsíce (zaplacením)",
  "closing Molo zlomeného měsíce crate (paid)":
    "uzavření bedny na Mole zlomeného měsíce (zaplacením)",
  "closing the Broken Moon Wharf crate (fought)":
    "uzavření bedny na Mole zlomeného měsíce (bojem)",
  "closing Molo zlomeného měsíce crate (fought)":
    "uzavření bedny na Mole zlomeného měsíce (bojem)",
  "ending the Green Hand brass racket (bought)":
    "ukončení mosazného kšeftu Zelené ruky (vykoupením)",
  "The scribe's chalk tip has already been spent.": "Radu z písařových poznámek už jsi využil.",
  "Caldus taps the rhythm he already taught from the Warden's toll lore — you already used that coaching; it will not ease another save.": "Caldus vyťuká známý rytmus Strážcových zvonů. Jeho radu už jsi využil, další záchranný hod ti neusnadní.",
  "Level 3+ boss fight.": "Souboj se strážcem pro 3. a vyšší úroveň.",
  "Ready: ": "Připraveno — ",
  "Still optional before you strike: ": "Před útokem ještě můžeš využít — ",
  "Already resolved: ": "Už vyhodnoceno — ",
  "earlier Bell Chorus preparation": "dřívější příprava na Sbor zvonů",
  "Echo shard first-strike advantage": "výhoda při prvním úderu ze střepu ozvěny",
  "abandonment guilt tremor": "otřes způsobený výčitkami za opuštění vězně",
  "No active preparation remains — you can still fight.": "Žádná příprava už nepůsobí. Přesto můžeš bojovat.",
  "No special preparation recorded — you can still fight.": "Zatím nemáš zvláštní přípravu. Přesto můžeš bojovat.",
  "Bell Chorus DC 11 once": "jednorázová záchrana proti Sboru zvonů se SO 11",
  "Caldus ledger briefing": "Caldusova rada k účetní knize",
  "study scribe chalk for Chorus tip": "prostudovat písařovy poznámky ke Sboru zvonů",
  "Detect Magic on vault bells": "Odhalení magie na zvony v komnatě",
  "Echo shard on vault bells": "střep ozvěny na zvony v komnatě",
  "first-strike advantage": "výhoda při prvním úderu",
  "scribe freed (noisy — Warden keeps round-1 reaction)": "písař osvobozen hlučně, Strážce si v prvním kole ponechá reakci",
  "no Warden reaction in round 1": "Strážce nemá v prvním kole reakci",
  "vault hazards DC +2": "SO nebezpečí v komnatě zvýšené o 2",
  "She already watched you study the wet footprints toward the shrine doors — that trail still matters more than idle talk.":
    'Mara tě viděla zkoumat mokré stopy. Podle ní mají větší cenu než všechny pověsti. Vedou ke dveřím svatyně.',
  "She adds that bandits have been hauling fenced shrine goods through these tunnels.":
    'Bandité těmito chodbami pašují kradené zboží ze svatyně.',
  "She notes the old cellar passage is open again — the scratches by the panel were not rumor.":
    'Stará cesta ze sklepa je zase otevřená. Škrábance u panelu nelhaly.',
  "She caught Caldus's Bell Chorus tip on you — press into the Vault while that easier first Wisdom save still holds.":
    'Poznává rytmus, který tě naučil Caldus. Vydej se do Komnaty ozvěn, dokud ti při první záchraně na Moudrost proti Sboru zvonů může pomoct.',
  "She can feel the scribe's chalk rhythm on you — press the Pit while that easier first Bell Chorus Wisdom save (DC 11) still holds.":
    'Poznává rytmus z písařových značek. V Jámě ti usnadní první záchranný hod na Moudrost proti Sboru zvonů (SO 11).',
  "She saw the freed scribe's chalk marks — and she knows you already studied their Bell Chorus tip before the Pit.":
    'Mara si všimla značek osvobozeného písaře. Ví, že už znáš jeho radu, jak vzdorovat Sboru zvonů v Jámě.',
  "She saw chalk ruin where the noisy free smeared the scribe's notes — that Chorus tip is lost.":
    'Při hlučném osvobození se křídové poznámky rozmazaly. Písařovu radu o Sboru zvonů už nepřečteš.',
  "She saw a freed vault scribe dash past with chalk on their sleeves — and she heard the yank that freed them ring the vault. Follow the marks and study them before the Pit.":
    'Kolem proběhl osvobozený písař s rukávy od křídy. Rachot řetězu zněl celou komnatou. Než sestoupíš do Jámy, sleduj jeho značky a přečti si poznámky.',
  "She saw a freed vault scribe dash past her lantern with chalk still on their sleeves — follow those marks and study the notes if you want their Bell Chorus tip.":
    'Kolem lucerny proběhl osvobozený písař s křídou na rukávech. Jeho značky tě dovedou k radě, jak vzdorovat Sboru zvonů.',
  "She also heard Nib softens healing potions while word of that quiet free holds — take the shrine road to his stall if you need the mercy price.":
    'U Niba jsou díky tichému osvobození levnější léčivé lektvary. Ke stánku se dostaneš přes svatyni.',
  "She adds that Nib heard the vault ring — that noisy free buys no mercy price at his stall.":
    'Rámus v komnatě zaslechl i Nib. Za tak hlučné osvobození slevu nedá.',
  "She saw you study the answering scrapes — the prisoner you left still listens. Return to the Vault before the Pit, or face Nib's abandon heat at the Market.":
    'Viděla tě zkoumat škrábance. Opuštěný vězeň pořád naslouchá. Vrať se do komnaty před sestupem do Jámy, jinak si Nib na trhu připočte přirážku.',
  "She hears answering chain scrapes from the Vault when the bells stir — the prisoner you left still listens; study those scrapes if guilt will not wait.":
    'Když se zvony pohnou, z komnaty se ozve řetěz. Opuštěný vězeň pořád naslouchá. Prozkoumej škrábance.',
  "She warns Nib already charges heat for those answering chains — potions cost more at his stall until the chapter ends.":
    'Nib už o opuštěném vězni ví. Do konce kapitoly u něj za lektvary zaplatíš víc.',
  "She heard camp mercy and the green-hand slip pressed on Nib — both still cool the market.":
    'Na trhu se pořád mluví o tvém milosrdenství v táboře i o lístku se zelenou rukou. Obojí ti u Niba pomohlo.',
  "She heard you pulled a packing slip from Nib's fence board — take the shrine road and press it on him before that green-hand proof cools.":
    'Slyšela o dodacím listu zpoza prkna u Nibova stánku. Vydej se přes svatyni a ukaž mu značku zelené ruky, dokud má důkaz váhu.',
  "She heard you spared a wounded bandit — take the shrine road to Nib's stall and search the loose fence board he tipped before that mercy cools.":
    'Mara ví, že jsi ušetřil zraněného banditu. Přes svatyni se dostaneš k Nibovu stánku. Prohledej uvolněné prkno, o kterém ti bandita řekl.',
  "She heard Nib paid hush gold for a bloodstained IOU after you refused the wounded runner.":
    'Po tvém odmítnutí zraněného posla ti Nib za zakrvácený úpis zaplatil, abys mlčel. Zvěst už dorazila i k Maře.',
  "She heard you carry a bloodstained IOU from hard justice at camp — take the shrine road and press Nib for hush gold before he shrugs it off.":
    'Mara slyšela o zakrváceném úpisu z tábora. Vydej se přes svatyni a žádej po Nibovi peníze za mlčení, dokud máš příležitost.',
  "She heard you refused a wounded bandit — hard justice that still trails toward the market.":
    'Zpráva o tom, že jsi odmítl pomoc zraněnému banditovi, se šíří k trhu.',
  "She can feel a spent Echo tone on you — Vault bells already answered that shard; spend the flaw on your first strike against the Warden.":
    'Mara rozeznává dozvuk použitého střepu. Zvony odhalily slabinu Strážce. Využij ji při prvním úderu.',
  "She heard Caldus trusts the offering you left untouched — take the shrine road to Nib if you mean to collect pilgrim charity before that favor cools.":
    'Caldus ti důvěřuje, protože obětiny zůstaly nedotčené. Jdi přes svatyni za Nibem, dokud ti může vyplatit poutnický dar.',
  "She smells pilgrim-marked coin on you — the shrine road still leads to Nib if you mean to wash the heat before potions cost more.":
    'Mara pozná mince se značkou poutníků. Zajdi přes svatyni za Nibem a nech značky odstranit, než se ti prodraží lektvary.',
  "Mara's lantern dips toward the black water. She heard the ferry line hold — the Underground River crossing is yours to use toward the Forgotten Crypt.":
    'Mara skloní lucernu k černé vodě. Ví, že řetěz přívozu drží. Přes Podzemní řeku se teď dostaneš k Zapomenuté kryptě.',
  "She already sent word down the shrine road — Nib softens healing potions while that safer ferry route holds. Take the market road if you need the price.":
    'Po cestě přes svatyni už poslala zprávu. Dokud je přívoz bezpečný, Nib na trhu prodává léčivé lektvary levněji.',
  "Mara eyes the empty place at your belt where an Echo shard once hung. She knows you parted the river with that resonance — costly, but the crypt side is open.":
    'Mara se zadívá na prázdné místo po střepu ozvěny u tvého pasu. Ví, čím jsi rozdělil proud. Byla to vysoká cena, ale cesta ke kryptě je volná.',
  "Mara notes you are still mostly dry. She knows you balanced the ferry chain rather than lashing it — the crypt route is still open to you.":
    'Mara si všimne tvých skoro suchých šatů. Ví, že jsi přešel po řetězu bez uvázání přívozu. Cesta ke kryptě zůstává otevřená.',
  "Mara glances at your wet boots. She knows the ferry still fought you — try securing it, balancing the links, or another approach.":
    'Mara se podívá na tvé promočené boty. Přívoz ti dal zabrat. Můžeš ho zajistit, přebalancovat po řetězu nebo hledat jinou cestu.',
  "She also saw you mark the stalker's trail toward the shrine — that disturbance will not fool you twice.":
    'Viděla, jak sis označil stopu číhajícího tvora u cesty ke svatyni. Podruhé tě stejný pohyb vody neoklame.',
  "She can tell the flooded stalker rattled you once — stay sharp if something springs in this corridor.":
    'Mara pozná, že tě tvor ve vodě vylekal. Radí ti dávat pozor, kdyby v chodbě něco zaútočilo.',
  'Light: you touch a wet stone and bright light floods the flooded corridor. Your next Perception check has advantage.':
    'Světlo: dotkneš se mokrého kamene a zatopenou chodbu zaplaví jas. Další test Vnímání máš s výhodou.',
  'Light: an object you touch sheds bright light in a 20-foot radius. There is no darkness on this map, so your next Perception check has advantage.':
    'Světlo: předmět, kterého se dotkneš, září jasným světlem v okruhu 6 metrů. Na této mapě není tma, takže další test Vnímání máš s výhodou.',
  'Mage Hand: a spectral hand appears within 30 feet. It cannot carry your pack, so your next Dexterity check to manipulate an object has advantage.':
    'Mágova ruka: do 9 metrů se objeví přízračná ruka. Batoh neunese, takže další test Obratnosti při manipulaci s předmětem máš s výhodou.',
  'You are already at full health.':
    'Už máš plné zdraví.',
  'You have no usable potion.':
    'Nemáš použitelný lektvar.',
  'In the bright light, claw-wet prints race toward the Shrine of the Forgotten — you can follow that disturbance to the shrine doors.':
    'V jasném světle mokré otisky drápů míří ke Svatyni zapomenutých — můžeš sledovat ten rušivý pohyb ke dveřím svatyně.',
  'Mara will want to know you faced what follows the water.':
    'Mara bude chtít vědět, že jsi čelil tomu, co sleduje vodu.',
  'Even lit, the shape slips under black water before you pin its trail. You are rattled — the next time a random threat springs in this corridor, your first strike will be at disadvantage.':
    'I když je voda osvětlená, stín sklouzne pod hladinu dřív, než mu připneš stopu. Vylekáš se — až v této chodbě náhodně něco vyskočí, první úder bude s nevýhodou.',
  'Listening for the stalker triggers a DEX save DC 13 (1d4 on failure).':
    'Poslouchání vodního otravce vyvolá záchranný hod na Obratnost ST 13 (1k4 při neúspěchu).',
  'Light grants Perception advantage DC 13 on the flooded stalker; listening for the stalker triggers a DEX save DC 13 (1d4 on failure).':
    'Světlo dává výhodu k Vnímání ST 13 proti zatopenému otravci; poslechnutí otravce vyvolá záchranný hod na Obratnost ST 13 (1k4 při neúspěchu).',
  'Light grants Perception advantage DC 13 — mark the shrine trail; failure rattles without spray damage.':
    'Světlo dává výhodu k Vnímání ST 13 — označí stopu ke svatyni; neúspěch tě vyleká bez postřikového poškození.',
  "Mara's lantern dips toward the black water. The Underground River crossing is already yours.":
    'Mara skloní lucernu k černé vodě. Cesta přes Podzemní řeku už je volná.',
  "Mara adjusts her lantern. She already warned you about the waterway.":
    'Mara pozvedne lucernu. Připomene ti své varování před nebezpečím ve vodě.',
  "Listen for the stalker in this corridor, or follow the current to the Underground River — secure the ferry, balance the chain, or spend an Echo shard if you carry one.":
    'Naslouchej, co v chodbě číhá, nebo jdi po proudu k Podzemní řece. Tam můžeš zajistit přívoz, přejít po řetězu nebo obětovat střep ozvěny, pokud ho máš.',
  "Caldus brightens when he sees the shrine bell in your possession. Return it to the altar when you are ready.":
    'Když Caldus zahlédne chrámový zvon, rozjasní se mu tvář. Až budeš chtít, vrať zvon na oltář.',
  "He adds quietly that the altar still feels lighter than it should.":
    'Tiše dodá, že oltář je pořád lehčí, než by měl být.',
  "He still watches the offering bowl when you turn to leave.":
    'Když odcházíš, pohledem se stále vrací k obětní misce.',
  "The shrine feels steadier for your earlier respect.":
    'Tvá dřívější úcta dodává svatyni klid.',
  "Caldus nods toward the Goblin Market. Nib traded in stolen bells.":
    'Caldus ukáže směrem ke Goblinímu trhu. Nib obchodoval s kradenými zvony.',
  "He knows you heard the market gossip — confront Nib with his blessing, not idle whispers.":
    'Ví, že jsi slyšel zvěsti z trhu. Za Nibem se vydej s Caldusovým pověřením, samotné řeči nestačí.',
  "He says little about the altar, but his disappointment shows.":
    'O oltáři toho moc neřekne. Zklamání ale neskrývá.',
  "He seems steadier knowing you left the pilgrims' offering.":
    'Uklidňuje ho, že zlato poutníků zůstalo na místě.',
  "Caldus pleads softly: the shrine bell was stolen. Ask him about the bell to accept the recovery quest.":
    'Caldus tě tiše prosí o pomoc. Někdo ukradl chrámový zvon. Zeptej se na něj, pokud se chceš pustit do pátrání.',
  "He warns that market rumors alone cannot replace the shrine's trust — ask him about the market brass rumor to sanction the recovery and cool Nib's heat.":
    'Samotné pověsti z trhu důvěru svatyně nenahradí. Zeptej se na mosaz z trhu. Caldus tě může pátráním pověřit a zmírnit Nibovo podezření.',
  "He seems to trust you a little more for leaving the pilgrims' gold.":
    'Zdá se, že ti důvěřuje o něco víc, protože jsi nesáhl na zlato poutníků.',
  "Mara lowers her voice: something tracks the flooded corridor. Follow the current into the Underground River if you mean to see what dragged the ferry chain.":
    'Mara ztiší hlas. V zatopené chodbě něco slídí. Jestli chceš zjistit, co trhlo řetězem přívozu, vydej se po proudu k Podzemní řece.',
  'Mara nods at the wet trail you already logged — it climbs under the shrine doors while the waterway still pulls toward the river.':
    'Mara přikývne nad mokrou stopou, kterou sis zaznamenal — stoupá pod dveře svatyně, zatímco proud dál táhne k řece.',
  'Mara answers the scrapes you logged — return to the Vault before the Pit, or face Nib\'s abandon heat while those chains still answer.':
    'Mara odpoví na zaznamenané škrábance — vrať se k trezoru dřív než do Jámy, nebo počítej s Nibovým příplatkem za opuštěného vězně, dokud řetězy stále odpovídají.',
  'Mara turns the broken-moon brass token in her palm — Goblin Market fence stamp. Press Nib with it before the mark cools.':
    'Mara obrací v dlani mosazný žeton s rozlomeným měsícem — značka překupníka z Gobliního trhu. Ukaž ho Nibovi, než stopa vychladne.',
  'Mara holds her lantern still. Listen to the answering scrapes before deciding what makes them.':
    'Mara znehybní lucernu. Nejdřív naslouchej odpovídajícímu škrábání, než se rozhodneš, co ho způsobuje.',
  'Mara points to the silt. Look for a brass token before asking me what its stamp means.':
    'Mara ukáže na bahno. Nejdřív najdi mosazný žeton, pak se mě zeptej, co znamená jeho značka.',
  'Mara lifts her lantern toward the wet footprints. Study them first; do not follow a trail you cannot read.':
    'Mara pozvedne lucernu k mokrým stopám. Nejdřív je prozkoumej. Nesleduj stopu, které nerozumíš.',
  'Mara lowers her voice. She fears whatever tracks the current — keep the lantern between you and the water.':
    'Mara ztiší hlas. Bojí se toho, co sleduje proud — drž lucernu mezi sebou a vodou.',
  'Persuasion vs DC 12; one attempt. Failure leaves the bell here, but proof and other approaches remain.':
    'Přesvědčování proti SO 12; jeden pokus. Při neúspěchu si Nib zvon nechá, ale můžeš zkusit důkaz nebo jiný přístup.',
  'Deception vs DC 12; one attempt. A failed bluff costs any later ledger bargain with Nib.':
    'Klamání proti SO 12; jeden pokus. Neúspěšný blaf zruší možnost pozdější dohody s Nibem o účetní knize.',
  'Intimidation vs DC 12; one attempt. The threat closes any later ledger bargain, even if Nib resists.':
    'Zastrašování proti SO 12; jeden pokus. Hrozbou přijdeš o pozdější dohodu s Nibem o účetní knize, i když jí odolá.',
  'No roll: Nib gives you the bell, but keeps the ledger Caldus could study for Bell Chorus preparation.':
    'Bez hodu: Nib ti dá zvon, ale nechá si účetní knihu, kterou by Caldus mohl prostudovat k přípravě na Sbor zvonů.',
  'Use the Bandit Camp bounty notice — Nib admits the shrine-goods fence route.':
    'Předlož plakát s odměnou z Tábora banditů — Nib přizná cestu, kterou putovalo ukradené zboží ze svatyně.',
  'Use the corridor broken-moon brass token — Nib admits the shrine-goods fence route.':
    'Předlož mosazný žeton s rozlomeným měsícem z chodby — Nib přizná cestu, kterou putovalo ukradené zboží ze svatyně.',
  'Use the shrine green hand fence brand — Nib admits the stolen-brass crate route.':
    'Předlož značku zelené ruky ze svatyně — Nib přizná cestu, kterou putovaly ukradené chrámové věci.',
  'Trade the Shrine goods ledger for the bell to skip a roll; Caldus then cannot study it to prepare for the Bell Chorus.':
    'Vyměň účetní knihu svatyně za zvon bez hodu; Caldus ji pak nebude moci prostudovat a připravit tě na Sbor zvonů.',
  'Nib accepts your honest appeal and slides the shrine bell across the counter.':
    'Nib uvěří tvé upřímné prosbě a posune chrámový zvon přes pult.',
  'Nib believes your story long enough to slide the shrine bell across the counter.':
    'Nib uvěří tvému příběhu natolik, aby posunul chrámový zvon přes pult.',
  'Nib flinches and slides the shrine bell across the counter; the threat ends any later ledger bargain with him.':
    'Nib sebou trhne a posune chrámový zvon přes pult; hrozba zrušila možnost pozdější dohody o účetní knize.',
  'Nib keeps the bell back, but a different appeal or proof may still change his mind.':
    'Nib si zvon nechá, ale jiná prosba nebo důkaz ho ještě mohou přesvědčit.',
  'Nib sees through the bluff. That approach is spent, and the lie will cost you any later ledger bargain.':
    'Nib prohlédne tvůj blaf. Tento přístup je vyčerpaný a lež zruší možnost pozdější dohody o účetní knize.',
  'Nib holds his ground. The threat is spent and closes any later ledger bargain, but proof can still force the truth.':
    'Nib neustoupí. Hrozba je vyčerpaná a zruší pozdější dohodu o účetní knize, ale pravdu může stále vynutit důkaz.',
  'The evidence settles the question without another risky appeal.':
    'Důkaz věc vyřeší bez dalšího nejistého přesvědčování.',
  'Nib keeps the Shrine goods ledger and gives you the shrine bell.':
    'Nib si nechá účetní knihu svatyně a dá ti chrámový zvon.',
  'The pages are gone — Caldus cannot study them to ease your first Wisdom save against the Bell Chorus.':
    'Stránky jsou pryč — Caldus je nemůže prostudovat a usnadnit ti první záchranný hod na Moudrost proti Sboru zvonů.',
  'Nib turns the bell away. Your social approaches are spent; only proof from the corridor, shrine, or Bandit Camp can change his mind.':
    'Nib zvon odtáhne. Sociální přístupy jsou vyčerpané; jeho názor může změnit už jen důkaz z chodby, svatyně nebo Tábora banditů.',
  'Nib turns the bell away. That honest appeal and your bluff are spent. You can threaten him or show proof from the corridor, shrine, or Bandit Camp.':
    'Nib zvon odtáhne. Upřímná prosba i blaf jsou vyčerpané. Můžeš mu pohrozit nebo předložit důkaz z chodby, svatyně či Tábora banditů.',
  'Nib turns the bell away. That honest appeal and your threat are spent. You can bluff him or show proof from the corridor, shrine, or Bandit Camp.':
    'Nib zvon odtáhne. Upřímná prosba i hrozba jsou vyčerpané. Můžeš blafovat nebo předložit důkaz z chodby, svatyně či Tábora banditů.',
  'Nib turns the bell away. That honest appeal is spent. You can still bluff him, threaten him, or show proof from the corridor, shrine, or Bandit Camp.':
    'Nib zvon odtáhne. Upřímná prosba je vyčerpaná. Můžeš stále blafovat, pohrozit mu nebo předložit důkaz z chodby, svatyně či Tábora banditů.',
  'Nib keeps his distance. The shrine bell affair is closed.':
    'Nib si drží odstup. Záležitost chrámového zvonu je uzavřená.',
  'He kept the Shrine goods ledger for the bell; those pages never reached Caldus.':
    'Účetní knihu svatyně si nechal výměnou za zvon; stránky se ke Caldusovi nikdy nedostaly.',
  'He remembers your bluff — the ledger deal between you is gone.':
    'Pamatuje si tvůj blaf — dohoda o účetní knize už mezi vámi není možná.',
  'He remembers the threat — the ledger deal between you is gone.':
    'Pamatuje si hrozbu — dohoda o účetní knize už mezi vámi není možná.',
  'He remembers that you gave him room to hand over the bell.':
    'Pamatuje si, že jsi mu dal prostor, aby zvon předal.',
  'He still remembers the broken-moon token that proved where the bell passed.':
    'Stále si pamatuje žeton s rozlomeným měsícem, který prokázal, kudy zvon putoval.',
  'He still remembers the green-hand mark that proved where the bell passed.':
    'Stále si pamatuje značku zelené ruky, která prokázala, kudy zvon putoval.',
  'He still remembers the Bandit Camp bounty you put on his counter.':
    'Stále si pamatuje odměnu z Tábora banditů, kterou jsi položil na jeho pult.',
  'Your first appeal failed, but another piece of proof changed his mind.':
    'Tvá první prosba neuspěla, ale přesvědčil ho další důkaz.',
  'His gaze lingers on the cracked altar before he speaks.':
    'Jeho pohled spočine na popraskaném oltáři, než promluví.',
  'He knows Nib washed the pilgrim marks from the gold you took — the empty bowl still troubles him, even if the market heat is gone.':
    'Ví, že Nib smyl poutnické značky ze zlata, které sis vzal. Prázdná miska ho stále trápí, i když podezření na trhu pominulo.',
  'He seems reassured by the untouched offering bowl.':
    'Zdá se, že ho uklidňuje nedotčená miska s poutnickým darem.',
  'He knows Nib already paid pilgrim charity for the offering you left untouched — that market gift still steadies the shrine.':
    'Ví, že Nib už vyplatil dar poutníkům za zlato, které jsi nechal na oltáři. Tento příspěvek svatyni stále posiluje.',
  'He somehow already senses you mapped a flaw in the Vault bells — spend that Echo insight on your first strike.':
    'Už vycítil, že jsi odhalil slabinu zvonů v Komnatě ozvěn. Využij toto poznání při prvním útoku.',
  'He nods at the spent Echo tone still clinging to you — the first strike already used that flaw.':
    'Přikývne, když z tebe vyprchá tón střepu ozvěny. Slabinu už využil tvůj první útok.',
  'He still watches, offering a bow when you turn to leave.':
    'Stále tě pozoruje a na rozloučenou se ukloní.',
  "Caldus has heard Mara's ferry line holds — safer goods on the waterway. Nib softens healing potions at the Goblin Market while that route lasts.":
    'Caldus slyšel, že Mařina cesta přes vodu je bezpečná. Dokud průjezd drží, Nib zlevňuje léčivé lektvary na Gobliním trhu.',
  "Caldus glances at the damp prints you tracked from the flooded corridor — Mara's lantern already marked that same trail under these doors.":
    'Caldus se podívá na mokré stopy, které jsi sledoval Potopenou chodbou. Mařina lucerna už označila stejnou stopu pod těmito dveřmi.',
  'Caldus nods at the broken-moon brass token from the corridor silt — a Goblin Market fence stamp; press Nib with it or ask him to sanction the hunt.':
    'Caldus přikývne nad mosazným žetonem s rozlomeným měsícem z bahna Potopené chodby. Je to značka překupníka z Gobliního trhu; ukaž ji Nibovi, nebo požádej Calduse, aby ti povolil pátrání.',
  'Caldus heard you pressed Nib with the broken-moon brass token — the fence admission from that silt stamp still holds.':
    'Caldus slyšel, že jsi Niba přitlačil mosazným žetonem s rozlomeným měsícem. Překupníkovo přiznání potvrzené značkou z bahna stále platí.',
  'Press Nib for the stolen shrine bell — Persuasion, bluff, threaten, or trade the ledger if you earned it.':
    'Obrať se na Niba kvůli ukradenému chrámovému zvonu — přesvědčování, blaf, hrozba nebo výměna účetní knihy, pokud jsi ji získal.',
  'Travel to the Goblin Market and press Nib for the stolen shrine bell.':
    'Vydej se na Gobliní trh a obrať se na Niba kvůli ukradenému chrámovému zvonu.',
  'The bandit captain falls. You seize a ledger tying the bandits to stolen shrine goods and claim 20 gold.':
    'Velitel loupežníků padne. Sebereš účetní knihu, která bandity spojuje s ukradeným chrámovým zbožím, a získáš 20 zlatých.',
  'You seize a ledger tying the bandits to stolen shrine goods and claim 20 gold.':
    'Sebereš účetní knihu, která bandity spojuje s ukradeným chrámovým zbožím, a získáš 20 zlatých.',
  'The shrine feels settled, yet Caldus watches the door — he still waits to hear how the Bell Warden fell.':
    'Svatyně působí uklidněně, ale Caldus hlídá dveře — pořád čeká, až uslyší, jak Strážce zvonu padl.',
  "Caldus listens as you describe the Bell Warden's fall. Relief softens his face.":
    'Caldus poslouchá, jak popisuješ pád Strážce zvonu. Úleva mu změkčí tvář.',
  'He thanks you again for leaving the altar offering — and that Nib already paid pilgrim charity for that respect still steadies the shrine through the fight.':
    'Znovu ti poděkuje, že jsi nechal dar na oltáři — a že Nib už za tuto úctu vyplatil poutnický příspěvek; ten během boje stále posiluje svatyni.',
  'Caldus\'s chorus warning steadied your will when the Warden\'s bells rang.':
    'Caldusovo varování o Sboru zvonů ti dodalo vůli, když Strážcovy zvony zazněly.',
  'Sneak Attack unavailable — you need advantage on the attack (try Hide first).':
    'Kradmý útok není dostupný — k útoku potřebuješ výhodu (nejdřív se zkus skrýt).',
  'Caldus reads the quiet in your face before you finish speaking — he knows the Warden fell.':
    'Caldus ti z ticha ve tváři vyčte, že Strážce padl, ještě než domluvíš.',
  'He says the shrine can finally breathe — yet false Green Hand tolls still ring at the Moonbroken Landing beyond the Goblin Market.':
    'Říká, že svatyně konečně může dýchat — falešné mýto Zelené ruky ale pořád zní na Přístavišti zlomeného měsíce za Gobliním trhem.',
  'Ask him about those tolls when you are ready — that road continues your campaign with the same hero and the same debts.':
    'Až budeš chtít, zeptej se ho na to mýto — ta cesta pokračuje ve tvém tažení se stejným hrdinou a stejnými dluhy.',
  "Caldus lowers his voice: the Green Hand's fence road still rings false tolls at the Moonbroken Landing beyond the Goblin Market.":
    'Caldus ztiší hlas: překupnická cesta Zelené ruky pořád vybírá falešné mýto na Přístavišti zlomeného měsíce za Gobliním trhem.',
  'He asks you to end that racket — persuade the collector, pay him off, or break his hold — before pilgrims mistake those bells for the shrine\'s again.':
    'Žádá tě, ať tu vydírání ukončíš — přesvědč výběrčího, vyplať ho, nebo zlom jeho moc — než poutníci znovu spletou ty zvony se svatyní.',
  'Quest accepted: silence the false tolls at the Moonbroken Landing.':
    'Úkol přijat: umlč falešné mýto na Přístavišti zlomeného měsíce.',
  'The shrine feels settled. Caldus tends the returned bell, listening past the quiet for a deeper pulse that has not yet named itself.':
    'Svatyně působí uklidněně. Caldus pečuje o vrácený zvon a naslouchá za tichem hlubšímu tepu, který se ještě nepojmenoval.',
  'Rell names the price without warmth: 8 gp buys silence. Say you pay the toll if you agree — or walk away.':
    'Rell bez vřelosti jmenuje cenu: 8 zl koupí ticho. Řekni, že mýto zaplatíš, pokud souhlasíš — nebo odejdi.',
  'Rell sneers: pay 8 gp for the toll, or cut the rope with steel. Words will not work twice.':
    'Rell se ušklíbne: zaplať 8 zl mýta, nebo přetni lano ocelí. Slova podruhé nezaberou.',
  'You count out 8 gp. Rell pockets the coin and drops the bell rope.':
    'Odpočítáš 8 zl. Rell schová minci a pustí lano zvonu.',
  'The false toll ends in quiet — bought, not broken. The Green Hand now marks you as a paying customer.':
    'Falešné mýto skončí v tichu — vykoupené, ne zlomené. Zelená ruka tě teď bere jako platícího zákazníka.',
  'The echoes still hunt anyone who fled the threshold. A kobold scout darts from the bell-chains — the vault still defends itself.':
    'Ozvěny pořád loví každého, kdo utekl od prahu. Z řetězů zvonů vyrazí koboldí zvěd — komnata se pořád brání.',
  'You call the brass haunt out — a shadow peels from the crypt niches.':
    'Vyzveš mosazné strašidlo — ze kryptových výklenků se odloupne stín.',
};

/** Localize known story clauses inside compound NPC lines without changing their facts. */
export function presentKnownNarrationLine(line: string, locale: Locale): string {
  if (locale !== 'cs' || !line.trim()) return line;
  let localized = line.trim();
  const nibBellProof = /^Nib recognizes (the broken-moon token|the green-hand brand|the Bandit Camp bounty) as proof the bell passed through his stall and hands it over\.?$/i.exec(localized);
  if (nibBellProof) {
    const proof = {
      'the broken-moon token': 'žeton s rozlomeným měsícem',
      'the green-hand brand': 'značku Zelené ruky',
      'the bandit camp bounty': 'plakát s odměnou z Tábora banditů',
    }[nibBellProof[1].toLowerCase() as 'the broken-moon token' | 'the green-hand brand' | 'the bandit camp bounty'];
    return `Nib pozná ${proof} jako důkaz, že zvon prošel jeho stánkem, a podá ti ho.`;
  }
  const longRestDice = /^You take a long rest and recover (\d+) HP\. Long rest restores (\d+) Hit Die\. Hit Dice left: (\d+) of (\d+)\.?$/i.exec(localized);
  const mixedLongRestDice = longRestDice ?? /^Dopřeješ si dlouhý odpočinek a obnovíš (\d+) HP\. Long rest restores (\d+) Hit Die\. Hit Dice left: (\d+) of (\d+)\.?$/i.exec(localized);
  if (mixedLongRestDice) {
    return `Dlouhý odpočinek: obnovíš ${mixedLongRestDice[1]} životů. Obnoví se ${mixedLongRestDice[2]} kostka životů. Zbývá kostek životů: ${mixedLongRestDice[3]} z ${mixedLongRestDice[4]}.`;
  }
  const longRestDiceTail = /^Long rest restores (\d+) Hit Die\. Hit Dice left: (\d+) of (\d+)\.?$/i.exec(localized);
  if (longRestDiceTail) {
    return `Obnoví se ${longRestDiceTail[1]} kostka životů. Zbývá kostek životů: ${longRestDiceTail[2]} z ${longRestDiceTail[3]}.`;
  }
  for (const [english, czech] of Object.entries(CHAPTER_ONE_KNOWN_LINES_CS).sort(
    ([left], [right]) => right.length - left.length,
  )) {
    if (localized.includes(english)) localized = localized.split(english).join(czech);
  }
  const arrivalBeats = (chapterCatalog as { arrival_beats_cs?: Record<string, string> }).arrival_beats_cs ?? {};
  for (const [english, czech] of Object.entries(arrivalBeats).sort(
    ([left], [right]) => right.length - left.length,
  )) {
    if (localized.includes(english)) localized = localized.split(english).join(czech);
  }
  return rewriteCsStoredPlaceCases(localized);
}

/**
 * Localize a single engine mechanic line for journal/combat UI (facts unchanged in DB).
 */
export function localizeMechanicsLine(line: string, locale: Locale): string {
  if (locale !== 'cs') return line;
  let output = line.trim();
  const rangeDenial = localizeCombatRangeDenialLine(output, locale);
  if (rangeDenial) return rangeDenial;
  for (const [pattern, replacement] of MECHANIC_PATTERNS_CS) {
    if (!pattern.test(output)) continue;
    if (typeof replacement === 'string') {
      output = output.replace(pattern, replacement);
    } else {
      output = output.replace(pattern, (...args) => {
        const groups = args.slice(1, -2) as string[];
        return replacement(...groups);
      });
    }
    break;
  }
  output = output
    .replace(/\bsuccess\b/gi, 'úspěch')
    .replace(/\bfailure\b/gi, 'neúspěch')
    .replace(/\bd20\b/gi, 'k20')
    .replace(/\bhit\.?$/gi, 'zásah.')
    .replace(/\bmiss\.?$/gi, 'minutí.');
  return localizeEmbeddedSceneNames(output, 'cs');
}

/** Replace embedded EN scene/creature/location tokens without re-matching Czech labels like Gobliní. */
export function localizeEmbeddedSceneNames(text: string, locale: Locale): string {
  if (locale !== 'cs' || !text.trim()) return text;
  let output = text;
  output = output.replace(sceneNamePattern, (_, prefix: string, name: string) =>
    prefix + (sceneNames.get(name.toLowerCase()) ?? name));
  for (const [en, cs] of Object.entries(ITEM_LABEL_CS)) {
    const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    output = output.replace(re, cs);
  }
  output = output
    .replace(/\bAlerted Bandita Captain\b/gi, 'Poplachovaný velitel loupežníků')
    .replace(/\bBandita Captain\b/gi, 'Velitel loupežníků');
  return output;
}

export function localizeMechanicsBlob(text: string, locale: Locale): string {
  if (locale !== 'cs') return text;
  return text
    .split('\n')
    .map(line => (line.trim() ? localizeMechanicsLine(line, locale) : line))
    .join('\n');
}
