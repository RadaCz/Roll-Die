import type { Locale } from '../i18n';
import type { Character, Spell } from '../types';
import { titleCase } from '../components/characterVitals';
import { displaySpellDescription, displaySpellName } from './spellDisplay';
import { spellPickerDamageBadge } from './spellbook';
import { spellCombatTimingHint, spellPickerSlotBadge } from './spellPlayerCopy';

type Translate = (key: string) => string;

type Props = {
  spell: Spell;
  character?: Character;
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
  character,
  locale,
  t,
  selected = false,
  disabled = false,
  blockMessage = null,
  onPick,
}: Props) {
  const levelLabel = spell.level === 0 ? t('Cantrip') : t(`Level ${spell.level}`);
  const schoolLabel = t(titleCase(spell.school));
  const description = displaySpellDescription(spell.name, spell.text, locale);
  const timingHint = spellCombatTimingHint(spell, t);
  const subtitle = timingHint
    ? `${levelLabel} · ${schoolLabel} · ${timingHint}`
    : `${levelLabel} · ${schoolLabel}`;
  const slotBadge = spellPickerSlotBadge(spell, t, character);
  const damageBadge = spellPickerDamageBadge(spell, character);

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
        {description ? <span className="composer-spell-picker-detail">{description}</span> : null}
        {blockMessage ? <span className="composer-spell-picker-block">{blockMessage}</span> : null}
      </span>
      {slotBadge || damageBadge ? (
        <span className="composer-spell-picker-meta" aria-hidden="true">
          {slotBadge ? <span className="composer-spell-picker-slot">{slotBadge}</span> : null}
          {damageBadge ? <span className="composer-spell-picker-damage">{damageBadge}</span> : null}
        </span>
      ) : null}
      <span className="composer-spell-picker-chevron" aria-hidden="true">
        {selected ? '✓' : '›'}
      </span>
    </button>
  );
}
