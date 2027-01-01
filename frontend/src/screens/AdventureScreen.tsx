import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dismissExploreDiceCoach, exploreDiceCoachDismissed, shouldShowExploreDiceCoach } from '../game/playerOnboarding';
import { isExploreDiceChip } from '../game/exploreDice';
import {
  ActionComposer,
  ActionOutcomePanel,
  PlayAdventureTopBar,
  PlayCharacterStatusRail,
  PlayCoachingStrip,
  PlayJournal,
  PlayErrorPanel,
  TurnDeltaStrip,
  type PlayScreenProps,
} from './sharedPlayUI';
import { AdventureSceneContext } from './AdventureSceneContext';
import { PlaySceneIllustration } from '../components/PlaySceneIllustration';
import { buildSceneContextView } from '../game/sceneContextModel';
import { useI18n } from '../i18n';
import { displayArrivalBeat, displayLocation, presentEngineEventLine } from '../i18n/gameDisplay';
import { explorationClassCapabilityHint, playActionChips } from '../game/gameActions';
import { locationDescription } from '../map/worldMap';
import {
  advanceReplyReveal,
  capScrollDeltaForAnchor,
  replyScrollDelta,
  replyScrollDeltaSceneFirst,
  scrollDeltaKeepingPlateAndReply,
  compactOpeningSituationScrollDelta,
  type ReplyRevealState,
} from './adventureReplyReveal';
import { useMobilePlayLatestPrimary } from '../hooks/useMobilePlayLayout';

export function extractMoralChoiceOptions(eventResult: string): string[] | null {
  // Moral choice prose has an explicit `('option a' / 'option b')` shape.
  // Do not scan for quoted fragments alone: ordinary narration contains
  // apostrophes (`Mara's`, `stalker's`) and can otherwise render fake chips.
  const options: string[] = [];
  const pairPattern = /'([^']+)\s*'\s*\/\s*'([^']+)'/g;
  for (const match of eventResult.matchAll(pairPattern)) {
    options.push(match[1], match[2]);
    if (options.length >= 4) break;
  }
  return options.length >= 2 ? options : null;
}

function normalizeChoiceToken(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function resolveMoralChoiceButtons(
  options: string[],
  composerChips: ReturnType<typeof playActionChips>,
  t: (key: string) => string,
): Array<{ key: string; label: string; action: string }> | null {
  const actionable = composerChips.filter(chip => Boolean(chip.action));
  if (!actionable.length) {
    return options.map(option => ({ key: option, label: option, action: option }));
  }
  const resolved = options.map((option) => {
    const needle = normalizeChoiceToken(option);
    const chip = actionable.find((row) => {
      const action = normalizeChoiceToken(row.action ?? '');
      const label = normalizeChoiceToken(t(row.label));
      return action === needle || label === needle || needle.includes(action) || action.includes(needle);
    });
    return {
      key: option,
      label: option,
      action: chip?.action ?? option,
    };
  });
  const composerAlreadySurfaces = resolved.every(row =>
    actionable.some(chip => normalizeChoiceToken(chip.action ?? '') === normalizeChoiceToken(row.action)),
  );
  if (composerAlreadySurfaces) return null;
  return resolved;
}

function MoralChoiceCard({
  character,
  events,
  locations,
  spells,
  latestResult,
  onAction,
  busy,
}: {
  character: PlayScreenProps['character'];
  events: PlayScreenProps['events'];
  locations: PlayScreenProps['locations'];
  spells: PlayScreenProps['spells'];
  latestResult: string;
  onAction: (action: string, interactionId?: string) => void;
  busy: boolean;
}) {
  const { t, locale } = useI18n();
  const options = useMemo(() => extractMoralChoiceOptions(latestResult), [latestResult]);
  const choices = useMemo(() => {
    if (!options || options.length < 2) return null;
    const hasPotion = character.inventory.some(item => item.toLowerCase().includes('potion'));
    const chips = playActionChips(
      character,
      events,
      locations,
      t,
      spells.length > 0,
      hasPotion,
      locale,
    );
    return resolveMoralChoiceButtons(options, chips, t);
  }, [character, events, locations, locale, options, spells.length, t]);

  if (!choices || choices.length < 2) return null;

  return (
    <div
      className="quest-next-card moral-choice-card"
      role="complementary"
      aria-label={t('Choice')}
      data-testid="play-moral-choice-card"
    >
      <p className="eyebrow">{t('MAKE YOUR CHOICE')}</p>
      <div className="moral-choice-actions">
        {choices.map((choice) => (
          <button
            key={choice.key}
            type="button"
            className="moral-choice-chip"
            disabled={busy}
            data-action={choice.action}
            onClick={() => onAction(choice.action)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Genuine authored arrival beat — never invent; skip if it duplicates plate atmosphere. */
function OpeningNarration({
  location,
  locations,
  atmosphere,
}: {
  location: string;
  locations: PlayScreenProps['locations'];
  atmosphere: string | null;
}) {
  const { locale } = useI18n();
  const raw = locationDescription(location, locations);
  if (!raw) return null;
  const beat = displayArrivalBeat(raw, locale);
  if (!beat.trim()) return null;
  if (atmosphere && roughlySameLine(beat, atmosphere)) return null;
  return (
    <article className="play-opening-narration" data-testid="play-opening-narration">
      <p className="play-opening-narration-prose">{beat}</p>
    </article>
  );
}

function roughlySameLine(a: string, b: string): boolean {
  const tokens = (text: string) => new Set(
    text.toLowerCase().split(/\W+/).filter(token => token.length > 3),
  );
  const left = tokens(a);
  const right = tokens(b);
  let overlap = 0;
  for (const token of left) {
    if (right.has(token)) overlap += 1;
    if (overlap >= 2) return true;
  }
  return false;
}

export function AdventureScreen(props: PlayScreenProps) {
  const {
    character,
    events,
    turnDelta,
    questToast,
    onOpenQuests,
    onOpenJournal,
    onOpenMap,
    onOpenFeedback,
    onOpenSheet,
    locations,
    economy,
  } = props;
  const { t, locale } = useI18n();
  const latestResult = events.length > 0 ? events[events.length - 1].result : '';
  const sceneContext = useMemo(() => buildSceneContextView(character), [character]);
  const hasPersistentScene = Boolean(sceneContext);
  const placeName = displayLocation(character.location || 'The Whispering Cellar', locale);
  const atmosphereBeat = useMemo(() => {
    if (!sceneContext?.atmosphere) return null;
    const translated = t(sceneContext.atmosphere);
    if (translated !== sceneContext.atmosphere) return translated;
    return presentEngineEventLine(sceneContext.atmosphere, locale);
  }, [sceneContext?.atmosphere, t, locale]);

  const [dismissedCoachHero, setDismissedCoachHero] = useState<string | null>(null);
  const classCapabilityHint = hasPersistentScene
    ? explorationClassCapabilityHint(character, t)
    : null;
  const showExploreDiceCoach = dismissedCoachHero !== character.id
    && shouldShowExploreDiceCoach(character, events)
    && (events.length === 0 || !classCapabilityHint)
    && playActionChips(character, events, locations, t, props.spells.length > 0,
      character.inventory.some(item => item.toLowerCase().includes('potion')), locale).some(isExploreDiceChip);

  const mobileSceneFirstScroll = useMobilePlayLatestPrimary();
  const replyRef = useRef<HTMLDivElement>(null);
  const sceneScrollRef = useRef<HTMLDivElement>(null);
  const latestEvent = events[events.length - 1];
  const initialCellarTip = events.length === 0 && character.location === 'The Whispering Cellar'
    && !character.quest_flags?.bell_quest_accepted;
  const coaching = (
    <PlayCoachingStrip
      character={character}
      events={events}
      onOpenQuests={onOpenQuests}
      suppressScenePrompt={hasPersistentScene}
    />
  );
  const revealState = useRef<ReplyRevealState>({
    heroId: character.id,
    settledEventId: latestEvent?.id,
    submitted: false,
  });
  useLayoutEffect(() => {
    const next = advanceReplyReveal(revealState.current, character.id, latestEvent?.id, props.busy);
    revealState.current = next.state;
    if (!next.reveal) return;
    const scene = sceneScrollRef.current;
    if (!scene || !scene.clientHeight || getComputedStyle(scene).overflowY !== 'auto') return;
    // Scroll the latest narration beat — not the whole peek box — so mobile full-chronicle
    // feeds still bring the new reply into the play-chapter-main scrollport.
    const replyRoot = replyRef.current;
    // Align the latest beat from its start so a long truthful outcome is not
    // clipped to the last fact line.
    const revealTarget = replyRoot?.querySelector('.journal-scene > .journal-beat:last-child')
      ?? replyRoot?.querySelector('.journal-beat:last-child .journal-narration')
      ?? replyRoot;
    if (!revealTarget || !(revealTarget instanceof HTMLElement) || !revealTarget.clientHeight) return;
    const bounds = scene.getBoundingClientRect();
    const top = bounds.top + scene.clientTop;
    const viewport = { top, bottom: top + scene.clientHeight };
    const replyBounds = revealTarget.getBoundingClientRect();
    let delta = mobileSceneFirstScroll
      ? replyScrollDeltaSceneFirst(viewport, replyBounds)
      : replyScrollDelta(viewport, replyBounds);
    if (mobileSceneFirstScroll && delta > 0) {
      // Keep a glance of the painted plate, not only the situation card under it.
      const plate = scene.querySelector('[data-testid="play-scene-illustration"]');
      const stage = scene.querySelector('.play-world-stage');
      if (plate instanceof HTMLElement) {
        delta = scrollDeltaKeepingPlateAndReply(
          delta,
          viewport,
          plate.getBoundingClientRect(),
          replyBounds,
        );
      } else if (stage instanceof HTMLElement) {
        delta = capScrollDeltaForAnchor(delta, viewport, stage.getBoundingClientRect(), 72);
      }
    }
    if (delta !== 0) scene.scrollTop += delta;
  }, [character.id, mobileSceneFirstScroll, props.busy, latestEvent?.id, latestEvent?.result.length]);

  useLayoutEffect(() => {
    if (events.length === 0) return;
    const scene = sceneScrollRef.current;
    if (!scene || !scene.clientHeight || getComputedStyle(scene).overflowY !== 'auto') return;
    const latest = replyRef.current?.querySelector('.journal-scene > .journal-beat:last-child');
    if (!(latest instanceof HTMLElement) || !latest.clientHeight) return;
    const bounds = scene.getBoundingClientRect();
    const viewport = { top: bounds.top + scene.clientTop, bottom: bounds.top + scene.clientTop + scene.clientHeight };
    const replyBounds = latest.getBoundingClientRect();
    const delta = replyScrollDeltaSceneFirst(viewport, replyBounds);
    if (delta !== 0) scene.scrollTop += delta;
  }, [events.length, latestEvent?.id, character.id, character.location]);

  useLayoutEffect(() => {
    if (events.length > 0) return;
    const alignCompactSituation = () => {
      const scene = sceneScrollRef.current;
      if (!scene || !scene.clientHeight || getComputedStyle(scene).overflowY !== 'auto') return;
      const plate = scene.querySelector('[data-testid="play-scene-illustration"]');
      const risk = scene.querySelector('[data-testid="play-situation-risk"]');
      if (!(plate instanceof HTMLElement) || !(risk instanceof HTMLElement)) return;
      const firstStake = risk.getBoundingClientRect();
      // The first fold is responsible for the immediate danger signal. The
      // objective may be much taller than the remaining mobile viewport; using
      // it as the scroll anchor can therefore veto a safe scroll that would
      // bring the risk into view. It remains available below the fold and in
      // Scene details, while the risk is the information the player needs
      // before choosing an action.
      const anchorRect = { top: firstStake.top, bottom: firstStake.bottom };
      const bounds = scene.getBoundingClientRect();
      const viewport = { top: bounds.top + scene.clientTop, bottom: bounds.top + scene.clientTop + scene.clientHeight };
      const delta = compactOpeningSituationScrollDelta(
        viewport,
        plate.getBoundingClientRect(),
        anchorRect,
      );
      if (delta !== 0) scene.scrollTop += delta;
    };
    alignCompactSituation();
    const scene = sceneScrollRef.current;
    if (!scene) return;
    const observed = [
      scene.querySelector('[data-testid="adventure-scene-context"]'),
      scene.querySelector('[data-testid="play-scene-illustration"]'),
    ].filter((node): node is HTMLElement => node instanceof HTMLElement);
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
        alignCompactSituation();
      })
      : null;
    for (const node of observed) observer?.observe(node);
    // On narrow Chromium viewports the webfont can finish after the first
    // layout effect. That changes wrapping in the compact situation card
    // without necessarily resizing the observed children in the same frame.
    // Re-run the same deterministic anchor calculation once fonts and the
    // scrollport have settled so the first danger signal remains in the fold.
    let active = true;
    const fontsReady = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
    fontsReady?.then(() => {
      if (!active) return;
      alignCompactSituation();
      requestAnimationFrame(alignCompactSituation);
    });
    observer?.observe(scene);
    requestAnimationFrame(() => {
      alignCompactSituation();
      requestAnimationFrame(alignCompactSituation);
    });
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [events.length, hasPersistentScene, character.id, character.location]);

  return (
    <section
      className={`screen game-screen adventure-screen text-first play-fantasy-screen play-scene-dominant play-chapter-one-layout${events.length > 0 ? ' play-has-story-beat' : ''}`}
      data-play-composition="scene-dominant"
    >
      <PlayAdventureTopBar character={character} economy={economy} />

      <div className="play-chapter-body">
        <div ref={sceneScrollRef} className="play-chapter-main">
          {!character.in_combat ? (
            <div className="play-world-stage" data-testid="play-world-stage">
              <div className="play-world-stage-head">
                <h1
                  className="play-world-location"
                  id="play-scene-title"
                  data-testid="play-world-location"
                >
                  {placeName}
                </h1>
              </div>
              <PlaySceneIllustration
                location={character.location || 'The Whispering Cellar'}
                atmosphere={atmosphereBeat}
              />
              {hasPersistentScene ? (
                <AdventureSceneContext
                  character={character}
                  busy={props.busy}
                  expandedByDefault={false}
                  autoExpandOnArrive={false}
                  playerFacingCompact
                  atmosphereOnIllustration={Boolean(atmosphereBeat)}
                  onAction={props.onAction}
                  onOpenQuests={onOpenQuests}
                />
              ) : null}
              {events.length === 0 && hasPersistentScene ? (
                <OpeningNarration
                  location={character.location || 'The Whispering Cellar'}
                  locations={locations}
                  atmosphere={atmosphereBeat}
                />
              ) : null}
            </div>
          ) : null}

          <div ref={replyRef} className="game-play-story game-play-story-peek" data-testid="play-story-peek">
            <PlayJournal
              {...props}
              preferPersistentScene={hasPersistentScene}
              suppressNpcTopics
              suppressLatestNarration={atmosphereBeat}
            />
          </div>
        </div>

        <PlayCharacterStatusRail
          character={character}
          economy={economy}
          busy={props.busy}
          onOpenSheet={onOpenSheet}
          onOpenQuests={onOpenQuests}
          onOpenMap={onOpenMap}
          onOpenJournal={onOpenJournal}
          onOpenFeedback={onOpenFeedback}
        />
      </div>

      <div className="play-chapter-foot">
        <TurnDeltaStrip message={turnDelta} />
        <ActionOutcomePanel
          feedback={props.actionFeedback}
          onDismiss={props.onDismissActionFeedback}
          onAction={props.onAction}
          busy={props.busy}
        />
        {questToast ? <p className="quest-step-toast" role="status">{questToast}</p> : null}
        <MoralChoiceCard
          character={character}
          events={events}
          locations={locations}
          spells={props.spells}
          latestResult={latestResult}
          onAction={props.onAction}
          busy={props.busy}
        />
        <PlayErrorPanel error={props.error} onOpenSettings={props.onOpenSettings} onRetry={props.onRetryError} />
        <ActionComposer {...props} />
        <div className="play-chapter-foot-coaching" data-testid="play-foot-coaching">
          {showExploreDiceCoach && (
            <div
              className="explore-dice-onboarding"
              data-testid="explore-dice-onboarding"
              role="complementary"
              aria-label={t('Explore tip')}
            >
              {initialCellarTip ? coaching : (
                <p>{t('Tap Explore to search the area. Each survey can reveal tracks, gold, or danger.')}</p>
              )}
              <button
                type="button"
                className="text-button explore-dice-onboarding-dismiss"
                onClick={() => {
                  dismissExploreDiceCoach(character.id);
                  setDismissedCoachHero(character.id);
                }}
              >
                {t('Got it')}
              </button>
            </div>
          )}
          {(!initialCellarTip || (!showExploreDiceCoach && !exploreDiceCoachDismissed(character.id))) && coaching}
        </div>
      </div>
    </section>
  );
}
