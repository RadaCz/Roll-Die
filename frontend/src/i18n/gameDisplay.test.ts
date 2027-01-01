import { describe, expect, it } from 'vitest';
import {
  displayCreature,
  displayInventoryLabel,
  displayLocation,
  displayLocationGen,
  displayLocationShort,
  displaySceneApproachesHeading,
  displaySpell,
  localizeEmbeddedSceneNames,
  localizeMechanicsLine,
  presentEngineEventLine,
  presentEngineNarration,
  presentKnownNarrationLine,
} from './gameDisplay';

describe('gameDisplay', () => {
  it('uses the same Czech spell labels in combat surfaces as the spellbook', () => {
    expect(displaySpell('Fire Bolt', 'cs')).toBe('Ohnivá střela');
    expect(displaySpell('Burning Hands', 'cs')).toBe('Hořící ruce');
    expect(displaySpell('Magic Missile', 'cs')).toBe('Magická střela');
    expect(displaySpell('Mage Armor', 'cs')).toBe('Mágova zbroj');
    expect(displaySpell('Shield', 'cs')).toBe('Magický štít');
  });
  it('keeps the cellar check and reward readable in Czech, including compact summaries', () => {
    for (const ending of ['', '.']) {
      const line = `Sleight of Hand check: 27 vs DC 12 — success${ending}`;
      expect(presentEngineEventLine(line, 'cs')).toBe('Test Šikovnost: 27 proti ST 12 — úspěch.');
      expect(presentEngineEventLine(line, 'en')).toBe(line);
    }
    expect(presentEngineEventLine("You gain 15 XP for uncovering the cellar's hidden passage.", 'cs'))
      .toBe('Získáváš 15 XP za objevení skrytého průchodu ve sklepě.');
    expect(presentEngineEventLine("You work the stone pins with thieves' tools.", 'cs'))
      .toBe('Zlodějským nářadím uvolňuješ kamenné pojistky.');
  });

  it('localizes dynamic Chapter One discoveries instead of leaking English mechanics', () => {
    expect(presentEngineEventLine(
      "New discovery: Rustic hospitality — Mara's bond eases the waterway stalker's lash (Dexterity / Perception DC −2 when you face it).",
      'cs',
    )).toBe(
      'Nový nález: Lidová pohostinnost — Marino pouto zmírňuje úder vodního otravce (ST Obratnost / Vnímání −2 při střetu).',
    );
    expect(presentEngineEventLine(
      'New discovery: A brass token stamped with a broken moon lies in the silt.',
      'cs',
    )).toBe('Nový nález: V bahně leží mosazný žeton s otiskem rozbitého měsíce.');
    expect(presentEngineEventLine(
      "New discovery: Military bearing — camp layout softens sneaking past sentries (Stealth DC −2 while that layout holds).",
      'cs',
    )).toBe(
      'Nový nález: Vojenský postoj — uspořádání tábora usnadňuje proplížení kolem stráží (ST Plížení −2, dokud plán platí).',
    );
    expect(presentEngineEventLine(
      "New discovery: Your underworld contact confirms the bell passed through Nib's stall.",
      'cs',
    )).toBe('Nový nález: Kontakt z podsvětí potvrzuje, že zvon prošel Nibovým stánkem.');
    expect(presentEngineEventLine(
      'New discovery: An echo shard glows behind a cracked sarcophagus, sealed by brittle warding magic — you cannot simply grab it.',
      'cs',
    )).toBe(
      'Nový nález: Za prasklým sarkofágem září střep ozvěny, uzavřený křehkou ochrannou magií — nemůžeš ho jen tak popadnout.',
    );
    expect(presentEngineEventLine(
      "New discovery: Bone dust swirls in a draft from deeper niches — the Echo Ward's brass is gone, and nothing here still offers a relic hunt.",
      'cs',
    )).toBe(
      'Nový nález: Kostní prach víří v průvanu z hlubších výklenků — mosaz Ozvěnové stráže je pryč a nic zde už nenabízí hledání relikvie.',
    );
    expect(presentEngineEventLine(
      'New discovery: Answering chain scrapes rise from the Vault when the bells stir — the prisoner you left still listens through the flooded stone.',
      'cs',
    )).toBe(
      'Nový nález: Když se zvony pohnou, z Komnaty ozvěn stoupá skřípění řetězů — vězeň, kterého jsi opustil, stále naslouchá skrze zatopený kámen.',
    );
    expect(presentEngineEventLine(
      "New discovery: Chalk scrapes and a snapped manacle link mark where the freed vault scribe fled the rim — the Warden's bells still hunt a voice that is already gone.",
      'cs',
    )).toBe(
      'Nový nález: Křídové škrábance a prasklý článek pout označují místo, odkud osvobozený písař z krypty utekl — zvony Strážce stále hledají hlas, který už je pryč.',
    );
    expect(presentEngineEventLine(
      'New discovery: An answering chain scrape answers each toll from the vault behind you — the prisoner you left still hears every bell.',
      'cs',
    )).toBe(
      'Nový nález: Skřípění odpovídajícího řetězu odpovídá na každý úder z krypty za tebou — vězeň, kterého jsi opustil, stále slyší každý zvon.',
    );
  });

  it('localizes the vault reveal beat completely in Czech', () => {
    expect(presentEngineEventLine(
      'Caldus thanks you and warns that the bell thief fled toward The Vault of Echoes beneath the corridor. The Bell Warden still guards the pit.',
      'cs',
    )).toBe('Caldus ti poděkuje a varuje, že zloděj zvonu uprchl Potopenou chodbou ke Komnatě ozvěn. Strážce zvonu stále hlídá jámu.');
    expect(presentEngineEventLine(
      'He urges you to brave the vault first — you will need experience before the pit.',
      'cs',
    )).toBe('Naléhá, abys nejdřív prošel Komnatou ozvěn — před vstupem do jámy potřebuješ zkušenosti.');
    expect(presentEngineEventLine(
      'A rusted key ring near the bells holds a shrine tag — inspect it before the Pit costs more.',
      'cs',
    )).toBe('U zvonů leží zrezivělý svazek klíčů se svatynním štítkem — prohlédni ho, než tě vstup do Jámy vyjde dráž.');
    expect(presentEngineEventLine(
      "New discovery: A rusted key ring holds a shrine tag that reads 'return what was stolen'. You already returned the shrine brass — Caldus will still recognize this vault tag as proof.",
      'cs',
    )).toBe('Nový nález: Rezavý svazek klíčů nese štítek chrámu: „Vrať, co bylo ukradeno.“ Chrámovou mosaz už jsi vrátil — Caldus tento štítek z krypty stále uzná jako důkaz.');
    expect(presentEngineEventLine(
      'You already returned the shrine brass — Caldus will still recognize this vault tag as proof.',
      'cs',
    )).toBe('Chrámovou mosaz už jsi vrátil — Caldus tento štítek z krypty stále uzná jako důkaz.');
  });
  it('localizes a mixed active and spent preparation summary without changing English', () => {
    const line = 'Level 3+ boss fight. Ready: Bell Chorus DC 11 once. Already resolved: earlier Bell Chorus preparation; Echo shard first-strike advantage; abandonment guilt tremor.';
    expect(presentEngineEventLine(line, 'en')).toBe(line);
    const cs = presentEngineEventLine(line, 'cs');
    expect(cs).toContain('jednorázová záchrana proti Sboru zvonů se SO 11');
    expect(cs).toContain('Už vyhodnoceno');
    expect(cs).toContain('výhoda při prvním úderu ze střepu ozvěny');
    expect(cs).not.toMatch(/Ready|resolved|earlier|guilt|advantage/);
  });

  it('localizes the Bell Warden follow-up objective and pit facts completely', () => {
    expect(presentEngineEventLine(
      'Study the toll carving on the pit wall for Bell Chorus lore, then face the Bell Warden when you are ready.',
      'cs',
    )).toBe('Prostuduj nápis s mýtem na stěně jámy kvůli nauce o Sboru zvonů a pak se postav Strážci zvonu, až budeš připraven.');
    expect(presentEngineEventLine(
      'The carving warned how the Chorus feeds on sound — face the Bell Warden when you are ready.',
      'cs',
    )).toBe('Rytina varovala, jak se Sbor živí zvukem — až budeš připraven, postav se Strážci zvonu.');
    expect(presentEngineEventLine('Wall carving: Warden keeps tolls · carved', 'cs'))
      .toBe('Rytina na stěně: Strážce vybírá mýto · prozkoumaná');
    expect(presentEngineEventLine('Wall carving: Warden keeps tolls · prozkoumaná', 'cs'))
      .toBe('Rytina na stěně: Strážce vybírá mýto · prozkoumaná');
    expect(presentEngineEventLine('Shackled bells rattle on rusted chains across the pit.', 'cs'))
      .toBe('Spoutané zvony řinčí na zrezivělých řetězech napříč jámou.');
  });

  it('localizes the Chapter One victory coda without leaving combat prose in English', () => {
    expect(presentEngineEventLine(
      'He thanks you again for leaving the altar offering — and that Nib already paid pilgrim charity for that respect still steadies the shrine through the fight.',
      'cs',
    )).toBe('Znovu ti poděkuje, že jsi nechal dar na oltáři — a že Nib už za tuto úctu vyplatil poutnický příspěvek; ten během boje stále posiluje svatyni.');
    expect(presentEngineEventLine(
      "Caldus's chorus warning steadied your will when the Warden's bells rang.",
      'cs',
    )).toBe('Caldusovo varování o Sboru zvonů ti dodalo vůli, když Strážcovy zvony zazněly.');
    expect(presentEngineEventLine(
      'Sneak Attack unavailable — you need advantage on the attack (try Hide first).',
      'cs',
    )).toBe('Kradmý útok není dostupný — k útoku potřebuješ výhodu (nejdřív se zkus skrýt).');
  });

  it('localizes Green Hand landing state facts instead of leaking authored English', () => {
    expect(presentEngineEventLine(
      'Broken moon tokens glitter in the silt. Rell watches the toll rope — survey the pier, talk him down, pay, or cut the rope with steel.',
      'cs',
    )).toBe('Žetony rozlomeného měsíce se třpytí v bahně. Rell hlídá mýtné lano — prozkoumej molo, přemluv ho, zaplať, nebo lano přeřízni ocelí.');
    expect(presentEngineEventLine(
      'The toll rope sags slack — Rell let you pass, whether by words or gold. Green-hand chalk still marks crates bound for the ledger cut.',
      'cs',
    )).toContain('Mýtné lano ochable visí');
  });

  it('localizes every Broken Moon Wharf atmosphere state after the player changes it', () => {
    const cases: Array<[string, string]> = [
      [
        "Black water slaps pilings under a faded broken-moon mark. Sera's crate is gone — the last Green Hand pier run closed.",
        'Černá voda pleská do pilot pod vybledlou značkou zlomeného měsíce.',
      ],
      [
        'Wax seals match the Soft Ledger scrap in your notes. The warehouse crate waits for Caldus unless you already reported.',
        'Voskové pečeti odpovídají útržku z měkké účetní knihy v poznámkách.',
      ],
      [
        'Wet boot prints circle the warehouse door. Ambush steel already met you — Sera still guards the last crate by pay, words, or proof.',
        'Mokré stopy bot obkružují dveře skladu.',
      ],
      [
        'Sera keeps her hand on the crate nails. Persuasion failed — pay pier gold, investigate seals, or fight for the broken-moon proof.',
        'Sera drží ruku na hřebících bedny.',
      ],
      [
        'Broken-moon chalk marks a warehouse above black water. Sera heard the landing was threatened — her crate price and patience both run harder.',
        'Křída zlomeného měsíce značí sklad nad černou vodou.',
      ],
      [
        'Broken-moon chalk marks a warehouse above black water. Sera has heard a courier story from the landing and will test it before she bargains.',
        'Křída zlomeného měsíce značí sklad nad černou vodou.',
      ],
    ];
    for (const [english, czech] of cases) {
      expect(presentEngineEventLine(english, 'cs')).toContain(czech);
      expect(presentEngineEventLine(english, 'cs')).not.toMatch(/(?:seals|warehouse|prints|Persuasion|Broken-moon|Sera heard)/i);
    }
  });

  it('localizes the Broken Moon Wharf report reward for every resolution path', () => {
    const paths: Array<[string, string]> = [
      ['bought', 'vykoupením'],
      ['exposed', 'odhalením'],
      ['paid', 'zaplacením'],
      ['fought', 'bojem'],
    ];
    for (const [path, label] of paths) {
      const line = `You gain 50 XP for closing the Broken Moon Wharf crate (${path}).`;
      expect(presentEngineEventLine(line, 'cs')).toBe(`Získáváš 50 ZK za uzavření bedny na Mole zlomeného měsíce (${label}).`);
      expect(presentEngineEventLine(line, 'cs')).not.toMatch(/closing|crate|Broken Moon Wharf|bought|exposed|paid|fought/);
    }
  });

  it('localizes every Bandit Camp atmosphere branch used by the Green Hand fallout', () => {
    const cases: Array<[string, string]> = [
      [
        'Ash cools in abandoned cookfires. The runner you spared is long gone — only the empty drill-yard remembers that mercy after the Bell Warden fell.',
        'Popel v opuštěných ohništích chladne.',
      ],
      [
        'Ash cools where hard justice left a colder camp. The corner that held a wounded runner stays empty under the quiet after the Vault.',
        'Popel chladne tam, kde tvrdá spravedlnost zanechala ještě chladnější tábor.',
      ],
      [
        "Cookfires are dead. The ledger is gone from this yard — the market and shrine already felt that theft, and the Warden's silence seals the chapter.",
        'Ohniště vyhasla.',
      ],
      [
        "The bandit yard is quiet under the chapter's end. Wind picks at cold ash where drills once rattled.",
        'Loupežnické cvičiště je pod koncem kapitoly tiché.',
      ],
      [
        "Cookfires smolder untended. The captain's drill-yard is empty — a false-bottom cot still waits if you returned for the abandoned stash.",
        'Ohniště bez dozoru doutnají.',
      ],
      [
        "Cookfires smolder untended. The captain's drill-yard is empty — whoever held the shrine ledger is gone, and the camp knows it.",
        'Ohniště bez dozoru doutnají.',
      ],
      [
        'Sentries pace with drawn steel. Rough laughter has thinned — the camp knows an outsider slipped through.',
        'Hlídky přecházejí s tasenou ocelí.',
      ],
      [
        "The captain's tent is still watched. Soft approaches already failed — steel may be the only way left to the shrine goods ledger.",
        'Kapitánův stan je pořád hlídaný.',
      ],
    ];
    for (const [english, czech] of cases) {
      expect(presentEngineEventLine(english, 'cs')).toContain(czech);
      expect(presentEngineEventLine(english, 'cs')).not.toMatch(/(?:cookfires|drill-yard|ledger|Sentries|captain's tent|bandit yard)/i);
    }
  });

  it('localizes the Bandit Camp deal reward as one coherent Czech result', () => {
    expect(presentEngineEventLine('You gain 10 gp from the deal.', 'cs'))
      .toBe('Získáváš 10 zl za dohodu.');
    expect(presentEngineEventLine('You gain 40 XP for settling the Bandit Camp Green Hand fallout (deal).', 'cs'))
      .toBe('Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře loupežníků (dohodou).');
    expect(presentEngineEventLine('You gain 40 XP for settling Tábor loupežníků Green Hand fallout (deal).', 'cs'))
      .toBe('Získáváš 40 ZK za vyřízení dopadů Zelené ruky v Táboře loupežníků (dohodou).');
    expect(presentEngineEventLine('You gain 40 XP for settling Tábor loupežníků Green Hand fallout (deal).', 'cs'))
      .not.toMatch(/gain|settling|fallout|deal|Bandit Camp/);
  });

  it('localizes every river scavenger resolution reward', () => {
    const paths: Array<[string, string]> = [
      ['deal', 'dohodou'],
      ['paid', 'zaplacením'],
      ['fought', 'bojem'],
      ['recovered', 'vyzvednutím'],
    ];
    for (const [path, label] of paths) {
      const line = `You gain 35 XP for settling the river brass scavengers (${path}).`;
      expect(presentEngineEventLine(line, 'cs')).toBe(`Získáváš 35 ZK za vyřízení říčních sběračů mosazi (${label}).`);
    }
    expect(presentEngineEventLine('You gain 6 gp from the shared silt purse.', 'cs'))
      .toBe('Získáváš 6 zl ze společného měšce z nánosu.');
    expect(presentEngineEventLine('You gain 12 gp from the river cache.', 'cs'))
      .toBe('Získáváš 12 zl z říční skrýše.');
  });

  it('localizes the Echo Ward crypt instruction block before the player commits', () => {
    expect(presentEngineEventLine('Echo Ward haunt · warded', 'cs'))
      .toBe('Ozvěnová stráž · ochráněná');
    expect(presentEngineEventLine(
      "A brass-fed glyph trap rings under the ward. Disarm it with thieves' tools, Mage Hand, or careful hands before you bind, silence, or fight the haunt.",
      'cs',
    )).toBe('Pod Ozvěnovou stráží zní mosazí živená glyfová past. Než ozvěnu svážeš, umlčíš nebo vyzveš v boji, zneškodni ji zlodějským nářadím, Mágovou rukou nebo opatrnými rukama.');
    expect(presentEngineEventLine(
      'Study the Echo Ward in the niche — Investigation or Arcana before you touch the glyph trap.',
      'cs',
    )).toBe('Prostuduj Ozvěnovou stráž ve výklenku — Pátrání nebo Mystika, než se dotkneš glyfové pasti.');
    expect(presentEngineEventLine('Echo Ward haunt · tamed', 'cs')).toBe('Ozvěnová stráž · zneškodněná');
    expect(presentEngineEventLine('Zkouška (Dexterity) — tvůj pokus dopadne úspěšně.', 'cs'))
      .toBe('Zkouška (Obratnost) — tvůj pokus dopadne úspěšně.');
  });

  it('localizes the combined long-rest recovery summary', () => {
    expect(presentEngineEventLine(
      'You take a long rest and recover 15 HP. Long rest restores 1 Hit Die. Hit Dice left: 3 of 3.',
      'cs',
    )).toBe('Dlouhý odpočinek: obnovíš 15 životů. Obnoví se 1 kostka životů. Zbývá kostek životů: 3 z 3.');
    expect(presentEngineEventLine(
      'Dopřeješ si dlouhý odpočinek a obnovíš 15 HP. Long rest restores 1 Hit Die. Hit Dice left: 3 of 3.',
      'cs',
    )).toBe('Dlouhý odpočinek: obnovíš 15 životů. Obnoví se 1 kostka životů. Zbývá kostek životů: 3 z 3.');
    expect(presentEngineEventLine('Long rest restores 1 Hit Die. Hit Dice left: 3 of 3.', 'cs'))
      .toBe('Obnoví se 1 kostka životů. Zbývá kostek životů: 3 z 3.');
  });

  it('localizes every Caldus Bell Chorus coaching line without mixed-language fragments', () => {
    expect(presentEngineEventLine(
      "Caldus listens as you recount the pit carving — 'The Warden keeps tolls even in death.'",
      'cs',
    )).toBe('Caldus poslouchá, jak popisuješ nápis z jámy — „Strážce vybírá mýto i po smrti.“');
    expect(presentEngineEventLine(
      'This should ease your first Wisdom save against the Bell Chorus; it will not guarantee success, only a fairer chance.',
      'cs',
    )).toBe('To by mělo ulehčit tvůj první záchranný hod na Moudrost proti Sboru zvonů; úspěch to nezaručí, jen ti dá férovější šanci.');
    expect(presentEngineEventLine(
      "In the Vault of Echoes you may still choose optional aid — free the captive to blunt the Warden's first reaction, or spend an Echo shard on the bells for advantage on your first strike. Neither is required.",
      'cs',
    )).toBe('V Komnatě ozvěn si stále můžeš zvolit nepovinnou pomoc — osvoboď vězně a otup první reakci Strážce, nebo utrať střep ozvěny na zvony a získej výhodu při prvním úderu. Nic z toho není povinné.');
  });

  it('localizes the persisted Bell Chorus preparation fact in the scene header', () => {
    expect(presentEngineEventLine(
      "Caldus's ledger briefing still holds: the first Bell Chorus Wisdom save will be DC 11 instead of 13.",
      'cs',
    )).toBe('Caldusova rada z účetní knihy stále platí: první záchranný hod na Moudrost proti Sboru zvonů bude mít ST 11 místo 13.');
  });

  it('localizes Mara’s undiscovered echo guidance without changing English', () => {
    const line = 'Mara holds her lantern still. Listen to the answering scrapes before deciding what makes them.';
    expect(presentKnownNarrationLine(line, 'en')).toBe(line);
    expect(presentKnownNarrationLine(line, 'cs')).toContain('Nejdřív naslouchej');
  });

  it('localizes North Brass Yard atmosphere inside a travel beat', () => {
    const line = 'Cestuješ do místa Severní mosazný dvůr. Wagon ruts pack green-hand chalk around stacked shrine brass. Vex watches alarms and manifests — disable, deal, investigate, or fight.';
    expect(presentKnownNarrationLine(line, 'cs')).toContain('Cestuješ do Severního mosazného dvora');
    expect(presentKnownNarrationLine(line, 'cs')).toContain('Vex hlídá poplachy');
    expect(presentKnownNarrationLine(line, 'cs')).not.toMatch(/Wagon ruts|disable, deal/);
  });

  it('keeps prose, locations and translated names intact when resolving creature aliases', () => {
    expect(localizeMechanicsLine('force the torch free', 'cs')).toBe('force the torch free');
    expect(localizeMechanicsLine('The Goblin Market', 'cs')).toBe(displayLocation('The Goblin Market', 'cs'));
    expect(localizeMechanicsLine('Goblin Market', 'cs')).toBe(displayLocation('The Goblin Market', 'cs'));
    expect(localizeMechanicsLine('Goblin scout, Gobliní zvěd, ORC!', 'cs'))
      .toBe('Gobliní zvěd, Gobliní zvěd, Orčí nájezdník!');
    expect(localizeMechanicsLine('Hobgoblin soldier', 'cs')).toBe('Hobgobliní voják');
  });

  it('localizes canonical locations for CS UI', () => {
    expect(displayLocation('The Sunken Corridor', 'cs')).toBe('Potopená chodba');
    expect(displayLocation('The Sunken Corridor', 'en')).toBe('The Sunken Corridor');
    expect(displayLocationGen('The Underground River', 'cs')).toBe('Podzemní řeky');
    expect(displayLocationGen('The Sunken Corridor', 'cs')).toBe('Potopené chodby');
  });

  it('uses compact map names while preserving each full place name elsewhere', () => {
    const mapNames = [
      ['The Whispering Cellar', 'Cellar', 'Sklep'],
      ['The Sunken Corridor', 'Corridor', 'Chodba'],
      ['The Shrine of the Forgotten', 'Shrine', 'Svatyně'],
      ['The Goblin Market', 'Market', 'Trh'],
      ['The Bandit Camp', 'Camp', 'Tábor'],
      ['The Vault of Echoes', 'Vault', 'Ozvěny'],
      ['The Forgotten Crypt', 'Crypt', 'Krypta'],
      ['The Underground River', 'River', 'Řeka'],
      ["The Bell Warden's Pit", 'Pit', 'Jáma'],
    ] as const;

    for (const [canonical, english, czech] of mapNames) {
      expect(displayLocationShort(canonical, 'en')).toBe(english);
      expect(displayLocationShort(canonical, 'cs')).toBe(czech);
      expect(displayLocation(canonical, 'en')).toBe(canonical);
    }
  });

  it('localizes the scene decision heading consistently', () => {
    expect(displaySceneApproachesHeading('cs')).toBe('Možnosti postupu');
    expect(displaySceneApproachesHeading('en')).toBe('Ways forward');
  });

  it.each([
    [
      'Mara nods at the wet trail you already logged — it climbs under the shrine doors while the waterway still pulls toward the river.',
      'Mara přikývne nad mokrou stopou, kterou sis zaznamenal — stoupá pod dveře svatyně, zatímco proud dál táhne k řece.',
    ],
    [
      'Mara answers the scrapes you logged — return to the Vault before the Pit, or face Nib\'s abandon heat while those chains still answer.',
      'Mara odpoví na zaznamenané škrábance — vrať se k trezoru dřív než do Jámy, nebo počítej s Nibovým příplatkem za opuštěného vězně, dokud řetězy stále odpovídají.',
    ],
    [
      'Mara turns the broken-moon brass token in her palm — Goblin Market fence stamp. Press Nib with it before the mark cools.',
      'Mara obrací v dlani mosazný žeton s rozlomeným měsícem — značka překupníka z Gobliního trhu. Ukaž ho Nibovi, než stopa vychladne.',
    ],
    [
      'Mara lowers her voice. She fears whatever tracks the current — keep the lantern between you and the water.',
      'Mara ztiší hlas. Bojí se toho, co sleduje proud — drž lucernu mezi sebou a vodou.',
    ],
    [
      "Caldus has heard Mara's ferry line holds — safer goods on the waterway. Nib softens healing potions at the Goblin Market while that route lasts.",
      'Caldus slyšel, že Mařina cesta přes vodu je bezpečná. Dokud průjezd drží, Nib zlevňuje léčivé lektvary na Gobliním trhu.',
    ],
    [
      "Caldus glances at the damp prints you tracked from the flooded corridor — Mara's lantern already marked that same trail under these doors.",
      'Caldus se podívá na mokré stopy, které jsi sledoval Potopenou chodbou. Mařina lucerna už označila stejnou stopu pod těmito dveřmi.',
    ],
    [
      'Caldus nods at the broken-moon brass token from the corridor silt — a Goblin Market fence stamp; press Nib with it or ask him to sanction the hunt.',
      'Caldus přikývne nad mosazným žetonem s rozlomeným měsícem z bahna Potopené chodby. Je to značka překupníka z Gobliního trhu; ukaž ji Nibovi, nebo požádej Calduse, aby ti povolil pátrání.',
    ],
    [
      'Caldus heard you pressed Nib with the broken-moon brass token — the fence admission from that silt stamp still holds.',
      'Caldus slyšel, že jsi Niba přitlačil mosazným žetonem s rozlomeným měsícem. Překupníkovo přiznání potvrzené značkou z bahna stále platí.',
    ],
  ])('localizes the known Caldus report: %s', (english, czech) => {
    expect(presentEngineEventLine(english, 'cs')).toBe(czech);
    expect(presentEngineEventLine(english, 'en')).toBe(english);
  });

  it('localizes Nib pier gossip after the Broken Moon crate closes', () => {
    expect(presentKnownNarrationLine(
      'Nib sells charms under pier gossip — the Broken Moon Wharf crate closed, and broken-moon brass stopped walking his fences.',
      'cs',
    )).toMatch(/Nib prodává amulety/);
  });

  it('localizes shrine atmosphere after the Broken Moon Wharf goes quiet', () => {
    expect(presentKnownNarrationLine(
      'Caldus tends the shrine knowing the Broken Moon Wharf went dark — the north brass road broke at the pier before the river mud stirred.',
      'cs',
    )).toMatch(/Caldus hlídá svatyni/);
  });

  it('localizes every repeated known clause in a compound NPC report', () => {
    const clause = 'He somehow already senses you mapped a flaw in the Vault bells — spend that Echo insight on your first strike.';
    const czech = 'Už vycítil, že jsi odhalil slabinu zvonů v Komnatě ozvěn. Využij toto poznání při prvním útoku.';

    expect(presentEngineEventLine(`${clause} ${clause}`, 'cs')).toBe(`${czech} ${czech}`);
  });

  it('localizes inventory labels', () => {
    expect(displayInventoryLabel('shortsword', 'cs')).toBe('krátký meč');
    expect(displayInventoryLabel('shortbow', 'cs')).toBe('krátký luk');
    expect(displayInventoryLabel('Muted brass dust', 'cs')).toBe('ztlumený mosazný prach');
    expect(displayInventoryLabel('spark residue', 'cs')).toBe('jiskrový zbytek');
    expect(displayInventoryLabel('Green shard', 'cs')).toBe('zelený střep');
    expect(displayInventoryLabel('Shrine goods ledger', 'cs')).toBe('účetní kniha svatynního zboží');
    expect(displayInventoryLabel('shortsword', 'en')).toBe('shortsword');
  });

  it('localizes the captain stash crafting payoff', () => {
    expect(presentEngineEventLine(
      "A green shard rests under the coins. Five green shards can become a catalog item; one green shard and a shadow's spark residue can imbue a weapon you already carry.",
      'cs',
    )).toBe(
      'Pod mincemi leží zelený střep. Pět zelených střepů může vytvořit katalogový předmět; jeden zelený střep a jiskrový zbytek ze stínu mohou očarovat zbraň, kterou už neseš.',
    );
  });

  it('localizes attack fact lines without changing numbers', () => {
    const line = 'Attack with shortsword: 18 (d20+5) vs AC 13 — hit.';
    const cs = localizeMechanicsLine(line, 'cs');
    expect(cs).toContain('18');
    expect(cs).toContain('k20+5');
    expect(cs).toContain('13');
    expect(cs).toMatch(/zásah/i);
    expect(cs).toContain('krátkým mečem');
  });

  it('localizes semicolon damage lines with enemy HP', () => {
    const cs = localizeMechanicsLine(
      'Damage 6 (1d6 + modifier); Goblin scout has 1/7 HP.',
      'cs',
    );
    expect(cs).toMatch(/Poškození 6/);
    expect(cs).toMatch(/1\/7 životů/);
    expect(cs.toLowerCase()).not.toContain('modifier');
    expect(cs.toLowerCase()).not.toContain('mokifier');
    expect(cs).toMatch(/1k6 \+ úprava/);
    expect(cs.toLowerCase()).not.toContain(' has ');
  });

  it('localizes exploration checks', () => {
    const cs = localizeMechanicsLine('Dexterity check: 14 vs DC 12 — success.', 'cs');
    expect(cs).toContain('obratnosti');
    expect(cs).toContain('úspěch');
  });

  it('localizes the Nib bell check, its stakes, and compound route memory', () => {
    const check = presentEngineEventLine(
      'Persuasion check: 7 vs DC 12 — failure.',
      'cs',
    );
    expect(check).toBe('Test Přesvědčování: 7 proti ST 12 — neúspěch.');
    expect(presentEngineEventLine(
      'Persuasion check: 7 vs DC 14 — failure',
      'cs',
    )).toBe('Test Přesvědčování: 7 proti ST 14 — neúspěch.');

    expect(presentEngineEventLine(
      'Persuasion vs DC 12; one attempt. Failure leaves the bell here, but proof and other approaches remain.',
      'cs',
    )).toMatch(/Přesvědčování proti SO 12; jeden pokus.*zvon.*důkaz/i);
    expect(presentEngineEventLine(
      'Choose how to approach Nib: reason, bluff, threaten. A failed approach is spent; a bluff or threat ends any later ledger bargain.',
      'cs',
    )).toMatch(/přesvědčit, blafovat, zastrašit.*účetní knize/i);

    const memory = presentEngineEventLine(
      'Nib keeps his distance. The shrine bell affair is closed. He kept the Shrine goods ledger for the bell; those pages never reached Caldus.',
      'cs',
    );
    expect(memory).toContain('Nib si drží odstup. Záležitost chrámového zvonu je uzavřená.');
    expect(memory).toContain('Účetní knihu svatyně si nechal výměnou za zvon');
    expect(presentEngineEventLine('Persuasion check: 7 vs DC 12 — failure.', 'en'))
      .toBe('Persuasion check: 7 vs DC 12 — failure.');
  });

  it('localizes level-four progression events while preserving the English facts', () => {
    const levelUp = 'LEVEL UP! You are now level 4. Your maximum and current HP increase by 6.';
    const feature = 'New class features: Ability Score Improvement (choose +2 or +1/+1).';
    expect(presentEngineEventLine(levelUp, 'cs')).toBe(
      'POSTUP! Nyní jsi na 4. úrovni. Maximum i aktuální životy se zvýšily o 6.',
    );
    expect(presentEngineEventLine(feature, 'cs')).toBe(
      'Nová schopnost: můžeš rozdělit 2 body vlastností (+2 k jedné, nebo +1 ke dvěma).',
    );
    expect(presentEngineEventLine(levelUp, 'en')).toBe(levelUp);
    expect(presentEngineEventLine(feature, 'en')).toBe(feature);
    const asiPrompt =
      'Choose how to use your two ability points: +2 to one ability or +1 to each of two different abilities (maximum 20).';
    expect(presentEngineEventLine(asiPrompt, 'cs')).toMatch(/2 body vlastností/);
    expect(
      presentEngineEventLine('New spells learned or prepared: Magic Missile, Shield.', 'cs'),
    ).toMatch(/Nová kouzla/);
  });

  it('localizes exploration gold and rest facts', () => {
    expect(localizeMechanicsLine('You find 3 gold pieces tucked beneath loose stones (a one-time find here).', 'cs')).toMatch(
      /3 zlatých/,
    );
    expect(localizeMechanicsLine('You pick over stones and debris, but this area has no loose coin left to find.', 'cs')).toMatch(
      /mince/,
    );
    expect(localizeMechanicsLine('You take a short rest and recover 4 HP. Your HP: 10/14.', 'cs')).toContain('4');
    expect(localizeMechanicsLine('You enter a four-hour trance instead of sleeping. You take a long rest and recover 2 HP.', 'cs')).toMatch(
      /čtyřhodinového transu.*2 HP/i,
    );
    expect(localizeMechanicsLine('Hit die: 1d10 + Constitution.', 'cs')).toContain('1k10');
    expect(localizeMechanicsLine('You cannot take a long rest here — the ruins are too exposed. Retreat to the Whispering Cellar, the shrine, or Nib\'s market.', 'cs')).toMatch(
      /Šeptajícího sklepa/,
    );
  });

  it('localizes expanded bestiary names', () => {
    expect(displayCreature('Kobold skirmisher', 'cs')).toBe('Koboldí záškodník');
  });

  it('localizes first-session travel/NPC rejection lines', () => {
    expect(
      presentEngineEventLine('That route is not open. Nearby destinations: The Sunken Corridor.', 'cs'),
    ).toMatch(/cesta není otevřená/i);
    expect(
      presentEngineEventLine(
        'No one here answers to that. Name an NPC (Caldus, Nib) or use a suggested conversation chip.',
        'cs',
      ),
    ).toMatch(/Nikdo tady/i);
    expect(presentEngineEventLine('You cannot parley while blades are drawn.', 'cs')).toBe(
      'Během boje nelze vyjednávat.',
    );
    expect(presentEngineEventLine('Nib is not here. Try The Goblin Market.', 'cs')).toBe(
      'Nib tu není. Zkus Gobliní trh.',
    );
    expect(presentEngineEventLine('No one answers.', 'cs')).toBe('Nikdo neodpovídá.');
    expect(presentEngineEventLine('That quest step cannot be resolved here.', 'cs')).toMatch(/úkolu/i);
    expect(
      presentEngineEventLine('Nib keeps his distance. The shrine bell affair is closed.', 'cs'),
    ).toMatch(/odstup|uzavřen/i);
    expect(
      presentEngineEventLine('Nib keeps his distance. The shrine bell affair is closed.', 'cs'),
    ).not.toMatch(/keeps his distance/i);
    expect(
      presentEngineEventLine('No enemy is in front of you. Explore the area or wait for a threat to appear.', 'cs'),
    ).toMatch(/nepřítel/i);
  });

  it('keeps the shrine-to-market path fully Czech after social and altar choices', () => {
    expect(
      presentEngineEventLine(
        "You leave the offering untouched. The shrine feels right somehow. Caldus's trust may buy pilgrim charity at Nib's market stall later.",
        'cs',
      ),
    ).toMatch(/Necháš oběť nedotčenou.*poutnický dar/);
    expect(
      presentEngineEventLine('Persuasion check: 6 vs DC 12 — neúspěch.', 'cs'),
    ).toBe('Test Přesvědčování: 6 proti ST 12 — neúspěch.');
    expect(
      presentEngineEventLine('You return the shrine bell to Caldus and receive 10 gold pieces.', 'cs'),
    ).toBe('Vrátíš chrámový zvon Caldusovi a dostaneš 10 zlatých.');
    expect(
      presentEngineEventLine('You gain 30 XP for returning the shrine bell.', 'cs'),
    ).toBe('Získáváš 30 XP za vrácení chrámového zvonu.');
  });

  it('localizes Bell Warden level gate and pit travel messages', () => {
    const levelBlock =
      'Bell Warden is beyond your current experience (you are level 2; reach at least level 3 by winning fights and exploring before you attack).';
    const csLevel = presentEngineEventLine(levelBlock, 'cs');
    expect(csLevel).toMatch(/úroveň 2/);
    expect(csLevel).toMatch(/úrovně 3/);
    expect(csLevel).not.toMatch(/is here for you/i);

    const pit =
      "The Bell Warden waits in the Bell Warden's Pit. Travel to the pit before you challenge it.";
    expect(presentEngineEventLine(pit, 'cs')).toMatch(/Jámě strážce zvonu/i);

    const sealed = "The Bell Warden's Pit is sealed until you unlock the Vault route with Caldus.";
    expect(presentEngineEventLine(sealed, 'cs')).toMatch(/Calduse/i);
  });

  it('localizes exploration outcomes and discovery facts for CS journal', () => {
    expect(localizeMechanicsLine('Exploration roll: 6 on a six-sided die.', 'cs')).toMatch(/Průzkum: 6/);
    expect(presentEngineEventLine('You explore the area but find no immediate threat.', 'cs')).toMatch(/hrozbu/i);
    expect(presentEngineEventLine('You take a moment to catch your breath. No new threat appears.', 'cs')).toMatch(
      /oddychneš/i,
    );
    const discovery = presentEngineEventLine(
      'New discovery: Fresh tracks cross the dust and lead toward the sunken corridor.',
      'cs',
    );
    expect(discovery).toMatch(/^Nový nález:/);
    expect(discovery).toMatch(/stopy/i);
    expect(
      presentEngineEventLine(
        'Fresh tracks cross the wet stone toward the shrine light ahead.',
        'cs',
      ),
    ).toMatch(/Čerstvé stopy křižují mokrý kámen/i);
    expect(
      presentEngineEventLine(
        'Black water still whispers past the stone, but the corridor feels like a road already walked — the shrine light ahead no longer holds the chapter\'s question.',
        'cs',
      ),
    ).toMatch(/prošlá cesta/i);
    expect(presentEngineEventLine('You travel to The Sunken Corridor.', 'cs')).toBe(
      'Cestuješ do Potopené chodby.',
    );
    expect(presentEngineEventLine('You travel to The Underground River.', 'cs')).toBe(
      'Cestuješ do Podzemní řeky.',
    );
    expect(
      presentEngineEventLine(
        'A disarmed pressure glyph waits under brass dust. The Echo Ward still hums — bind the pain as warning, silence it, or call the haunt to steel.',
        'cs',
      ),
    ).toMatch(/zneškodněný tlakový glyf/i);
    expect(
      presentEngineEventLine('You gain 75 XP for closing the Green Hand campaign.', 'cs'),
    ).toMatch(/ukončení tažení Zelené ruky/i);
    expect(
      presentEngineEventLine(
        'You count out 10 gp. The scavengers melt into the tunnels and leave the silt crate.',
        'cs',
      ),
    ).toContain('Sběrači zmizí v tunelech');
    expect(
      presentKnownNarrationLine(
        'Kroky odnesou dál od Podzemní řeka; cesta voní prachem a chladným vzduchem.',
        'cs',
      ),
    ).toContain('od Podzemní řeky');
    expect(
      presentEngineEventLine('Strength Drain: your Strength drops by 2 (now 10).', 'cs'),
    ).toMatch(/Vysátí Síly: Síla klesá o 2 \(teď 10\)/i);
    expect(presentEngineEventLine('Your strength returns to 12.', 'cs')).toMatch(
      /Tvoje Síla se vrací na 12/i,
    );
    expect(
      presentEngineEventLine(
        'The pit is quiet. Shackled bells hang still where the Bell Warden fell.',
        'cs',
      ),
    ).toMatch(/Jáma je tichá/i);
  });

  it.each([
    [
      'The ferry chain is already secured to the stone.',
      'Řetěz přívozu už je připevněný ke kameni.',
    ],
    [
      'The crossing is already open; lashing the ferry again will not change it.',
      'Přechod už je otevřený; další přivazování řetězu nic nezmění.',
    ],
    [
      'You lash the chain to a cracked pillar. The current still whispers, but the ferry line holds.',
      'Přivážeš řetěz k popraskanému sloupu. Proud dál ševelí, ale cesta přes vodu drží.',
    ],
    [
      'The secured crossing opens a safer path toward the Forgotten Crypt — Mara will want to hear this.',
      'Zajištěný přechod otevírá bezpečnější cestu do Zapomenuté krypty — Mara se o tom bude chtít dozvědět.',
    ],
    [
      'Your knot slips in the wet dark. You pull back soaked and shaken — the chain is still loose in the current.',
      'Uzel ti v mokré tmě povolí. Stáhneš se promočený a otřesený; řetěz zůstává v proudu volný.',
    ],
    [
      'The chain is still loose. Adjust the knot and try again, or choose another way across — Mara will remember that the ferry fought you.',
      'Řetěz zůstává volný. Uprav uzel a zkus to znovu, nebo zvol jinou cestu přes vodu — Mara si zapamatuje, že přívoz vzdoroval.',
    ],
    [
      'Another unassisted Athletics attempt will not hold the chain. Use Guidance once, balance across at 1d6 risk, or use an Echo shard if you carry one.',
      'Další pokus bez Vedení řetěz neudrží. Použij jednou Vedení, přejdi přes řetěz s rizikem zranění za 1k6, nebo použij střep ozvěny, pokud ho máš.',
    ],
    [
      'The Athletics approach is spent. Balance across at 1d6 risk or use an Echo shard if you carry one.',
      'Atletika už další pokus nemá. Přejdi po řetězu s rizikem zranění za 1k6, nebo použij střep ozvěny, pokud ho máš.',
    ],
    [
      'The chain is still loose. One Athletics retry with Guidance remains; a miss spends that approach. Balance across at 1d6 risk or use an Echo shard if you carry one. Mara will remember the setback.',
      'Řetěz zůstává volný. Zbývá jeden pokus Atletikou s Vedením; neúspěch tento postup vyčerpá. Přejít řetěz můžeš s rizikem zranění za 1k6, případně použij střep ozvěny, pokud ho máš. Mara si nezdar zapamatuje.',
    ],
    [
      'The chain is still loose. This Athletics approach is spent. Balance across at 1d6 risk or use an Echo shard if you carry one. Mara will remember the setback.',
      'Řetěz zůstává volný. Atletika už další pokus nemá. Přejít řetěz můžeš s rizikem zranění za 1k6, případně použij střep ozvěny, pokud ho máš. Mara si nezdar zapamatuje.',
    ],
    [
      'You edge along the slick links and reach the far stones without lashing the ferry down.',
      'Opatrně přejdeš po kluzkých článcích a dostaneš se na protější břeh, aniž bys řetěz zajišťoval.',
    ],
    [
      'The crypt side is reachable — Mara will recognize a careful crossing when she sees you dry.',
      'Cesta ke kryptě je volná — Mara pozná, že ses dostal na druhý břeh bezpečně.',
    ],
    [
      'You already balanced across the ferry chain — the crypt route is open to you.',
      'Po řetězu už jsi přešel — cesta do krypty je otevřená.',
    ],
    [
      'The crossing is already yours; another balance attempt will not change it.',
      'Přechod už máš za sebou; další pokus o přechod nic nezmění.',
    ],
    [
      'You haul yourself back to the near bank. You can try the balance again, secure the chain with Athletics, or find another way.',
      'Vytáhneš se zpět na bližší břeh. Můžeš přechod zkusit znovu, zajistit řetěz Atletikou, nebo najít jinou cestu.',
    ],
    [
      'You haul yourself back to the near bank. You can retry the balance (each slip deals 1d6 damage) or secure the chain with Athletics.',
      'Vytáhneš se zpět na bližší břeh. Můžeš přechod zkusit znovu (každé uklouznutí způsobí zranění za 1k6) nebo zajistit řetěz Atletikou.',
    ],
    [
      'You haul yourself back to the near bank. Retry the balance (each slip deals 1d6 damage) or use your one Guidance retry.',
      'Vytáhneš se zpět na bližší břeh. Zkus znovu balancovat (každé uklouznutí způsobí zranění za 1k6), nebo jednou použij Vedení.',
    ],
    [
      'You haul yourself back to the near bank. Retry the balance (each slip deals 1d6 damage) or spend an Echo shard.',
      'Vytáhneš se zpět na bližší břeh. Zkus znovu balancovat (každé uklouznutí způsobí zranění za 1k6), nebo spotřebuj střep ozvěny.',
    ],
    [
      'You haul yourself back to the near bank. You can retry the balance; each slip deals 1d6 damage.',
      'Vytáhneš se zpět na bližší břeh. Můžeš zkusit přechod znovu; každé uklouznutí způsobí zranění za 1k6.',
    ],
    [
      "The shard's resonance already parted this stretch — the insight is spent.",
      'Ozvěna střepu už tuto část řeky rozestoupila — jeho síla je vyčerpaná.',
    ],
    [
      'The crossing is already open; the echo shard is not needed here.',
      'Přechod už je otevřený; střep ozvěny tu nepotřebuješ.',
    ],
    [
      'You need an Echo shard in your pack to resonate with the black water.',
      'K rezonanci s černou vodou potřebuješ v batohu střep ozvěny.',
    ],
    [
      'You press the Echo shard to the ferry links. The water shudders aside in a brief corridor of silence.',
      'Přitiskneš střep ozvěny k řetězu přívozu. Voda se zachvěje a na okamžik ustoupí, až vznikne tichá cesta.',
    ],
    [
      "The Echo shard crumbles to dust — spent on the crossing rather than the vault's bells.",
      'Střep ozvěny se rozpadne na prach — spotřeboval jsi ho na přechod místo na zvony v kryptě.',
    ],
    [
      'The crypt side stands clear. Mara will hear how you parted the current.',
      'Cesta ke kryptě je volná. Mara se dozví, jak jsi rozestoupil proud.',
    ],
  ])('localizes Underground River outcome: %s', (english, czech) => {
    expect(presentEngineEventLine(english, 'cs')).toBe(czech);
    expect(presentEngineEventLine(english, 'en')).toBe(english);
  });

  it.each([
    [
      'Secure the ferry chain',
      'Zajistit přívozní řetěz',
    ],
    [
      'Carefully balance along the chain',
      'Opatrně přejít po řetězu',
    ],
    [
      'Part the water with the Echo shard',
      'Rozestoupit vodu střepem ozvěny',
    ],
    [
      'A failed Athletics attempt leaves the chain loose without damage. A balancing slip costs 1d6 damage.',
      'Neúspěšný pokus Atletikou nechá řetěz volný, ale nezpůsobí zranění. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Your last attempt left the chain loose; Mara will remember the setback. A balancing slip costs 1d6 damage.',
      'Po posledním pokusu zůstal řetěz volný; Mara si nezdar zapamatuje. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Athletics check: a miss leaves the chain loose without damage; you may try again. Success secures a safer crossing.',
      'Atletika: neúspěch nechá řetěz volný, ale nezpůsobí zranění; můžeš to zkusit znovu. Úspěch zajistí bezpečnější přechod.',
    ],
    [
      'Guidance adds 1d4 to Athletics and requires concentration; a miss leaves the chain loose without damage, success secures a safer crossing.',
      'Vedení přidá k Atletice 1k4 a vyžaduje soustředění; neúspěch nechá řetěz volný bez zranění, úspěch zajistí bezpečnější přechod.',
    ],
    [
      'An unassisted miss costs no HP; one retry with Guidance remains. A guided miss spends Athletics.',
      'Neúspěch bez Vedení tě nezraní; zbývá jeden pokus s Vedením. Neúspěch s Vedením Atletiku vyčerpá.',
    ],
    [
      'A miss with active Guidance costs no HP; this Athletics attempt is spent.',
      'Neúspěch s aktivním Vedením tě nezraní; tento pokus Atletikou je vyčerpaný.',
    ],
    [
      'A miss loosens the knot without HP loss; this Athletics attempt is spent.',
      'Neúspěch povolí uzel, ale nevezme životy; tento pokus Atletikou je vyčerpaný.',
    ],
    [
      'One retry with Guidance remains (+1d4; concentration). A miss spends Athletics.',
      'Zbývá jeden pokus s Vedením (+1k4; soustředění). Neúspěch Atletiku vyčerpá.',
    ],
    [
      'Guidance adds 1d4 and uses concentration. A miss spends Athletics.',
      'Vedení přidá 1k4 a vyžaduje soustředění. Neúspěch Atletiku vyčerpá.',
    ],
    [
      'Athletics miss costs no HP; if unassisted, one retry with Guidance remains. Balance slip costs 1d6 HP.',
      'Neúspěch Atletikou neubere životy; pokud neuspěješ bez Vedení, zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Athletics miss costs no HP; if unassisted, one retry with Guidance remains. Balance slip costs 1d6 HP. Echo shard: consumed if used.',
      'Neúspěch Atletikou neubere životy; pokud neuspěješ bez Vedení, zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
    ],
    [
      'Athletics miss costs no HP; this approach is spent. Balance slip costs 1d6 HP.',
      'Neúspěch Atletikou neubere životy a tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Athletics miss costs no HP; this approach is spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.',
      'Neúspěch Atletikou neubere životy a tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
    ],
    [
      'Athletics miss with active Guidance costs no HP; this approach is spent. Balance slip costs 1d6 HP.',
      'Neúspěch Atletikou s aktivním Vedením neubere životy; tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Athletics miss with active Guidance costs no HP; this approach is spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.',
      'Neúspěch Atletikou s aktivním Vedením neubere životy; tento postup je vyčerpaný. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
    ],
    [
      'Chain loose; one Guidance retry remains. Balance slip costs 1d6 HP.',
      'Řetěz zůstává volný; zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Chain loose; one Guidance retry remains. Balance slip costs 1d6 HP. Echo shard: consumed if used.',
      'Řetěz zůstává volný; zbývá jeden pokus s Vedením. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
    ],
    [
      'Chain loose; Athletics spent. Balance slip costs 1d6 HP.',
      'Řetěz zůstává volný; Atletika už další pokus nemá. Uklouznutí při balancování způsobí zranění za 1k6.',
    ],
    [
      'Chain loose; Athletics spent. Balance slip costs 1d6 HP. Echo shard: consumed if used.',
      'Řetěz zůstává volný; Atletika už další pokus nemá. Uklouznutí při balancování způsobí zranění za 1k6. Použitý střep ozvěny se spotřebuje.',
    ],
    [
      'Acrobatics check crosses without securing the chain; a slip deals 1d6 damage. You can try again or choose another way.',
      'Akrobacií přejdeš bez zajištění řetězu; uklouznutí způsobí zranění za 1k6. Můžeš to zkusit znovu nebo zvolit jinou cestu.',
    ],
    [
      'No check is needed; the Echo shard is consumed to open the crossing.',
      'Není třeba házet; střep ozvěny se spotřebuje a otevře přechod.',
    ],
  ])('localizes river choice copy: %s', (english, czech) => {
    expect(presentEngineEventLine(english, 'cs')).toBe(czech);
    expect(presentEngineEventLine(english, 'en')).toBe(english);
  });

  it('localizes river skill rolls, spell/race notes, and slip damage without changing facts', () => {
    expect(presentEngineEventLine(
      'Athletics check 15 vs DC 13 — success.',
      'cs',
    )).toBe('Test Atletiky: 15 proti ST 13 — úspěch.');
    expect(presentEngineEventLine(
      'Acrobatics check 12 vs DC 14 — failure. Halfling Lucky: 1 → 8. Guidance +3 (the spell ends). (hermit insight — the broken chain\'s telltale grip)',
      'cs',
    )).toBe('Test Akrobacie: 12 proti ST 14 — neúspěch. Šťastný půlčík: 1 → 8. Vedení +3 (kouzlo končí). (poustevnický vhled — bezpečný úchop zlomeného řetězu)');

    const slip = presentEngineEventLine(
      'You slip into the current and slam against the stones. You take 4 damage. Your HP: 7/22.',
      'cs',
    );
    expect(slip).toBe('Proud tě strhne a udeříš o kameny. Utrpíš 4 poškození. Životy: 7/22.');
    expect(slip).not.toContain('damage');
    expect(presentEngineEventLine(
      'You slip into the current and slam against the stones. You take 4 damage. Your HP: 7/22.',
      'en',
    )).toBe('You slip into the current and slam against the stones. You take 4 damage. Your HP: 7/22.');
  });
});


describe('Chapter One aftermath Czech presentation', () => {
  it.each([["The ferry chain you secured strains against the current. Water breaks against the anchor stone, but the way across holds.","Řetěz přívozu, který jsi zajistil, se napíná v proudu. Voda se tříští o kotevní kámen, ale cesta na druhý břeh drží."],["Water beads on the slick stones where you found your footing. You recognize the narrow way across to the crypt.","Na kluzkých kamenech, kde jsi našel pevnou půdu pod nohama, se třpytí kapky vody. Poznáváš úzkou cestu ke kryptě."],["Pale traces of the Echo shard mark the crossing you opened. The black current murmurs beside the path to the crypt.","Bledé stopy střepu ozvěny značí přechod, který jsi otevřel. Černý proud ševelí podél cesty ke kryptě."],["The current claws at the broken ferry chain. The stones are still slick where you slipped; the far bank remains out of reach.","Proud lomcuje přetrženým řetězem přívozu. Kameny, na nichž jsi uklouzl, jsou stále kluzké; protější břeh zůstává nedosažitelný."],["The Bell Warden has fallen. Its bells are silent; no further battle preparation is needed.","Strážce zvonu padl. Jeho zvony umlkly; další příprava na boj už není potřeba."],["The Bell Warden has fallen. The silent bells mark your victory.","Strážce zvonu padl. Umlklé zvony připomínají tvé vítězství."],["The Bell Warden has fallen. The pit is quiet.","Strážce zvonu padl. V jámě vládne ticho."],["You do not know Detect Magic. The wards remain untouched.","Kouzlo Detekce magie neovládáš. Magické ochrany zůstávají nedotčené."]])('localizes %s', (english, czech) => {
    expect(presentEngineEventLine(english, 'cs')).toBe(czech);
    expect(presentEngineEventLine(english, 'en')).toBe(english);
  });
});

describe('cellar approach failure Czech presentation', () => {
  it.each([
    [
      'That approach is spent. Survey the cellar to learn how the tracks open the panel without a roll.',
      'Tento postup je vyčerpaný. Prozkoumej sklep a zjisti, jak desku otevřít podle stop bez hodu.',
    ],
    [
      'That approach is spent. Use the cellar tracks to open the panel without another roll.',
      'Tento postup je vyčerpaný. Použij stopy ve sklepě a otevři desku bez dalšího hodu.',
    ],
    [
      'The panel does not budge; the stone remains sealed. That approach is spent.',
      'Deska se ani nehne a kámen zůstává uzavřený. Tento postup je vyčerpaný.',
    ],
    [
      'The pins slip back into place — the panel remains closed. That approach is spent.',
      'Kolíky zapadnou zpět a deska zůstává zavřená. Tento postup je vyčerpaný.',
    ],
  ])('localizes %s', (english, czech) => {
    expect(presentEngineEventLine(english, 'cs')).toBe(czech);
    expect(presentEngineEventLine(english, 'en')).toBe(english);
  });

  it('localizes Goblin Market bell objective hints and stall brass heat for CS', () => {
    const pressHint =
      'Press Nib for the stolen shrine bell — Persuasion, bluff, threaten, or trade the ledger if you earned it.';
    const pressCs =
      'Obrať se na Niba kvůli ukradenému chrámovému zvonu — přesvědčování, blaf, hrozba nebo výměna účetní knihy, pokud jsi ji získal.';
    expect(presentEngineEventLine(pressHint, 'cs')).toBe(pressCs);

    const caldusFollowUp =
      'Speak with Caldus at the shrine before pressing Nib about theft — take the brass rumor to him for sanction.';
    expect(presentEngineEventLine(caldusFollowUp, 'cs')).toContain('Caldusem ve svatyni');
    expect(presentEngineEventLine(caldusFollowUp, 'cs')).not.toMatch(/before pressing Nib/i);

    const heat =
      'Nib smells unsanctioned brass gossip — healing potions are 55 gp (+5 gp heat) until Caldus trusts the recovery.';
    expect(presentEngineEventLine(heat, 'cs')).toBe(
      'Nib cítí neschválené klepy o mosazi — léčivé lektvary stojí 55 zl (+5 zl přirážka), dokud Caldus neposvětí záchranu zvonu.',
    );
  });

  it('localizes corridor brass-token discovery follow-up for CS journal', () => {
    const fence =
      'The broken moon is a Goblin Market fence mark — Mara knows the stamp, and Nib will flinch if you press him with it.';
    expect(presentEngineEventLine(fence, 'cs')).toMatch(/Gobliním trhu/);
    expect(presentEngineEventLine(fence, 'cs')).not.toMatch(/\bMara knows\b/);
    const next =
      'Ask Mara about the brass token, or follow the mark toward the Goblin Market.';
    expect(presentEngineEventLine(next, 'cs')).toMatch(/mosazný žeton/);
    expect(presentEngineEventLine(next, 'cs')).not.toMatch(/\bfollow the mark\b/i);
  });

  it('localizes the dynamic Nib proof handoff for every supported proof', () => {
    const cases = [
      ['the broken-moon token', /žeton s rozlomeným měsícem/],
      ['the green-hand brand', /značku Zelené ruky/],
      ['the Bandit Camp bounty', /plakát s odměnou z Tábora banditů/],
    ] as const;
    for (const [proof, expected] of cases) {
      const line = `Nib recognizes ${proof} as proof the bell passed through his stall and hands it over.`;
      const localized = presentEngineEventLine(line, 'cs');
      expect(localized).toMatch(expected);
      expect(localized).not.toMatch(/Nib recognizes|as proof|hands it over/i);
      expect(presentEngineEventLine(line, 'en')).toBe(line);
    }
  });

  it('localizes fought silt-heart naming, listen, and steel aftermath for CS', () => {
    const named =
      'Mara names the pulse at last: the silt-heart under the ferry stones — slower now that the crypt warning is gone.';
    expect(presentEngineEventLine(named, 'cs')).toMatch(/bahenní srdce/);
    expect(presentEngineEventLine(named, 'cs')).not.toMatch(/silt-heart|ferry stones/i);
    const slipped =
      'Listen again while the rhythm is named, or strike before the remnant climbs. Nib\'s Soft Ledger cut listens too — the ferry stones are not done counting your Echo rite.';
    expect(presentEngineEventLine(slipped, 'cs')).toMatch(/Znovu poslouchej/);
    expect(presentEngineEventLine(slipped, 'cs')).not.toMatch(/Listen again|bound memory/i);
    const steel = 'You gain 40 XP for answering the silt-heart echo (steel).';
    expect(presentEngineEventLine(steel, 'cs')).toMatch(/bahenního srdce/);
    expect(presentEngineEventLine(steel, 'en')).toBe(steel);
    const studyFail = 'Investigation check: 4 vs DC 12 — failure.';
    expect(presentEngineEventLine(studyFail, 'cs')).toMatch(/Test Pátrání/);
    expect(presentEngineEventLine(studyFail, 'cs')).not.toMatch(/Investigation check/i);
  });

  it('localizes Caldus river-ledger close, pilgrim watch, and max-level combat aftermath for CS', () => {
    const close =
      'Steel ended the echo-touched remnant — he closes the ledger without asking whose blade warmed the foam, and warns that market gossip will taste of wet brass awhile.';
    expect(presentEngineEventLine(close, 'cs')).toMatch(/říční|knihu|mosaz/i);
    expect(presentEngineEventLine(close, 'cs')).not.toMatch(/Steel ended|wet brass/i);
    const watch =
      'You trace fresh wet chalk where pilgrims cut across the flood — a scrap of honest brass and runner gossip (8 gp) proves the corridor still breathes under the war\'s end.';
    expect(presentEngineEventLine(watch, 'cs')).toMatch(/mokrou křídu/);
    expect(presentEngineEventLine(watch, 'cs')).not.toMatch(/wet chalk|runner gossip/i);
    expect(presentEngineEventLine('Kobold skirmisher is defeated.', 'cs')).toMatch(/poražen/);
    expect(presentEngineEventLine('You are already at the playable level cap.', 'cs')).toMatch(
      /hratelném stropu/,
    );
    const steelRiver =
      'Brass foam stains the slick stones where steel ended the echo-touched remnant — the silt-heart is still, and Green Hand gossip drifts back toward Nib\'s stall.';
    expect(presentEngineEventLine(steelRiver, 'cs')).toMatch(/bahenní srdce/i);
    expect(presentEngineEventLine(steelRiver, 'cs')).not.toMatch(/silt-heart|Green Hand gossip/i);
    const fence =
      'Nib leans close over the stall — pilgrim-watch gossip still rides the market air.';
    expect(presentEngineEventLine(fence, 'cs')).toMatch(/Nib/);
    expect(presentEngineEventLine(fence, 'cs')).not.toMatch(/pilgrim-watch gossip/i);
    const chalk =
      "Behind Nib's stall you peel a sliver of wet brass chalk — still warm with pilgrim gossip that shrine brass died in the silt, even though the Green Hand river is closed.";
    expect(presentEngineEventLine(chalk, 'cs')).toMatch(/mokré mosazné křídy/i);
    expect(presentEngineEventLine(chalk, 'cs')).not.toMatch(/wet brass chalk|Green Hand river/i);
    const gossip =
      'Caldus scrapes the wet brass chalk into the shrine ledger and burns the rumor line pilgrims were copying.';
    expect(presentEngineEventLine(gossip, 'cs')).toMatch(/mokrou mosaznou křídu/i);
    expect(presentEngineEventLine(gossip, 'cs')).not.toMatch(/wet brass chalk/i);
    expect(displayInventoryLabel('Wet brass chalk scrap', 'cs')).toBe(
      'útržek mokré mosazné křídy',
    );
    const mara =
      'Mara traces wet claw marks along the chain stones — kobolds dug behind the gossip board while Nib sold fence chalk.';
    expect(presentEngineEventLine(mara, 'cs')).toMatch(/Mara/);
    expect(presentEngineEventLine(mara, 'cs')).not.toMatch(/gossip board|fence chalk/i);
    const scout =
      'Under the ferry chain you find a silt tunnel — kobolds hiss over shrine chalk they stole when market gossip masked their digging.';
    expect(presentEngineEventLine(scout, 'cs')).toMatch(/bahenní tunel/i);
    expect(presentEngineEventLine(scout, 'cs')).not.toMatch(/silt tunnel|market gossip/i);
    const nest = 'The kobold nest breaks — stolen shrine chalk spills into the black water.';
    expect(presentEngineEventLine(nest, 'cs')).toMatch(/koboldí hnízdo/i);
    expect(presentEngineEventLine(nest, 'cs')).not.toMatch(/kobold nest breaks/i);
    const report =
      'Caldus writes how the real claws under the ferry stones slept after the gossip chalk burned.';
    expect(presentEngineEventLine(report, 'cs')).toMatch(/kameny přívozu/i);
    expect(presentEngineEventLine(report, 'cs')).not.toMatch(/gossip chalk/i);
    const ferryWatch =
      'You lean on the warmed stone where steel already rang — pilgrims trust the crossing because your guard is visible, not hidden.';
    expect(presentEngineEventLine(ferryWatch, 'cs')).toMatch(/poutníci/i);
    expect(presentEngineEventLine(ferryWatch, 'cs')).not.toMatch(/guard is visible/i);
    const open =
      'The campaign stays open — keep playing with free text on Normal if you want the narrator to braid class strengths into what you invent next.';
    expect(presentEngineEventLine(open, 'cs')).toMatch(/Kampaň zůstává otevřená/);
    expect(presentEngineEventLine(open, 'cs')).not.toMatch(/Chapter One|road ended/i);
    const closedRoad =
      'The brass road is closed — Lite and Normal both resolve free text through the engine.';
    expect(presentEngineEventLine(closedRoad, 'cs')).toMatch(/Lite i Normal řeší volný text přes engine/);
    expect(presentEngineEventLine(closedRoad, 'cs')).not.toMatch(/prepared chips|připravených čipů/i);
    const crossing =
      'Invent your next move still holds; Lite and Normal both resolve the skill check once you stand at the crossing.';
    expect(presentEngineEventLine(crossing, 'cs')).toMatch(/Lite i Normal vyhodnotí test dovednosti/);
    expect(presentEngineEventLine(crossing, 'cs')).not.toMatch(/prepared chips|připravených čipů/i);
    const cellarQuestion =
      'Zkoušíš: co je v tomhle sklepě?. V The Whispering Cellar si všímáš kontextu scény — A cold draft curls around the old stone stairs. Nic se v pravidlech hry nemění, dokud neprovedeš konkrétní akci, kterou engine zná.';
    expect(presentEngineEventLine(cellarQuestion, 'cs')).toMatch(/Šeptajícím sklepě/);
    expect(presentEngineEventLine(cellarQuestion, 'cs')).toMatch(/Studený průvan/);
    expect(presentEngineEventLine(cellarQuestion, 'cs')).not.toMatch(/The Whispering Cellar|cold draft/i);
    const sting =
      'Steel in your voice empties his chalk tray — Nib pays you the confiscated rumor coin (18 gp) and the fence goes cold on claw talk.';
    expect(presentEngineEventLine(sting, 'cs')).toMatch(/18 zl/);
    expect(presentEngineEventLine(sting, 'cs')).not.toMatch(/chalk tray|claw talk/i);
    const invent =
      'You tie the brass chalk smear to a repeat runner — Nib pays 12 gp to keep the fence quiet and points you at the lantern path they use after dark.';
    expect(presentEngineEventLine(invent, 'cs')).toMatch(/12 zl/);
    expect(presentEngineEventLine(invent, 'cs')).not.toMatch(/brass chalk smear|lantern path/i);
    const shrineClosed =
      'Caldus keeps the brass road closed — Mara in the corridor can still name leftover pilgrim fear, and the river still wants a buyer search.';
    expect(presentEngineEventLine(shrineClosed, 'cs')).toMatch(/mosaznou cestu uzavřenou/);
    expect(presentEngineEventLine(shrineClosed, 'cs')).not.toMatch(/brass road closed|buyer search/i);
    const leftoverDone =
      'Caldus keeps the brass road closed — leftover pilgrim fear is named and the river showed no buyers. Empty ferry chains still worry pilgrims.';
    expect(presentEngineEventLine(leftoverDone, 'cs')).toMatch(/neukázala žádné kupce/);
    expect(presentEngineEventLine(leftoverDone, 'cs')).not.toMatch(/showed no buyers|brass road closed/i);
    const lanternWait =
      'Caldus keeps the brass road closed — leftover pilgrim fear is named and the snapped ferry lantern still waits on the river hook.';
    expect(presentEngineEventLine(lanternWait, 'cs')).toMatch(/zlomená přívozní lucerna/);
    expect(presentEngineEventLine(lanternWait, 'cs')).not.toMatch(/snapped ferry lantern|river hook/i);
    const lanternHung =
      'A quiet lantern hangs on the snapped ferry hook — empty chains read as empty, not hiding claws.';
    expect(presentEngineEventLine(lanternHung, 'cs')).toMatch(/Tichá lucerna/);
    expect(presentEngineEventLine(lanternHung, 'cs')).not.toMatch(/empty chains read/i);
    expect(displayInventoryLabel('ferry lantern', 'cs')).toBe('přívozní lucerna');
    const leftoverFence =
      "Caldus keeps the brass road closed — leftover fear is named and the river showed no buyers, but Nib's fence still wants a leftover gossip case.";
    expect(presentEngineEventLine(leftoverFence, 'cs')).toMatch(/Nibův plot/);
    expect(presentEngineEventLine(leftoverFence, 'cs')).not.toMatch(/gossip case|Nib's fence/i);
    const leftoverCrypt =
      'Scraped brass dust still glints where the haunt fell — the brass road is closed, and leftover pilgrim fear lives on the far bank, not in this crypt.';
    expect(presentEngineEventLine(leftoverCrypt, 'cs')).toMatch(/mosazná cesta je uzavřená/);
    expect(presentEngineEventLine(leftoverCrypt, 'cs')).not.toMatch(/brass road is closed|far bank/i);
    const hungCorridor =
      "The corridor still breathes under Mara's named fear — a quiet ferry lantern now hangs on the river hook, and empty chains read as empty.";
    expect(presentEngineEventLine(hungCorridor, 'cs')).toMatch(/tichá přívozní lucerna/);
    expect(presentEngineEventLine(hungCorridor, 'cs')).not.toMatch(/quiet ferry lantern|river hook/i);
    const hungCrypt =
      'Scraped brass dust still glints where the haunt fell — a quiet ferry lantern hangs on the far-bank hook, not in this crypt.';
    expect(presentEngineEventLine(hungCrypt, 'cs')).toMatch(/protějšího břehu/);
    expect(presentEngineEventLine(hungCrypt, 'cs')).not.toMatch(/far-bank hook|quiet ferry lantern/i);
    const hungBuyersFail =
      'Black water stays quiet — leftover buyers already quit, and the hung ferry lantern still holds.';
    expect(presentEngineEventLine(hungBuyersFail, 'cs')).toMatch(/zavěšená přívozní lucerna/);
    expect(presentEngineEventLine(hungBuyersFail, 'cs')).not.toMatch(/ask Mara|hung ferry lantern/i);
    const caldusLantern =
      'Caldus glances toward the river road — he heard a quiet ferry lantern now holds on the snapped hook, and empty chains read as empty.';
    expect(presentEngineEventLine(caldusLantern, 'cs')).toMatch(/tichá přívozní lucerna/);
    expect(presentEngineEventLine(caldusLantern, 'cs')).not.toMatch(/quiet ferry lantern|snapped hook/i);
    const refuseLantern =
      'You tell Caldus pilgrims can walk the ferry without a lantern. He nods, but empty chains still make them hesitate after dark.';
    expect(presentEngineEventLine(refuseLantern, 'cs')).toMatch(/bez lucerny/);
    expect(presentEngineEventLine(refuseLantern, 'cs')).not.toMatch(/without a lantern|empty chains/i);
    const holdBack = 'You hold back and do nothing — the game state is unchanged.';
    expect(presentEngineEventLine(holdBack, 'cs')).toMatch(/stav hry se nemění/);
    expect(presentEngineEventLine(holdBack, 'cs')).not.toMatch(/hold back|game state/i);
    const maraFear =
      'She says Caldus sealed the real threat — at the ferry chain, scout and listen checks ease by one while pilgrims still trust empty hooks.';
    expect(presentEngineEventLine(maraFear, 'cs')).toMatch(/skutečnou hrozbu/);
    expect(presentEngineEventLine(maraFear, 'cs')).not.toMatch(/real threat|empty hooks/i);
    const corridorPulse =
      'Black water still whispers past the stone. Mara in this corridor can still name the deeper pulse under the ferry stones, where Green Hand brass still washes.';
    expect(presentEngineEventLine(corridorPulse, 'cs')).toMatch(/hlubší tep/);
    expect(presentEngineEventLine(corridorPulse, 'cs')).not.toMatch(/deeper pulse|chapter's question/i);
    const shrinePulse =
      'Caldus rubs a nick on the returned bell — steel ended the Echo Ward, and Mara in the corridor still hears a deeper pulse under the ferry stones.';
    expect(presentEngineEventLine(shrinePulse, 'cs')).toMatch(/hlubší tep/);
    expect(presentEngineEventLine(shrinePulse, 'cs')).not.toMatch(/warning died|deeper pulse/i);
    const marketPulse =
      "Nib's stall still glitters — muted brass from the crypt haunt you broke in steel is not his price chalk, and Mara still hears a deeper pulse at the Underground River.";
    expect(presentEngineEventLine(marketPulse, 'cs')).toMatch(/hlubší tep/);
    expect(presentEngineEventLine(marketPulse, 'cs')).not.toMatch(/deeper pulse|scavengers whisper/i);
    const cryptPulse =
      'Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, not binding rope or hush-rite. Mara in the corridor still hears a deeper pulse under the ferry stones.';
    expect(presentEngineEventLine(cryptPulse, 'cs')).toMatch(/hlubší tep/);
    expect(presentEngineEventLine(cryptPulse, 'cs')).not.toMatch(/deeper pulse|binding rope/i);
    const riverPulse =
      'Scraped brass dust ghosts the slick stones — steel ended the haunt below, and Mara in the corridor still hears a deeper pulse under the ferry stones.';
    expect(presentEngineEventLine(riverPulse, 'cs')).toMatch(/hlubší tep/);
    expect(presentEngineEventLine(riverPulse, 'cs')).not.toMatch(/deeper pulse|back toward Caldus/i);
    const leftover =
      'Leftover brass buyers trade under the ferry chain at the Underground River — not at The Goblin Market.';
    expect(presentEngineEventLine(leftover, 'cs')).toMatch(/Podzemní řeky/);
    expect(presentEngineEventLine(leftover, 'cs')).not.toMatch(/Leftover brass buyers/i);
  });

  it('localizes Light, Mage Hand, healing potion, and full-health engine lines for CS', () => {
    const light =
      'Light: an object you touch sheds bright light in a 20-foot radius. There is no darkness on this map, so your next Perception check has advantage.';
    expect(presentEngineEventLine(light, 'cs')).toMatch(/Světlo/);
    expect(presentEngineEventLine(light, 'cs')).not.toMatch(/bright light|Perception/i);
    expect(presentEngineEventLine(light, 'en')).toBe(light);
    const mageHand =
      'Mage Hand: a spectral hand appears within 30 feet. It cannot carry your pack, so your next Dexterity check to manipulate an object has advantage.';
    expect(presentEngineEventLine(mageHand, 'cs')).toMatch(/Mágova ruka/);
    expect(presentEngineEventLine(mageHand, 'cs')).not.toMatch(/spectral hand|Dexterity/i);
    const potion = 'You drink a healing potion and recover 5 HP. Your HP: 10/10.';
    expect(presentEngineEventLine(potion, 'cs')).toBe(
      'Vypiješ léčivý lektvar a obnovíš 5 životů. Životy: 10/10.',
    );
    expect(presentEngineEventLine('You are already at full health.', 'cs')).toBe('Už máš plné zdraví.');
    expect(presentEngineEventLine('You have no usable potion.', 'cs')).toBe('Nemáš použitelný lektvar.');
    expect(presentEngineEventLine('There is no shop here.', 'cs')).toBe('Tady žádný obchod není.');
    expect(
      presentEngineEventLine(
        'Hide — you melt into cover (Stealth 22). Your next strike has advantage.',
        'cs',
      ),
    ).toMatch(/Schováš se/);
    expect(
      presentEngineEventLine(
        'Hide — you fail to find cover (Stealth 9). You are exposed.',
        'cs',
      ),
    ).toMatch(/Nedaří se ti schovat/);
    expect(
      presentEngineEventLine(
        'Until the start of your next turn, attacks against you by enemies you can see have disadvantage, and your Dexterity saving throws have advantage.',
        'cs',
      ),
    ).toMatch(/nevýhodu/);
    expect(
      presentEngineEventLine(
        'You advance 15 ft — now 0 ft from Bell Warden. Movement remaining: 15 ft.',
        'cs',
      ),
    ).toMatch(/Přiblížíš se/);
    expect(presentEngineEventLine("Bell Warden's attack misses.", 'cs')).toBe('Strážce zvonu mine.');
    expect(presentEngineEventLine('Quest complete.', 'cs')).toBe('Úkol splněn.');
    expect(
      presentEngineEventLine(
        "Chapter complete: the shrine's bells fall silent. You claim 25 gold from the vault and earn a clear route back to the surface.",
        'cs',
      ),
    ).toMatch(/Kapitola dokončena/);
    expect(
      presentEngineEventLine("Bell Warden's attack hits you for 11. Your HP: 23/36.", 'cs'),
    ).toBe('Strážce zvonu tě zasáhne za 11. Tvoje HP: 23/36.');
    expect(
      presentEngineEventLine(
        "Combat shift — The Bell Chorus: the Bell Warden's shackled bells ring in a deafening chorus!",
        'cs',
      ),
    ).toMatch(/Sbor zvonů/);
    expect(presentEngineEventLine('Combat opens at 60 ft.', 'cs')).toBe('Boj začíná na 60 stop.');
    expect(presentEngineEventLine("Kobold skirmisher's ranged attack misses.", 'cs')).toBe(
      'Koboldí záškodník mine střelou.',
    );
    expect(presentEngineEventLine('Choose your next action.', 'cs')).toBe('Zvol další akci.');
    expect(
      presentEngineEventLine('Second Wind restores 8 HP (1d10+4). Your HP: 21/36.', 'cs'),
    ).toMatch(/Druhý dech obnoví 8/);
    expect(
      presentEngineEventLine(
        'The bandit captain falls. You seize a ledger tying the bandits to stolen shrine goods and claim 20 gold.',
        'cs',
      ),
    ).toMatch(/Velitel loupežníků padne/);
    expect(
      presentEngineEventLine('You gain 50 XP for securing proof of the stolen shrine goods.', 'cs'),
    ).toMatch(/zajištění důkazu o ukradeném chrámovém zboží/);
    expect(
      presentEngineEventLine(
        'The shrine feels settled, yet Caldus watches the door — he still waits to hear how the Bell Warden fell.',
        'cs',
      ),
    ).toMatch(/Caldus hlídá dveře/);
    expect(
      presentEngineEventLine(
        "Caldus listens as you describe the Bell Warden's fall. Relief softens his face.",
        'cs',
      ),
    ).toMatch(/pád Strážce zvonu/);
    expect(
      presentEngineEventLine(
        'You count out 8 gp. Rell pockets the coin and drops the bell rope.',
        'cs',
      ),
    ).toMatch(/Odpočítáš 8 zl/);
    expect(presentEngineEventLine('Alerted bandit captain is defeated. You gain 80 XP.', 'cs')).toBe(
      'Poplachovaný velitel loupežníků je poražen. Získáváš 80 XP.',
    );
    expect(presentEngineEventLine('Saving throw — Wisdom. DC 13.', 'cs')).toBe(
      'Záchranný hod — Moudrost. ST 13.',
    );
    expect(presentEngineEventLine('New class features: Action Surge.', 'cs')).toBe(
      'Nové schopnosti: Akční vlna.',
    );
    expect(presentEngineEventLine('New class features: Extra Attack.', 'cs')).toBe(
      'Nové schopnosti: Extra útok.',
    );
    expect(
      presentEngineEventLine(
        'You advance 15 ft — now 0 ft from Alerted bandit captain. Movement remaining: 15 ft.',
        'cs',
      ),
    ).toBe('Přiblížíš se o 15 stop — teď 0 stop od Poplachovaného velitele loupežníků. Zbývá pohyb: 15 stop.');
    expect(
      presentEngineEventLine(
        'Then his voice changes. The bell you returned hums wrong at night — an Echo Ward stirs in the Forgotten Crypt, fed by desecrated shrine brass. That is not Green Hand coin-work. Ask him about the Echo Ward when you are ready.',
        'cs',
      ),
    ).toMatch(/Ozvěnová stráž/);
    expect(presentEngineEventLine('Pokus o persuade rell to drop the toll selže.', 'cs')).toBe(
      'Pokus přesvědčit Rella, ať pustí mýto selže.',
    );
    expect(
      presentEngineEventLine('Ustoupíš o 15 stop — teď 20 stop od Stínu. Zbývá pohyb: 15 stop.', 'cs'),
    ).toBe('Ustoupíš o 15 stop — teď 20 stop od Stínu. Zbývá pohyb: 15 stop.');
    expect(presentEngineEventLine('Zkoušíš bind the Ozvěnová stráž, ale pokus se nepovede.', 'cs')).toBe(
      'Zkoušíš svázat Ozvěnovou stráž, ale pokus se nepovede.',
    );
    expect(
      presentEngineEventLine('Opportunity attack — Shadow lashes out as you withdraw.', 'cs'),
    ).toBe('Útok příležitosti — Stín udeří, když ustupuješ.');
    expect(
      presentEngineEventLine(
        'Zkoušíš: cestovat do Tábora banditů. V The Goblin Market si všímáš kontextu scény — Nib minds his stall of mismatched charms. The stolen shrine bell is no longer his problem to hawk. Nic se v pravidlech hry nemění, dokud neprovedeš konkrétní akci, kterou engine zná.',
        'cs',
      ),
    ).toBe(
      'Zkoušíš: cestu do Tábora loupežníků. Na Gobliním trhu si všímáš kontextu scény — Nib se stará o stánek s nesourodými amulety. Ukradený chrámový zvon už není jeho starost k přeprodání. Nic se v pravidlech hry nemění, dokud neprovedeš konkrétní akci, kterou engine zná.',
    );
    expect(
      presentEngineEventLine(
        'Tábor banditů přestane lovit mosaz Zelené ruky — prozatím.',
        'cs',
      ),
    ).toBe('Tábor loupežníků přestane lovit mosaz Zelené ruky — prozatím.');
    expect(
      localizeEmbeddedSceneNames('Zbraň najde cíl a Alerted Bandita Captain sykne bolestí.', 'cs'),
    ).toContain('Poplachovaný velitel loupežníků');
    expect(
      presentEngineEventLine('Dock toughs spring from behind stacked crates — Green Hand heat made this pier a trap!', 'cs'),
    ).toMatch(/Přístavní rváči vyskočí/);
    expect(
      presentEngineEventLine('Silt clouds the marks — try words, coin, or steel.', 'cs'),
    ).toBe('Nános zakalí značky — zkus slova, mince, nebo ocel.');
  });

  it('localizes each line in a compound combat narration block', () => {
    const raw = [
      'Damp stone amplifies every footstep; the unlocked descent hums like a held breath.',
      "New discovery: The vault's first descent tests every pilgrim. A kobold scout darts from the bell-chains — the vault still defends itself.",
      'An enemy appears: Kobold skirmisher (5 HP).',
      "Kobold skirmisher's ranged attack misses.",
      'Choose your next action.',
    ].join('\n');

    const presented = presentEngineNarration(raw, 'cs');

    expect(presented).toContain('Vlhký kámen zesiluje každý krok');
    expect(presented).toContain('Nový nález: První sestup do krypty');
    expect(presented).toContain('Objevuje se nepřítel: Koboldí záškodník (5 HP).');
    expect(presented).toContain('Koboldí záškodník mine střelou.');
    expect(presented).toContain('Zvol další akci.');
    expect(presented).not.toContain('Damp stone');
    expect(presented).not.toContain('New discovery');
    expect(presented).not.toContain('ranged attack misses');
    expect(presentEngineNarration(raw, 'en')).toBe(raw);

    const flattened = [
      'Damp stone amplifies every footstep; the unlocked descent hums like a held breath.',
      "New discovery: The vault's first descent tests every pilgrim. A kobold scout darts from the bell-chains — the vault still defends itself.",
      'An enemy appears: Koboldí záškodník (5 HP).',
      'Combat opens at 60 ft.',
      'Initiative: you 18 (DEX), Koboldí záškodník 20 (DEX). Koboldí záškodník acts first.',
      "Koboldí záškodník's ranged attack misses.",
      'Choose your next action.',
    ].join(' ');
    const flattenedPresented = presentEngineNarration(flattened, 'cs');

    expect(flattenedPresented).toContain('Vlhký kámen zesiluje každý krok');
    expect(flattenedPresented).toContain('Nový nález: První sestup do krypty');
    expect(flattenedPresented).toContain('Boj začíná na 60 stop.');
    expect(flattenedPresented).toContain('Iniciativa: ty 18 (OBR)');
    expect(flattenedPresented).toContain('Koboldí záškodník mine střelou.');
    expect(flattenedPresented).not.toContain('acts first');
    expect(flattenedPresented).not.toContain('ranged attack misses');
  });
});
