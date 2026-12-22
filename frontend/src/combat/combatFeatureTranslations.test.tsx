import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleProvider, useI18n } from '../i18n';

function wrapper({ children }: { children: ReactNode }) {
  return <LocaleProvider>{children}</LocaleProvider>;
}

afterEach(() => {
  localStorage.removeItem('app_locale');
});

describe('combat class-feature translations', () => {
  it('keeps the live Rogue and Cleric combat descriptions in Czech', () => {
    localStorage.setItem('app_locale', 'cs');
    const { result } = renderHook(() => useI18n(), { wrapper });

    expect(result.current.t('Cunning Action: gain movement equal to your speed (bonus action).'))
      .toBe('Lestný tah: získáš pohyb ve výši své rychlosti (bonusová akce).');
    expect(result.current.t('Bonus action: move without provoking opportunity attacks this turn.'))
      .toBe('Bonusová akce: pohyb do konce tahu nevyvolá útoky příležitosti.');
    expect(result.current.t('Bonus action: Stealth to gain advantage for Sneak Attack.'))
      .toBe('Bonusová akce: Plížení ti dá výhodu pro Kradmý útok.');
    expect(result.current.t('Channel Divinity: heal using your Life domain pool (5 × level HP).'))
      .toBe('Kanál božství: léč se zásobou Domény života (5 × úroveň ŽP).');
    expect(result.current.t('Dash')).toBe('Sprint');
    expect(result.current.t('Preserve Life')).toBe('Zachovat život');
    expect(result.current.t('Turn Undead')).toBe('Obrátit nemrtvé');
    expect(result.current.t('Channel Divinity')).toBe('Kanál božství');
    expect(result.current.t('Attack ×2')).toBe('Útok ×2');
    expect(result.current.t('No spell slots remaining.')).toBe('Došly ti sloty kouzel.');
    expect(result.current.t('No spells you can cast right now — try End turn or a bonus action.'))
      .toBe('Teď nemůžeš seslat žádné kouzlo — zkus Ukončit tah nebo bonusovou akci.');
    expect(result.current.t('Target is out of spell range.')).toBe('Cíl je mimo dosah kouzla.');
  });

  it('does not alter the English combat contract', () => {
    localStorage.setItem('app_locale', 'en');
    const { result } = renderHook(() => useI18n(), { wrapper });

    expect(result.current.t('Cunning Action: Stealth to gain advantage for Sneak Attack.'))
      .toBe('Cunning Action: Stealth to gain advantage for Sneak Attack.');
  });
});
