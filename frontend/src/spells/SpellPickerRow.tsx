import type { Locale } from '../i18n';
import type { Spell } from '../types';
import { titleCase } from '../components/characterVitals';
import { displaySpellName } from './spellDisplay';

type Translate = (key: string) => string;

type Props = {
  spell: Spell;
  locale: Locale;
  t: Translate;
  selected?: boolean;
  disabled?: boolean;
  blockMessage?: string | null;
  onPick: () => void;
};

/** Shared row pattern: level monogram, title, school/level subtitle, chevron (competitor IA on Roll&Die chrome). */
export function SpellPickerRow({
  spell,
  locale,
  t,
  selected = false,
  disabled = false,
  blockMessage = null,
  onPick,
}: Props) {
  const levelLabel = spell.level === 0 ? t('Cantrip') : t(`Level ${spell.level}`);
  const subtitle = `${levelLabel} · ${t(titleCase(spell.school))}`;

  return (
    <button
      type="button"
      className={[
        'composer-spell-picker-row',
        selected ? 'selected' : '',
        disabled ? 'blocked' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      disabled={disabled}
      onClick={onPick}
    >
      <span className="composer-spell-picker-level" aria-hidden="true">
        {spell.level === 0 ? 'C' : spell.level}
      </span>
      <span className="composer-spell-picker-copy">
        <strong>{displaySpellName(spell.name, locale, t)}</strong>
        <small>{subtitle}</small>
        {blockMessage ? <span className="composer-spell-picker-block">{blockMessage}</span> : null}
      </span>
      <span className="composer-spell-picker-chevron" aria-hidden="true">
        ›
      </span>
    </button>
  );
}