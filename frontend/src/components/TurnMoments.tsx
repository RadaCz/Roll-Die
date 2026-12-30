import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { AbilityScoreImprovementFact, LevelUpNotice } from '../game/turnMoments';
import {
  shouldReleaseRetainForVictoryJournal,
  type CombatVictoryRewards,
} from '../combat/combatOutcome';
import type { Character, Spell } from '../types';
import {
  ABILITY_KEYS,
  ABILITY_LABEL_KEYS,
  abilityModifier,
  type AbilityKey,
} from '../character/characterSheet';
import { classFeatureLines } from '../character/classFeatures';
import { displayCreature, presentEngineEventLine } from '../i18n/gameDisplay';
import { displaySpellDescription, displaySpellName } from '../spells/spellDisplay';
import { ShareButton } from './ShareButton';
import { campaignSpineProgress } from '../questProgress';
import {
  buildLevelUpShareMessage,
  buildDeathCardMessage,
  buildHardcoreDeathMessage,
  buildVictoryCardMessage,
  buildRunSummaryMessage,
} from '../share/adventureShare';

export type { LevelUpNotice };

const ABILITY_CHOICE_HINT_KEYS: Record<AbilityKey, string> = {
  strength: 'Melee force',
  dexterity: 'Agility and reflexes',
  constitution: 'Health and endurance',
  intelligence: 'Knowledge',
  wisdom: 'Perception and will',
  charisma: 'Social influence',
};

export function LevelUpModal({
  notice,
  character,
  busy,
  choiceSaving,
  spells = [],
  onChoose,
  onDismiss,
}: {
  notice: LevelUpNotice | null;
  character: Character;
  busy: boolean;
  choiceSaving: boolean;
  spells?: Spell[];
  onChoose: (action: string) => void;
  onDismiss: () => void;
}) {
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<'focused' | 'balanced'>('focused');
  const [selected, setSelected] = useState<AbilityKey[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedSpells, setSelectedSpells] = useState<string[]>([]);
  const choicePending = character.pending_ability_score_improvement === true;
  const expertisePending = character.pending_expertise_choice === true;
  const spellChoicePending = character.pending_spell_choice === true;
  const spellChoiceOptions = character.pending_spell_choice_options?.length
    ? character.pending_spell_choice_options
    : notice?.spellChoiceOptions ?? [];
  const spellChoiceCount = character.pending_spell_choice_count || notice?.spellChoiceCount || 2;
  const spellChoiceLabel = spellChoiceCount === 1
    ? t('Choose one spell for your spellbook.')
    : t('Choose two spells for your spellbook.');
  const spellChoiceProgressLabel = spellChoiceCount === 1
    ? t('Choose one spell.')
    : t('Choose two different spells.');
  const spellChoiceIdentity = `${spellChoicePending ? 'pending' : 'idle'}:${spellChoiceCount}:${spellChoiceOptions.join('\u0001')}`;
  const spellReference = new Map(spells.map(spell => [spell.name, spell]));
  const level = notice?.level ?? character.level;
  const shareMessage = buildLevelUpShareMessage(character, level);
  const classFeatures = notice?.classFeatures?.map(feature => t(feature)) ?? [];
  const classFeaturesDeferred = notice?.classFeaturesDeferred?.map(feature => t(feature)) ?? [];
  const deferredFeatureLine = classFeaturesDeferred.length > 0
    ? t('Not modeled in this alpha: {list}.').replace('{list}', classFeaturesDeferred.join(', '))
    : null;
  const newSpells = notice?.newSpells?.map(spell => displaySpellName(spell, locale, t)) ?? [];
  const spellAcquisitionCopy = notice?.spellAcquisitionMode === 'spellbook'
    ? 'New spells added to your spellbook: {list}.'
    : notice?.spellAcquisitionMode === 'prepared'
      ? 'New spells prepared: {list}.'
      : notice?.spellAcquisitionMode === 'known'
        ? 'New spells learned: {list}.'
        : 'New spells learned or prepared: {list}.';
  const pendingFollowUpChoice = character.pending_ability_score_improvement
    ? t('After this, choose how to use your two ability points.')
    : character.pending_expertise_choice
      ? t('After this, choose two more Expertise skills.')
      : null;
  const choiceScreenFeatures = notice?.classFeatures
    ?.filter(feature => feature !== 'Ability Score Improvement (choose +2 or +1/+1)')
    .map(feature => t(feature)) ?? [];
  const modeledFeatureLines = classFeatureLines(character, value => value);
  const gainedFeatureDetails = notice?.classFeatures
    ?.map(feature => {
      const baseFeature = feature.split(' (', 1)[0].trim();
      const line = modeledFeatureLines
        .find(candidate => candidate.label === baseFeature || feature.startsWith(`${candidate.label} (`));
      if (!line || (!line.detail && !line.status)) return null;
      return {
        label: t(line.label),
        detail: line.detail ? t(line.detail) : null,
        status: line.status ? t(line.status) : null,
      };
    })
    .filter((line): line is { label: string; detail: string | null; status: string | null } => line !== null) ?? [];
  const gainedFeatureDetailsBlock = gainedFeatureDetails.length > 0 ? (
    <div className="level-up-feature-details" role="region" aria-label={t('How the new abilities work')}>
      <p className="turn-moment-feature-heading">{t('How the new abilities work')}</p>
      <ul>
        {gainedFeatureDetails.map(feature => (
          <li key={feature.label}>
            <strong>{feature.label}</strong>
            {feature.detail ? ` — ${feature.detail}` : null}
            {feature.status ? <span className="turn-moment-feature-status">{feature.status}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  const changeMode = (nextMode: 'focused' | 'balanced') => {
    if (mode === nextMode) return;
    setMode(nextMode);
    setSelected([]);
  };

  const toggleAbility = (ability: AbilityKey) => {
    setSelected(current => {
      if (current.includes(ability)) return current.filter(item => item !== ability);
      const maxSelected = mode === 'focused' ? 1 : 2;
      return current.length >= maxSelected ? current : [...current, ability];
    });
  };

  const scoreLimit = mode === 'focused' ? 18 : 19;
  const expectedChoices = mode === 'focused' ? 1 : 2;
  const canApply = choicePending
    && !choiceSaving
    && selected.length === expectedChoices
    && selected.every(ability => (character.abilities[ability] ?? 10) <= scoreLimit);

  const submitChoice = () => {
    if (!canApply || busy) return;
    const names: Record<AbilityKey, string> = locale === 'cs'
      ? {
          strength: 'Sílu',
          dexterity: 'Obratnost',
          constitution: 'Odolnost',
          intelligence: 'Inteligence',
          wisdom: 'Moudrost',
          charisma: 'Charisma',
        }
      : {
          strength: 'Strength',
          dexterity: 'Dexterity',
          constitution: 'Constitution',
          intelligence: 'Intelligence',
          wisdom: 'Wisdom',
          charisma: 'Charisma',
        };
    const action = mode === 'focused'
      ? `${locale === 'cs' ? 'Zvyš' : 'Improve'} ${names[selected[0]]} ${locale === 'cs' ? 'o 2' : 'by 2'}`
      : `${locale === 'cs' ? 'Zvyš' : 'Improve'} ${names[selected[0]]} ${locale === 'cs' ? 'a' : 'and'} ${names[selected[1]]} ${locale === 'cs' ? 'o 1' : 'by 1'}`;
    onChoose(action);
  };

  const expertiseChoices = (character.skill_proficiencies ?? [])
    .filter(skill => !(character.expertise_skills ?? []).includes(skill));
  const canApplyExpertise = expertisePending
    && !choiceSaving
    && selectedSkills.length === 2
    && selectedSkills[0] !== selectedSkills[1];

  const toggleSkill = (skill: string) => {
    setSelectedSkills(current => {
      if (current.includes(skill)) return current.filter(item => item !== skill);
      return current.length >= 2 ? current : [...current, skill];
    });
  };

  const submitExpertise = () => {
    if (!canApplyExpertise || busy) return;
    const action = locale === 'cs'
      ? `Získej odbornost ve ${selectedSkills[0]} a ${selectedSkills[1]}`
      : `Gain expertise in ${selectedSkills[0]} and ${selectedSkills[1]}`;
    onChoose(action);
  };

  const toggleSpell = (spell: string) => {
    setSelectedSpells(current => {
      if (current.includes(spell)) return current.filter(item => item !== spell);
      return current.length >= spellChoiceCount ? current : [...current, spell];
    });
  };

  const canApplySpells = spellChoicePending
    && !choiceSaving
    && selectedSpells.length === spellChoiceCount;

  useEffect(() => {
    // A completed choice can immediately reveal the next persisted offer in
    // the same stream response. Reset selections when that offer changes so
    // the second modal cannot submit spells from the previous level.
    setSelectedSpells([]);
  }, [spellChoiceIdentity]);

  const submitSpells = () => {
    if (!canApplySpells || busy) return;
    const separator = locale === 'cs' ? ' a ' : ' and ';
    const prefix = locale === 'cs' ? 'Nauč se kouzla: ' : 'Learn spells: ';
    onChoose(`${prefix}${selectedSpells.join(separator)}`);
  };

  if (spellChoicePending) {
    return (
      <div className="turn-moment-overlay" role="dialog" aria-modal="true" aria-labelledby="level-up-title">
        <div className="turn-moment-card level-up-card ability-choice-card">
          <p className="eyebrow">{t('CHOOSE YOUR SPELLBOOK')}</p>
          <h2 id="level-up-title">{t('You reached level {level}.').replace('{level}', String(level))}</h2>
          <p className="turn-moment-body">
            {spellChoiceLabel}
          </p>
          {notice && notice.levelUpGained !== false && notice.hpGained > 0 && (
            <p className="turn-moment-body">
              {t('Maximum HP increased by {amount}.').replace('{amount}', String(notice.hpGained))}
            </p>
          )}
          {notice?.spellSlotSummary ? (
            <p className="turn-moment-body">
              {t('Spell slots: {summary}.').replace('{summary}', notice.spellSlotSummary)}
            </p>
          ) : null}
          {gainedFeatureDetailsBlock}
          {deferredFeatureLine && <p className="turn-moment-body turn-moment-muted">{deferredFeatureLine}</p>}
          {pendingFollowUpChoice && <p className="turn-moment-body turn-moment-muted">{pendingFollowUpChoice}</p>}
          <p className="ability-choice-progress" aria-live="polite">
            {spellChoiceProgressLabel} {selectedSpells.length}/{spellChoiceCount}
          </p>
          <div className="ability-choice-grid" role="group" aria-label={t('New wizard spells')}>
            {spellChoiceOptions.map(spell => {
              const selectedSpell = selectedSpells.includes(spell);
              const reference = spellReference.get(spell);
              const displayedName = displaySpellName(spell, locale, t);
              const description = reference
                ? displaySpellDescription(reference.name, reference.text, locale)
                : t('This spell has a modeled effect in the current alpha.');
              return (
                <button
                  key={spell}
                  type="button"
                  className={`ability-choice-option${selectedSpell ? ' selected' : ''}`}
                  data-spell={spell}
                  aria-label={displayedName}
                  aria-pressed={selectedSpell}
                  disabled={busy}
                  onClick={() => toggleSpell(spell)}
                >
                  <span className="ability-choice-option-head">
                    <span>{displayedName}</span>
                    {selectedSpell ? <small>{t('Selected')}</small> : null}
                  </span>
                  <span className="ability-choice-option-detail">{description}</span>
                </button>
              );
            })}
          </div>
          <button type="button" className="primary" disabled={!canApplySpells || busy} onClick={submitSpells}>
            {busy ? t('Saving choice…') : t('Apply spellbook choices')}
          </button>
        </div>
      </div>
    );
  }

  if (expertisePending) {
    return (
      <div className="turn-moment-overlay" role="dialog" aria-modal="true" aria-labelledby="level-up-title">
        <div className="turn-moment-card level-up-card ability-choice-card">
          <p className="eyebrow">{t('CHOOSE YOUR GROWTH')}</p>
          <h2 id="level-up-title">{t('You reached level {level}.').replace('{level}', String(level))}</h2>
          <p className="turn-moment-body">
            {t('Choose two more proficient skills for Expertise.')}
          </p>
          <p className="turn-moment-body">
            {t('Those skills double your proficiency bonus.')}
          </p>
          {notice && notice.levelUpGained !== false && notice.hpGained > 0 && (
            <p className="turn-moment-body">
              {t('Maximum HP increased by {amount}.').replace('{amount}', String(notice.hpGained))}
            </p>
          )}
          {choiceScreenFeatures.length > 0 && (
            <p className="turn-moment-body">
              {t('New abilities: {list}.').replace('{list}', choiceScreenFeatures.join(', '))}
            </p>
          )}
          {gainedFeatureDetailsBlock}
          {deferredFeatureLine && <p className="turn-moment-body turn-moment-muted">{deferredFeatureLine}</p>}
          <p className="ability-choice-progress" aria-live="polite">
            {t('Choose two different skills.')} {selectedSkills.length}/2
          </p>
          <div className="ability-choice-grid" role="group" aria-label={t('Choose two different skills.')}>
            {expertiseChoices.map(skill => {
              const selectedSkill = selectedSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  className={`ability-choice-option${selectedSkill ? ' selected' : ''}`}
                  data-skill={skill}
                  aria-pressed={selectedSkill}
                  disabled={busy}
                  onClick={() => toggleSkill(skill)}
                >
                  <span className="ability-choice-option-head">
                    <span>{t(skill)}</span>
                    {selectedSkill ? <small>{t('Selected')}</small> : null}
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" className="primary" disabled={!canApplyExpertise || busy} onClick={submitExpertise}>
            {busy ? t('Saving choice…') : t('Apply expertise')}
          </button>
        </div>
      </div>
    );
  }

  if (choicePending || (choiceSaving && !expertisePending)) {
    return (
      <div className="turn-moment-overlay" role="dialog" aria-modal="true" aria-labelledby="level-up-title">
        <div className="turn-moment-card level-up-card ability-choice-card">
          <p className="eyebrow">{t('CHOOSE YOUR GROWTH')}</p>
          <h2 id="level-up-title">{t('You reached level {level}.').replace('{level}', String(level))}</h2>
          <p className="turn-moment-body">
            {t('Choose +2 for one ability, or +1 for two different abilities.')}
          </p>
          {notice && notice.levelUpGained !== false && notice.hpGained > 0 && (
            <p className="turn-moment-body">
              {t('Maximum HP increased by {amount}.').replace('{amount}', String(notice.hpGained))}
            </p>
          )}
          {choiceScreenFeatures.length > 0 && (
            <p className="turn-moment-body">
              {t('New abilities: {list}.').replace('{list}', choiceScreenFeatures.join(', '))}
            </p>
          )}
          {gainedFeatureDetailsBlock}
          {newSpells.length > 0 && (
            <p className="turn-moment-body">
              {t(spellAcquisitionCopy).replace('{list}', newSpells.join(', '))}
            </p>
          )}
          {notice?.spellSlotSummary ? (
            <p className="turn-moment-body">
              {t('Spell slots: {summary}.').replace('{summary}', notice.spellSlotSummary)}
            </p>
          ) : null}
          {deferredFeatureLine && <p className="turn-moment-body turn-moment-muted">{deferredFeatureLine}</p>}
          <div className="ability-choice-modes" role="group" aria-label={t('Growth style')}>
            <button
              type="button"
              className={mode === 'focused' ? 'active' : ''}
              aria-pressed={mode === 'focused'}
              disabled={busy}
              onClick={() => changeMode('focused')}
            >
              {t('Focus one (+2)')}
            </button>
            <button
              type="button"
              className={mode === 'balanced' ? 'active' : ''}
              aria-pressed={mode === 'balanced'}
              disabled={busy}
              onClick={() => changeMode('balanced')}
            >
              {t('Balance two (+1 each)')}
            </button>
          </div>
          <p className="ability-choice-progress" aria-live="polite">
            {mode === 'focused'
              ? t('Choose one ability.')
              : t('Choose two different abilities.')}
            {' '}{selected.length}/{expectedChoices}
          </p>
          <div className="ability-choice-grid" role="group" aria-label={t('Ability scores')}>
            {ABILITY_KEYS.map(ability => {
              const score = character.abilities[ability] ?? 10;
              const selectedAbility = selected.includes(ability);
              const disabledByCap = score > scoreLimit;
              const points = mode === 'focused' ? 2 : 1;
              const nextScore = score + points;
              const selectedAmount = selectedAbility ? points : 0;
              const nextModifier = abilityModifier(score + selectedAmount);
              const modifierLabel = `${nextModifier >= 0 ? '+' : ''}${nextModifier}`;
              const buttonLabel = t('{ability}, score {score}, modifier {modifier}')
                .replace('{ability}', t(ABILITY_LABEL_KEYS[ability]))
                .replace('{score}', String(score))
                .replace('{modifier}', `${abilityModifier(score) >= 0 ? '+' : ''}${abilityModifier(score)}`);
              return (
                <button
                  key={ability}
                  type="button"
                  className={`ability-choice-option${selectedAbility ? ' selected' : ''}`}
                  data-ability={ability}
                  aria-label={buttonLabel}
                  aria-pressed={selectedAbility}
                  disabled={busy || disabledByCap}
                  onClick={() => toggleAbility(ability)}
                >
                  <span className="ability-choice-option-head">
                    <span>{t(ABILITY_LABEL_KEYS[ability])}</span>
                    {disabledByCap
                      ? <small>{t('MAX')}</small>
                      : selectedAbility
                        ? <small>{t('Selected')}</small>
                        : null}
                  </span>
                  <span className="ability-choice-score">
                    {selectedAbility ? `${score} → ${nextScore}` : score}
                  </span>
                  <small className="ability-choice-modifier">
                    {selectedAbility
                      ? `${t('Modifier')} ${abilityModifier(score) >= 0 ? '+' : ''}${abilityModifier(score)} → ${modifierLabel}`
                      : `${t('Modifier')} ${abilityModifier(score) >= 0 ? '+' : ''}${abilityModifier(score)}`}
                  </small>
                  <small className="ability-choice-hint" title={t(ABILITY_CHOICE_HINT_KEYS[ability])}>
                    {t(ABILITY_CHOICE_HINT_KEYS[ability])}
                  </small>
                </button>
              );
            })}
          </div>
          <p className="turn-moment-body ability-choice-rule-note">
            {t('Scores stop at 20. Your roll bonus changes when you reach the next even score.')}
          </p>
          <button type="button" className="primary" disabled={!canApply || busy} onClick={submitChoice}>
            {busy ? t('Saving choice…') : t('Apply growth')}
          </button>
        </div>
      </div>
    );
  }

  if (!notice) return null;
  const levelUpGained = notice.levelUpGained !== false;
  return (
    <div className="turn-moment-overlay" role="dialog" aria-modal="true" aria-labelledby="level-up-title">
      <div className="turn-moment-card level-up-card">
        <p className="eyebrow">{levelUpGained ? t('LEVEL UP') : t('GROWTH APPLIED')}</p>
        <h2 id="level-up-title">
          {levelUpGained
            ? t('You reached level {level}.').replace('{level}', String(notice.level))
            : t('Growth applied')}
        </h2>
        {levelUpGained && notice.hpGained > 0 && (
          <p className="turn-moment-body">
            {t('Maximum HP increased by {amount}.').replace('{amount}', String(notice.hpGained))}
          </p>
        )}
        {notice.expertiseAdded?.length ? (
          <p className="turn-moment-body">
            {t('Expertise added: {list}.').replace('{list}', notice.expertiseAdded.map(skill => t(skill)).join(', '))}
          </p>
        ) : null}
        {notice.abilityScoreImprovements?.map((change: AbilityScoreImprovementFact) => {
          const ability = change.ability as AbilityKey;
          const label = ABILITY_LABEL_KEYS[ability] ? t(ABILITY_LABEL_KEYS[ability]) : change.ability;
          return (
            <p className="turn-moment-body ability-choice-result" key={change.ability}>
              {t('{ability} increased from {before} ({beforeModifier}) to {after} ({afterModifier}).')
                .replace('{ability}', label)
                .replace('{before}', String(change.before_score))
                .replace('{beforeModifier}', `${change.before_modifier >= 0 ? '+' : ''}${change.before_modifier}`)
                .replace('{after}', String(change.after_score))
                .replace('{afterModifier}', `${change.after_modifier >= 0 ? '+' : ''}${change.after_modifier}`)}
            </p>
          );
        })}
        {notice.constitutionHpGain != null && notice.constitutionHpGain > 0 && (
          <p className="turn-moment-body">
            {t('Constitution increased maximum and current HP by {amount}.').replace('{amount}', String(notice.constitutionHpGain))}
          </p>
        )}
        {notice.armorClassBefore != null && notice.armorClassAfter != null && notice.armorClassBefore !== notice.armorClassAfter && (
          <p className="turn-moment-body">
            {t('Defense changed from {before} to {after}.')
              .replace('{before}', String(notice.armorClassBefore))
              .replace('{after}', String(notice.armorClassAfter))}
          </p>
        )}
        {notice.classFeatures?.length ? (
          <p className="turn-moment-body">
            {t('New abilities: {list}.').replace('{list}', classFeatures.join(', '))}
          </p>
        ) : null}
        {gainedFeatureDetailsBlock}
        {deferredFeatureLine && <p className="turn-moment-body turn-moment-muted">{deferredFeatureLine}</p>}
        {newSpells.length > 0 && (
          <p className="turn-moment-body">
            {t(spellAcquisitionCopy).replace('{list}', newSpells.join(', '))}
          </p>
        )}
        {notice.spellSlotSummary ? (
          <p className="turn-moment-body">
            {t('Spell slots: {summary}.').replace('{summary}', notice.spellSlotSummary)}
          </p>
        ) : null}
        <p className="turn-moment-share">
          <ShareButton message={shareMessage} className="share-chip share-chip-gold" />
        </p>
        <button type="button" className="primary" onClick={onDismiss}>
          {t('Continue adventure')}
        </button>
      </div>
    </div>
  );
}

export function DefeatOverlay({
  character,
  onDismiss,
}: {
  character?: Character | null;
  onDismiss: () => void;
}) {
  const { t } = useI18n();
  const shareMessage = character ? buildDeathCardMessage(character) : null;
  return (
    <div className="turn-moment-overlay turn-moment-overlay-dim" role="dialog" aria-modal="true" aria-labelledby="defeat-title">
      <div className="turn-moment-card defeat-moment-card combat-outcome-card">
        <p className="eyebrow">{t('DEFEAT')}</p>
        <h2 id="defeat-title">{t('You have been defeated')}</h2>
        <p className="turn-moment-body">{t('You blacked out and woke at the last safe refuge.')}</p>
        <p className="turn-moment-body turn-moment-muted">{t('You can rest, heal, and try the fight again when ready.')}</p>
        {shareMessage && (
          <p className="turn-moment-share">
            <ShareButton message={shareMessage} className="share-chip" />
          </p>
        )}
        {character?.total_turns != null && character.total_turns > 0 && (
          <p className="turn-moment-body turn-moment-muted" style={{ fontSize: '0.78rem' }}>
            {t('Turns played: {n}').replace('{n}', String(character.total_turns))}
          </p>
        )}
        <button type="button" className="primary" onClick={onDismiss}>
          {t('Continue adventure')}
        </button>
      </div>
    </div>
  );
}

export function CombatVictoryOverlay({
  rewards,
  character,
  onDismiss,
  onPresented,
}: {
  rewards: CombatVictoryRewards;
  character?: Character | null;
  onDismiss: () => void;
  /** After lethal-hit chips paint, release retained combat surface under the overlay. */
  onPresented?: () => void;
}) {
  const { t, locale } = useI18n();
  const foe = rewards.foeName ? displayCreature(rewards.foeName, locale) : null;
  const shareMessage = character
    ? buildVictoryCardMessage(character, rewards.foeName ?? null, rewards.xp ?? 0)
    : null;

  // Keep the outcome visible until the player has had time to read and dismiss it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
    // Intentionally mount-once: parent often passes an inline onDismiss.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Boss victory codas need the adventure journal under the overlay; generic kills keep
    // retainCombatSurface until the player dismisses (combat-lethal-victory harness).
    if (!onPresented || !shouldReleaseRetainForVictoryJournal(rewards)) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        onPresented();
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      if (inner) cancelAnimationFrame(inner);
    };
    // Intentionally mount-once: parent passes inline onPresented.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="turn-moment-overlay" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      <div
        className="turn-moment-card victory-moment-card combat-outcome-card"
        style={{
          maxHeight: 'calc(100dvh - var(--tg-safe-top, 0px) - var(--tg-safe-bottom, 0px) - 48px)',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          alignContent: 'start',
        }}
      >
        <p className="eyebrow">{t('VICTORY')}</p>
        <h2 id="victory-title">{t('Victory')}</h2>
        {foe && (
          <p className="turn-moment-body">
            {t('{foe} is defeated.').replace('{foe}', foe)}
          </p>
        )}
        {rewards.storyLines.length > 0 && (
          <div className="combat-victory-story" data-testid="combat-victory-story">
            {rewards.storyLines.map((line, index) => (
              <p key={index} className="turn-moment-body combat-victory-story-line">
                {presentEngineEventLine(line, locale)}
              </p>
            ))}
          </div>
        )}
        <ul className="combat-victory-rewards" role="list">
          {rewards.xp != null && (
            <li>{t('Experience gained: +{amount} XP').replace('{amount}', String(rewards.xp))}</li>
          )}
          {rewards.gold != null && rewards.gold > 0 && (
            <li>{t('Gold gained: +{amount} gp').replace('{amount}', String(rewards.gold))}</li>
          )}
          {rewards.lootLines.map((line, index) => (
            <li key={index}>{presentEngineEventLine(line, locale)}</li>
          ))}
        </ul>
        {shareMessage && (
          <p className="turn-moment-share">
            <ShareButton message={shareMessage} className="share-chip share-chip-gold" />
          </p>
        )}
        <button
          type="button"
          className="primary"
          data-action="continue-adventure"
          data-testid="victory-continue-adventure"
          onClick={onDismiss}
        >
          {t('Continue adventure')}
        </button>
      </div>
    </div>
  );
}

/** Permanent death overlay for hardcore / permadeath mode. */
export function HardcoreDefeatOverlay({
  character,
  onNewGame,
}: {
  character: Character;
  onNewGame: () => void;
}) {
  const { t } = useI18n();
  const shareMessage = buildHardcoreDeathMessage(character);
  const runLabel = character.run_label ?? null;
  const summaryMessage = buildRunSummaryMessage(character, runLabel);
  const campaignMilestone = character.quest_flags?.chapter_one_complete
    ? campaignSpineProgress(character.quest_flags).phaseLabelKey
    : null;

  return (
    <div
      className="turn-moment-overlay turn-moment-overlay-dim"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hardcore-defeat-title"
    >
      <div className="turn-moment-card defeat-moment-card combat-outcome-card">
        <p className="eyebrow" style={{ color: '#c97a7a' }}>{t('HARDCORE — PERMANENT DEFEAT')}</p>
        <h2 id="hardcore-defeat-title">{t('Your story ends here')}</h2>
        <p className="turn-moment-body">
          {t('{name} fought for {turns} turns before falling. In Hardcore mode, there is no return.')
            .replace('{name}', character.name)
            .replace('{turns}', String(character.total_turns ?? 0))}
        </p>
        <ul className="combat-victory-rewards" role="list">
          <li>{t('Final level: {level}').replace('{level}', String(character.level))}</li>
          <li>{t('Gold carried: {gold} gp').replace('{gold}', String(character.gold))}</li>
          {campaignMilestone && (
            <li>{t(campaignMilestone)}</li>
          )}
        </ul>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          <p className="turn-moment-share">
            <ShareButton message={shareMessage} className="share-chip" label={t('Share death card')} />
          </p>
          {runLabel && (
            <p className="turn-moment-share">
              <ShareButton
                message={summaryMessage}
                className="share-chip share-chip-gold"
                label={t('Share run result')}
              />
            </p>
          )}
        </div>
        <button type="button" className="primary" onClick={onNewGame} style={{ marginTop: '8px' }}>
          {t('Start a new hero')}
        </button>
      </div>
    </div>
  );
}

export function EnergyExhaustedModal({
  busy,
  onSwitchToLite,
  onClose,
  onOpenPurchase,
}: {
  busy: boolean;
  onSwitchToLite: () => void;
  onClose: () => void;
  onOpenPurchase?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="turn-moment-overlay turn-moment-overlay-dim" role="dialog" aria-modal="true" aria-labelledby="energy-exhausted-title">
      <div className="turn-moment-card">
        <h2 id="energy-exhausted-title">{t('The energy for this narration mode ran out.')}</h2>
        <p className="turn-moment-body">{t('Switch to Lite to keep playing with the free offline storyteller.')}</p>
        <button type="button" className="primary" disabled={busy} onClick={onSwitchToLite}>
          {t('Switch to Lite')}
        </button>
        {onOpenPurchase && (
          <button type="button" className="ghost" disabled={busy} onClick={onOpenPurchase}>
            {t('Open Settings to buy credits')}
          </button>
        )}
        <button type="button" className="ghost" disabled={busy} onClick={onClose}>
          {t('Close')}
        </button>
      </div>
    </div>
  );
}
