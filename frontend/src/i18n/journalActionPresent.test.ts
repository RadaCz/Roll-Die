import { describe, expect, it } from 'vitest';
import { presentJournalAction, presentJournalActionLabel } from './journalActionPresent';

describe('presentJournalAction', () => {
  it('localizes explore/search with location', () => {
    expect(presentJournalAction('search The Forgotten Crypt', 'cs')).toBe('Prohledat: Zapomenutá krypta');
    expect(presentJournalAction('search The Underground River', 'cs')).toMatch(/Podzemní řeka/);
  });

  it('localizes rest and attack', () => {
    expect(presentJournalAction('rest', 'cs')).toBe('Odpočinek');
    expect(presentJournalAction('attack Kobold skirmisher', 'cs')).toMatch(/Koboldí záškodník/);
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
  });
});

describe('presentJournalActionLabel', () => {
  const csTalk = (key: string) =>
    key === 'Talk to Caldus about the shrine bell' ? 'Promluvit s Caldusem o chrámovém zvonu' : key;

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
});
