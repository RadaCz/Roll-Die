import { describe, expect, it } from 'vitest';
import { presentJournalAction, presentJournalActionLabel } from './journalActionPresent';
import { translateCs } from '../i18n';

describe('presentJournalAction', () => {
  it('localizes explore/search with location', () => {
    expect(presentJournalAction('search The Forgotten Crypt', 'cs')).toBe('Prohledat: Zapomenutá krypta');
    expect(presentJournalAction('search The Underground River', 'cs')).toMatch(/Podzemní řeka/);
  });

  it('localizes rest and attack', () => {
    expect(presentJournalAction('rest', 'cs')).toBe('Odpočinek');
    expect(presentJournalAction('attack Kobold skirmisher', 'cs')).toMatch(/Koboldí záškodník/);
  });

  it('localizes Chapter One investigation actions in the journal', () => {
    expect(presentJournalAction('inspect the wet footprints', 'cs')).toBe('Prozkoumat mokré stopy');
    expect(presentJournalAction('study the wet footprints', 'cs')).toBe('Prozkoumat mokré stopy');
    expect(presentJournalAction('inspect the brass token in the silt', 'cs')).toBe(
      'Prozkoumat mosazný žeton v bahně',
    );
  });

  it('passes through EN', () => {
    expect(presentJournalAction('search The Forgotten Crypt', 'en')).toBe('search The Forgotten Crypt');
  });

  it('localizes travel to multi-word shrine destinations', () => {
    expect(presentJournalAction('reveal the waterway stalker with Light', 'cs')).toBe(
      'Odhalit vodního otravce Světlem',
    );
    expect(presentJournalAction('travel to The Shrine of the Forgotten', 'cs')).toBe(
      'Cesta: Svatyně zapomenutých',
    );
  });

  it('localizes Caldus talk and toll actions in Czech', () => {
    expect(presentJournalAction('talk to Caldus about the Bell Warden', 'cs')).toBe(
      'Promluvit s Caldusem o Strážci zvonu',
    );
    expect(presentJournalAction('ask Caldus about the green hand tolls', 'cs')).toBe(
      'Zeptat se Calduse na mýto Zelené ruky',
    );
    expect(presentJournalAction('pay the green hand toll', 'cs')).toBe('Zaplatit mýto Zelené ruky');
    expect(presentJournalAction('second wind', 'cs')).toBe('Druhý dech');
    expect(presentJournalAction('action surge', 'cs')).toBe('Akční vlna');
    expect(presentJournalAction('cestovat do Tábora banditů', 'cs')).toBe('Cesta: Tábor loupežníků');
    expect(presentJournalAction('cestovat do Potopené chodby', 'cs')).toBe('Cesta: Potopená chodba');
    expect(presentJournalAction('cestovat na Gobliní trh', 'cs')).toBe('Cesta: Gobliní trh');
    expect(presentJournalAction('cestovat k Podzemní řece', 'cs')).toBe('Cesta: Podzemní řeka');
    expect(presentJournalAction('persuade Rell to drop the toll', 'cs')).toBe(
      'Přesvědčit Rella, ať pustí mýto',
    );
    expect(presentJournalAction('search the crate seals', 'cs')).toBe('Prohlédnout pečeti na bedně');
    expect(presentJournalAction('search the brass manifests', 'cs')).toBe('Prohledat mosazné manifesty');
    expect(presentJournalAction('persuade Vex to stop the brass wagons', 'cs')).toBe('Přesvědčit Vexe, ať zastaví mosazné vozy');
    expect(presentJournalAction('bind the Echo Ward', 'cs')).toBe('Svázat Ozvěnovou stráž');
    expect(presentJournalAction('Zvyš Síla o 2', 'cs')).toBe('Zvyš Sílu o 2');
    expect(presentJournalAction('ask about crate hush price', 'cs')).toBe(
      'Zeptat se na cenu za umlčení bedny',
    );
    expect(presentJournalAction('zeptat se na crate hush price', 'cs')).toBe(
      'Zeptat se na cenu za umlčení bedny',
    );
    expect(presentJournalAction('claim the pilgrim favor', 'cs')).toBe(
      'Vyzvednout poutnický dar u Nibova stánku',
    );
    expect(presentJournalAction('ask Nib about the shrine bell; bluff', 'cs')).toBe(
      'Zeptat se Niba na chrámovém zvonu — blafovat',
    );
    expect(presentJournalAction('talk to Caldus about the vault of echoes', 'cs')).toBe(
      'Promluvit s Caldusem o Komnatě ozvěn',
    );
    expect(presentJournalAction("talk to Caldus about the Warden's tolls", 'cs')).toBe(
      'Promluvit s Caldusem o mýtu Strážce',
    );
  });
});

describe('presentJournalActionLabel', () => {
  const csTalk = (key: string) => {
    const labels: Record<string, string> = {
      'Talk to Caldus about the shrine bell': 'Promluvit s Caldusem o chrámovém zvonu',
      'Ask Mara about the brass token': 'Zeptat se Mary na mosazný žeton',
    };
    return labels[key] ?? key;
  };

  it('falls back to catalog labels for talk commands', () => {
    expect(
      presentJournalActionLabel('talk to Caldus about the shrine bell', 'cs', csTalk),
    ).toBe('Promluvit s Caldusem o chrámovém zvonu');
  });

  it('uses travel presenter without t()', () => {
    expect(
      presentJournalActionLabel('travel to The Goblin Market', 'cs', csTalk),
    ).toBe('Cesta: Gobliní trh');
  });

  const enIdentity = (key: string) => key;

  it('uses catalog chip labels and title case for English journal actions', () => {
  const enCatalog = (key: string) => {
    const labels: Record<string, string> = {
      'Inspect the stone panel': 'Inspect the stone panel',
      'Talk to Mara': 'Talk to Mara',
    };
    return labels[key] ?? key;
  };
    expect(
      presentJournalActionLabel('inspect the stone panel', 'en', enIdentity),
    ).toBe('Inspect the stone panel');
    expect(
      presentJournalActionLabel('talk to Mara', 'en', enCatalog),
    ).toBe('Talk to Mara');
    expect(
      presentJournalActionLabel('work the panel mechanism', 'en', (key) =>
        key === 'Work the panel mechanism' ? 'Work the panel mechanism' : key,
      ),
    ).toBe('Work the panel mechanism');
  });

  it('prefers the authored catalog label over an English topic fallback', () => {
    expect(
      presentJournalActionLabel('ask Mara about the brass token', 'cs', translateCs),
    ).toBe('Zeptat se Mary na mosazný žeton');
  });

  it.each([
    ['talk to Caldus about the Bell Warden', 'Řekni Caldusovi, že Strážce padl'],
    ['talk to Caldus about the vault of echoes', 'Zeptat se Calduse na Komnatu ozvěn'],
    ['talk to Caldus about the bandit ledger', 'Předložit Caldusovi banditský doklad'],
    ['talk to Caldus about the brass manifests', 'Ukázat Caldusovi mosazné manifesty'],
    ['talk to Caldus about the crate seals', 'Ukázat Caldusovi pečeti beden zlomeného měsíce'],
    ['talk to Caldus about the river seals', 'Ukázat Caldusovi pečetě z říčního nánosu'],
    ['talk to Caldus about the silt-heart stilled', 'Řekni Caldusovi, že bahenní srdce utichlo'],
    ['talk to Caldus about ending the Green Hand brass war', 'Uzavři válku Zelené ruky s Caldusem'],
    ['talk to Caldus about the Echo Ward', 'Zeptej se Calduse na Ozvěnovou stráž'],
    ['ask Caldus about the green hand tolls', 'Zeptej se Calduse na mýtné Zelené ruky'],
    ['ask Caldus about the market brass rumor', 'Zeptej se Calduse na tržní mosazné klepy'],
    ['ask Caldus about the vault tag', 'Zeptat se Calduse na štítek z Komnaty'],
    ['tell Caldus how you quelled the ferry silt breach', 'Řekni Caldusovi, že přívoz ztichl'],
    ['ask Caldus about the snapped ferry lantern', 'Zeptat se Calduse na zlomenou přívozní lucernu'],
    ['tell Caldus pilgrims can walk without a lantern', 'Říct Caldusovi, že poutníci můžou jít bez lucerny'],
    ['ask Caldus about the kobold threat under the ferry stones', 'Zeptej se Calduse na přívozní hrozbu'],
    ['ask Nib about the shrine bell; persuade', 'Přesvědčit Niba'],
    ['ask Nib about the shrine bell; bluff', 'Obelhat Niba'],
    ['ask Nib about the shrine bell; threaten', 'Zastrašit Niba'],
    ['trade the Shrine goods ledger to Nib for the shrine bell', 'Vyměnit banditskou účetní knihu za chrámový zvon'],
    ['confront Nib with the broken-moon brass token', 'Konfrontovat Niba žetonem zlomeného měsíce'],
    ['present the Echo warning charm', 'Předložit Caldusovi varovný amulet ozvěny'],
    ['ask about the pilgrim hush', 'Předat poutnický znak ticha u účetní knihy'],
    ['talk to Mara about the river crossing', 'Promluvit s Marou o přechodu řeky'],
  ])('keeps the journal action aligned with the authored chip for %s', (action, expected) => {
    expect(presentJournalActionLabel(action, 'cs', translateCs)).toBe(expected);
  });
});
