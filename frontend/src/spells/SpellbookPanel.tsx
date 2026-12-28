import { useMemo, useState } from 'react';
import type { Character, Spell } from '../types';
import { useI18n } from '../i18n';
import { SpellSlots } from '../components/characterVitals';
import { titleCase } from '../components/characterVitals';
import { IconChevron } from '../components/characterIcons';
import {
  castBlockReasonKey,
  heroModeledSpellRows,
  heroSpellRows,
  heroSceneUtilitySpellRows,
  heroStoryOnlySpellRows,
  isCasterClass,
  modeledCombatSpells,
  spellEffectModeledForPlay,
  spellEngineKind,
  usesPreparedSpells,
} from './spellbook';
import { SpellDetailSheet } from './SpellDetailSheet';
import { SpellNarrativeOnlyTag } from './SpellNarrativeOnlyTag';
import { SpellSceneUtilityTag } from './SpellSceneUtilityTag';
import { displaySpellName, displaySpellRange } from './spellDisplay';
import {
  SPELLBOOK_SLOTS_NOTE,
  spellCombatTimingHint,
  spellCostLabel,
  spellWorksInPlayLabel,
} from './spellPlayerCopy';

type Props = {
  character: Character;
  spells: Spell[];
  busy?: boolean;
  onCast?: (action: string) => void;
  lastCast?: string;
};

export function SpellbookPanel({ character, spells, busy = false, onCast, lastCast = '' }: Props) {
  const { t, locale } = useI18n();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Spell | null>(null);
  const rows = useMemo(() => heroSpellRows(character, spells), [character, spells]);
  const modeledRows = useMemo(() => heroModeledSpellRows(character, spells), [character, spells]);
  const sceneUtilityRows = useMemo(() => heroSceneUtilitySpellRows(character, spells), [character, spells]);
  const storyRows = useMemo(() => heroStoryOnlySpellRows(character, spells), [character, spells]);
  const modeledReady = useMemo(() => modeledCombatSpells(character, spells), [character, spells]);
  const filterRows = (list: typeof rows) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(({ spell }) =>
      `${spell.name} ${spell.school} ${spell.text}`.toLowerCase().includes(q));
  };
  const filteredModeled = useMemo(() => filterRows(modeledRows), [modeledRows, search]);
  const filteredSceneUtility = useMemo(() => filterRows(sceneUtilityRows), [sceneUtilityRows, search]);
  const filteredStory = useMemo(() => filterRows(storyRows), [storyRows, search]);

  const preparedRows = filteredModeled.filter(row => row.prepared);
  const knownRows = filteredModeled.filter(row => row.known && !row.prepared);
  const spontaneousRows = usesPreparedSpells(character.character_class)
    ? []
    : filteredModeled.filter(row => row.known);

  if (!isCasterClass(character.character_class)) {
    return (
      <div className="spellbook-empty">
        <p>{t('This class does not cast spells. Fighters and Rogues use weapons and skills instead.')}</p>
        <p className="spellbook-empty-hint">{t('Open the Rules tab for ability checks, armor class, and combat basics.')}</p>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="spellbook-empty">
        <p>{t('Your hero has no prepared spells yet. Level up or learn spells through play when the engine grants them.')}</p>
      </div>
    );
  }

  const renderStoryGroup = (title: string, items: typeof rows) => {
    if (!items.length) return null;
    return (
      <section className="spellbook-group spellbook-group-story" aria-label={title}>
        <ul className="spellbook-list">
          {items.map(({ spell, known, prepared }) => (
            <li key={spell.name}>
              <button
                type="button"
                className="spellbook-row catalog-only"
                onClick={() => setSelected(spell)}
              >
                <span className="spellbook-level">{spell.level === 0 ? 'C' : spell.level}</span>
                <span className="spellbook-row-copy">
                  <strong>{displaySpellName(spell.name, locale, t)}</strong>
                  <small>
                    {t(titleCase(spell.school))} · {displaySpellRange(spell.range, locale)}
                  </small>
                </span>
                <span className="spellbook-badges">
                  {prepared && <span className="char-v2-tag prepared">{t('Prepared')}</span>}
                  {known && !prepared && <span className="char-v2-tag">{t('Known')}</span>}
                  <SpellNarrativeOnlyTag />
                </span>
                <IconChevron className="spellbook-row-chevron" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  const renderGroup = (title: string, items: typeof rows) => {
    if (!items.length) return null;
    return (
      <section className="spellbook-group" aria-label={title}>
        <h3 className="spellbook-group-title">{title}</h3>
        <ul className="spellbook-list">
          {items.map(({ spell, known, prepared }) => {
            const block = castBlockReasonKey(character, spell, busy);
            const ready = spellEffectModeledForPlay(character, spell) && block === null;
            const statusLabel = spellWorksInPlayLabel(spell, character, t);
            return (
              <li key={spell.name}>
                <button
                  type="button"
                className={`spellbook-row${ready ? ' ready' : ''}${!spellEffectModeledForPlay(character, spell) ? ' catalog-only' : ''}`}
                  onClick={() => setSelected(spell)}
                >
                  <span className="spellbook-level">{spell.level === 0 ? 'C' : spell.level}</span>
                  <span className="spellbook-row-copy">
                    <strong>{displaySpellName(spell.name, locale, t)}</strong>
                    <small>
                      {t(titleCase(spell.school))} · {displaySpellRange(spell.range, locale)}
                    </small>
                  </span>
                  <span className="spellbook-badges">
                    {prepared && <span className="char-v2-tag prepared">{t('Prepared')}</span>}
                    {known && !prepared && <span className="char-v2-tag">{t('Known')}</span>}
                    <span className="char-v2-tag">{spellCostLabel(spell, t, character)}</span>
                    {statusLabel && (
                      <span className="char-v2-tag warn">{statusLabel}</span>
                    )}
                    {spellCombatTimingHint(spell, t) && (
                      <span className="char-v2-tag">{spellCombatTimingHint(spell, t)}</span>
                    )}
                    {ready && <span className="char-v2-tag prepared">{t('Ready now')}</span>}
                  </span>
                  <IconChevron className="spellbook-row-chevron" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  const renderSceneUtilityGroup = (title: string, items: typeof rows) => {
    if (!items.length) return null;
    return (
      <section className="spellbook-group spellbook-group-scene-utility" aria-label={title}>
        <h3 className="spellbook-group-title">{title}</h3>
        <ul className="spellbook-list">
          {items.map(({ spell, known, prepared }) => (
            <li key={spell.name}>
              <button
                type="button"
                className="spellbook-row catalog-only"
                onClick={() => setSelected(spell)}
              >
                <span className="spellbook-level">{spell.level === 0 ? 'C' : spell.level}</span>
                <span className="spellbook-row-copy">
                  <strong>{displaySpellName(spell.name, locale, t)}</strong>
                  <small>{t(titleCase(spell.school))} · {displaySpellRange(spell.range, locale)}</small>
                </span>
                <span className="spellbook-badges">
                  {prepared && <span className="char-v2-tag prepared">{t('Prepared')}</span>}
                  {known && !prepared && <span className="char-v2-tag">{t('Known')}</span>}
                  <SpellSceneUtilityTag />
                </span>
                <IconChevron className="spellbook-row-chevron" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <div className="spellbook-panel">
      <div className="spellbook-slots-card">
        <p className="spellbook-slots-label">{t('Spell slots')}</p>
        <strong><SpellSlots character={character} t={t} /></strong>
        <p className="spellbook-slots-note">
          {t(SPELLBOOK_SLOTS_NOTE)}
        </p>
        {modeledReady.length > 0 && (
          <p className="spellbook-slots-note">
            {t('Ready now')}: {modeledReady.map(s => displaySpellName(s.name, locale, t)).join(', ')}
          </p>
        )}
      </div>
      <input
        className="form-input"
        value={search}
        onChange={event => setSearch(event.target.value)}
        placeholder={t('Search your spellbook…')}
        aria-label={t('Search your spellbook')}
      />
      {usesPreparedSpells(character.character_class) ? (
        <>
          {renderGroup(t('Prepared spells'), preparedRows)}
          {renderGroup(t('Known spells'), knownRows)}
        </>
      ) : (
        renderGroup(t('Castable spells'), spontaneousRows.length ? spontaneousRows : filteredModeled)
      )}
      {renderSceneUtilityGroup(t('Scene utilities'), filteredSceneUtility)}
      {filteredStory.length > 0 ? (
        <details className="spellbook-story-details">
          <summary>{t('Story-only catalog')} ({filteredStory.length})</summary>
          {renderStoryGroup(t('Story-only catalog'), filteredStory)}
        </details>
      ) : null}
      {!filteredModeled.length && !filteredSceneUtility.length && !filteredStory.length && (
        <p className="empty-note">{t('No spells match that search.')}</p>
      )}
      {selected && (
        <SpellDetailSheet
          spell={selected}
          character={character}
          busy={busy}
          lastCast={lastCast}
          onClose={() => setSelected(null)}
          onCast={action => {
            if (onCast) onCast(action);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
