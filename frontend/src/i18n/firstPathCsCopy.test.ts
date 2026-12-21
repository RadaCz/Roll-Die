import { describe, expect, it } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { LocaleProvider, useI18n } from '../i18n';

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

  it('localizes play journal fold and quest title with Czech diacritics', () => {
    const t = csT();
    expect(t('Earlier story')).toBe('Dřívější děj');
    expect(t('Earlier story')).not.toMatch(/^Earlier story$/);
    expect(t('Recover the stolen shrine bell')).toBe('Získej ukradený chrámový zvon');
    expect(t('Recover the stolen shrine bell')).toMatch(/Získej/);
    expect(t('Concise')).toBe('Stručně');
    expect(t('YOUR DATA')).toBe('Tvá data');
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
});