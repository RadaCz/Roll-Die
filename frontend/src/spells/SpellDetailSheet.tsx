import type { Character, Spell } from '../types';
import { useI18n } from '../i18n';
import { titleCase } from '../components/characterVitals';
import {
  buildCastAction,
  castBlockReasonKey,
  CAST_BLOCK_MESSAGES,
  spellEffectModeledForPlay,
  spellCreationSupport,
  spellEngineKind,
} from './spellbook';
import { SpellNarrativeOnlyTag } from './SpellNarrativeOnlyTag';
import { SpellSceneUtilityTag } from './SpellSceneUtilityTag';
import { displaySpellCastingTime, displaySpellDescription, displaySpellName, displaySpellRange } from './spellDisplay';
import { spellEffectSupportLine } from './spellPlayerCopy';

const KIND_LABEL: Record<string, string> = {
  attack: 'Attack spell',
  healing: 'Healing',
  save: 'Saving throw',
  utility: 'Utility',
  unsupported: 'Not modeled',
};

export function SpellDetailSheet({
  spell,
  character,
  busy,
  lastCast,
  onClose,
  onCast,
}: {
  spell: Spell;
  character: Character;
  busy?: boolean;
  lastCast?: string;
  onClose: () => void;
  onCast: (action: string) => void;
}) {
  const { t, locale } = useI18n();
  const block = castBlockReasonKey(character, spell, Boolean(busy));
  const blockMessage = block ? t(CAST_BLOCK_MESSAGES[block]) : null;
  const kind = spellEngineKind(spell, character);
  const action = buildCastAction(character, spell.name);
  const canCast = block === null;
  const sceneUtilityUnavailable = spellCreationSupport(spell) === 'scene_utility'
    && !spellEffectModeledForPlay(character, spell);

  return (
    <div className="inventory-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="spell-detail-title" onClick={() => !busy && onClose()}>
      <div className="inventory-detail-card spell-detail-card" onClick={event => event.stopPropagation()}>
        <p className="spellbook-detail-eyebrow">{spell.level === 0 ? t('Cantrip') : `${t('Level')} ${spell.level}`}</p>
        <h2 id="spell-detail-title">
          {displaySpellName(spell.name, locale, t)}
          {sceneUtilityUnavailable ? (
            <>
              {' '}
              <SpellSceneUtilityTag className="char-v2-tag info spell-detail-tag" />
            </>
          ) : !spellEffectModeledForPlay(character, spell) && (
            <>
              {' '}
              <SpellNarrativeOnlyTag className="char-v2-tag warn spell-detail-tag" />
            </>
          )}
        </h2>
        <p className="char-v2-item-type">{t(titleCase(spell.school))} · {displaySpellRange(spell.range, locale)}</p>
        <dl className="spell-detail-meta">
          <div><dt>{t('Type in Doupě Draka')}</dt><dd>{t(KIND_LABEL[kind])}</dd></div>
          <div><dt>{t('SRD description')}</dt><dd>{displaySpellDescription(spell.name, spell.text || t('No description in the reference yet.'), locale)}</dd></div>
          <div>
            <dt>{t('In this game')}</dt>
            <dd>{spellEffectSupportLine(spell, t, character)}</dd>
          </div>
          {spell.level > 0 && (
            <div><dt>{t('Slot cost')}</dt><dd>{t('Level')} {spell.level}</dd></div>
          )}
          {spell.concentration !== undefined && (
            <div><dt>{t('Concentration')}</dt><dd>{spell.concentration ? t('Yes') : t('No')}</dd></div>
          )}
          {spell.casting_time && (
            <div><dt>{t('Casting time')}</dt><dd>{displaySpellCastingTime(spell.casting_time, locale, t)}</dd></div>
          )}
        </dl>
        {blockMessage && <p className="spellbook-block-reason" role="status">{blockMessage}</p>}
        <div className="inventory-detail-actions">
          {onCast && (
            <button
              type="button"
              className="primary"
              disabled={!canCast}
              aria-busy={busy && lastCast === action ? true : undefined}
              onClick={() => onCast(action)}
            >
              {busy && lastCast === action ? t('Sending your action…') : t('Cast this spell')}
            </button>
          )}
          <button type="button" className="ghost" disabled={busy} onClick={onClose}>{t('Close')}</button>
        </div>
      </div>
    </div>
  );
}
