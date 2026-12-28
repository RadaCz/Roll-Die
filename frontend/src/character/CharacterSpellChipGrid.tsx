import type { Character } from '../types';
import type { Locale } from '../i18n';
import { titleCase } from '../components/characterVitals';
import { displaySpellName } from '../spells/spellDisplay';
import { castBlockReasonKey, type HeroSpellRow } from '../spells/spellbook';
import { spellCostLabel, spellWorksInPlayLabel } from '../spells/spellPlayerCopy';

type Translate = (key: string) => string;

type Props = {
  title: string;
  rows: HeroSpellRow[];
  character: Character;
  locale: Locale;
  t: Translate;
};

/** Competitor-style Cantrips / Known spell chip groups on Character (matrix row 4). */
export function CharacterSpellChipGrid({ title, rows, character, locale, t }: Props) {
  if (!rows.length) return null;

  return (
    <div className="char-v2-spell-chip-group">
      <h3 className="char-v2-subsection-title">{title}</h3>
      <ul className="char-v2-spell-chip-grid" role="list" aria-label={title}>
        {rows.map(row => {
          const block = castBlockReasonKey(character, row.spell, false);
          const ready = block === null;
          const cost = spellCostLabel(row.spell, t, character);
          const name = displaySpellName(row.spell.name, locale, t);
          const statusLabel = ready
            ? t('Ready now')
            : spellWorksInPlayLabel(row.spell, character, t) || t('Not ready');
          const levelLabel = row.spell.level === 0
            ? t('Cantrip')
            : `${t('Level')} ${row.spell.level}`;
          const schoolLabel = t(titleCase(row.spell.school));
          const accessibleLabel = `${name} — ${statusLabel} — ${cost}`;
          return (
            <li key={row.spell.name} aria-label={accessibleLabel}>
              <span
                className={[
                  'char-v2-spell-chip',
                  ready ? 'ready' : 'muted',
                  row.prepared ? 'prepared' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={accessibleLabel}
              >
                <span className="char-v2-spell-chip-level" aria-hidden="true">
                  {row.spell.level === 0 ? 'C' : row.spell.level}
                </span>
                <span className="char-v2-spell-chip-copy">
                  <span className="char-v2-spell-chip-name">{name}</span>
                  <span className="char-v2-spell-chip-subtitle">{levelLabel} · {schoolLabel}</span>
                </span>
                <span className="char-v2-spell-chip-meta">
                  {row.prepared ? (
                    <span className="char-v2-spell-chip-badge prepared">{t('Prepared')}</span>
                  ) : row.known ? (
                    <span className="char-v2-spell-chip-badge">{t('Known')}</span>
                  ) : null}
                  <span className={`char-v2-spell-chip-status${ready ? ' ready' : ''}`}>
                    {statusLabel}
                  </span>
                  <span className="char-v2-spell-chip-cost tabular-nums">{cost}</span>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
