import { describe, expect, it } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { LocaleProvider, useI18n } from '../i18n';
import { displayEncounterPlannerMonster, displayInventoryLabel } from './gameDisplay';
import { displaySpellRange } from '../spells/spellDisplay';

function csT() {
  localStorage.setItem('app_locale', 'cs');
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(LocaleProvider, null, children);
  const { result } = renderHook(() => useI18n(), { wrapper });
  return result.current.t;
}

describe('first-path Czech copy (login → cellar → corridor)', () => {
  it('localizes browser login labels', () => {
    const t = csT();
    expect(t('Username')).toBe('Uživatelské jméno');
    expect(t('Password')).toBe('Heslo');
    expect(t('Sign in')).toBe('Přihlásit se');
    expect(t('Create account')).toBe('Vytvořit účet');
    expect(t('Sign in')).not.toMatch(/^Sign in$/);
  });

  it('localizes corridor brass-token scene object title and silt state', () => {
    const t = csT();
    const label = t('Brass token stamped with a broken moon');
    expect(label).toMatch(/mosazný žeton/i);
    expect(label).not.toMatch(/Brass token stamped/i);
    expect(t('silt')).toBe('bahno');
    expect(t('silt')).not.toBe('silt');
  });

  it('uses diacritics on Mara corridor arrival line', () => {
    const t = csT();
    const line = t(
      'Mara, a lantern-bearing scavenger, warns that something follows the waterway.',
    );
    expect(line).toMatch(/lucernou/);
    expect(line).toMatch(/že/);
    expect(line).toMatch(/něco kráčí/);
    expect(line).not.toMatch(/ze neco sleduje vodni cestu/);
  });

  it('localizes hero-picker CS strings with diacritics', () => {
    const t = csT();
    expect(t('Ready when you are')).toBe('Až budeš připraven');
    expect(t('QUICK START')).toBe('RYCHLÝ START');
    expect(t('Healer')).toBe('Lékař');
    expect(t('Ready when you are')).not.toMatch(/\bpripraven\b/i);
    expect(t('QUICK START')).not.toMatch(/RYCHLY START/);
    expect(t('Healer')).not.toMatch(/^Lekar$/);
  });

  it('localizes hero creation wizard and first-path hub strings', () => {
    const t = csT();
    expect(t('Home')).toBe('Úvod');
    expect(t('Review')).toBe('Shrnutí');
    expect(t('Campaign')).toBe('Kampaň');
    expect(t('YOU COULD')).toBe('MŮŽEŠ ZKUSIT');
    expect(t('Create a character to begin a campaign.')).toBe('Pro začátek kampaně vytvoř postavu.');
    expect(t('Choose or create an adventurer to track quests.')).toBe(
      'Pro sledování úkolů vyber nebo vytvoř dobrodružce.',
    );
    expect(t('Choose a ready-made adventurer or shape your own from the ground up.')).toMatch(
      /od základu/,
    );
    expect(t('Your campaign')).toBe('Tvoje kampaň');
    expect(t('ROSTER')).toBe('DRUŽINA');
    expect(t('YOUR CHOICES')).toBe('TVOJE ROZHODNUTÍ');
    expect(t('easy')).toBe('lehká');
    expect(t('hard')).toBe('těžká');
    expect(t('guardian')).toBe('Strážce');
    expect(t('duelist')).toBe('Duelista');
    expect(t('archer')).toBe('Lučišník');
    expect(t('scout')).toBe('Zvěd');
    expect(t('warpriest')).toBe('Válečný kněz');
    expect(t('scholar')).toBe('Učenec');
    expect(t('Ranger')).toBe('Hraničář');
    expect(t('Dismiss')).toBe('Zavřít');
    const nibWhy = t(
      'Nib trades in secrets as much as goods — the bell is the proof Caldus needs.',
    );
    expect(nibWhy).toMatch(/obchoduje s tajemstvími/);
    expect(nibWhy).not.toMatch(/obchoduje se tajemstvími/);
  });

  it('localizes play journal fold and quest title with Czech diacritics', () => {
    const t = csT();
    expect(t('Earlier story')).toBe('Dřívější děj');
    expect(t('Earlier story')).not.toMatch(/^Earlier story$/);
    expect(t('Recover the stolen shrine bell')).toBe('Získej ukradený chrámový zvon');
    expect(t('Recover the stolen shrine bell')).toMatch(/Získej/);
    expect(t('Concise')).toBe('Stručně');
    expect(t('YOUR DATA')).toBe('Tvá data');
  });

  it('localizes wizard spells, tools chrome, and settings narrator copy', () => {
    const t = csT();
    expect(t('Cantrips and level-1 magic')).toBe('Triky a kouzla 1. úrovně');
    expect(t('Acid Splash')).toBe('Kyselinový střík');
    expect(t('Sleep')).toBe('Spánek');
    expect(t('Thunderwave')).toBe('Hromová vlna');
    expect(t('Balance an encounter')).toBe('Vyvážit střet');
    expect(t('Search spells, schools or descriptions…')).toMatch(/školy/);
    expect(t('Cantrip')).toBe('Trik');
    expect(t('Guiding Bolt')).toBe('Usměrňující blesk');
    expect(t('Inflict Wounds')).toBe('Zraňující rány');
    expect(t('FIELD GUIDE')).toBe('PRŮVODCE');
    expect(t('Combat balance')).toBe('Vyvazování boje');
    expect(t('ENCOUNTER RATING')).toBe('HODNOCENÍ STŘETU');
    expect(t('Deadly')).toBe('Smrtící');
    expect(t('Choose a tool')).toBe('Vybrat nástroj');
    expect(t('Number of monsters')).toMatch(/Počet nestvůr/);
    expect(t('Manage how each adventure turn is narrated.')).not.toMatch(/vypraví/);
    expect(t('Choose narration quality')).not.toMatch(/vypravení/);
    expect(t('{adjustedXp} adjusted XP · {multiplier}× group multiplier').replace('{adjustedXp}', '50').replace('{multiplier}', '1'))
      .toBe('50 upravených ZK · 1× násobitel skupiny');
    expect(t('You are in the middle of a fight.')).toBe('Právě bojuješ.');
    expect(t('Recent journal')).toBe('Nedávné záznamy');
  });

  it('localizes cellar sealed-panel scene fact and sage background gear', () => {
    const t = csT();
    const sealed = t(
      'A heavy stone panel sits sealed in the wall — cold draft and faint scratches mark the crack.',
    );
    expect(sealed).toMatch(/zapečetěná/);
    expect(sealed).not.toMatch(/heavy stone panel sits sealed/i);
    expect(displayInventoryLabel('ink', 'cs')).toBe('inkoust');
    expect(displayInventoryLabel('quill', 'cs')).toBe('brko');
    expect(displayInventoryLabel('letter from a colleague', 'cs')).toBe('dopis od kolegy');
    expect(displayEncounterPlannerMonster('goblin', 'cs')).toBe('Goblin');
    expect(displayEncounterPlannerMonster('goblin', 'cs')).not.toBe('Gobliní zvěd');
    expect(displayInventoryLabel('holy symbol', 'cs')).toBe('svatý symbol');
    expect(displayInventoryLabel('pouch with 15 gp', 'cs')).toBe('měšec s 15 zl');
    expect(t('+2 + spell level whenever a modeled healing spell restores HP. Aid does not gain this bonus.')).toMatch(/modelované léčivé kouzlo/);
    expect(t('+2 + spell level whenever a modeled healing spell restores HP. Aid does not gain this bonus.')).not.toMatch(/healing spell/);
    expect(t('+2 + spell level whenever a modeled healing spell restores HP. Aid does not gain this bonus.')).toMatch(/Pomoc/);
    expect(t('This class does not cast spells. Fighters and Rogues use weapons and skills instead.')).toBe(
      'Tato třída nečaruje. Bojovníci a zloději bojují zbraněmi a dovednostmi.',
    );
    expect(t('Action: call for divine aid. Success restores you to full HP and turns a current undead foe.')).toMatch(/nemrtvého/);
    expect(t('Scholarly training reveals lore in the Vault of Echoes.')).toMatch(/Komnatě ozvěn/);
    expect(t('Search your spellbook')).toBe('Hledat v grimoáru');
    expect(t('Casting time')).toBe('Doba vyvolávání');
    expect(t('No')).toBe('Ne');
    expect(displaySpellRange('Touch', 'cs')).toBe('Dotek');
    expect(displaySpellRange('120 feet', 'cs')).not.toMatch(/feet/i);
  });

  it('uses diacritics on first-session Caldus and Nib flavor lines', () => {
    const t = csT();
    const caldus = t('A quiet caretaker named Caldus asks you to return a stolen shrine bell.');
    expect(caldus).toMatch(/Tichý správce/);
    expect(caldus).toMatch(/tě prosí/);
    const nib = t('Goblin trader Nib watches from a stall of mismatched charms and stolen bells.');
    expect(nib).toMatch(/plného amuletů/);
    expect(nib).toMatch(/ukradených zvonů/);
  });

  it('localizes the post-Echo pilgrim objective and fought-haunt stakes', () => {
    const t = csT();
    const hint = t(
      'After the Echo Ward, Caldus names what still stirs under the ferry — still the silt-heart, walk the pilgrim watch, and close the river ledger with him at the shrine.',
    );
    expect(hint).toMatch(/bahenní srdce/);
    expect(hint).not.toMatch(/After the Echo Ward|silt-heart|pilgrim watch/i);
    const stakes = t(
      'Steel ended the crypt haunt — muted brass dust in your pack still buys one Stealth advantage.',
    );
    expect(stakes).toMatch(/mosazný prach/);
    expect(stakes).not.toMatch(/Steel ended|Stealth advantage/i);
  });

  it('localizes fought silt-heart overlay hints after Mara names the pulse', () => {
    const t = csT();
    const named = t(
      'The silt-heart foams for steel — listen, or attack what rises from the echo-touched mud.',
    );
    expect(named).toMatch(/Bahenní srdce/);
    expect(named).not.toMatch(/silt-heart|echo-touched/i);
    const slipped = t(
      'The pulse doubled when your first listen slipped — listen again to name what the crypt steel changed, or strike before the remnant climbs.',
    );
    expect(slipped).toMatch(/Tep se zdvojnásobil/);
    expect(slipped).not.toMatch(/bound memory|first listen slipped/i);
  });

  it('localizes Caldus ledger and pilgrim-watch overlay hints after the silt-heart stills', () => {
    const t = csT();
    const report = t(
      'Return to the Shrine of the Forgotten — Caldus closes the river ledger and names how your Echo rite still echoes in the mud.',
    );
    expect(report).toMatch(/Caldus/);
    expect(report).not.toMatch(/river ledger|Echo rite/i);
    const watch = t(
      "In the Sunken Corridor, walk Caldus's pilgrim watch — Survival reads wet chalk and runner gossip before the fence rumor hardens at the Goblin Market.",
    );
    expect(watch).toMatch(/poutnickou hlídku/);
    expect(watch).not.toMatch(/pilgrim watch|wet chalk/i);
  });

  it('localizes ferry-breach overlay hints after Caldus burns the rumor chalk', () => {
    const t = csT();
    expect(t('Scout the ferry silt breach')).toMatch(/přívozu/);
    const hint = t(
      'Travel to the Underground River — listen or search under the ferry chain for the kobold tunnel the burned chalk exposed.',
    );
    expect(hint).toMatch(/Podzemní řece/);
    expect(hint).not.toMatch(/Underground River|kobold tunnel/i);
    expect(t('Reach the ferry crossing via Sunken Corridor')).toMatch(/Potopenou chodbu/);
    expect(t('Ask Mara about the ferry claws')).toMatch(/přívozní drápy/);
    expect(t('Bargain with the tunnel kobolds')).toMatch(/koboldy/);
    expect(t('Fight the tunnel kobolds')).toMatch(/koboldy/);
    const quell = t(
      'Under the ferry chain, deal with the kobolds: bargain, pay them off, or fight — Mara and pilgrim watch change the odds.',
    );
    expect(quell).toMatch(/přívozním řetězem/);
    expect(quell).not.toMatch(/ferry chain|tunnel kobolds|hush/i);
    expect(t('Tell Caldus the ferry is quiet via Sunken Corridor')).toMatch(/Potopenou chodbu/);
    expect(t('Stand watch at the quiet ferry')).toMatch(/tichého přívozu/);
    const watch = t(
      'At the Underground River, guard the crossing once — rogues read claw grease, fighters show steel, clerics bless pilgrims. On Normal, free text lets the narrator braid your class into what you invent.',
    );
    expect(watch).toMatch(/Podzemní řece/);
    expect(watch).not.toMatch(/Underground River|claw grease/i);
    expect(t('Sting the ferry rumormonger')).toMatch(/šiřitele fám/);
    const sting = t(
      'At the Goblin Market, confront the hawker still selling ferry claw rumors after Caldus sealed gossip — class skills apply; rogues at fifth rank read the grease scrape.',
    );
    expect(sting).toMatch(/Gobliním trhu/);
    expect(sting).not.toMatch(/Goblin Market|claw rumors/i);
  });
});