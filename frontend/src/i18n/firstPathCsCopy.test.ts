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
});