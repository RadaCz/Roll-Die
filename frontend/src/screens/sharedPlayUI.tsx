import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useOverlayDismiss } from '../hooks/useOverlayDismiss';
import type { TurnPhase } from '../pendingTurn';
import type { Character, Economy, JournalEvent, LocationReference, Spell } from '../types';
import { isLiteOnlyNarration } from '../economy/narratorAvailability';
import { useI18n } from '../i18n';
import { displayArrivalBeat, displayLocation, presentEngineEventLine } from '../i18n/gameDisplay';
import {
  bellWardenLevelGateNotice,
  isFallenError,
  actionRejectionCoach,
  playActionChips,
  longRestChipAllowed,
  primaryPlayChipKey,
  resolveBackgroundFeatureChip,
  scoreClassCapabilityChip,
  scorePlayChip,
  isAuthoredContinuationPlayChip,
  isEchoWardResolutionPlayChip,
  isGreenHandPlayChip,
  resolveGreenHandSceneObjectiveChip,
  isMoralAftermathPlayChip,
  isPersistentMoralAftermathPlayChip,
  isNpcScenePlayChip,
  type PlayActionChip,
  resolveMarketShopChips,
  resolveNpcTalkAction,
  resolveQuestTravelAction,
  resolveNpcTopicChips,
  classOpeningAbilityHint,
  explorationClassCapabilityHint,
  firstSessionPlayCoaching,
  scenePrompt,
} from '../game/gameActions';
import { scenePackageForCharacter } from '../game/scenePackage';
import { clarifyOptionsFromMessage } from '../game/clarifyOptions';
import { locationDescription } from '../map/worldMap';
import { combatTurnStatusLine } from '../combat/combatTurnStatus';
import { isPlayerCombatTurn, isReactionWindow, playerParalyzed } from '../combat/combatActions';
import { SpellSlots } from '../components/characterVitals';
import { JournalChronicle } from '../journal/JournalChronicle';
import { visibleQuestTimelineForCharacter } from '../questProgress';
import { useMobilePlayLatestPrimary } from '../hooks/useMobilePlayLayout';
import {
  buildCastAction,
  CAST_BLOCK_MESSAGES,
  hasSpellSlots,
  heroSpellRows,
  spellEffectModeledForPlay,
  spellPickerBlockReasonKey,
  spellsForPlayPicker,
} from '../spells/spellbook';
import { displaySpellName, spellNameMatchesPlayerText } from '../spells/spellDisplay';
import { SpellPickerRow } from '../spells/SpellPickerRow';
import {
  dismissExploreDiceCoach,
} from '../game/playerOnboarding';
import {
  EXPLORE_DICE_SPIN_MS,
  exploreDiceLandDelayMs,
  firstExplorationRollAfterIndex,
  isExploreDiceChip,
  latestExplorationRollFromEvents,
} from '../game/exploreDice';
import { playExploreDiceLand, playExploreDiceRoll } from '../audio/gameAudio';
export interface ActionOutcomeFeedback {
  status: 'rejected' | 'clarification' | 'narrative_only';
  message: string;
  reasonCode?: string;
  suggestion?: string | null;
  clarifyOptions?: Array<{
    interaction_id?: string;
    label: string;
    action: string;
  }>;
}

export interface PlayScreenProps {
  character: Character;
  economy?: Economy | null;
  events: JournalEvent[];
  spells: Spell[];
  locations: LocationReference[];
  busy: boolean;
  turnPhase?: TurnPhase;
  error: string | null;
  narrationStatus: 'narrated' | 'fallback' | null;
  economyOutcome?: {
    charged_tenths: number;
    refunded_tenths: number;
  } | null;
  turnDelta?: string | null;
  actionFeedback?: ActionOutcomeFeedback | null;
  questToast?: string | null;
  onAction: (action: string, interactionId?: string) => void;
  onResumePending?: () => void;
  onOpenSheet: () => void;
  onOpenMap?: () => void;
  onOpenSettings?: () => void;
  onCancelTurn?: () => void;
  onRetryError?: () => void;
  onOpenQuests?: () => void;
  onOpenJournal?: () => void;
  onOpenFeedback?: () => void;
  onDismissActionFeedback?: () => void;
  /** After lethal hits, keep CombatScreen until victory dismiss so CombatMoment chips mount. */
  retainCombatSurface?: boolean;
}

/**
 * Keep the narrator/economy contract visible while the player is actually
 * playing. The server-provided economy is the source of truth; this badge
 * never invents a price or claims that a turn was charged.
 */
function NarratorModeBadge({ economy }: { economy: Economy }) {
  const { t } = useI18n();
  const liteOnly = isLiteOnlyNarration(economy);
  const selectedTier = economy.tiers.find((tier) => tier.key === economy.tier);
  const tierLabel = economy.tier === 'lite'
    ? t('Lite')
    : economy.tier === 'normal'
      ? t('Normal')
      : economy.tiers.find((tier) => tier.key === economy.tier)?.label || economy.tier;
  const modeDescription = liteOnly
    ? t('Free offline storyteller — no narrator credits charged.')
    : t('Normal charges narrator credits only when paid narration is delivered. Rejected, no-op and fallback turns are free.');
  const turnCost = !liteOnly && selectedTier && selectedTier.cost > 0
    ? selectedTier.cost.toFixed(1)
    : null;

  return (
    <span
      className={`play-narrator-mode ${liteOnly ? 'is-lite' : 'is-paid'}`}
      data-testid="play-narrator-mode"
      title={modeDescription}
      aria-label={`${tierLabel}: ${modeDescription}`}
      data-turn-cost={turnCost ?? undefined}
    >
      <span className="play-narrator-mode-glyph" aria-hidden="true">{liteOnly ? '◌' : '⚡'}</span>
      <span className="play-narrator-mode-label">{tierLabel}</span>
      <span className="play-narrator-mode-note">{liteOnly ? t('No cost') : `${turnCost ?? '—'} ⚡`}</span>
    </span>
  );
}

export function TurnDeltaStrip({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p className="turn-delta-strip" role="status" data-testid="turn-delta-strip">
      <span className="turn-delta-die" aria-hidden="true">⚄</span>
      <span>{message}</span>
    </p>
  );
}

/** Player-facing outcome for rejected / clarification turns (not a journal EventRecord). */
export function ActionOutcomePanel({
  feedback,
  onDismiss,
  onAction,
  busy = false,
}: {
  feedback: ActionOutcomeFeedback | null | undefined;
  onDismiss?: () => void;
  onAction?: (action: string, interactionId?: string) => void;
  busy?: boolean;
}) {
  const { t, locale } = useI18n();
  if (!feedback?.message) return null;
  const title = feedback.status === 'clarification'
    ? t('Needs clarification')
    : feedback.status === 'narrative_only'
      ? t('Story moment')
      : t('Action not performed');
  const message = presentEngineEventLine(feedback.message, locale);
  const clarifyChoices = feedback.status === 'clarification'
    ? feedback.clarifyOptions?.length
      ? feedback.clarifyOptions
      : clarifyOptionsFromMessage(feedback.message, locale)
    : [];
  return (
    <aside
      className={`action-outcome-panel action-outcome-${feedback.status}`}
      role="status"
      data-testid="action-outcome-panel"
      data-reason={feedback.reasonCode ?? ''}
    >
      <p className="eyebrow">{title}</p>
      <p className="action-outcome-message">{message}</p>
      {clarifyChoices.length > 0 && onAction ? (
        <div className="action-outcome-clarify-chips" data-testid="action-outcome-clarify-chips">
          {clarifyChoices.map(choice => (
            <button
              key={choice.action}
              type="button"
              className="action-outcome-clarify-chip"
              disabled={busy}
              onClick={() => onAction(choice.action, choice.interaction_id)}
            >
              {choice.label}
            </button>
          ))}
        </div>
      ) : feedback.suggestion ? (
        <p className="action-outcome-hint">{feedback.suggestion}</p>
      ) : null}
      {onDismiss ? (
        <button type="button" className="text-button" onClick={onDismiss}>
          {t('Dismiss')}
        </button>
      ) : null}
    </aside>
  );
}

/**
 * Keep the player's own words available during a fight without duplicating the
 * combat action deck. The submitted text deliberately uses the same onAction
 * callback as every other play surface, so the backend remains the sole rules
 * authority for improvised tactics.
 */
export function CombatIntentComposer({
  character,
  busy,
  onAction,
}: Pick<PlayScreenProps, 'character' | 'busy' | 'onAction'>) {
  const { t } = useI18n();
  const [action, setAction] = useState('');

  const canAct = character.in_combat
    && isPlayerCombatTurn(character)
    && !isReactionWindow(character)
    && !playerParalyzed(character);

  if (!canAct) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = action.trim();
    if (!text || busy) return;
    onAction(text);
    setAction('');
  };

  return (
    <div className="combat-intent-composer" data-testid="combat-intent-composer">
      <p className="combat-intent-helper">{t('Free text works in combat too.')}</p>
      <form className="combat-intent-form" onSubmit={handleSubmit}>
        <input
          value={action}
          onChange={event => setAction(event.target.value)}
          placeholder={busy ? t('The narrator is writing…') : t('What will you do? Describe it in your own words…')}
          disabled={busy}
          aria-label={t('Your action')}
          id="combat-action-input"
        />
        <button
          type="submit"
          disabled={busy || !action.trim()}
          aria-label={t('Send action')}
          aria-busy={busy}
        >
          {busy ? <span className="composer-send-spinner" aria-hidden="true" /> : <span aria-hidden="true">→</span>}
        </button>
      </form>
    </div>
  );
}

/** Quest + map affordances on the world stage (not buried in the ⋮ menu). */
export function PlayWorldShortcuts({
  onOpenQuests,
  onOpenMap,
  onOpenFeedback,
  busy = false,
}: {
  onOpenQuests?: () => void;
  onOpenMap?: () => void;
  onOpenFeedback?: () => void;
  busy?: boolean;
}) {
  const { t } = useI18n();
  if (!onOpenQuests && !onOpenMap && !onOpenFeedback) return null;
  return (
    <nav className="play-world-shortcuts" aria-label={t('Chapter navigation')} data-testid="play-world-shortcuts">
      {onOpenQuests ? (
        <button type="button" className="play-world-shortcut" disabled={busy} onClick={onOpenQuests}>
          <span aria-hidden="true">🎯</span>
          {t('Quests')}
        </button>
      ) : null}
      {onOpenMap ? (
        <button type="button" className="play-world-shortcut" disabled={busy} onClick={onOpenMap}>
          <span aria-hidden="true">⌖</span>
          {t('Map')}
        </button>
      ) : null}
      {onOpenFeedback ? (
        <button
          type="button"
          className="play-world-shortcut play-world-shortcut-feedback"
          disabled={busy}
          onClick={onOpenFeedback}
          data-testid="play-feedback-shortcut"
        >
          {t('Support')}
        </button>
      ) : null}
    </nav>
  );
}

/** Hero HUD row — monogram, class·level, HP, AC (fantasy target: identity before place). */
export function PlayHeroHudRow({
  character,
  economy,
}: {
  character: Character;
  economy?: Economy | null;
}) {
  const { t, locale } = useI18n();
  const hpRatio = character.max_hp > 0
    ? Math.max(0, Math.min(100, (character.hp / character.max_hp) * 100))
    : 0;
  const liteNarratorOnly = isLiteOnlyNarration(economy);
  const showHudCredits = economy && !liteNarratorOnly;
  const manaLabel = economy ? economy.balance.toFixed(1) : '—';
  const classKey = character.character_class || '';
  const classLabel = t(classKey) !== classKey
    ? t(classKey)
    : t(classKey.charAt(0).toUpperCase() + classKey.slice(1));
  const monogram = (character.name || '?').trim().charAt(0).toLocaleUpperCase(locale);

  return (
    <div className="play-hero-row" data-testid="play-hero-hud">
      <div className="play-hero-identity">
        <span className="play-hero-monogram" aria-hidden="true" data-testid="play-hero-monogram">{monogram}</span>
        <div className="play-hero-copy">
          <p className="play-hero-name" data-testid="play-hero-name">{character.name}</p>
          <p className="play-hero-meta" data-testid="play-hero-meta">
            <span>{classLabel}</span>
            <span aria-hidden="true"> · </span>
            <span>{t('Level')} {character.level}</span>
            {economy ? <NarratorModeBadge economy={economy} /> : null}
          </p>
          <div
            className="play-immersive-stat play-immersive-hp play-hero-hp"
            role="group"
            aria-label={t('Hit points')}
          >
            <span className="play-immersive-hp-track" aria-hidden="true">
              <span style={{ width: `${hpRatio}%` }} className={hpRatio <= 25 ? 'critical' : ''} />
            </span>
            <span className="play-immersive-num tabular-nums" data-testid="play-hero-hp">
              {character.hp}<span className="play-immersive-num-dim"> / {character.max_hp}</span>
            </span>
          </div>
        </div>
      </div>
      <div className="play-immersive-vitals" role="group" aria-label={t('ARMOR CLASS')}>
        <span className="play-immersive-stat play-immersive-ac" title={t('ARMOR CLASS')}>
          <span className="play-immersive-stat-glyph" aria-hidden="true">🛡</span>
          <span className="play-immersive-num tabular-nums" data-testid="play-hero-ac">{character.armor_class}</span>
        </span>
        {hasSpellSlots(character) && (
          <span className="play-immersive-stat play-immersive-slots tabular-nums" title={t('Spell slots')}>
            <span className="play-immersive-stat-glyph" aria-hidden="true">✦</span>
            <SpellSlots character={character} t={t} />
          </span>
        )}
        {showHudCredits && (
          <span className="play-immersive-stat play-immersive-mana" title={t('NARRATOR CREDITS')}>
            <span className="play-immersive-stat-glyph" aria-hidden="true">⚡</span>
            <span className="play-immersive-num tabular-nums">{manaLabel}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Chapter One adventure: hero HUD sticky strip (location lives on the world stage). */
export function PlayAdventureTopBar({
  character,
  economy,
}: {
  character: Character;
  economy?: Economy | null;
}) {
  return (
    <header className="play-adventure-top-bar play-fantasy-chrome" role="banner">
      <PlayHeroHudRow character={character} economy={economy} />
    </header>
  );
}

/** Compact vitals rail — character status beside the narrative column. */
export function PlayCharacterStatusRail({
  character,
  economy,
  busy = false,
  onOpenSheet,
  onOpenQuests,
  onOpenMap,
  onOpenJournal,
  onOpenFeedback,
}: {
  character: Character;
  economy?: Economy | null;
  busy?: boolean;
  onOpenSheet?: () => void;
  onOpenQuests?: () => void;
  onOpenMap?: () => void;
  onOpenJournal?: () => void;
  onOpenFeedback?: () => void;
}) {
  const { t, locale } = useI18n();
  const hpRatio = character.max_hp > 0
    ? Math.max(0, Math.min(100, (character.hp / character.max_hp) * 100))
    : 0;
  const liteNarratorOnly = isLiteOnlyNarration(economy);
  const showHudCredits = economy && !liteNarratorOnly;
  const manaLabel = economy ? economy.balance.toFixed(1) : '—';
  const monogram = (character.name || '?').trim().charAt(0).toLocaleUpperCase(locale);
  const questObjective = visibleQuestTimelineForCharacter(character).active;

  return (
    <aside className="play-character-rail" aria-label={t('Character')} data-testid="play-character-rail">
      <div className="play-character-rail-identity">
        <span className="play-hero-monogram" aria-hidden="true">{monogram}</span>
        <p className="play-hero-name" data-testid="play-character-rail-name">{character.name}</p>
        <p className="play-character-rail-level tabular-nums">
          {t('Level')} {character.level}
        </p>
      </div>
      <div
        className="play-immersive-stat play-immersive-hp play-hero-hp"
        role="group"
        aria-label={t('Hit points')}
      >
        <span className="play-immersive-hp-track" aria-hidden="true">
          <span style={{ width: `${hpRatio}%` }} className={hpRatio <= 25 ? 'critical' : ''} />
        </span>
        <span className="play-immersive-num tabular-nums" data-testid="play-character-rail-hp">
          {character.hp}<span className="play-immersive-num-dim"> / {character.max_hp}</span>
        </span>
      </div>
      <p className="play-character-rail-ac" title={t('ARMOR CLASS')}>
        <span className="play-immersive-stat-glyph" aria-hidden="true">🛡</span>
        <span className="play-immersive-num tabular-nums">{character.armor_class}</span>
      </p>
      {hasSpellSlots(character) && (
        <p className="play-character-rail-slots tabular-nums" title={t('Spell slots')}>
          <span aria-hidden="true">✦</span>
          <SpellSlots character={character} t={t} />
        </p>
      )}
      {showHudCredits ? (
        <p className="play-character-rail-credits tabular-nums" title={t('NARRATOR CREDITS')}>
          <span aria-hidden="true">⚡</span>
          {manaLabel}
        </p>
      ) : null}
      <nav
        className="play-character-rail-nav"
        aria-label={t('Chapter navigation')}
        data-testid="play-world-shortcuts"
      >
        {onOpenSheet ? (
          <button type="button" className="play-character-rail-link" disabled={busy} onClick={onOpenSheet}>
            {t('Inventory')}
          </button>
        ) : null}
        {onOpenQuests ? (
          <button type="button" className="play-character-rail-link" disabled={busy} onClick={onOpenQuests}>
            {t('Quests')}
          </button>
        ) : null}
        {onOpenMap ? (
          <button type="button" className="play-character-rail-link" disabled={busy} onClick={onOpenMap}>
            {t('Map')}
          </button>
        ) : null}
        {onOpenJournal ? (
          <button
            type="button"
            className="play-character-rail-link"
            disabled={busy}
            onClick={onOpenJournal}
            data-testid="play-journal-shortcut"
          >
            {t('Journal')}
          </button>
        ) : null}
        {onOpenFeedback ? (
          <button
            type="button"
            className="play-character-rail-link"
            disabled={busy}
            onClick={onOpenFeedback}
            data-testid="play-feedback-shortcut"
          >
            {t('Support')}
          </button>
        ) : null}
      </nav>
    </aside>
  );
}

export function PlaySceneChrome({
  character,
  economy,
  events,
  combat,
  coaching,
  busy = false,
  turnPhase = 'idle',
  suppressQuestStrip = false,
}: {
  character: Character;
  economy?: Economy | null;
  events?: JournalEvent[];
  onOpenSheet?: () => void;
  combat?: boolean;
  coaching?: ReactNode;
  busy?: boolean;
  turnPhase?: TurnPhase;
  /** When AdventureSceneContext shows the objective, skip the HUD quest strip. */
  suppressQuestStrip?: boolean;
}) {
  const { t } = useI18n();
  const liteNarratorOnly = isLiteOnlyNarration(economy);
  const combatTurnLine = combat
    ? combatTurnStatusLine(character, t, { busy, turnPhase, liteNarratorOnly })
    : null;
  const questObjective = !combat
    ? visibleQuestTimelineForCharacter(character).active
    : null;
  return (
    <header className="play-immersive-bar play-fantasy-chrome" role="banner">
      <div className="play-immersive-bar-inner">
        {!combat ? <PlayHeroHudRow character={character} economy={economy} /> : null}
        {combat && combatTurnLine ? (
          <p
            className={`combat-turn-banner${busy ? ' combat-turn-banner-busy' : ''}`}
            role="status"
            aria-live="polite"
            data-testid="combat-immersive-turn-banner"
          >
            {combatTurnLine}
          </p>
        ) : null}
        {questObjective && !coaching && !suppressQuestStrip && (events?.length ?? 0) > 0 && (
          <p className="play-quest-strip" role="status">
            <span className="eyebrow">{t('CURRENT OBJECTIVE')}</span>
            <span>{t(questObjective.label)}</span>
          </p>
        )}
        {coaching}
      </div>
    </header>
  );
}

export function PlaySceneIntroCard({
  character,
  locations,
  onOpenQuests,
}: {
  character: Character;
  locations: LocationReference[];
  onOpenQuests?: () => void;
}) {
  const { t, locale } = useI18n();
  const beat = locationDescription(character.location, locations);
  const { active } = visibleQuestTimelineForCharacter(character);
  if (character.in_combat) return null;
  return (
    <article className="play-scene-intro-card play-scene-intro-compact" aria-label={t('Adventure journal')}>
      {active ? (
        <p className="eyebrow">{t('CURRENT OBJECTIVE')}</p>
      ) : (
        <p className="eyebrow">{t('GETTING STARTED')}</p>
      )}
      {!active && beat && (
        <p className="play-scene-arrival">{displayArrivalBeat(beat, locale)}</p>
      )}
      {active && (
        <p className="play-scene-quest-hint">
          <strong>{t(active.label)}</strong>
          <span> — {t(active.hint)}</span>
        </p>
      )}
      {onOpenQuests && (
        <button type="button" className="text-button play-scene-quest-link" onClick={onOpenQuests}>
          {t('View current quest')}
        </button>
      )}
    </article>
  );
}

export function PlayMarketTradeCard({
  character,
  busy,
  onAction,
}: {
  character: Character;
  busy: boolean;
  onAction: (action: string, interactionId?: string) => void;
}) {
  const { t, locale } = useI18n();
  const chips = resolveMarketShopChips(character, t, locale);
  if (!chips.length || character.in_combat) return null;
  return (
    <article className="play-market-card play-npc-compact" aria-labelledby="play-market-title" data-testid="play-market-trade">
      <p className="eyebrow">{t('Nib\'s stall')}</p>
      <h2 id="play-market-title" className="play-npc-title">{t('Buy & sell')}</h2>
      <p className="play-npc-blurb">{t('Buy potions or sell gear you carry — Nib trades at the Goblin Market.')}</p>
      <div className="play-npc-topics" role="group" aria-label={t('Market trade')}>
        {chips.map(chip => (
          <button
            key={chip.action}
            type="button"
            className="play-npc-topic"
            disabled={busy || chip.afford === false}
            data-action={chip.action}
            data-price-gp={chip.priceGp ?? undefined}
            data-afford={chip.afford === false ? 'false' : undefined}
            data-testid={chip.priceGp != null ? 'play-market-trade-chip' : undefined}
            onClick={() => onAction(chip.action)}
          >
            <strong>{chip.label}</strong>
            {chip.priceGp != null ? (
              <span className="tabular-nums" data-testid="play-market-trade-price">
                {chip.priceGp} {t('gp')}
              </span>
            ) : null}
            {chip.afford === false ? (
              <span className="play-market-trade-unaffordable">{t('Not enough gold')}</span>
            ) : null}
          </button>
        ))}
      </div>
    </article>
  );
}

export function PlayNpcTopicsCard({
  character,
  busy,
  onAction,
}: {
  character: Character;
  busy: boolean;
  onAction: (action: string, interactionId?: string) => void;
}) {
  const { t } = useI18n();
  const topics = resolveNpcTopicChips(character, t);
  if (!topics.length || character.in_combat) return null;
  const npc = character.location === 'The Goblin Market' ? 'Nib' : character.location === 'The Shrine of the Forgotten' ? 'Caldus' : null;
  return (
    <article className="play-npc-card play-npc-compact" aria-labelledby="play-npc-title">
      <p className="eyebrow">{t('Conversation')}</p>
      <h2 id="play-npc-title" className="play-npc-title">{npc ?? t('Local contacts')}</h2>
      <p className="play-npc-blurb">
        {npc === 'Caldus'
          ? t('Caldus keeps the Shrine of the Forgotten — he knows about the stolen bell.')
          : npc === 'Nib'
            ? t('Nib runs a stall at the Goblin Market.')
            : t('Choose a topic to speak in this place.')}
      </p>
      <div className="play-npc-topics" role="group" aria-label={t('Conversation topics')}>
        {topics.map(topic => (
          <button
            key={topic.key}
            type="button"
            className="play-npc-topic"
            disabled={busy}
            onClick={() => onAction(topic.action, topic.key.includes('.') ? topic.key : undefined)}
          >
            <strong>{topic.label}</strong>
            <span>{topic.blurb}</span>
          </button>
        ))}
      </div>
    </article>
  );
}

export function PlayCoachingStrip({
  character,
  events,
  onOpenQuests,
  suppressScenePrompt = false,
}: {
  character: Character;
  events: JournalEvent[];
  onOpenQuests?: () => void;
  /** Persistent Scene Context already covers place / objective coaching. */
  suppressScenePrompt?: boolean;
}) {
  const { t } = useI18n();
  const levelNotice = bellWardenLevelGateNotice(character, t);
  const firstCoaching = events.length === 0 && !character.in_combat
    ? firstSessionPlayCoaching(character, t)
    : null;
  const classCapability = explorationClassCapabilityHint(character, t);
  const persistentClassTip = suppressScenePrompt && !character.in_combat
    ? classOpeningAbilityHint(character, t)
    : null;
  const secondaryCapability = suppressScenePrompt
    && classCapability
    && classCapability !== persistentClassTip
    ? classCapability
    : null;
  const sceneLine = events.length === 0 || suppressScenePrompt
    ? null
    : scenePrompt(character, events, t);
  const prompt = sceneLine
    ?? (firstCoaching ? firstCoaching.sceneHint : null)
    ?? secondaryCapability
    ?? null;
  if (!prompt && !levelNotice && !firstCoaching?.classHint && !persistentClassTip) return null;
  const showQuestLink = Boolean(
    onOpenQuests && events.length > 0 && prompt && !suppressScenePrompt,
  );
  return (
    <div
      className={`play-coaching-strip${events.length === 0 ? ' play-coaching-strip-compact' : ''}`}
      role="region"
      aria-label={t('Scene coaching')}
    >
      {firstCoaching?.classHint ? (
        <p className="play-coaching-text play-coaching-class-tip" data-testid="play-first-turn-class-hint">
          {firstCoaching.classHint}
        </p>
      ) : null}
      {persistentClassTip && events.length > 0 ? (
        <p className="play-coaching-text play-coaching-class-tip" data-testid="play-class-capability-hint">
          {persistentClassTip}
        </p>
      ) : null}
      {prompt ? (
        <p
          className="play-coaching-text"
          data-testid={
            events.length === 0
              ? 'play-first-turn-hint'
              : secondaryCapability && !sceneLine && suppressScenePrompt
                ? 'play-class-capability-hint'
                : undefined
          }
        >
          {prompt}
        </p>
      ) : null}
      {levelNotice ? <p className="play-coaching-level-gate" role="status">{levelNotice}</p> : null}
      {showQuestLink ? (
        <button type="button" className="play-coaching-quest-link" onClick={onOpenQuests}>
          {t('View current quest')}
        </button>
      ) : null}
    </div>
  );
}

/** @deprecated Use PlaySceneChrome — kept for tests that import the symbol. */
export function CompactHud({ character, onOpenSheet }: { character: Character; onOpenSheet: () => void }) {
  return <PlaySceneChrome character={character} events={[]} onOpenSheet={onOpenSheet} />;
}

export function PlayJournal({
  character,
  economy,
  events,
  busy,
  turnPhase,
  narrationStatus,
  economyOutcome,
  actionFeedback,
  locations,
  onAction,
  onOpenQuests,
  onResumePending,
  onCancelTurn,
  preferPersistentScene = false,
  suppressNpcTopics = false,
  suppressLatestNarration,
}: Pick<PlayScreenProps, 'character' | 'economy' | 'events' | 'busy' | 'turnPhase' | 'narrationStatus' | 'economyOutcome' | 'actionFeedback' | 'locations' | 'onAction' | 'onOpenQuests' | 'onResumePending' | 'onCancelTurn'> & {
  /** When ScenePackage drives AdventureSceneContext, skip duplicate intro cards. */
  preferPersistentScene?: boolean;
  /** Scene-dominant Play: NPC topic verbs live in composer chips only. */
  suppressNpcTopics?: boolean;
  /** Scene-dominant Play: latest arrival prose may already be on the illustration. */
  suppressLatestNarration?: string | null;
}) {
  const { t } = useI18n();
  const latestPrimaryFeed = useMobilePlayLatestPrimary();
  const [thinkingSeconds, setThinkingSeconds] = useState(0);
  const liteNarratorWait = isLiteOnlyNarration(economy);
  const latestFeedKey = events.length
    ? `${events[events.length - 1]?.id ?? 0}:${events[events.length - 1]?.result.length ?? 0}`
    : 'empty';
  useEffect(() => {
    if (!busy) { setThinkingSeconds(0); return; }
    setThinkingSeconds(0);
    const started = Date.now();
    const timer = window.setInterval(() => setThinkingSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);
  return (
    <div
      className="game-play-journal"
      role={turnPhase === 'recovering' && events.length === 0 ? 'log' : undefined}
      aria-label={turnPhase === 'recovering' && events.length === 0 ? t('Adventure journal') : undefined}
    >
      {economyOutcome && economyOutcome.refunded_tenths > 0 ? (
        <p className="storyteller-status storyteller-status-billing" role="status" data-testid="play-economy-outcome">
          {t('Paid narration was unavailable. Credits were returned.')}
        </p>
      ) : economyOutcome && economyOutcome.charged_tenths > 0 ? (
        <p className="storyteller-status storyteller-status-billing" role="status" data-testid="play-economy-outcome">
          {t('Paid narration delivered.')} <strong>{(economyOutcome.charged_tenths / 10).toFixed(1)}</strong> {t('Narrator credits used.')}
        </p>
      ) : narrationStatus === 'fallback' && economy?.tier !== 'lite' && economyOutcome?.refunded_tenths === 0 ? (
        <p className="storyteller-status storyteller-status-fallback" role="status" data-testid="play-economy-outcome">
          {t('This turn used the backup storyteller. No credits were charged.')}
        </p>
      ) : economyOutcome && economy?.tier !== 'lite' ? (
        <p className="storyteller-status storyteller-status-billing" role="status" data-testid="play-economy-outcome">
          {t('No narrator credits were used for this turn.')}
        </p>
      ) : null}
      {events.length === 0 ? (
        preferPersistentScene ? null : (
          <div className="journal-scene journal-presentation-text-first journal-scene-first-visit" role="log" aria-label={t('Adventure journal')}>
            <PlaySceneIntroCard character={character} locations={locations} onOpenQuests={onOpenQuests} />
            {!suppressNpcTopics ? (
              <PlayNpcTopicsCard character={character} busy={busy} onAction={onAction} />
            ) : null}
            <div className="journal-first-visit-spacer" aria-hidden="true" />
          </div>
        )
      ) : (
        <JournalChronicle
          events={events}
          character={character}
          mode="play"
          scrollOnChange
          scrollKey={latestFeedKey}
          latestPrimary={latestPrimaryFeed}
          suppressLatestNarration={suppressLatestNarration ?? undefined}
        />
      )}
      {turnPhase === 'recovering' && !busy && onResumePending && (
        <div className="pending-turn-recovery" role="status">
          <p className="pending-turn-recovery-message">
            {t('Your last action may not have finished. You can try again without losing progress.')}
          </p>
          <div className="pending-turn-recovery-actions">
            <button type="button" className="ghost" onClick={onResumePending}>{t('Try again')}</button>
          </div>
        </div>
      )}
      {busy && !actionFeedback?.message && (
        <div className="thinking play-feed-thinking" data-lite-wait={liteNarratorWait ? 'true' : 'false'} role="status">
          <div key={thinkingSeconds >= 12 ? 'long' : thinkingSeconds >= 5 ? 'mid' : 'short'}>
            <span className="thinking-die" aria-hidden="true">◆</span>
            <span className="thinking-elapsed">
              {turnPhase === 'sending'
                ? t('Sending your action…')
                : turnPhase === 'resolved'
                  ? (liteNarratorWait
                    ? t('Dice settled — story text is on its way…')
                    : t('The dice have spoken. The narrator continues…'))
                  : turnPhase === 'recovering'
                    ? t('Restoring the saved result…')
                    : liteNarratorWait
                      ? (thinkingSeconds >= 12
                        ? t('Lite narrator is still drafting — hang on…')
                        : thinkingSeconds >= 5
                          ? t('Lite narrator is writing the next beat…')
                          : t('Lite narrator is shaping your beat…'))
                      : (thinkingSeconds >= 12
                        ? t('The narrator is still writing this moment…')
                        : thinkingSeconds >= 5
                          ? t('Doupě Draka is weighing your fate…')
                          : t('The narrator is shaping the moment…'))}
            </span>
          </div>
          {thinkingSeconds >= 12 && onCancelTurn && !liteNarratorWait && (
            <button type="button" className="thinking-cancel" onClick={onCancelTurn}>{t('Cancel this turn')}</button>
          )}
        </div>
      )}
    </div>
  );
}

export function PlayErrorPanel({
  error,
  onOpenSettings,
  onRetry,
}: {
  error: string | null;
  onOpenSettings?: () => void;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(false);
  useEffect(() => { setHidden(false); }, [error]);
  if (!error || hidden || isFallenError(error)) return null;
  const dismiss = () => setHidden(true);
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    dismiss();
  };
  return (
    <div className="error-panel" role="alert" title={error} data-error={error}>
      <p className="error-panel-title">{t('The thread of the weave has slipped.')}</p>
      <p className="error-panel-body">{t('The storyteller lost its connection. Check narrator tier and connection, then try again.')}</p>
      <div className="error-panel-actions">
        {onOpenSettings && (
          <button type="button" className="primary" onClick={onOpenSettings}>{t('Open settings')}</button>
        )}
        <button type="button" className="ghost" onClick={() => window.location.reload()}>
          {t('Reload app')}
        </button>
        <button type="button" className="ghost" onClick={handleRetry}>
          {onRetry ? t('Try again') : t('Dismiss')}
        </button>
      </div>
      <details className="error-panel-technical">
        <summary>{t('Technical detail')}</summary>
        <code>{error}</code>
      </details>
    </div>
  );
}

function chipGlyph(key: string, label: string): string {
  const hay = `${key} ${label}`.toLowerCase();
  if (hay.includes('travel') || hay.includes('map') || hay.includes('cest')) return '⌖';
  if (hay.includes('listen') || hay.includes('ear') || hay.includes('ucho') || hay.includes('naslouch')) return '◔';
  if (hay.includes('inspect') || hay.includes('look') || hay.includes('prohl') || hay.includes('survey')) return '⌕';
  if (hay.includes('talk') || hay.includes('ask') || hay.includes('mluv') || hay.includes('zeptej')) return '✎';
  if (hay.includes('force') || hay.includes('lift') || hay.includes('open') || hay.includes('vynut') || hay.includes('nadzved')) return '⇑';
  if (hay.includes('sneak') || hay.includes('stealth') || hay.includes('plíž')) return '☾';
  if (hay.includes('attack') || hay.includes('útok') || hay.includes('fight')) return '⚔';
  if (hay.includes('rest') || hay.includes('odpoč')) return '◎';
  if (hay.includes('potion') || hay.includes('lektvar')) return '⚗';
  return '✦';
}

function isTravelChip(chip: { key: string; action?: string; run?: string; label: string }): boolean {
  const hay = `${chip.key} ${chip.label} ${chip.action ?? ''} ${chip.run ?? ''}`.toLowerCase();
  const label = chip.label.toLowerCase();
  const action = (chip.action ?? '').toLowerCase();
  return hay.includes('travel')
    || chip.run === 'map'
    || label.startsWith('cest')
    || action.startsWith('cest')
    || label.startsWith('vyrazit')
    || /\bdescend\b/.test(action)
    || keyLooksLikeTravel(chip.key);
}

function keyLooksLikeTravel(key: string): boolean {
  const folded = key.toLowerCase();
  return folded.startsWith('travel.to_')
    || folded.includes('.travel_')
    || folded.startsWith('quest-travel-')
    || folded.includes('descend_to_');
}

function isMapTravelChip(chip: { key: string; run?: string }): boolean {
  return chip.key === 'travel' || chip.run === 'map';
}

/** Owned sell chips only — buying fills the uncapped authored row and hides ledger/social beats. */
function isOwnedMarketSellChip(
  chip: { action?: string },
  character: Character,
): boolean {
  if (character.location !== 'The Goblin Market' || character.in_combat) return false;
  const action = (chip.action ?? '').toLowerCase();
  if (!action.startsWith('sell ')) return false;
  const item = action.slice('sell '.length).trim();
  if (!item) return false;
  const inv = (character.inventory ?? []).map(entry => entry.toLowerCase().trim());
  if (inv.some(entry => entry === item || entry.includes(item))) return true;
  return (character.nib_shop_offers ?? []).some(
    offer => offer.kind === 'sell' && offer.action.toLowerCase() === action,
  );
}

function isNibBellSocialChip(
  chip: { key: string },
  character: Character,
): boolean {
  const flags = character.quest_flags ?? {};
  if (!flags.bell_quest_accepted || flags.bell_acquired || flags.bell_found) return false;
  switch (chip.key.toLowerCase()) {
    case 'market.ask_nib_bell':
    case 'market.bluff_nib_bell':
    case 'market.intimidate_nib_bell':
      return true;
    default:
      return false;
  }
}

function isSpecificTravelChip(chip: { key: string; action?: string; run?: string; label: string }): boolean {
  const hay = `${chip.key} ${chip.label} ${chip.action ?? ''} ${chip.run ?? ''}`.toLowerCase();
  const key = chip.key.toLowerCase();
  // A concrete, authored route is a scene move, not map clutter. This includes
  // the first quest hop, the cellar's newly opened passage, and later
  // continuation legs. Keep it in the capped primary deck so a player never
  // has to open More actions just to follow the current objective.
  return isTravelChip(chip)
    && !isMapTravelChip(chip)
    && (
      key.startsWith('quest-travel-')
      || key.includes('.travel')
      || key.includes('.passage_')
      || key.startsWith('travel.to_')
      || (key.includes('.')
        && hay.includes('travel to ')
        && !/^travel to\b/i.test(chip.label.trim()))
      || isAuthoredContinuationPlayChip(chip)
      || hay.includes('echo ward')
      || hay.includes('echo_ward')
    );
}

function ExploreDiceChipButton({
  chip,
  busy,
  highlighted,
  events,
  onAction,
  characterId,
  t,
}: {
  chip: { key: string; label: string; action?: string };
  busy: boolean;
  highlighted: boolean;
  events: JournalEvent[];
  onAction: (action: string, interactionId?: string) => void;
  characterId: string;
  t: (value: string) => string;
}) {
  const eventsAtClickRef = useRef(0);
  const spinStartedAtRef = useRef(0);
  const [pendingExplore, setPendingExplore] = useState(false);
  const [spinFace, setSpinFace] = useState(1);
  const [landedRoll, setLandedRoll] = useState<number | null>(null);
  const journalRoll = latestExplorationRollFromEvents(events);
  const rollFromThisAction = pendingExplore
    ? firstExplorationRollAfterIndex(events, eventsAtClickRef.current)
    : null;

  useEffect(() => {
    if (rollFromThisAction === null) return;
    const delay = exploreDiceLandDelayMs(spinStartedAtRef.current);
    const id = window.setTimeout(() => {
      setLandedRoll(rollFromThisAction);
      playExploreDiceLand();
    }, delay);
    return () => window.clearTimeout(id);
  }, [rollFromThisAction]);

  useEffect(() => {
    if (busy) return;
    setPendingExplore(wasPending => {
      if (wasPending) {
        const roll = firstExplorationRollAfterIndex(events, eventsAtClickRef.current);
        if (roll === null) setLandedRoll(null);
      }
      return false;
    });
  }, [busy, events]);

  const spinning = pendingExplore && landedRoll === null;
  useEffect(() => {
    if (!spinning) return;
    const id = window.setInterval(() => {
      setSpinFace(face => (face % 6) + 1);
    }, EXPLORE_DICE_SPIN_MS);
    return () => window.clearInterval(id);
  }, [spinning]);

  const handleClick = () => {
    if (busy || pendingExplore || !chip.action) return;
    dismissExploreDiceCoach(characterId);
    eventsAtClickRef.current = events.length;
    spinStartedAtRef.current = Date.now();
    setLandedRoll(null);
    setSpinFace((Math.floor(Math.random() * 6) + 1));
    setPendingExplore(true);
    playExploreDiceRoll();
    // Submit immediately: animation must never queue an action across a scene change.
    onAction(chip.action, chip.key.includes('.') ? chip.key : undefined);
  };

  const settled = landedRoll !== null;
  const idleRoll = !pendingExplore && journalRoll !== null ? journalRoll : null;
  const faceValue = spinning
    ? spinFace
    : settled
      ? landedRoll
      : idleRoll;
  const faceDisplay = faceValue === null ? 'd6' : String(faceValue);
  const explorePhase = spinning ? 'spinning' : settled ? 'landed' : 'idle';
  const shortLabel = spinning
    ? t('Rolling explore…')
    : settled && landedRoll !== null
      ? t('Explore roll')
      : t('Explore');

  return (
    <button
      type="button"
      data-testid="explore-dice-chip"
      data-explore-phase={explorePhase}
      data-interaction-id={chip.key}
      data-action={chip.action ?? ''}
      title={`${t(chip.label)} — ${t('Search the area for tracks, coin, or trouble')}${chip.action ? ` (${t(chip.action)})` : ''}`}
      className={`suggested-chip explore-dice-chip${highlighted ? ' suggested-chip-primary' : ''}${spinning ? ' explore-dice-chip--active' : ''}${settled ? ' explore-dice-chip--landed' : ''}`}
      disabled={busy || !chip.action}
      aria-label={`${shortLabel}${faceValue !== null ? ` — ${faceValue}` : ''}${idleRoll !== null && !pendingExplore ? ` — ${t('Last exploration roll')}: ${idleRoll}` : ''}`}
      onClick={handleClick}
    >
      <span className="explore-dice-face" aria-hidden="true" data-face={faceDisplay}>
        {faceDisplay}
      </span>
      <span className="explore-dice-label">{shortLabel}</span>
    </button>
  );
}

/** Authored continuation beats that must never be hidden behind the overflow menu. */
function isAlwaysVisibleAuthoredChip(
  chip: { key: string },
): boolean {
  const key = chip.key.toLowerCase();
  // These are authored continuation beats, not generic scene flavour. Keep
  // the explicit corridor discovery visible even when the row also has a
  // concrete travel leg and a class/background chip.
  if (key.startsWith('quest-travel-')) return true;
  return isAuthoredContinuationPlayChip(chip);
}

/** Pinned row only when the visual viewport can afford input + chips + nav (see play-layout E2E keyboard sim). */
const PIN_EXPLORE_DICE_MIN_HEIGHT = 400;

function effectiveViewportHeight(): number {
  if (typeof window === 'undefined') return 0;
  const visual = window.visualViewport;
  if (!visual) return window.innerHeight;
  const keyboardGap = window.innerHeight - visual.height - (visual.offsetTop || 0);
  // Software keyboard shrinks the visual viewport while layout height stays put.
  if (keyboardGap > 48) return visual.height;
  return window.innerHeight;
}

function usePinExploreDiceChipRow(): boolean {
  const [pinned, setPinned] = useState(
    () => typeof window !== 'undefined' && effectiveViewportHeight() >= PIN_EXPLORE_DICE_MIN_HEIGHT,
  );
  useEffect(() => {
    const sync = () => setPinned(effectiveViewportHeight() >= PIN_EXPLORE_DICE_MIN_HEIGHT);
    sync();
    window.addEventListener('resize', sync);
    const visual = window.visualViewport;
    visual?.addEventListener('resize', sync);
    visual?.addEventListener('scroll', sync);
    return () => {
      window.removeEventListener('resize', sync);
      visual?.removeEventListener('resize', sync);
      visual?.removeEventListener('scroll', sync);
    };
  }, []);
  return pinned;
}

export function ActionComposer(props: PlayScreenProps) {
  const {
    character, events, spells, locations, busy, error, onAction, onOpenMap, onOpenSheet,
  } = props;
  const { t, locale } = useI18n();
  const pinExploreDiceRow = usePinExploreDiceChipRow();
  const actionInputRef = useRef<HTMLInputElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const actionSheetRef = useRef<HTMLDivElement>(null);
  const [action, setAction] = useState('');
  const [selectedSpell, setSelectedSpell] = useState('');
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [sceneActionsOpen, setSceneActionsOpen] = useState(false);
  const [spellSheetOpen, setSpellSheetOpen] = useState(false);
  const [prepareSheetOpen, setPrepareSheetOpen] = useState(false);
  const [selectedPreparedSpells, setSelectedPreparedSpells] = useState<string[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingChipKey, setPendingChipKey] = useState('');
  const enemy = character.in_combat ? character.combatant : null;

  useEffect(() => {
    if (!busy) setPendingChipKey('');
  }, [busy]);
  const characterSpells = heroSpellRows(character, spells).map(row => row.spell);
  const modeledPickerSpells = spellsForPlayPicker(character, spells, busy);
  const pickerCantripSpells = modeledPickerSpells.filter(spell => spell.level === 0);
  const pickerLeveledSpells = modeledPickerSpells.filter(spell => spell.level > 0);
  const castablePickerSpells = modeledPickerSpells.filter(
    spell => !spellPickerBlockReasonKey(character, spell, busy),
  );
  const hasPotion = character.inventory.some(item => item.toLowerCase().includes('potion'));
  const preparation = character.spell_preparation;
  const canOpenPreparation = Boolean(
    preparation?.can_prepare
    && !character.in_combat
    && longRestChipAllowed(character.location),
  );
  const chipsRaw = playActionChips(character, events, locations, t, characterSpells.length > 0, hasPotion, locale);
  // Presentation order only — availability already curated by playActionChips / ScenePackage scores.
  // Context verbs (inspect/listen/NPC/quest) before travel; survey last. Free-text always separate.
  const chipsSorted = [...chipsRaw].sort((left, right) => {
    const leftExplore = isExploreDiceChip(left) ? 1 : 0;
    const rightExplore = isExploreDiceChip(right) ? 1 : 0;
    if (leftExplore !== rightExplore) return leftExplore - rightExplore;
    const leftTravel = isTravelChip(left) ? 1 : 0;
    const rightTravel = isTravelChip(right) ? 1 : 0;
    if (leftTravel !== rightTravel) return leftTravel - rightTravel;
    // Bare map "Travel" opener after concrete scene/quest chips.
    const leftMap = left.run === 'map' || left.key === 'travel' ? 1 : 0;
    const rightMap = right.run === 'map' || right.key === 'travel' ? 1 : 0;
    if (leftMap !== rightMap) return leftMap - rightMap;
    return 0;
  });
  // Scene/quest verbs in the scroller; d6 explore pins below when the viewport is tall enough.
  const exploreChip = pinExploreDiceRow ? chipsSorted.find(isExploreDiceChip) ?? null : null;
  const sceneChips = pinExploreDiceRow
    ? chipsSorted.filter(chip => !isExploreDiceChip(chip))
    : chipsSorted;
  const primaryChip = primaryPlayChipKey(
    character,
    events,
    locations,
    t,
    characterSpells.length > 0,
    hasPotion,
  );
  // Keep the active scene readable, but never bury the next authored journey
  // leg. A specific continuation route is a primary move (not overflow), while
  // the generic map opener stays available through More actions.
  const contextChips = sceneChips.filter(chip => !isTravelChip(chip));
  const pinnedSceneInspect = contextChips.find(
    chip => chip.key === 'cellar.inspect_panel' || chip.key === 'corridor.inspect_tracks',
  );
  const scenePkg = scenePackageForCharacter(character);
  const rankedContextChips = [...contextChips].sort((left, right) => {
    const scoreDelta = scorePlayChip(right, character, scenePkg) - scorePlayChip(left, character, scenePkg);
    if (scoreDelta !== 0) return scoreDelta;
    return contextChips.indexOf(left) - contextChips.indexOf(right);
  });
  const specificTravelChips = sceneChips
    .filter(isSpecificTravelChip)
    .sort((left, right) => {
      const scoreDelta = scorePlayChip(right, character, scenePkg) - scorePlayChip(left, character, scenePkg);
      if (scoreDelta !== 0) return scoreDelta;
      return sceneChips.indexOf(left) - sceneChips.indexOf(right);
    });
  const specificTravelChip = specificTravelChips[0];
  const authoredTravelChips = specificTravelChips.filter(isAlwaysVisibleAuthoredChip);
  const genericSpecificTravelChip = specificTravelChips.find(
    chip => !isAlwaysVisibleAuthoredChip(chip),
  );
  const backgroundFeature = resolveBackgroundFeatureChip(character, t);
  const backgroundFeatureContext = backgroundFeature
    ? contextChips.find(
      chip => (chip.action ?? '').toLowerCase() === backgroundFeature.action.toLowerCase(),
    )
    : undefined;
  const classCapabilityContext = contextChips.find(
    chip => scoreClassCapabilityChip(character, chip) > 0
      && !/^attack\b/i.test(chip.action ?? ''),
  ) ?? contextChips.find(chip => scoreClassCapabilityChip(character, chip) > 0);
  const npcTalk = resolveNpcTalkAction(character, t);
  const npcAsk = rankedContextChips.find(
    chip => /\.ask_/i.test(chip.key) || /^ask\b/i.test(chip.action ?? ''),
  );
  const npcContext = npcAsk ?? rankedContextChips.find(chip => {
    if (npcTalk && (chip.action ?? '').toLowerCase() === npcTalk.action.toLowerCase()) return true;
    return isNpcScenePlayChip(chip);
  });
  // Keep the established scene-package lead for ordinary authored actions. The
  // score is still used for route selection, but the primary row is filled by
  // scene role — NPC, class tool, objective — not by dumping every authored id.
  // ScenePackage suggestion order is not the player objective. Ranked chips
  // already encode the current discovery (e.g. brass token before flavour talk).
  const questTravel = resolveQuestTravelAction(character, locations, t);
  const questHopTravelChip = questTravel
    ? (
      specificTravelChips.find(chip =>
        (chip.action ?? '').toLowerCase() === questTravel.action.toLowerCase()
        && (
          isAlwaysVisibleAuthoredChip(chip)
          || isGreenHandPlayChip(chip)
          || /echo ward/i.test(`${chip.key} ${chip.label}`)
        ),
      )
      ?? specificTravelChips.find(
        chip => (chip.action ?? '').toLowerCase() === questTravel.action.toLowerCase(),
      )
    )
    : undefined;
  const restIsUrgent = character.max_hp > 0 && character.hp / character.max_hp <= 0.5;
  const objectiveContext = rankedContextChips.find(chip => {
    const key = chip.key.toLowerCase();
    const isRest = key === 'rest' || key === 'short_rest' || key.startsWith('rest.');
    if (isRest && !restIsUrgent) return false;
    if (character.quest_flags?.chapter_one_complete && isMoralAftermathPlayChip(chip)) return false;
    return true;
  }) ?? rankedContextChips.find(chip =>
    !(character.quest_flags?.chapter_one_complete && isMoralAftermathPlayChip(chip)),
  );
  const laterQuestHere = Boolean(
    character.quest_flags?.chapter_one_complete
    && (
      visibleQuestTimelineForCharacter(character).active?.location === character.location
      || (
        character.location === 'The Bandit Camp'
        && character.quest_flags?.green_hand_camp_fallout_known
        && !character.quest_flags?.green_hand_camp_fallout_complete
      )
    ),
  );
  const moralContext = laterQuestHere || character.quest_flags?.chapter_one_complete
    ? undefined
    : rankedContextChips.find(chip => isMoralAftermathPlayChip(chip));
  const ownedSellChip = rankedContextChips.find(chip => isOwnedMarketSellChip(chip, character));
  // Owned stall goods stay a scene verb at the market. A quest hop must remain
  // reachable, but it must not bury sell in More after the player just bought.
  const keepOwnedSellOnPrimary = Boolean(ownedSellChip);
  const marketTradeContext = ownedSellChip
    ?? rankedContextChips.find(chip => isNibBellSocialChip(chip, character));
  const pendingMoralChoiceChips = rankedContextChips.filter(chip => {
    const key = chip.key.toLowerCase();
    return key === 'shrine.altar_take' || key === 'shrine.altar_respect';
  });
  const currentSceneObjectiveChip = resolveGreenHandSceneObjectiveChip(character, rankedContextChips);
  // After the glyph is disarmed, bind/silence are the actual story choice.
  // Keep the canonical verbs on the primary row; skill-specific variants stay
  // in More actions so the player sees a clear two-way decision instead of
  // being left with only attack/inspect.
  const echoWardCanonicalChips = rankedContextChips.filter(isEchoWardResolutionPlayChip);
  const echoWardBindChip = rankedContextChips.find(
    chip => chip.key.toLowerCase() === 'crypt.bind_echo_ward',
  ) ?? echoWardCanonicalChips.find(
    chip => chip.key.toLowerCase().startsWith('crypt.bind_echo_'),
  ) ?? rankedContextChips.find(
    chip => chip.key.toLowerCase().startsWith('crypt.bind_echo_'),
  );
  const echoWardSilenceChip = rankedContextChips.find(
    chip => chip.key.toLowerCase() === 'crypt.silence_echo_ward',
  ) ?? echoWardCanonicalChips.find(
    chip => chip.key.toLowerCase().startsWith('crypt.silence_echo_'),
  ) ?? rankedContextChips.find(
    chip => chip.key.toLowerCase().startsWith('crypt.silence_echo_'),
  );
  const echoWardResolutionChips = [echoWardBindChip, echoWardSilenceChip]
    .filter((chip, index, all): chip is NonNullable<typeof chip> =>
      Boolean(chip) && all.findIndex(candidate => candidate?.key === chip?.key) === index,
    );
  // Corridor token / camp bounty / ledger proof are the current bell objective.
  // They must stay on the primary row even when stall sell and class threats
  // would otherwise fill the three scene slots.
  const currentQuestProofChips = rankedContextChips.filter(chip => {
    const key = chip.key.toLowerCase();
    return key === 'market.press_brass_moon_token'
      || key === 'market.press_camp_bounty'
      || key === 'market.confront_ledger'
      || key === 'market.ledger_demand_gold'
      || key === 'market.ledger_potion_discount';
  });
  // Help/refuse residue (IOU, runner cache, pilgrim favor) is the current
  // consequence of the camp choice. Ledger proof must not bury it in More.
  const currentMoralAftermathChips = laterQuestHere
    ? []
    : character.quest_flags?.chapter_one_complete
      ? []
      : rankedContextChips.filter(chip => isMoralAftermathPlayChip(chip));
  const currentPersistentConsequenceChips = rankedContextChips.filter(chip =>
    isPersistentMoralAftermathPlayChip(chip),
  );
  // Prefer the hop toward the current objective. A backward authored return
  // (for example Soft Ledger after Vex) must not hide the next adventure leg.
  const activeObjectiveLocationRaw = visibleQuestTimelineForCharacter(character).active?.location?.trim();
  const activeObjectiveLocation = activeObjectiveLocationRaw?.toLowerCase();
  const activeObjectiveNames = activeObjectiveLocation
    ? [
      activeObjectiveLocation,
      activeObjectiveLocation.replace(/^the\s+/, ''),
      displayLocation(activeObjectiveLocationRaw ?? '', locale).trim().toLowerCase(),
    ]
    : [];
  const objectiveAuthoredTravelChip = activeObjectiveNames.length > 0
    ? authoredTravelChips.find(chip => activeObjectiveNames.some(name => chip.label.toLowerCase().includes(name)))
    : undefined;
  const authoredContinuationTravelChip = objectiveAuthoredTravelChip
    ?? authoredTravelChips.find(chip =>
      isGreenHandPlayChip(chip) || /echo ward/i.test(`${chip.key} ${chip.label}`),
    );
  // At the current objective, leftover returns (for example landing → market)
  // must not crowd survey/pay/report verbs. Authored hops still win when the
  // next destination is elsewhere.
  const continuationTravelChip = objectiveAuthoredTravelChip
    ?? questHopTravelChip
    ?? (
      laterQuestHere
        ? undefined
        : (authoredContinuationTravelChip ?? authoredTravelChips[0] ?? genericSpecificTravelChip)
    );
  // Reserve a primary slot for travel only when that hop is actually shown.
  // At the objective itself, leftover exits must not shrink the scene verbs to two.
  const contextCap = continuationTravelChip ? 2 : 3;
  const roleContextChips = [
    ...pendingMoralChoiceChips,
    currentSceneObjectiveChip,
    ...echoWardResolutionChips,
    ...currentQuestProofChips,
    ...currentMoralAftermathChips,
    ...currentPersistentConsequenceChips,
    backgroundFeatureContext,
    classCapabilityContext,
    npcContext,
    moralContext,
    marketTradeContext,
    objectiveContext,
    pinnedSceneInspect,
  ].filter((chip, index, all): chip is NonNullable<typeof chip> =>
    Boolean(chip) && all.findIndex(candidate => candidate?.key === chip?.key) === index,
  );
  const mustKeepContextCount = [
    ...pendingMoralChoiceChips,
    currentSceneObjectiveChip,
    ...echoWardResolutionChips,
    ...currentQuestProofChips,
    ...currentMoralAftermathChips,
    ...currentPersistentConsequenceChips,
    backgroundFeatureContext,
    classCapabilityContext,
    currentQuestProofChips.length || currentMoralAftermathChips.length
      ? undefined
      : (keepOwnedSellOnPrimary ? ownedSellChip : undefined),
  ].filter((chip, index, all): chip is NonNullable<typeof chip> =>
    Boolean(chip) && all.findIndex(candidate => candidate?.key === chip?.key) === index,
  ).length;
  const primaryContextChips = [
    ...roleContextChips,
    ...rankedContextChips.filter(chip => {
      if (roleContextChips.some(roleChip => roleChip.key === chip.key)) return false;
      const key = chip.key.toLowerCase();
      const isRest = key === 'rest' || key === 'short_rest' || key.startsWith('rest.');
      if (isRest && questHopTravelChip && !restIsUrgent) return false;
      if (character.quest_flags?.chapter_one_complete && isMoralAftermathPlayChip(chip)) return false;
      return true;
    }),
  ].slice(0, Math.max(
    contextCap,
    mustKeepContextCount,
    Math.min(3, roleContextChips.length),
    pendingMoralChoiceChips.length >= 2 ? 4 : 0,
    currentQuestProofChips.length >= 2 ? currentQuestProofChips.length : 0,
    currentQuestProofChips.length
      + currentMoralAftermathChips.length
      + (backgroundFeatureContext ? 1 : 0)
      + (classCapabilityContext ? 1 : 0),
  ));
  const primarySceneChips = [
    ...primaryContextChips,
    ...(continuationTravelChip ? [continuationTravelChip] : []),
  ].filter((chip, index, all) => all.findIndex(candidate => candidate.key === chip.key) === index);
  const visibleSceneChips = primarySceneChips;
  const additionalSceneChips = sceneChips.filter(
    chip => !visibleSceneChips.some(visibleChip => visibleChip.key === chip.key),
  );

  // Mirror the engine's Czech cast-verb roots so free text gets the same
  // honest catalog-only warning as the canonical picker action. Players
  // naturally type forms such as "sesílám" or "zakouzlím", not only
  // infinitive "kouzlit".
  const actionSpellName = action
    .match(/^(?:cast|kouzl\S*|ses[íi]l\S*|zak(?:ou)?zl\S*)\s+(.+?)(?:\s+(?:at|na|proti)\s+.+)?$/i)?.[1]
    ?.trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
  // The engine accepts both canonical English ids and the localized Czech
  // spell name. Keep the composer warning on the same contract so a player
  // typing "sesílám Ohnivá koule" gets the honest catalog-only message before
  // submitting, just like the picker and the backend do.
  const actionSpell = characterSpells.find(spell => (
    actionSpellName != null
    && spellNameMatchesPlayerText(actionSpellName, spell.name, locale, t)
  ));
  const spellWarning = actionSpell && !spellEffectModeledForPlay(character, actionSpell)
    ? t('This spell has no modeled effect yet. It will not be sent and no spell slot will be spent.')
    : null;
  const spellNotice = actionSpell?.name === 'Healing Word'
    ? t('Healing Word uses your bonus action in combat.')
    : null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = action.trim();
    if (text && !busy && !spellWarning) {
      onAction(text);
      setAction('');
      setSelectedSpell('');
    }
  };

  const chipTitle = (chip: PlayActionChip): string | undefined => {
    if (!chip.action && chip.priceGp == null) return undefined;
    const action = chip.action ? t(chip.action) : '';
    const price = chip.priceGp == null ? '' : ` — ${chip.priceGp} ${t('gp')}`;
    const affordability = chip.afford === false ? ` — ${t('Not enough gold')}` : '';
    return `${action}${price}${affordability}`.trim();
  };

  const chipDisabled = (chip: PlayActionChip) => busy || chip.afford === false;

  const openSpellPicker = () => {
    if (castablePickerSpells.length > 0) setSpellSheetOpen(true);
  };

  const closeActionMenu = useCallback(() => setActionMenuOpen(false), []);
  const closeSceneActions = useCallback(() => setSceneActionsOpen(false), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);
  const closeSpellSheet = useCallback(() => setSpellSheetOpen(false), []);
  const closePrepareSheet = useCallback(() => setPrepareSheetOpen(false), []);

  useOverlayDismiss(actionMenuOpen, closeActionMenu, menuToggleRef);
  useOverlayDismiss(sceneActionsOpen, closeSceneActions, menuToggleRef);
  useOverlayDismiss(helpOpen, closeHelp, menuToggleRef);
  useOverlayDismiss(spellSheetOpen, closeSpellSheet, menuToggleRef);
  useOverlayDismiss(prepareSheetOpen, closePrepareSheet, menuToggleRef);

  useEffect(() => {
    if (spellSheetOpen && castablePickerSpells.length === 0) closeSpellSheet();
  }, [spellSheetOpen, castablePickerSpells.length, closeSpellSheet]);

  useEffect(() => {
    if (!actionMenuOpen) return;
    const first = actionSheetRef.current?.querySelector<HTMLButtonElement>('button');
    first?.focus();
  }, [actionMenuOpen]);

  useEffect(() => {
    setSceneActionsOpen(false);
    setSpellSheetOpen(false);
    setPrepareSheetOpen(false);
    setActionMenuOpen(false);
    setHelpOpen(false);
  }, [character.location, character.scene_package?.scene_id]);

  const handleChip = (chip: PlayActionChip) => {
    closeSceneActions();
    if (chip.run === 'map') {
      onOpenMap?.();
      return;
    }
    if (chip.run === 'focus') {
      actionInputRef.current?.focus();
      return;
    }
    if (chip.action) {
      setPendingChipKey(chip.key);
      onAction(chip.action, chip.key.includes('.') ? chip.key : undefined);
    }
  };

  const runMenuAction = (runner: () => void) => {
    closeActionMenu();
    runner();
  };

  const openPreparationPicker = () => {
    if (!preparation || !canOpenPreparation) return;
    setSelectedPreparedSpells([...preparation.selected]);
    closeActionMenu();
    setPrepareSheetOpen(true);
  };

  const submitPreparation = () => {
    if (!preparation || selectedPreparedSpells.length !== preparation.budget || busy) return;
    onAction(`prepare spells: ${selectedPreparedSpells.join(' and ')}`);
    closePrepareSheet();
  };

  const rejection = error
    ? actionRejectionCoach(
      error,
      character,
      events,
      locations,
      t,
      characterSpells.length > 0,
      hasPotion,
    )
    : null;

  useEffect(() => {
    if (latestExplorationRollFromEvents(events) !== null) {
      dismissExploreDiceCoach(character.id);
    }
  }, [events, character.id]);

  return (
    <div className="action-composer-wrap action-composer-text-first action-composer-immersive">
      {rejection && (
        <div className="action-rejection-coach" role="status">
          <p>{t(rejection.reasonKey)}</p>
          {rejection.alternative?.action && (
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => onAction(rejection.alternative!.action!)}
            >
              {t('Try instead')}: {t(rejection.alternative.label)}
            </button>
          )}
        </div>
      )}
      <form className="composer-input-shell composer-input-immersive" onSubmit={handleSubmit}>
        <div className="composer-field composer-field-immersive">
          <button
            type="button"
            ref={menuToggleRef}
            className="composer-menu-toggle"
            disabled={busy}
            aria-label={t('Play actions')}
            aria-expanded={actionMenuOpen}
            aria-haspopup="dialog"
            onClick={() => setActionMenuOpen(open => !open)}
          >
            <svg className="composer-menu-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M6 19c4-1 6-5 7-9l2-1 1 2c-1 4-4 8-9 10l-1-2Zm8.5-12.5 1.2-2.4 2.3.2-1.5 2.1 1.6 2.1-2.4-.4-1.6 1.8.4-3.4Z"
                fill="currentColor"
              />
            </svg>
          </button>
          <input
            ref={actionInputRef}
            value={action}
            onChange={event => {
              setAction(event.target.value);
              if (selectedSpell && !event.target.value.toLowerCase().includes(selectedSpell.toLowerCase())) {
                setSelectedSpell('');
              }
            }}
            placeholder={busy ? t('The narrator is writing…') : t('What will you do?')}
            disabled={busy}
            aria-label={t('Your action')}
            id="adventure-action-input"
          />
          <button
            type="submit"
            className="composer-send composer-send-immersive"
            disabled={busy || !action.trim() || Boolean(spellWarning)}
            aria-label={t('Send action')}
            aria-busy={busy}
          >
            {busy ? <span className="composer-send-spinner" aria-hidden="true" /> : <span aria-hidden="true">→</span>}
          </button>
        </div>
      </form>
      {visibleSceneChips.length > 0 && (
        <div className="suggested-actions-scroll">
          <div className="suggested-actions suggested-actions-row" aria-label={t('Suggested actions')}>
            {visibleSceneChips.map((chip, index) => {
              const chipPending = busy && pendingChipKey === chip.key;
              return (
              <button
                type="button"
                key={chip.key}
                data-interaction-id={chip.key}
                data-action={chip.action ?? ''}
                title={chipTitle(chip)}
                data-price-gp={chip.priceGp ?? undefined}
                data-afford={chip.afford === false ? 'false' : undefined}
                className={[
                  'suggested-chip',
                  index >= 3 || isMapTravelChip(chip) || isExploreDiceChip(chip) ? 'suggested-chip-secondary' : '',
                  chip.key === primaryChip ? 'suggested-chip-primary' : '',
                  chipPending ? 'suggested-chip-pending' : '',
                ].filter(Boolean).join(' ')}
                disabled={chipDisabled(chip)}
                aria-busy={chipPending || undefined}
                onClick={() => handleChip(chip)}
              >
                <span className="suggested-chip-glyph" aria-hidden="true">
                  {chipGlyph(chip.key, chip.label)}
                </span>
                <span className="suggested-chip-label">{t(chip.label)}</span>
                {chip.priceGp != null ? (
                  <span className="suggested-chip-price tabular-nums" data-testid="suggested-chip-price">
                    {chip.priceGp} {t('gp')}
                  </span>
                ) : null}
              </button>
            );
            })}
          </div>
          {additionalSceneChips.length > 0 && (
            <button
              type="button"
              className="suggested-actions-more-toggle"
              data-testid="suggested-actions-more"
              data-action-count={additionalSceneChips.length}
              aria-haspopup="dialog"
              aria-expanded={sceneActionsOpen}
              disabled={busy}
              onClick={() => setSceneActionsOpen(true)}
            >
              {t('More actions')}
            </button>
          )}
        </div>
      )}
      {exploreChip && pinExploreDiceRow && !character.in_combat && (
        <div className="explore-dice-chip-row">
          <ExploreDiceChipButton
            chip={exploreChip}
            busy={busy}
            highlighted={exploreChip.key === primaryChip}
            events={events}
            onAction={onAction}
            characterId={character.id}
            t={t}
          />
        </div>
      )}
      {sceneActionsOpen && additionalSceneChips.length > 0 && (
        <>
          <button
            type="button"
            className="composer-sheet-backdrop"
            aria-label={t('Close')}
            onClick={closeSceneActions}
          />
          <div
            className="composer-action-sheet scene-actions-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t('More actions')}
          >
            <div className="composer-action-sheet-head">
              <p className="composer-action-sheet-title">{t('More actions')}</p>
              <button
                type="button"
                className="composer-help-close"
                aria-label={t('Close')}
                onClick={closeSceneActions}
              >
                ×
              </button>
            </div>
            <ul className="composer-action-sheet-list">
              {additionalSceneChips.map(chip => (
                <li key={chip.key}>
                  <button
                    type="button"
                    data-interaction-id={chip.key}
                    data-action={chip.action ?? ''}
                    disabled={chipDisabled(chip)}
                    onClick={() => handleChip(chip)}
                  >
                    <span aria-hidden="true">{chipGlyph(chip.key, chip.label)}</span>{' '}
                    {t(chip.label)}
                    {chip.priceGp != null ? (
                      <span className="suggested-chip-price tabular-nums">{chip.priceGp} {t('gp')}</span>
                    ) : null}
                    {chip.afford === false ? (
                      <span className="suggested-chip-unaffordable">{t('Not enough gold')}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {actionMenuOpen && (
        <>
          <button type="button" className="composer-sheet-backdrop" aria-label={t('Close')} onClick={closeActionMenu} />
          <div
            ref={actionSheetRef}
            className="composer-action-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t('Play actions')}
          >
            <p className="composer-action-sheet-title">{t('Play actions')}</p>
            <ul className="composer-action-sheet-list">
              {character.in_combat ? (
                <li>
                  <button type="button" disabled={busy} onClick={() => runMenuAction(() => onAction(`attack ${enemy?.name ?? 'the enemy'}`))}>
                    ⚔ {t('Attack')}
                  </button>
                </li>
              ) : (
                <li>
                  <button type="button" disabled={busy} onClick={() => runMenuAction(() => onOpenMap?.())}>
                    ⌖ {t('Travel')}
                  </button>
                </li>
              )}
              <li>
                <button type="button" disabled={busy} onClick={() => runMenuAction(onOpenSheet)}>🎒 {t('Inventory')}</button>
              </li>
              {modeledPickerSpells.length > 0 && (
                <li>
                  <button
                    type="button"
                    disabled={busy || castablePickerSpells.length === 0}
                    onClick={() => runMenuAction(openSpellPicker)}
                  >
                    ✦ {t('Cast spell')}
                  </button>
                </li>
              )}
              {canOpenPreparation && (
                <li>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runMenuAction(openPreparationPicker)}
                  >
                    ◈ {t('Prepare spells')}
                  </button>
                </li>
              )}
              {character.in_combat && hasPotion && (
                <li>
                  <button type="button" disabled={busy} onClick={() => runMenuAction(() => onAction('use potion'))}>⚗ {t('Use potion')}</button>
                </li>
              )}
              {!character.in_combat && character.hp < character.max_hp && (
                <li>
                  <button type="button" disabled={busy} onClick={() => runMenuAction(() => onAction('rest'))}>◎ {t('Rest')}</button>
                </li>
              )}
              {additionalSceneChips.length > 0 && (
                <li>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      closeActionMenu();
                      setSceneActionsOpen(true);
                    }}
                  >
                    ⋯ {t('More actions')}
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    closeActionMenu();
                    setHelpOpen(true);
                  }}
                >
                  ? {t('How to play')}
                </button>
              </li>
            </ul>
          </div>
        </>
      )}
      {spellSheetOpen && modeledPickerSpells.length > 0 && (
        <>
          <button type="button" className="composer-sheet-backdrop" aria-label={t('Close')} onClick={closeSpellSheet} />
          <div className="composer-spell-sheet" role="dialog" aria-modal="true" aria-label={t('Pick a spell')}>
            <div className="composer-spell-sheet-head">
              <p className="composer-action-sheet-title">{t('Pick a spell')}</p>
              <button type="button" className="composer-help-close" aria-label={t('Close')} onClick={closeSpellSheet}>
                ×
              </button>
            </div>
            {pickerCantripSpells.length > 0 ? (
              <section className="composer-spell-picker-group" aria-label={t('Cantrips')}>
                <h3 className="composer-spell-picker-group-title">{t('Cantrips')}</h3>
                <ul className="composer-spell-sheet-list">
                  {pickerCantripSpells.map(spell => {
                    const blocked = spellPickerBlockReasonKey(character, spell, busy);
                    return (
                      <li key={spell.name}>
                        <SpellPickerRow
                          spell={spell}
                          character={character}
                          locale={locale}
                          t={t}
                          selected={selectedSpell === spell.name}
                          disabled={Boolean(blocked)}
                          blockMessage={blocked ? t(CAST_BLOCK_MESSAGES[blocked]) : null}
                          onPick={() => {
                            setSelectedSpell(spell.name);
                            setAction(buildCastAction(character, spell.name));
                            closeSpellSheet();
                            actionInputRef.current?.focus();
                          }}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
            {pickerLeveledSpells.length > 0 ? (
              <section className="composer-spell-picker-group" aria-label={t('Leveled spells')}>
                <h3 className="composer-spell-picker-group-title">{t('Leveled spells')}</h3>
                <ul className="composer-spell-sheet-list">
                  {pickerLeveledSpells.map(spell => {
                    const blocked = spellPickerBlockReasonKey(character, spell, busy);
                    return (
                      <li key={spell.name}>
                        <SpellPickerRow
                          spell={spell}
                          character={character}
                          locale={locale}
                          t={t}
                          selected={selectedSpell === spell.name}
                          disabled={Boolean(blocked)}
                          blockMessage={blocked ? t(CAST_BLOCK_MESSAGES[blocked]) : null}
                          onPick={() => {
                            setSelectedSpell(spell.name);
                            setAction(buildCastAction(character, spell.name));
                            closeSpellSheet();
                            actionInputRef.current?.focus();
                          }}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </div>
        </>
      )}
      {prepareSheetOpen && preparation && (
        <>
          <button type="button" className="composer-sheet-backdrop" aria-label={t('Close')} onClick={closePrepareSheet} />
          <div className="composer-spell-sheet" role="dialog" aria-modal="true" aria-label={t('Prepare spells')}>
            <div className="composer-spell-sheet-head">
              <div>
                <p className="composer-action-sheet-title">{t('Prepare spells')}</p>
                <p className="composer-spell-picker-help">
                  {t('Choose')} {preparation.budget} {t('leveled spell(s) for your next adventure.')}
                </p>
              </div>
              <button type="button" className="composer-help-close" aria-label={t('Close')} onClick={closePrepareSheet}>
                ×
              </button>
            </div>
            <ul className="composer-spell-sheet-list" data-testid="prepared-spell-picker">
              {preparation.available.map(name => {
                const selected = selectedPreparedSpells.includes(name);
                const disabled = !selected && selectedPreparedSpells.length >= preparation.budget;
                const spell = spells.find(candidate => candidate.name === name);
                return (
                  <li key={name}>
                    <button
                      type="button"
                      className={`spell-preparation-option${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={busy || disabled}
                      onClick={() => setSelectedPreparedSpells(current => (
                        selected
                          ? current.filter(item => item !== name)
                          : [...current, name]
                      ))}
                    >
                      <span>{displaySpellName(name, locale, t)}</span>
                      <small>{spell ? `${t('Level')} ${spell.level}` : ''}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
            {preparation.domain_always_prepared.length > 0 && (
              <p className="composer-spell-picker-help">
                {t('Always prepared')}: {preparation.domain_always_prepared.map(name => displaySpellName(name, locale, t)).join(', ')}
              </p>
            )}
            <button
              type="button"
              className="composer-send composer-preparation-submit"
              disabled={busy || selectedPreparedSpells.length !== preparation.budget}
              onClick={submitPreparation}
            >
              {t('Save prepared spells')} ({selectedPreparedSpells.length}/{preparation.budget})
            </button>
          </div>
        </>
      )}
      {spellWarning && <p className="spell-warning" role="status">{spellWarning}</p>}
      {!spellWarning && spellNotice && <p className="spell-warning" role="status">{spellNotice}</p>}
      {helpOpen && (
        <>
          <button type="button" className="composer-sheet-backdrop" aria-label={t('Close help')} onClick={closeHelp} />
          <div className="composer-help-popover" role="dialog" aria-modal="true" aria-label={t('How to play')}>
            <div className="composer-help-head">
              <p className="composer-action-sheet-title">{t('How to play')}</p>
              <button type="button" className="composer-help-close" aria-label={t('Close help')} onClick={closeHelp}>
                ×
              </button>
            </div>
            <p>{t('Tap a suggested action, or describe what you try in your own words — Czech or English. The game rules resolve the outcome; unclear intent asks a short clarifying question.')}</p>
            <p>{t('Explore searches the scene — tracks, loot, or a fight may follow. Scene chips handle travel, NPCs, and quests.')}</p>
            <p>{t('Rejected or clarifying turns do not spend narrator credits, items, or luck. Action words still help ability checks: force (strength), stealth (dexterity), endure (constitution), inspect (intelligence), notice (wisdom), persuade (charisma).')}</p>
            <p>{t('In combat, tap Attack or a spell, then End turn when your main action is spent. Lite narration is always free; narrator credits apply only when you use extended AI narration.')}</p>
          </div>
        </>
      )}
    </div>
  );
}
