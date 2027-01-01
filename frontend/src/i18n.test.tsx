import { describe, expect, it } from 'vitest';

import { translateCs, translateDynamicCs } from './i18n';

describe('dynamic Czech UI translations', () => {
  it('keeps Czech spell feedback readable and uses canonical slot terminology', () => {
    expect(translateCs('Choose a known or prepared spell')).toBe('Vyber naučené nebo připravené kouzlo');
    expect(translateCs('Choose a spell to cast')).toBe('Vyber kouzlo k seslání');
    expect(translateCs('This spell has no modeled effect yet. It will not be sent and no spell slot will be spent.'))
      .toBe('Toto kouzlo zatím nemá herní efekt. Nebude odesláno a žádný slot se nespotřebuje.');
    expect(translateCs('Combat hint: reaction — cast Shield for +5 AC or decline.'))
      .toBe('Reakce — seslat Magický štít (+5 k OČ) nebo odmítnout.');
  });

  it('keeps onboarding and character-sheet Czech copy fully readable', () => {
    expect(translateCs('hit die')).toBe('kostka života');
    expect(translateCs('No spells known yet.')).toBe('Zatím neznáš žádná kouzla.');
    expect(translateCs('The game engine sets your starting abilities, equipment, known or prepared spells and spell slots. Only a small set of spell effects is modeled so far.'))
      .toBe('Hra nastaví tvé počáteční vlastnosti, výbavu, naučená nebo připravená kouzla a sloty. Skutečný efekt má zatím jen malá skupina kouzel.');
    expect(translateCs('This legacy character resource does not power spells or Adventure Mana.'))
      .toBe('Tento historický zdroj postavy nepohání kouzla ani dobrodružnou manu.');
    expect(translateCs(
      'Tap Attack or a spell to act. When your main action is spent, tap End turn — the foe strikes back. Bonus actions like Second Wind use their own button.',
    )).toMatch(/protivník obvykle odpoví automaticky.*Konec tahu/);
  });

  it('keeps common Chapter One actions and item states readable', () => {
    expect(translateCs('Open spell rules reference')).toBe('Otevřít pravidla kouzel');
    expect(translateCs('Search the area for tracks or loot')).toBe('Hledej stopy nebo kořist');
    expect(translateCs('Use potion')).toBe('Použít lektvar');
    expect(translateCs('Buy narrator credits')).toBe('Koupit kredity vypravěče');
    expect(translateCs('Healing potion')).toBe('Léčivý lektvar');
    expect(translateCs('Healing potion: drink to restore 2d4+2 HP (one use).'))
      .toBe('Léčivý lektvar: po vypití obnovíš 2d4+2 ŽP (jednorázově).');
    expect(translateCs('Shield or buckler. Extra protection when equipped.'))
      .toBe('Štít nebo pavéza — další ochrana, když je vybaven.');
    expect(translateCs('paralyzed')).toBe('Paralýza');
    expect(translateCs('disadvantage_next_attack')).toBe('Nevýhoda na další útok');
    expect(translateCs('The narrator is writing…')).toBe('Vypravěč píše…');
  });

  it('keeps market and narrator-credit copy consistent in Czech', () => {
    expect(translateCs('Buy healing potion')).toBe('Koupit léčivý lektvar');
    expect(translateCs('Sell healing potion')).toBe('Prodat léčivý lektvar');
    expect(translateCs('Trade healing potions with Nib at the Goblin Market.'))
      .toBe('Obchoduj s léčivými lektvary u Niba na Gobliním trhu.');
    expect(translateCs('Narrator credits purchase')).toBe('Nákup kreditů vypravěče');
    expect(translateCs('Stars are only for narrator credits — never for gold, HP, or spell slots.'))
      .toBe('Stars platí jen za kredity vypravěče — nikdy za zlato, ŽP ani kouzelné sloty.');
    expect(translateCs('Rest unavailable during combat')).toBe('Během boje nelze odpočívat');
    expect(translateCs('Open settings')).toBe('Otevřít nastavení');
    expect(translateCs('Travel to the Bandit Camp via the Goblin Market'))
      .toBe('Cesta do Tábora loupežníků přes Gobliní trh');
    expect(translateCs('Travel to the Broken Moon Wharf via Goblin Market'))
      .toBe('Cesta na Molo zlomeného měsíce přes Gobliní trh');
  });

  it('localizes the complete waterway chronicle, not only its active objective', () => {
    const milestones = [
      'Mara named the deeper silt-heart pulse where Green Hand brass still washes.',
      'You cleared the Green Hand brass from the river silt — the deeper silt-heart can answer now.',
      'You answered the silt-heart with bound Echo memory; its warning hum still rides the ferry stones.',
      'You quieted the silt-heart without steel; the muted crossing carries on.',
      'You ended the silt-heart remnant with steel; the river still remembers the noise.',
      'The silt-heart is settled — the last Green Hand river pulse is quiet.',
      'The pilgrim watch is complete — hear what Nib and the runners whisper at the Goblin Market.',
      'The Soft Ledger hush reached Nib\'s stall — the crossing now has a quieter market price.',
      'Nib\'s fence line exposed the wet brass chalk still feeding pilgrim rumors.',
      'You recovered the wet brass chalk as proof before the rumor could harden.',
      'Caldus burned the market gossip so pilgrims would stop paying rumor tax.',
      'The burned chalk revealed claws under the ferry stones.',
      'You mapped the kobold tunnel beneath the ferry chain.',
      'You warded the ferry mouth with bound Echo memory instead of feeding the claws coin or steel.',
      'You hushed the ferry tunnel with stealth and left the kobolds no new story to sell.',
      'You paid the kobolds to leave the ferry silt alone.',
      'You fought the kobolds beneath the ferry chain and cleared the crossing by force.',
      'The ferry silt breach is quiet and the crossing is safe to report.',
      'Caldus sealed the ferry breach report in the pilgrim ledger.',
      'You stood watch at the quiet ferry and read what the crossing still feared.',
      'You exposed the hawker selling false claw rumors at the market.',
      'You invented a new move after the brass smuggler arc closed.',
      'Mara named what pilgrims still fear at the ferry.',
      'You searched the river and mapped the leftover brass buyers.',
      'You cased Nib\'s fence for the last runner gossip.',
      'Caldus told you about the snapped ferry lantern and the empty chains.',
      'You hung a lantern on the ferry hook and left pilgrims a visible crossing.',
      'You left the ferry lantern unlit, keeping the crossing honest but unsettling.',
    ];
    for (const milestone of milestones) {
      expect(translateCs(milestone)).not.toBe(milestone);
    }
  });

  it('keeps waterway tier guidance aligned with the engine', () => {
    expect(translateCs(
      'At the Underground River, guard the crossing once — rogues read claw grease, fighters show steel, clerics bless pilgrims. Use a chip or describe your approach in free text; the engine resolves the class-shaped beat.',
    )).toContain('Použij čip nebo popiš svůj přístup volným textem');
    expect(translateCs(
      'Class-shaped guard beat — rogues read claw grease; chips and free text use the same engine resolution.',
    )).toContain('čipy i volný text používají stejné vyhodnocení enginu');
  });

  it('keeps Chapter One status labels consistent in Czech', () => {
    expect(translateCs('Bell Warden')).toBe('Strážce zvonu');
    expect(translateCs('Learn about the Vault of Echoes')).toBe('Zjisti cestu do Komnaty ozvěn');
    expect(translateCs('Bell quest complete')).toBe('Zvonkový úkol splněn');
    expect(translateCs('Open character sheet')).toBe('Otevřít kartu postavy');
    expect(translateCs('Rest')).toBe('Odpočinout si');
    expect(translateCs('Recover before the next descent')).toBe('Naber síly před dalším sestupem');
    expect(translateCs('Recover before the Bell Warden')).toBe('Naber síly před Strážcem zvonu');
    expect(translateCs(
      'You are still wounded after the last fight. Take a long rest in the Whispering Cellar, then return to the Bell Warden\'s Pit when you are ready.',
    )).toContain('dlouhý odpočinek');
    expect(translateCs('Look around')).toBe('Rozhlédnout se');
    expect(translateCs('You have fallen. The cellar falls quiet around you.'))
      .toBe('Padl jsi. Kolem tebe se sklep ponořil do ticha.');
    expect(translateCs(
      'Each search uses one six-sided die: a 1 brings an enemy; other results may reveal clues, quiet, or 1–4 gold coins. After a fight or escape, your next search is safe. Rejected actions cost no narrator credits.',
    )).toContain('hází');
    expect(translateCs(
      'Action words guide ability checks: strength for force, dexterity for stealth, constitution to endure, intelligence to inspect, wisdom to notice, and charisma to persuade.',
    )).toContain('síla pro silové akce');
  });
  it('localizes Green Hand toll objective prose with variable prices', () => {
    expect(translateDynamicCs(
      'Rell holds a false Green Hand toll at Moonbroken Landing. Ask the price, talk him down, bluff or threaten once, pay 8 gp, or cut the rope.',
    )).toBe(
      'Rell vybírá falešné mýto Zelené ruky na Přístavišti zlomeného měsíce. Zeptej se na cenu, jednou ho přemluv, blafuj nebo pohroz, zaplať 8 zl, nebo přeřízni lano.',
    );
    expect(translateDynamicCs(
      'Rell already refused persuasion at Moonbroken Landing. Pay the 8 gp toll or cut the false toll rope with steel — words will not work again.',
    )).toContain('Zaplať mýto 8 zl');
    expect(translateDynamicCs(
      'Rell names the price without warmth: 8 gp buys silence (camp mercy softens Rell). Say you pay the toll if you agree — or walk away.',
    )).toBe(
      'Rell bez vřelosti jmenuje cenu: 8 zl koupí ticho (milosrdenství v táboře obměkčuje Rella). Řekni, že mýto zaplatíš, pokud souhlasíš — nebo odejdi.',
    );
  });

  it('localizes dynamic continuation prices and payment confirmations', () => {
    expect(translateDynamicCs('Vex names hush gold: 8 gp. Say you pay if you agree.')).toBe(
      'Vex jmenuje cenu za mlčení: 8 zl. Řekni, že zaplatíš, pokud souhlasíš.',
    );
    expect(translateDynamicCs('You count out 8 gp. Vex pockets the hush and orders the north brass wagons stopped.')).toBe(
      'Odpočítáš 8 zl. Vex schová platbu za mlčení a nařídí zastavit severní mosazné vozy.',
    );
    expect(translateDynamicCs('Sera names crate hush: 22 gp. Say you pay if you agree.')).toBe(
      'Sera určí cenu za mlčení u bedny: 22 zl. Řekni, že zaplatíš, pokud souhlasíš.',
    );
    expect(translateDynamicCs('Sera names crate hush without warmth: 22 gp buys the last broken-moon crate (customer rate from the Soft Ledger; camp mercy eases the pier). A real social attempt is DC 15. Say you pay if you agree, investigate the seals, or draw steel.')).toContain('zákaznická sazba');
    expect(translateDynamicCs('Camp heat runs 18 gp. Say you pay if you agree.')).toContain('18 zl');
    expect(translateDynamicCs('The scavengers want 9 gp to leave the silt. Say you pay if you agree.')).toContain('9 zl');
    expect(translateDynamicCs("You count out 22 gp. The captain's second pockets the heat and waves the tents quiet.")).toBe(
      'Odpočítáš 22 zl. Zástupce kapitána schová výpalné a mávne, ať stany ztichnou.',
    );
    expect(translateDynamicCs('Caldus pays a shrine bounty of 16 gp for ending the Green Hand brass war.')).toContain('16 zl');
    expect(translateDynamicCs('You gain 75 XP for closing the Green Hand campaign.')).toBe(
      'Získáváš 75 ZK za uzavření tažení Zelené ruky.',
    );
    expect(translateDynamicCs('You gain 60 XP for resolving the Echo Ward (silenced).')).toBe(
      'Získáváš 60 ZK za vyřešení Ozvěnové stráže (umlčením).',
    );
    expect(translateCs('Study the Echo Ward in the niche — Investigation or Arcana before you touch the glyph trap.')).toBe(
      'Prostuduj Ozvěnovou stráž ve výklenku — Pátrání nebo Mystika, než se dotkneš glyfové pasti.',
    );
    expect(translateCs("Disarm the glyph trap — Dexterity, thieves' tools, or careful magic. Failure may spawn the brass shadow.")).toBe(
      'Zneškodni glyfovou past — Obratnost, zlodějské nářadí nebo opatrná magie. Neúspěch může vyvolat mosazný stín.',
    );
    expect(translateCs('The glyph flared and woke the brass shadow. Finish the fight, then bind the echo to keep the warning or silence it to erase the memory.')).toBe(
      'Glyf vzplál a probudil mosazný stín. Dokonči boj a pak ozvěnu spoutej, aby varování zůstalo, nebo ji umlč a vymaž paměť.',
    );
    expect(translateCs('tamed')).toBe('zneškodněná');
    expect(translateCs('Zkouška (Dexterity) — tvůj pokus dopadne úspěšně.')).toBe(
      'Zkouška (Obratnost) — tvůj pokus dopadne úspěšně.',
    );
    expect(translateCs('Bind the echo to preserve the warning, silence it to erase the memory — or attack if you will not bargain with the haunt.')).toBe(
      'Spoutej ozvěnu a zachovej varování, umlč ji a vymaž paměť — nebo zaútoč, pokud s přízrakem nechceš smlouvat.',
    );
  });

  it('localizes every level-gate travel direction emitted by the planner', () => {
    expect(translateDynamicCs(
      'Travel to the Vault of Echoes toward the Bandit Camp — grow to level 3 before the Bell Warden.',
    )).toBe(
      'Cestuj do Komnaty ozvěn směrem k Táboru loupežníků — zesíl na 3. úroveň před Zvonovým strážcem.',
    );
    expect(translateDynamicCs(
      'Travel to the Sunken Corridor toward the Bandit Camp — grow to level 3 before the Bell Warden.',
    )).toBe(
      'Cestuj do Potopené chodby směrem k Táboru loupežníků — zesíl na 3. úroveň před Zvonovým strážcem.',
    );
    expect(translateDynamicCs(
      'Travel to the Underground River toward the crypt relic — grow to level 3 before the Bell Warden.',
    )).toBe(
      'Cestuj do Podzemní řeky za kryptovou relikvií — zesíl na 3. úroveň před Zvonovým strážcem.',
    );
    expect(translateDynamicCs('Press the Bandit Camp via Sunken Corridor')).toBe(
      'Prozkoumej Tábor loupežníků přes Potopenou chodbu',
    );
    expect(translateDynamicCs('Seek the crypt relic via Underground River')).toBe(
      'Hledej kryptovou relikvii přes Podzemní řeku',
    );
  });

  it('localizes composed Nib fallback objectives after persuasion fails', () => {
    expect(translateDynamicCs(
      'Persuasion failed — bluff Nib, threaten Nib, show proof from the corridor, shrine, or Bandit Camp.',
    )).toBe(
      'Přesvědčování neuspělo — obelži Niba, pohroz Nibovi, ukaž důkaz z chodby, svatyně nebo Tábora loupežníků.',
    );
    expect(translateDynamicCs('Persuasion failed — show proof from the corridor, shrine, or Bandit Camp.')).toBe(
      'Přesvědčování neuspělo — ukaž důkaz z chodby, svatyně nebo Tábora loupežníků.',
    );
    expect(translateCs('Return to the Shrine for proof')).toBe('Vrať se do svatyně pro důkaz');
    expect(translateDynamicCs(
      'Persuasion, bluff, and threat are spent — return to the Shrine, follow the Sunken Corridor, and study the broken-moon brass token before facing Nib again.',
    )).toBe(
      'Přesvědčování, blaf i hrozba jsou vyčerpané — vrať se do svatyně, projdi Potopenou chodbou a prozkoumej mosazný žeton s rozlomeným měsícem, než se k Nibovi znovu postavíš.',
    );
  });

  it('localizes the completed waterway invent lead without an English fallback', () => {
    expect(translateCs(
      "You mapped the runner cache behind Nib's fence — ask Mara what pilgrims still fear, search the river for brass buyers, or keep inventing schemes on Normal; travel chips stay honest.",
    )).toBe(
      'Zmapoval jsi skrýš běžců za Nibovým plotem — zeptej se Mary, čeho se poutníci pořád bojí, hledej na řece kupce mosazi, nebo dál vymýšlej plány v režimu Normal; cestovní čipy zůstávají poctivé.',
    );
  });

  it('localizes refused Green Hand bargain cards with variable prices', () => {
    expect(translateDynamicCs(
      'Sera already refused persuasion and your purse holds only 3 gp — investigate the crate seals or draw steel; the 8 gp hush waits until you have coin.',
    )).toMatch(/Sera už odmítla.*jen 3 zl.*8 zl/);
    expect(translateDynamicCs(
      'Bandit runners already refused a brass deal. Pay 12 gp camp heat or fight — words will not work again.',
    )).toMatch(/Banditští běžci.*12 zl.*bojuj/);
    expect(translateDynamicCs(
      'River scavengers already refused a bargain. Recover seals for Caldus or fight — words will not work again.',
    )).toMatch(/Říční sběrači.*Získej pečeti pro Calduse.*bojuj/);
  });

  it('localizes low-purse Rell objective and optional-lead variants', () => {
    expect(translateDynamicCs(
      'Rell already refused persuasion at Moonbroken Landing. Cut the false toll rope with steel — the 8 gp buy-in waits until you have coin.',
    )).toMatch(/vstupní cena 8 zl počká/);
    expect(translateDynamicCs(
      'Rell already refused persuasion and your purse holds only 2 gp — cut the false toll rope with steel; the 8 gp buy-in waits until you have coin.',
    )).toMatch(/v měšci máš jen 2 zl.*vstupní cena 8 zl/);
  });

  it('localizes optional Chronicle titles and composed lead copy', () => {
    for (const title of [
      'Echo Ward charge',
      'Echo warning charm',
      'Ferry rumormonger',
      'Green Hand brass proof',
      'Green Hand brass war',
      'Pilgrim warning chain',
      'Vault of Echoes',
    ]) {
      expect(translateCs(title), title).not.toBe(title);
    }
    expect(translateCs(
      'You carry proof and the Shrine goods ledger. Confront Nib at the Goblin Market to settle the theft. Present the ledger to Caldus at the Shrine when you are ready.',
    )).toContain('Předlož knihu Caldusovi ve svatyni');
    expect(translateCs(
      'River scavengers already refused a bargain and your purse holds only 3 gp — recover seals for Caldus or draw steel; the 8 gp payoff waits until you have coin.',
    )).toMatch(/Říční sběrači.*jen 3 zl.*odměna 8 zl/);
    expect(translateCs(
      'The Broken Moon Wharf holds Green Hand crate seals under Sera\'s pier mark. Investigate the seals, negotiate, pay hush, or fight — Caldus wants that proof next.',
    )).toMatch(/Molo zlomeného měsíce.*Serinou značkou/);
    expect(translateDynamicCs(
      'Vex already refused persuasion at the North Brass Yard. Investigate the manifests or fight — words will not work again.',
    )).toMatch(/Vex už.*Prozkoumej manifesty.*bojuj/);
    expect(translateCs(
      'Caldus sent you toward Moonbroken Landing — survey the pier for Rell\'s false toll before the Green Hand courier slips away.',
    )).toMatch(/Caldus tě poslal.*Přístavišti zlomeného měsíce/);
    expect(translateCs(
      'Caldus unsealed the route from the shrine. On Play, use the Travel chip to descend into the Vault of Echoes — explore for optional prep before you face the Bell Warden at level 3.',
    )).toMatch(/Caldus odpečetil.*Komnaty ozvěn/);
    expect(translateCs(
      'You traded the ledger to Nib for the shrine bell. Caldus cannot study those pages for Bell Chorus prep.',
    )).toMatch(/Vyměnil jsi účetní knihu.*přípravě na Sbor zvonů/);
  });
});
