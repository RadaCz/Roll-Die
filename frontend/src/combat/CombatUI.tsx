import { useEffect, useMemo, useRef, useState } from 'react';
import type { TurnPhase } from '../pendingTurn';
import type { Character, Economy, JournalEvent, Spell } from '../types';
import { isLiteOnlyNarration } from '../economy/narratorAvailability';
import { useI18n } from '../i18n';
import { SpellSlots } from '../components/characterVitals';
import { splitJournalResult, splitNarrationAndFacts } from '../components/journalBlocks';
import {
  buildCombatActionDeck,
  buildReactionCombatActions,
  isPlayerCombatTurn,
  isReactionWindow,
  lastCombatBeat,
  lastPlayerResolutionCombatBeat,
  playerParalyzed,
} from './combatActions';
import {
  displayCreature,
  displayInventoryLabel,
  presentEngineEventLine,
  presentEngineNarration,
} from '../i18n/gameDisplay';
import { buildReactionWindowHint, buildTacticalCombatHint } from './combatTacticalHint';
import {
  combatAtmosphereLine,
  combatFirstFightClassTip,
  combatIntroProse,
  latestCombatWasTriggeredBySurveyRoll,
  isFirstCombatEncounter,
  isPreStrikeCombatBeat,
} from './combatDisplay';
import { CombatIcon, EnemyPortraitPlate } from './combatIcons';
import { isBellWardenCombatant } from './bellWardenCombatant';
import {
  chipsFromResolution,
  suggestNextCombatAction,
} from './combatResolution';
import { combatActionCostLabel } from './combatActionCost';
import { economyDenialReason, readCombatEconomy, spellEconomySlot } from './combatEconomy';
import { CombatBattlefieldTrack } from './CombatBattlefieldTrack';
import { playCombatAttackSwing } from '../audio/gameAudio';
import { formatWeaponRangeFromFt, formatWizardSpeedFt } from '../character/wizardDisplay';
import { formatWeaponRangeDenialDetail } from './combatWeaponRange';
import { combatDecisionRangeStatus } from './combatDecisionRangeStatus';
import { rangeDisadvantageLabel, readCombatTactics } from './combatRange';
import type { CombatActionDeckModel, CombatActionItem } from './combatActions';
import { sneakAttackCombatStatus } from './combatSneakAttack';
import { combatTurnStatusLine } from './combatTurnStatus';
import { CombatIntentComposer } from '../screens/sharedPlayUI';

/** Engine-owned post-effect HP on pinned beats — avoid duplicating live combatant vitals. */
function resolutionChipsIncludeFoeHp(chipList: { id: string }[]): boolean {
  return chipList.some(chip => chip.id.endsWith('-enemy-hp') || chip.id === 'enemy-hp');
}

type CombatDeckTab = 'weapons' | 'spells' | 'items' | 'abilities';

const COMBAT_DECK_TAB_PRIORITY: CombatDeckTab[] = ['abilities', 'spells', 'weapons', 'items'];

function combatDeckTabCounts(deck: CombatActionDeckModel) {
  const weapons = deck.main.filter(item => item.kind === 'attack' || item.kind === 'flee').length;
  return {
    weapons,
    spells: deck.abilityActions.length,
    items: deck.itemActions.length,
    abilities: deck.classPowerActions.length + deck.tactics.length,
  };
}

function spellDeckItemEnabled(
  item: CombatActionItem,
  economy: ReturnType<typeof readCombatEconomy>,
  t: (key: string) => string,
  character: Character,
): boolean {
  if (item.disabled || !item.action) return false;
  if (item.kind !== 'spell') return true;
  return !economyDenialReason(economy, spellEconomySlot(item.label), t, character);
}

function combatDeckTabEnabledCounts(
  deck: CombatActionDeckModel,
  economy: ReturnType<typeof readCombatEconomy>,
  t: (key: string) => string,
  character: Character,
): Record<CombatDeckTab, number> {
  const weapons = deck.main.filter(
    item => (item.kind === 'attack' || item.kind === 'flee') && !item.disabled && item.action,
  ).length;
  const spells = deck.abilityActions.filter(item => spellDeckItemEnabled(item, economy, t, character)).length;
  const items = deck.itemActions.filter(item => !item.disabled && item.action).length;
  const abilities = [...deck.classPowerActions, ...deck.tactics].filter(
    item => !item.disabled && item.action,
  ).length;
  return { weapons, spells, items, abilities };
}

type CombatQuickHubEntry = { item: CombatActionItem; tab: CombatDeckTab };

function buildCombatQuickHub(
  deck: CombatActionDeckModel,
  economy: ReturnType<typeof readCombatEconomy>,
  t: (key: string) => string,
  character: Character,
  activeTab: CombatDeckTab,
  maxPerTab = 2,
): CombatQuickHubEntry[] {
  const enabled = (item: CombatActionItem) => !item.disabled && Boolean(item.action);
  const out: CombatQuickHubEntry[] = [];
  const push = (item: CombatActionItem, tab: CombatDeckTab) => {
    if (tab === activeTab) return;
    if (!enabled(item)) return;
    if (out.some(entry => entry.item.id === item.id)) return;
    const tabCount = out.filter(entry => entry.tab === tab).length;
    if (tabCount >= maxPerTab) return;
    out.push({ item, tab });
  };

  for (const item of deck.classPowerActions) {
    push(item, 'abilities');
    if (out.some(entry => entry.tab === 'abilities')) break;
  }
  for (const item of deck.main) {
    if (item.kind === 'attack' || item.kind === 'flee') push(item, 'weapons');
  }
  for (const item of deck.abilityActions) {
    if (item.kind === 'spell' && !spellDeckItemEnabled(item, economy, t, character)) continue;
    push(item, 'spells');
  }
  for (const item of deck.classPowerActions) push(item, 'abilities');
  for (const item of deck.tactics) push(item, 'abilities');
  for (const item of deck.itemActions) push(item, 'items');

  return out;
}

function pickPreferredCombatDeckTab(
  enabled: Record<CombatDeckTab, number>,
  deck: CombatActionDeckModel,
  character: Character,
): CombatDeckTab {
  const classChar = character.character_class;
  if (classChar === 'wizard' && enabled.spells > 0) {
    return 'spells';
  }
  const classPowerReady = deck.classPowerActions.some(
    item => !item.disabled && Boolean(item.action),
  );
  const attackReady = deck.main.some(
    item => item.kind === 'attack' && !item.disabled && Boolean(item.action),
  );
  if (
    classPowerReady
    && enabled.abilities > 0
    && classChar !== 'wizard'
    && classChar !== 'fighter'
    && (!attackReady || classChar === 'cleric' || classChar === 'rogue')
  ) {
    return 'abilities';
  }
  if (attackReady) return 'weapons';
  const tactics = readCombatTactics(character);
  const rangeBlocked = tactics?.weapon_range?.can_attack === false;
  const rangedSpellReady = deck.abilityActions.some(
    item => item.kind === 'spell' && !item.disabled && Boolean(item.action),
  );
  if (rangeBlocked && rangedSpellReady && enabled.spells > 0) {
    return 'spells';
  }
  for (const tab of COMBAT_DECK_TAB_PRIORITY) {
    if (enabled[tab] > 0) return tab;
  }
  return 'weapons';
}

function economyChipLabel(
  available: boolean,
  label: string,
  t: (key: string) => string,
): string {
  return available ? label : `${label} — ${t('spent')}`;
}

function legacyCombatFactTone(label: string): 'hit' | 'miss' | 'neutral' {
  if (/\b(miss|failure|failed|neúspěch|minut[íi])\b/i.test(label)) return 'miss';
  if (/\b(hit|success|defeated|zásah|úspěch|poražen|padl)\b/i.test(label)) return 'hit';
  return 'neutral';
}

export function CombatTacticalHintStrip({
  character,
  spells,
}: {
  character: Character;
  spells: Spell[];
}) {
  const { t, locale } = useI18n();
  const hint = useMemo(
    () => buildTacticalCombatHint(character, locale, t, spells),
    [character, locale, t, spells],
  );
  if (!hint) return null;
  return (
    <div className="combat-tactical-hint-wrap combat-tactical-hint-deck">
      <p className="combat-tactical-hint" role="status">
        {hint.summary}
      </p>
      {hint.detail && hint.detail !== hint.summary ? (
        <details className="combat-tactical-detail">
          <summary>{t('Why?')}</summary>
          <p>{hint.detail}</p>
        </details>
      ) : null}
    </div>
  );
}

export function CombatTacticsStrip({ character }: { character: Character }) {
  const { t, locale } = useI18n();
  const tactics = readCombatTactics(character);
  if (!character.in_combat || !tactics) return null;
  const wr = tactics.weapon_range;
  const dis = rangeDisadvantageLabel(wr?.disadvantage_reason, t);
  const fmtDist = (ft: number) => (locale === 'cs' ? formatWizardSpeedFt(ft, locale) : `${ft} ${t('ft.')}`);
  const showMovementLeft =
    tactics.movement_remaining_ft != null
    && isPlayerCombatTurn(character)
    && !playerParalyzed(character)
    && !isReactionWindow(character);
  const showDodgeActive =
    Boolean(character.dodging)
    && isPlayerCombatTurn(character)
    && !playerParalyzed(character)
    && !isReactionWindow(character);
  return (
    <div className="combat-tactics-strip" role="status" aria-label={t('Movement and defense')}>
      {showDodgeActive && (
        <p
          className="combat-tactics-line combat-tactics-dodge-active"
          data-testid="combat-dodge-active-status"
        >
          {t(
            'Combat status: Defend active — visible attackers have disadvantage until your next turn.',
          )}
        </p>
      )}
      {showMovementLeft && (
        <p className="combat-tactics-line">
          {t('Movement left')}: <strong>{fmtDist(tactics.movement_remaining_ft!)}</strong>
        </p>
      )}
      {wr && (
        <p className="combat-tactics-line">
          {t('Weapon')}: <strong>{wr.weapon_key ? (locale === 'cs' ? displayInventoryLabel(wr.weapon_key, locale) : wr.weapon_key) : '—'}</strong>
          {' · '}
          {t('Range')}: <strong>{formatWeaponRangeFromFt(wr.normal_ft ?? 5, wr.long_ft, locale)}</strong>
          {dis && <span className="combat-tactics-warn"> — {dis}</span>}
        </p>
      )}
    </div>
  );
}

export function CombatActionEconomyStrip({ character }: { character: Character }) {
  const { t } = useI18n();
  const economy = readCombatEconomy(character);
  if (!economy.inPlayerTurn && character.combat_turn === 'enemy' && !character.combat_reaction_pending?.kind) {
    return null;
  }
  return (
    <ul
      className="combat-economy-strip combat-economy-status"
      role="list"
      aria-label={t('Action economy')}
      data-testid="combat-action-economy"
    >
      <li className={economy.actionAvailable ? 'available' : 'spent'}>
        <span>{economyChipLabel(economy.actionAvailable, t('Main action'), t)}</span>
      </li>
      <li className={economy.bonusAvailable ? 'available' : 'spent'}>
        <span>{economyChipLabel(economy.bonusAvailable, t('Bonus action'), t)}</span>
      </li>
      <li className={economy.reactionAvailable ? 'available' : 'spent'}>
        <span>{economyChipLabel(economy.reactionAvailable, t('Reaction'), t)}</span>
      </li>
    </ul>
  );
}

export function CombatArena({
  character,
  narrationEconomy,
  busy,
  spells,
  turnPhase = 'idle',
}: {
  character: Character;
  narrationEconomy?: Economy | null;
  busy: boolean;
  spells: Spell[];
  turnPhase?: TurnPhase;
}) {
  const { t, locale } = useI18n();
  const enemy = character.combatant;
  const bellWarden = isBellWardenCombatant(enemy);
  const wardenPhase = enemy?.boss_phase ?? 1;
  const playerTurn = isPlayerCombatTurn(character);
  const liteNarratorOnly = isLiteOnlyNarration(narrationEconomy);
  const turnLine = combatTurnStatusLine(character, t, { busy, turnPhase, liteNarratorOnly });
  const [turnEdge, setTurnEdge] = useState(false);
  useEffect(() => {
    setTurnEdge(true);
    const timer = globalThis.setTimeout(() => setTurnEdge(false), 520);
    return () => globalThis.clearTimeout(timer);
  }, [character.combat_turn, character.combat_reaction_pending?.kind]);
  const atmosphere = combatAtmosphereLine(character, locale);
  const enemyHpPct = enemy && enemy.max_hp > 0
    ? Math.max(0, Math.min(100, (enemy.hp / enemy.max_hp) * 100))
    : 0;
  const sneakStatus = sneakAttackCombatStatus(character, t);

  return (
    <header className="combat-arena combat-fantasy-arena" role="banner" data-busy={busy || undefined}>
      <p className="combat-arena-eyebrow">{t('COMBAT')}</p>
      <div className="combat-arena-focus">
        <p
          className={[
            'combat-turn-pill',
            playerTurn ? 'player' : 'enemy',
            busy ? 'resolving' : '',
            turnEdge ? 'turn-edge' : '',
          ].filter(Boolean).join(' ')}
          role="status"
          aria-live="polite"
          data-testid="combat-turn-status"
        >
          {turnLine}
        </p>
        {character.in_combat && (
          <CombatBattlefieldTrack character={character} />
        )}
        <div
          className="combat-enemy-card combat-enemy-portrait-card combat-target-selected"
          aria-labelledby="combat-enemy-name"
          data-testid="combat-target-card"
        >
          <p className="combat-target-eyebrow">{t('Target')}</p>
          {enemy ? (
            <EnemyPortraitPlate foeType={enemy.name} templateKey={enemy.template_key} />
          ) : (
            <div className="combat-enemy-portrait-plate combat-enemy-portrait-humanoid" data-testid="combat-enemy-portrait" aria-hidden="true">
              <span className="combat-enemy-portrait-glow" />
              <span className="combat-enemy-glyph combat-enemy-glyph-fallback">
                <CombatIcon name="attack" />
              </span>
            </div>
          )}
          <div className="combat-enemy-copy">
            <h1 id="combat-enemy-name" data-testid="combat-enemy-name">
              {enemy ? displayCreature(enemy.name, locale) : t('Unknown foe')}
            </h1>
            {enemy && (
              <p className="combat-enemy-stats">
                <span data-testid="combat-enemy-hp">{t('HP')} {enemy.hp}/{enemy.max_hp}</span>
                <span>{t('AC')} {enemy.armor_class}</span>
                {bellWarden && wardenPhase >= 2 && (
                  <span className="combat-boss-phase">{t('The Bell Chorus')}</span>
                )}
                {bellWarden && wardenPhase < 2 && (
                  <span className="combat-boss-phase">{t('The Silent Guardian')}</span>
                )}
              </p>
            )}
            {enemy && (
              <div className="combat-enemy-hp-track" aria-hidden="true">
                <span style={{ width: `${enemyHpPct}%` }} className={enemyHpPct <= 25 ? 'critical' : ''} />
              </div>
            )}
          </div>
        </div>
        {sneakStatus ? (
          <p
            className={`combat-sneak-attack-banner${sneakStatus.ready ? ' ready' : ''}`}
            role="status"
            data-testid="combat-sneak-attack-status"
            title={sneakStatus.detail}
          >
            {sneakStatus.label}
          </p>
        ) : null}
      </div>
      <p className="combat-atmosphere combat-atmosphere-compact">{atmosphere}</p>
    </header>
  );
}

export function CombatHeroStrip({ character }: { character: Character }) {
  const { t, locale } = useI18n();
  const prevHpRef = useRef(character.hp);
  const [hpPulse, setHpPulse] = useState<'damage' | 'heal' | null>(null);
  useEffect(() => {
    const prev = prevHpRef.current;
    if (character.hp < prev) setHpPulse('damage');
    else if (character.hp > prev) setHpPulse('heal');
    prevHpRef.current = character.hp;
    if (character.hp === prev) return;
    const timer = globalThis.setTimeout(() => setHpPulse(null), 720);
    return () => globalThis.clearTimeout(timer);
  }, [character.hp]);
  const hpRatio = character.max_hp > 0
    ? Math.max(0, Math.min(100, (character.hp / character.max_hp) * 100))
    : 0;
  const monogram = (character.name || '?').trim().charAt(0).toLocaleUpperCase(locale);
  const classKey = character.character_class || '';
  const classLabel = t(classKey) !== classKey
    ? t(classKey)
    : t(classKey.charAt(0).toUpperCase() + classKey.slice(1));
  const hasSpellSlots = Object.values(character.max_spell_slots ?? {}).some(count => count > 0);

  return (
    <div className="combat-hero-strip combat-fantasy-hero" role="group" aria-label={t('Your hero')}>
      <div className="combat-hero-identity">
        <span className="combat-hero-portrait" aria-hidden="true">{monogram}</span>
        <div className="combat-hero-name-row">
          <strong
            className="combat-hero-name"
            data-testid="combat-hero-name"
            title={character.name}
          >
            {character.name}
          </strong>
          <span className="combat-hero-meta">{classLabel}</span>
        </div>
      </div>
      <div className="combat-hero-primary-stats" data-testid="combat-hero-vitals">
        <span
          className="combat-stat combat-stat-token combat-stat-lv"
          aria-label={`${t('Level')} ${character.level}`}
        >
          <small>{t('Lv.')}</small>
          <strong className="tabular-nums" data-testid="combat-hero-level">{character.level}</strong>
        </span>
        <span
          className={[
            'combat-stat',
            'combat-stat-token',
            'combat-stat-hp',
            hpPulse ? `combat-stat-hp-${hpPulse}` : '',
          ].filter(Boolean).join(' ')}
          aria-label={`${t('HP')} ${character.hp}/${character.max_hp}`}
        >
          <small>{t('HP')}</small>
          <strong className="tabular-nums" data-testid="combat-hero-hp">
            {character.hp}/{character.max_hp}
          </strong>
          <span className="combat-hero-hp-track" aria-hidden="true">
            <span style={{ width: `${hpRatio}%` }} className={hpRatio <= 25 ? 'critical' : ''} />
          </span>
        </span>
        <span
          className="combat-stat combat-stat-token combat-stat-ac"
          aria-label={`${t('Defense (AC)')} ${character.armor_class}`}
        >
          <small>{t('AC')}</small>
          <strong className="tabular-nums" data-testid="combat-hero-ac">{character.armor_class}</strong>
        </span>
        {hasSpellSlots ? (
          <span
            className="combat-stat combat-stat-token combat-stat-slots"
            aria-label={t('Spell slots')}
            data-testid="combat-hero-spell-slots"
          >
            <small>{t('Slots')}</small>
            <strong className="combat-stat-slots-value tabular-nums">
              <SpellSlots character={character} t={t} />
            </strong>
          </span>
        ) : null}
      </div>
      {character.invisible
        || (character.conditions?.length ?? 0) > 0 ? (
        <div className="combat-hero-resources">
          {(character.invisible || (character.conditions?.length ?? 0) > 0) && (
            <div
              className="combat-hero-conditions"
              role="list"
              aria-label={t('Conditions')}
              data-testid="combat-hero-conditions"
            >
              <span className="combat-hero-conditions-label" aria-hidden="true">{t('Conditions')}</span>
              {character.invisible && (
                <span role="listitem" className="combat-condition-chip">{t('Invisible')}</span>
              )}
              {(character.conditions ?? []).map(cond => (
                <span
                  key={String(cond.condition_id)}
                  role="listitem"
                  className="combat-condition-chip"
                >
                  {t(String(cond.condition_id))}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function CombatMoment({
  character,
  events,
  busy,
  turnPhase,
  spells = [],
}: {
  character: Character;
  events: JournalEvent[];
  busy: boolean;
  turnPhase?: TurnPhase;
  spells?: Spell[];
}) {
  const { t, locale } = useI18n();
  const beat = useMemo(() => lastCombatBeat(events), [events]);
  const chipBeat = useMemo(
    () => lastPlayerResolutionCombatBeat(events) ?? beat,
    [events, beat],
  );
  const preStrike = useMemo(() => isPreStrikeCombatBeat(events), [events]);
  const firstEncounter = useMemo(() => isFirstCombatEncounter(events), [events]);
  const encounterFromSurvey = useMemo(() => latestCombatWasTriggeredBySurveyRoll(events), [events]);
  const firstFightClassTip = useMemo(
    () => combatFirstFightClassTip(character, t),
    [character, t],
  );
  const { narration, facts } = beat ? splitNarrationAndFacts(beat.result) : { narration: '', facts: '' };
  const displayedNarration = useMemo(
    () => presentEngineNarration(narration, locale),
    [narration, locale],
  );
  const displayedFactLead = useMemo(
    () => presentEngineNarration(facts.split('\n')[0] ?? '', locale),
    [facts, locale],
  );
  const showIntro = preStrike && !busy;
  const chips = useMemo(
    () => chipsFromResolution(chipBeat?.resolution, locale, { chipActor: 'hero' }),
    [chipBeat?.resolution, locale],
  );
  const foeChips = useMemo(
    () => chipsFromResolution(chipBeat?.resolution, locale, { chipActor: 'enemy' }),
    [chipBeat?.resolution, locale],
  );
  const showFoeCounter = foeChips.length > 0
    && chipBeat?.resolution?.combat_beat_focus?.last_enemy_beat_index != null;
  const nextHint = useMemo(
    () => suggestNextCombatAction(character, locale, t, spells),
    [character, locale, t, spells],
  );
  const foe = character.combatant;
  const hasStructured = chips.length > 0;
  const showLiveFoeVitals = Boolean(foe) && (!hasStructured || !resolutionChipsIncludeFoeHp(chips));
  const legacyFacts = useMemo(
    () => splitJournalResult(facts, locale)
      .filter(block => block.kind === 'mechanic' || block.kind === 'state')
      .slice(0, 4)
      .map((block, index) => ({
        id: `legacy-${index}`,
        label: block.text,
        tone: legacyCombatFactTone(block.text),
      })),
    [facts, locale],
  );
  const descentCraft = useMemo(() => {
    const line = (beat?.result ?? '')
      .split('\n')
      .map(row => row.trim())
      .find(row => /catches the bell-light\.$|on this survey,/i.test(row));
    return line ? presentEngineEventLine(line, locale) : '';
  }, [beat?.result, locale]);

  return (
    <section
      className="combat-result-card combat-moment"
      role="region"
      aria-live="polite"
      aria-label={t('Latest combat beat')}
    >
      {showIntro && (
        <article className="combat-result-layer combat-result-story">
          <h2 className="combat-result-heading">{t('Story')}</h2>
          <p className="combat-story-prose combat-intro-prose">{combatIntroProse(character, locale)}</p>
          {firstEncounter && (
            <>
              <p
                className="combat-first-fight-guide"
                role="note"
                aria-label={t('First fight guide')}
                data-testid="combat-first-fight-guide"
              >
                {encounterFromSurvey && (
                  <>
                    {t('The d6 landed on 1 during your survey, bringing a foe into this scene.')}{' '}
                  </>
                )}
                {t('Choose an action below, like calling your move at the table. The game resolves the roll and outcome; then the foe takes a turn. When the fight ends, your adventure continues in this same scene.')}
              </p>
              {firstFightClassTip ? (
                <p
                  className="combat-first-fight-class-tip"
                  role="note"
                  data-testid="combat-first-fight-class-tip"
                >
                  {firstFightClassTip}
                </p>
              ) : null}
            </>
          )}
          {!firstEncounter && encounterFromSurvey && (
            <p
              className="combat-survey-trigger"
              role="note"
              data-testid="combat-survey-trigger"
            >
              {t('The d6 landed on 1 during your survey, bringing a foe into this scene.')}
            </p>
          )}
          {descentCraft && <p className="combat-story-prose">{descentCraft}</p>}
        </article>
      )}
      {beat && !showIntro && (
        <>
          <article
            className="combat-result-layer combat-result-facts combat-result-facts-primary"
            data-testid="combat-latest-outcome"
          >
            <h2 className="combat-result-heading">{t('Turn outcome')}</h2>
            {showLiveFoeVitals && foe && (
              <p className="combat-outcome-vitals" data-testid="combat-outcome-enemy-hp">
                <strong>{displayCreature(foe.name, locale)}</strong>
                {' · '}
                {t('HP')}: {foe.hp}/{foe.max_hp}
              </p>
            )}
            {hasStructured ? (
              <ul className="combat-result-chips" role="list" data-testid="combat-hero-outcome-chips">
                {chips.map(chip => (
                  <li key={chip.id} className={`combat-result-chip tone-${chip.tone}`}>{chip.label}</li>
                ))}
              </ul>
            ) : legacyFacts.length > 0 ? (
              <ul className="combat-result-chips" role="list">
                {legacyFacts.map(fact => (
                  <li key={fact.id} className={`combat-result-chip tone-${fact.tone}`}>{fact.label}</li>
                ))}
              </ul>
            ) : (
              <p className="combat-result-fallback">{t('Structured turn facts are unavailable for this entry.')}</p>
            )}
            {showFoeCounter && (
              <div className="combat-result-foe-counter" data-testid="combat-foe-counter">
                <h3 className="combat-result-heading combat-result-foe-heading">{t('Foe counter')}</h3>
                <ul className="combat-result-chips" role="list">
                  {foeChips.map(chip => (
                    <li key={chip.id} className={`combat-result-chip tone-${chip.tone}`}>{chip.label}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
          <article className="combat-result-layer combat-result-story">
            <h2 className="combat-result-heading">{t('Story')}</h2>
            {!busy && displayedNarration && <p className="combat-story-prose">{displayedNarration}</p>}
            {!busy && !displayedNarration && displayedFactLead && (
              <p className="combat-story-prose combat-story-muted">{displayedFactLead}</p>
            )}
          </article>
          {nextHint && !busy && (
            <article className="combat-result-layer combat-result-next">
              <h2 className="combat-result-heading">{t('What next')}</h2>
              <p className="combat-story-prose">{nextHint}</p>
            </article>
          )}
        </>
      )}
      {busy && (
        <p className="combat-resolving" role="status">
          {turnPhase === 'sending'
            ? t('Sending your action…')
            : turnPhase === 'resolved'
              ? t('The dice have spoken. The narrator continues…')
              : t('The narrator is shaping the moment…')}
        </p>
      )}
    </section>
  );
}

export function CombatActionButton({
  item,
  busy,
  pendingId,
  primary,
  expanded,
  embedDenial,
  externalDenialId,
  showEconomyCost,
  onPress,
}: {
  item: CombatActionItem;
  busy: boolean;
  pendingId: string;
  primary?: boolean;
  expanded?: boolean;
  /** When false, denial copy is shown in the deck strip below the main row (equal tile heights). */
  embedDenial?: boolean;
  externalDenialId?: string;
  /** Economy cost chip — tactics grid only (COMBAT_SPEC C2). */
  showEconomyCost?: boolean;
  onPress: () => void;
}) {
  const cardClass = [
    'combat-action-card',
    primary ? 'combat-action-primary' : '',
    pendingId === item.id && busy ? 'combat-action-pending' : '',
    expanded ? 'combat-action-expanded' : '',
    item.disabled ? 'combat-action-disabled' : '',
  ].filter(Boolean).join(' ');

  const labelId = `combat-action-label-${item.id}`;
  const reasonId = `combat-action-reason-${item.id}`;
  const { t } = useI18n();
  const costLabel = showEconomyCost ? combatActionCostLabel(item, t) : undefined;
  const tacticOaRisk = showEconomyCost && item.domData?.['data-oa-risk'] === 'true';
  const tacticDisengageActive =
    showEconomyCost && item.domData?.['data-disengage-active'] === 'true';
  const statusChip = item.statusChip;
  const statusChipClass =
    statusChip?.tone === 'safe'
      ? 'combat-action-tactic-flag-safe'
      : statusChip?.tone === 'warn'
        ? 'combat-action-tactic-flag-warn'
        : 'combat-action-tactic-flag-oa';

  return (
    <button
      type="button"
      className={[
        cardClass,
        statusChip?.tone === 'warn' ? 'combat-action-out-of-range' : '',
      ].filter(Boolean).join(' ')}
      disabled={busy || item.disabled || (item.kind !== 'panel' && !item.action)}
      title={item.disabled && item.disabledReason ? item.description : (item.description ?? item.disabledReason)}
      aria-labelledby={labelId}
      aria-describedby={
        item.disabled && item.disabledReason
          ? (embedDenial === false && externalDenialId ? externalDenialId : reasonId)
          : undefined
      }
      aria-busy={pendingId === item.id && busy ? true : undefined}
      aria-expanded={item.kind === 'panel' ? Boolean(expanded) : undefined}
      data-combat-action-id={item.id}
      {...(item.domData ?? {})}
      onClick={onPress}
    >
      <span className="combat-action-icon" aria-hidden="true">
        <CombatIcon name={item.icon} />
      </span>
      <span id={labelId} className="combat-action-label">{item.label}</span>
      {tacticOaRisk ? (
        <span
          className="combat-action-tactic-flag combat-action-tactic-flag-oa"
          data-testid="combat-tactic-oa-badge"
        >
          {t('Opportunity attack')}
        </span>
      ) : null}
      {tacticDisengageActive ? (
        <span
          className="combat-action-tactic-flag combat-action-tactic-flag-safe"
          data-testid="combat-tactic-disengage-badge"
        >
          {t('Disengage')}
        </span>
      ) : null}
      {statusChip ? (
        <span
          className={`combat-action-tactic-flag ${statusChipClass}`}
          data-testid="combat-tactic-range-badge"
        >
          {statusChip.label}
        </span>
      ) : null}
      {costLabel ? (
        <span className="combat-action-cost" aria-hidden="true">{costLabel}</span>
      ) : null}
      {embedDenial !== false && item.disabled && item.disabledReason && (
        <span id={reasonId} className="combat-action-reason">{item.disabledReason}</span>
      )}
    </button>
  );
}

export function CombatActionDeck({
  character,
  narrationEconomy,
  spells,
  busy,
  turnPhase = 'idle',
  onAction,
  events = [],
}: {
  character: Character;
  narrationEconomy?: Economy | null;
  spells: Spell[];
  busy: boolean;
  turnPhase?: TurnPhase;
  onAction: (action: string) => void;
  events?: JournalEvent[];
}) {
  const { t, locale } = useI18n();
  const liteNarratorOnly = isLiteOnlyNarration(narrationEconomy);
  const [pendingId, setPendingId] = useState('');
  const submitLockRef = useRef(false);
  const [deckTab, setDeckTab] = useState<CombatDeckTab>('weapons');
  const combatDeckEncounterRef = useRef('');
  const defaultTarget = character.combatant?.name ?? '';
  const [targetName, setTargetName] = useState(defaultTarget);
  useEffect(() => {
    if (character.combatant?.name) setTargetName(character.combatant.name);
  }, [character.combatant?.name]);
  const reactionActions = buildReactionCombatActions(character, t);
  const economy = useMemo(() => readCombatEconomy(character), [character]);
  const deck = useMemo(
    () => buildCombatActionDeck(character, spells, t, locale, targetName),
    [character, spells, t, locale, targetName],
  );

  useEffect(() => {
    if (!busy) {
      setPendingId('');
      submitLockRef.current = false;
    }
  }, [busy]);

  const tabCounts = useMemo(() => combatDeckTabCounts(deck), [deck]);
  const enabledTabCounts = useMemo(
    () => combatDeckTabEnabledCounts(deck, economy, t, character),
    [deck, economy, character],
  );
  const enabledTabKey = `${enabledTabCounts.abilities}|${enabledTabCounts.spells}|${enabledTabCounts.weapons}|${enabledTabCounts.items}`;

  useEffect(() => {
    if (!isPlayerCombatTurn(character) || reactionActions.length > 0) return;
    const encounterKey = `${character.combatant?.name ?? ''}|${character.in_combat ? '1' : '0'}`;
    const encounterChanged = encounterKey !== combatDeckEncounterRef.current;
    if (encounterChanged) {
      combatDeckEncounterRef.current = encounterKey;
      setDeckTab(pickPreferredCombatDeckTab(enabledTabCounts, deck, character));
      return;
    }
    setDeckTab(prev => (
      enabledTabCounts[prev] > 0 ? prev : pickPreferredCombatDeckTab(enabledTabCounts, deck, character)
    ));
  }, [
    character.combat_turn,
    character.combat_reaction_pending?.kind,
    character.combatant?.name,
    character.in_combat,
    enabledTabKey,
    reactionActions.length,
  ]);

  const fire = (action: string, actionId: string) => {
    if (busy || submitLockRef.current || !action.trim()) return;
    submitLockRef.current = true;
    setPendingId(actionId);
    if (actionId === 'attack') playCombatAttackSwing();
    onAction(action);
  };

  const positioning = readCombatTactics(character);

  const weaponActions = useMemo(
    () => deck.main.filter(item => item.kind === 'attack' || item.kind === 'flee'),
    [deck.main],
  );

  const renderSpellActions = () => {
    if (deck.abilityActions.length === 0) {
      return (
        <p className="combat-spell-panel-empty" role="status">
          {t('No modeled combat spells right now — try Attack or a class feature when available.')}
        </p>
      );
    }
    if (targetName) {
      return (
        <>
          <p className="combat-cast-target-line" role="status">
            {t('Target')}: <strong>{displayCreature(targetName, locale)}</strong>
          </p>
          <div className="combat-action-grid combat-action-grid-sub combat-deck-tab-panel">
            {deck.abilityActions.map(item => {
              const spellBlocked = item.kind === 'spell' && item.action
                ? economyDenialReason(economy, spellEconomySlot(item.label), t, character)
                : undefined;
              const merged: CombatActionItem = spellBlocked
                ? { ...item, disabled: true, disabledReason: spellBlocked }
                : item;
              return (
                <CombatActionButton
                  key={item.id}
                  item={merged}
                  busy={busy}
                  pendingId={pendingId}
                  onPress={() => merged.action && fire(merged.action, merged.id)}
                />
              );
            })}
          </div>
        </>
      );
    }
    return (
      <div className="combat-action-grid combat-action-grid-sub combat-deck-tab-panel">
        {deck.abilityActions.map(item => (
          <CombatActionButton
            key={item.id}
            item={item}
            busy={busy}
            pendingId={pendingId}
            onPress={() => item.action && fire(item.action, item.id)}
          />
        ))}
      </div>
    );
  };

  const renderItemActions = () => {
    if (deck.itemActions.every(item => item.disabled)) {
      return (
        <p className="combat-spell-panel-empty" role="status">
          {t('No usable items in combat right now.')}
        </p>
      );
    }
    return (
      <div className="combat-action-grid combat-action-grid-sub combat-deck-tab-panel">
        {deck.itemActions.map(item => (
          <CombatActionButton
            key={item.id}
            item={item}
            busy={busy}
            pendingId={pendingId}
            onPress={() => item.action && fire(item.action, item.id)}
          />
        ))}
      </div>
    );
  };

  const deckTabDefs: Array<{
    id: CombatDeckTab;
    label: string;
    shortLabel: string;
    count: number;
    enabledCount: number;
  }> = [
    {
      id: 'weapons',
      label: t('Weapons'),
      shortLabel: t('Weapons (short)'),
      count: tabCounts.weapons,
      enabledCount: enabledTabCounts.weapons,
    },
    {
      id: 'spells',
      label: t('Spells'),
      shortLabel: t('Spells (short)'),
      count: tabCounts.spells,
      enabledCount: enabledTabCounts.spells,
    },
    {
      id: 'items',
      label: t('Items'),
      shortLabel: t('Items (short)'),
      count: tabCounts.items,
      enabledCount: enabledTabCounts.items,
    },
    {
      id: 'abilities',
      label: t('Abilities tab'),
      shortLabel: t('Abilities tab (short)'),
      count: tabCounts.abilities,
      enabledCount: enabledTabCounts.abilities,
    },
  ];
  const quickHub = useMemo(
    () => buildCombatQuickHub(deck, economy, t, character, deckTab),
    [deck, economy, character, deckTab, t],
  );
  const mainDenialLine = useMemo(() => {
    const unique = new Set<string>();
    for (const item of deck.main) {
      if (item.disabled && item.disabledReason) unique.add(item.disabledReason);
    }
    if (!unique.size) return '';
    return [...unique].join(' · ');
  }, [deck.main]);

  const mainDenialDetail = useMemo(() => {
    const wr = positioning?.weapon_range;
    if (!wr || wr.can_attack !== false) return '';
    return formatWeaponRangeDenialDetail(wr, locale, positioning?.distance_ft);
  }, [positioning, locale]);

  const mainDenialId = 'combat-deck-denial-line';

  const tacticalHint = useMemo(
    () => buildTacticalCombatHint(character, locale, t, spells),
    [character, locale, t, spells],
  );
  const reactionHint = useMemo(
    () => buildReactionWindowHint(character, t),
    [character, t],
  );
  const showFirstFightReactionGuide = useMemo(
    () => Boolean(reactionHint) && isFirstCombatEncounter(events),
    [reactionHint, events],
  );
  const activeTarget = character.in_combat ? character.combatant : undefined;
  const activeTargetDistance = positioning?.distance_ft;
  const activeTargetDistanceLabel = activeTargetDistance == null
    ? null
    : formatWizardSpeedFt(activeTargetDistance, locale);
  const suppressRangeDenial =
    Boolean(tacticalHint)
    && positioning?.weapon_range?.can_attack === false
    && isPlayerCombatTurn(character);

  const decisionRangeStatus = useMemo(
    () => combatDecisionRangeStatus(character, deckTab, deck, locale, t),
    [character, deckTab, deck, locale, t],
  );

  const renderDeck = reactionActions.length > 0;
  const enemyActing = character.in_combat && !renderDeck && !isPlayerCombatTurn(character);

  if (deck.paralyzedTurn) {
    const cont = deck.paralyzedTurn.continue;
    return (
      <div
        className="combat-action-deck combat-action-deck-paralyzed combat-action-deck-webview-safe"
        role="group"
        aria-label={t('Combat actions')}
      >
        {character.in_combat && activeTarget && (
          <div className="combat-decision-context" data-testid="combat-decision-context">
            <p
              className="combat-action-target-context"
              role="status"
              aria-label={t('Target')}
              data-testid="combat-action-target-context"
            >
              <strong className="combat-action-target-name">
                {t('Target')}: {displayCreature(activeTarget.name, locale)}
              </strong>
              {activeTargetDistanceLabel && (
                <span>{t('Distance')}: {activeTargetDistanceLabel}</span>
              )}
            </p>
          </div>
        )}
        <p className="combat-paralyzed-message" role="status">
          {deck.paralyzedTurn.message}
        </p>
        <button
          type="button"
          className={[
            'combat-end-turn',
            'combat-paralyzed-continue',
            'primary',
            pendingId === cont.id && busy ? 'combat-end-turn-pending' : '',
          ].filter(Boolean).join(' ')}
          disabled={busy}
          data-combat-action-id={cont.id}
          aria-busy={pendingId === cont.id && busy ? true : undefined}
          onClick={() => cont.action && fire(cont.action, cont.id)}
        >
          {cont.label}
        </button>
      </div>
    );
  }

  if (enemyActing) {
    const turnLine = combatTurnStatusLine(character, t, { busy, turnPhase, liteNarratorOnly });
    return (
      <div
        className="combat-action-deck combat-action-deck-enemy-wait combat-action-deck-webview-safe"
        role="group"
        aria-label={t('Combat actions')}
        data-busy={busy || undefined}
        data-testid="combat-action-deck"
      >
        {activeTarget && (
          <div className="combat-decision-context" data-testid="combat-decision-context">
            <p
              className="combat-action-target-context"
              role="status"
              aria-label={t('Target')}
              data-testid="combat-action-target-context"
            >
              <strong className="combat-action-target-name">
                {t('Target')}: {displayCreature(activeTarget.name, locale)}
              </strong>
              {activeTargetDistanceLabel != null && (
                <span>{t('Distance')}: {activeTargetDistanceLabel}</span>
              )}
            </p>
          </div>
        )}
        <p
          className="combat-enemy-wait-status"
          role="status"
          aria-live="polite"
          data-testid="combat-enemy-wait"
        >
          {turnLine}
        </p>
      </div>
    );
  }

  return (
    <div
      className="combat-action-deck combat-action-deck-webview-safe"
      role="group"
      aria-label={t('Combat actions')}
      data-busy={busy || undefined}
      data-pending-action-id={pendingId || undefined}
      data-testid="combat-action-deck"
    >
      <CombatIntentComposer
        character={character}
        busy={busy}
        onAction={onAction}
      />
      {character.in_combat && (
        <div className="combat-decision-context" data-testid="combat-decision-context">
          {activeTarget && (
            <p
              className="combat-action-target-context"
              role="status"
              aria-label={t('Target')}
              data-testid="combat-action-target-context"
            >
              <strong className="combat-action-target-name">
                {t('Target')}: {displayCreature(activeTarget.name, locale)}
              </strong>
              {activeTargetDistanceLabel && (
                <span>{t('Distance')}: {activeTargetDistanceLabel}</span>
              )}
            </p>
          )}
          {decisionRangeStatus ? (
            <p
              className="combat-decision-range-status"
              role="status"
              data-testid="combat-decision-range-status"
            >
              {decisionRangeStatus}
            </p>
          ) : null}
          <CombatTacticsStrip character={character} />
          <details className="combat-economy-fold">
            <summary>{t('Action economy')}</summary>
            <CombatActionEconomyStrip character={character} />
          </details>
        </div>
      )}
      {!renderDeck && !deck.paralyzedTurn && tacticalHint ? (
        <div className="combat-tactical-hint-wrap combat-tactical-hint-deck">
          <p className="combat-tactical-hint" role="status">
            {tacticalHint.summary}
          </p>
          {tacticalHint.detail && tacticalHint.detail !== tacticalHint.summary ? (
            <details className="combat-tactical-detail">
              <summary>{t('Why?')}</summary>
              <p>{tacticalHint.detail}</p>
            </details>
          ) : null}
        </div>
      ) : null}
      {renderDeck && reactionHint ? (
        <div
          className="combat-tactical-hint-wrap combat-tactical-hint-deck combat-reaction-hint"
          data-testid="combat-reaction-hint"
        >
          {showFirstFightReactionGuide ? (
            <p
              className="combat-first-fight-reaction-guide"
              role="note"
              aria-label={t('First fight reaction guide')}
              data-testid="combat-first-fight-reaction-guide"
            >
              {t(
                'This is your first reaction window — the foe is striking. You get one Reaction each round; pick an option below or decline to take the hit.',
              )}
            </p>
          ) : null}
          <p className="combat-tactical-hint" role="status">
            {reactionHint.summary}
          </p>
          {reactionHint.detail && reactionHint.detail !== reactionHint.summary ? (
            <details className="combat-tactical-detail">
              <summary>{t('Why?')}</summary>
              <p>{reactionHint.detail}</p>
            </details>
          ) : null}
        </div>
      ) : null}
      {renderDeck ? (
        <div className="combat-action-grid combat-action-grid-main">
          {reactionActions.map(item => (
            <CombatActionButton
              key={item.id}
              item={item}
              busy={busy}
              pendingId={pendingId}
              primary={item.id === 'cast_shield'}
              onPress={() => item.action && fire(item.action, item.id)}
            />
          ))}
        </div>
      ) : (
        <>
          <div className="combat-deck-body">
          {quickHub.length > 0 ? (
            <div
              className="combat-deck-quick-hub"
              role="group"
              aria-label={t('Ready this turn')}
              data-testid="combat-deck-quick-hub"
            >
              <p className="combat-deck-quick-eyebrow">{t('Ready this turn')}</p>
              <div className="combat-deck-quick-scroll">
                {quickHub.map(({ item, tab }) => {
                  const spellBlocked = item.kind === 'spell' && item.action
                    ? economyDenialReason(economy, spellEconomySlot(item.label), t, character)
                    : undefined;
                  const merged: CombatActionItem = spellBlocked
                    ? { ...item, disabled: true, disabledReason: spellBlocked }
                    : item;
                  return (
                    <CombatActionButton
                      key={`quick-${item.id}`}
                      item={merged}
                      busy={busy}
                      pendingId={pendingId}
                      primary={item.kind === 'attack'}
                      onPress={() => {
                        if (merged.action && !merged.disabled) fire(merged.action, merged.id);
                        else setDeckTab(tab);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}
          <div
            className="combat-deck-tabs"
            role="tablist"
            aria-label={t('Combat actions')}
            data-testid="combat-deck-tabs"
          >
            {deckTabDefs.map(tab => {
              const countLabel = tab.enabledCount > 0 ? tab.enabledCount : tab.count > 0 ? 0 : null;
              return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`combat-deck-tab-${tab.id}`}
                className={[
                  deckTab === tab.id ? 'active' : '',
                  tab.enabledCount === 0 && tab.count > 0 ? 'combat-deck-tab-muted' : '',
                ].filter(Boolean).join(' ')}
                aria-selected={deckTab === tab.id}
                aria-controls={`combat-deck-panel-${tab.id}`}
                aria-label={
                  countLabel != null && countLabel > 0
                    ? `${tab.label} (${countLabel})`
                    : tab.label
                }
                data-testid={`combat-deck-tab-${tab.id}`}
                disabled={busy}
                onClick={() => setDeckTab(tab.id)}
              >
                <span className="combat-deck-tab-label combat-deck-tab-label-full">
                  {tab.label}
                  {countLabel != null ? (
                    <span className="combat-deck-tab-count" aria-hidden="true">{countLabel}</span>
                  ) : null}
                </span>
                <span className="combat-deck-tab-label combat-deck-tab-label-short" aria-hidden="true">
                  {tab.shortLabel}
                  {countLabel != null ? (
                    <span className="combat-deck-tab-count" aria-hidden="true">{countLabel}</span>
                  ) : null}
                </span>
              </button>
            );
            })}
          </div>
          <div
            className="combat-deck-tab-panel-wrap"
            role="tabpanel"
            id={`combat-deck-panel-${deckTab}`}
            aria-labelledby={`combat-deck-tab-${deckTab}`}
            data-testid="combat-deck-main-heading"
          >
            {deckTab === 'weapons' && (
              <div className="combat-action-grid combat-action-grid-main combat-deck-tab-panel">
                {weaponActions.map(item => (
                  <CombatActionButton
                    key={item.id}
                    item={item}
                    busy={busy}
                    pendingId={pendingId}
                    primary={item.kind === 'attack'}
                    embedDenial={false}
                    externalDenialId={mainDenialLine ? mainDenialId : undefined}
                    onPress={() => item.action && fire(item.action, item.id)}
                  />
                ))}
              </div>
            )}
            {deckTab === 'spells' && renderSpellActions()}
            {deckTab === 'items' && renderItemActions()}
            {deckTab === 'abilities' && (
              <>
                {deck.classPowerActions.length > 0 && (
                  <div
                    className="combat-action-grid combat-action-grid-class-powers combat-deck-tab-panel"
                    data-testid="combat-class-powers"
                  >
                    {deck.classPowerActions.map(item => (
                      <CombatActionButton
                        key={item.id}
                        item={item}
                        busy={busy}
                        pendingId={pendingId}
                        primary={item.id === 'second_wind' || item.id === 'turn_undead'}
                        onPress={() => item.action && fire(item.action, item.id)}
                      />
                    ))}
                  </div>
                )}
                {deck.tactics.length > 0 && (
                  <>
                    <p className="combat-tactics-explainer" data-testid="combat-tactics-explainer">
                      {t('You can move after an attack; Sprint spends your main action.')}
                    </p>
                    <div className="combat-action-grid combat-action-grid-tactics combat-deck-tab-panel">
                      {deck.tactics.map(item => (
                        <CombatActionButton
                          key={item.id}
                          item={item}
                          busy={busy}
                          pendingId={pendingId}
                          showEconomyCost
                          onPress={() => item.action && fire(item.action, item.id)}
                        />
                      ))}
                    </div>
                  </>
                )}
                {deck.classPowerActions.length === 0 && deck.tactics.length === 0 && (
                  <p className="combat-spell-panel-empty" role="status">
                    {t('No class abilities ready this turn.')}
                  </p>
                )}
              </>
            )}
          </div>
          {mainDenialLine && deckTab === 'weapons' && !suppressRangeDenial ? (
            <div className="combat-deck-denial-wrap">
              <p
                id={mainDenialId}
                className="combat-deck-denial"
                role="status"
                aria-live="polite"
              >
                {mainDenialLine}
              </p>
              {mainDenialDetail && mainDenialDetail !== mainDenialLine ? (
                <details className="combat-denial-detail">
                  <summary>{t('Why?')}</summary>
                  <p>{mainDenialDetail}</p>
                </details>
              ) : null}
            </div>
          ) : null}
          </div>
          {deck.endTurn && (
            <div className="combat-deck-footer" data-testid="combat-deck-footer">
              <button
                type="button"
                className={[
                  'combat-end-turn',
                  pendingId === deck.endTurn.id && busy ? 'combat-end-turn-pending' : '',
                ].filter(Boolean).join(' ')}
                disabled={busy}
                data-combat-action-id={deck.endTurn.id}
                data-testid="combat-end-turn"
                aria-label={deck.endTurn.label}
                aria-busy={pendingId === deck.endTurn.id && busy ? true : undefined}
                onClick={() => fire(deck.endTurn!.action!, deck.endTurn!.id)}
              >
                {deck.endTurn.label}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
