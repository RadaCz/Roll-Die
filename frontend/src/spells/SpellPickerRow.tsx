import type { Locale } from '../i18n';
import type { Spell } from '../types';
import { titleCase } from '../components/characterVitals';
import { displaySpellName } from './spellDisplay';
import { spellPickerDamageBadge } from './spellbook';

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

/** Play composer spell sheet row — monogram, subtitle, block reason, chevron. */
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
  const damageBadge = spellPickerDamageBadge(spell);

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
      {damageBadge ? (
        <span className="composer-spell-picker-damage" aria-hidden="true">
          {damageBadge}
        </span>
      ) : null}
      <span className="composer-spell-picker-chevron" aria-hidden="true">
        {selected ? '✓' : '›'}
      </span>
    </button>
  );
}