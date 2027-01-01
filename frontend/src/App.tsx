import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CharacterDraft } from './CharacterWizard';
import {
  BottomNav,
  CampaignScreen,
  HomeScreen,
  MoreScreen,
  SettingsScreen,
} from './GameScreens';
import type {
  AppScreen,
  Character,
  Economy,
  HeroPreset,
  JournalEvent,
  ReferenceCatalog,
  Spell,
  TurnResolution,
} from './types';
import { ApiError } from './apiErrors';
import { isLiteOnlyNarration } from './economy/narratorAvailability';
import { devCheckoutUiEnabled } from './economy/purchaseUiFlags';
import { purchaseNarratorCreditsDevCheckout, purchaseNarratorCreditsWithStars } from './economy/starsPurchase';
import { mergeBellWardenChorusFromTurn } from './combat/bellWardenCombatant';
import {
  clampSpuriousFullHeal,
  coalesceHeroHpForTurn,
  heroHpFromResolution,
} from './combat/heroHpFromResolution';
import {
  type AuthFailureKind,
  type BootstrapOutcome,
  type BootstrapPhase,
  classifyAuthFailure,
  classifyBootstrapFailure,
  isBootstrapLoading,
  resetAppInitForTests,
  runAppInitOnce,
  shouldClearBrowserSession,
  shouldInvalidateSessionToken,
} from './authSession';
import { canGoBackFrom, goBackScreen, navigateScreen } from './navigationHistory';
import { continueToAdventure } from './navigation/adventureResume';
import { MVP_RULESET_DISPLAY_FALLBACK } from './game/mvpRulesetDisplay';
import { isFallenError, questStepCompletionLine } from './game/gameActions';
import { formatTurnDelta } from './game/turnDelta';
import { mergeTurnDeltaWithCombatStakes } from './game/resolutionStakes';
import { clarifyOptionsFromMessage, mentionsCellarPanel } from './game/clarifyOptions';
import {
  formatJournalStreamResult,
  mergeJournalAfterRefresh,
  patchPendingJournalEvent,
} from './journalFormat';
import {
  CombatVictoryOverlay,
  DefeatOverlay,
  EnergyExhaustedModal,
  HardcoreDefeatOverlay,
  LevelUpModal,
  type LevelUpNotice,
} from './components/TurnMoments';
import type { CombatVictoryRewards } from './combat/combatOutcome';
import {
  shouldOfferCombatVictory,
  extractCombatVictory,
  shouldReleaseRetainForVictoryJournal,
  shouldRetainCombatSurface,
} from './combat/combatOutcome';
import { isCombatDefeatRespawn, noticeFromLevelUp, type LevelUpFacts } from './game/turnMoments';
import { FallenScreen } from './screens/FallenScreen';
import { GameScreen } from './screens/AdventureGameScreen';
import type { ActionOutcomeFeedback } from './screens/sharedPlayUI';
import {
  applyTelegramViewport,
  bindTelegramChrome,
  haptic,
  syncTelegramBackButton,
  syncTelegramMainButton,
  teardownTelegramMainButton,
} from './telegramWebApp';
import { combatStrikeCueFromTurn } from './audio/combatStrikeCue';
import { playCombatStrikeCue } from './audio/gameAudio';
import {
  invalidateTelegramAuthCache,
  linkTelegramAccount,
  loginWithTelegramInitData,
  telegramInitDataHeaders,
} from './telegramAuth';

import {
  clearBrowserSessionToken,
  loginWithPassword,
  readBrowserSessionToken,
  registerBrowserAccount,
  writeBrowserSessionToken,
} from './browserSession';
import { LocaleProvider, useI18n } from './i18n';
import { presentPlayerFacingError } from './i18n/playerFacingErrors';
import {
  clearPendingAction,
  readPendingAction,
  resolvePendingTurnKey,
  type StoredPendingAction,
  type TurnPhase,
} from './pendingTurn';
import { AppErrorBoundary } from './AppErrorBoundary';
import { trackFunnelClientEvent } from './telemetry/funnel';
import './styles.css';

const CharacterWizard = lazy(async () => {
  const module = await import('./CharacterWizard');
  return { default: module.CharacterWizard };
});
// Keep the first Mini App paint focused on Home and the current adventure shell.
// Secondary screens are loaded only when their navigation branch is opened, so
// a new session does not pay for the character sheet, map, or account utilities
// up front. The adventure shell stays eager so Campaign navigation is instant.
const CharacterScreen = lazy(async () => {
  const module = await import('./screens/CharacterScreen');
  return { default: module.CharacterScreen };
});
const JournalScreen = lazy(async () => {
  const module = await import('./screens/JournalScreen');
  return { default: module.JournalScreen };
});
const QuestScreen = lazy(async () => {
  const module = await import('./screens/QuestScreen');
  return { default: module.QuestScreen };
});
const ToolsScreen = lazy(async () => {
  const module = await import('./screens/ToolsScreen');
  return { default: module.ToolsScreen };
});
const MapScreen = lazy(async () => {
  const module = await import('./map/MapScreen');
  return { default: module.MapScreen };
});
const PrivacyScreen = lazy(async () => {
  const module = await import('./screens/PrivacyScreen');
  return { default: module.PrivacyScreen };
});
const PlaytestFeedbackScreen = lazy(async () => {
  const module = await import('./screens/PlaytestFeedbackScreen');
  return { default: module.PlaytestFeedbackScreen };
});

const API_URL = import.meta.env.VITE_API_URL ?? '';
const ACTIVE_CHARACTER_KEY = 'active_character_id';
let sessionToken: string | null = null;

/** Test-only reset for module session state between Vitest cases. */
export function __resetAppSessionForTests(): void {
  sessionToken = null;
}

export function __readAppSessionTokenForTests(): string | null {
  return sessionToken;
}

interface ActionResponse {
  events: string[];
  narration: string;
  journal_event_id?: number | null;
  narration_status?: 'narrated' | 'fallback';
  character: Character;
  energy: number;
  energy_tenths: number;
  energy_charged_tenths?: number;
  energy_refunded_tenths?: number;
  tier: string;
  level_up_facts?: LevelUpFacts | null;
  class_facts?: { boss_phase?: number; bell_warden_phase?: string; [key: string]: unknown } | null;
  resolution?: TurnResolution | null;
  action_rejected?: boolean;
}

export interface EconomyOutcome {
  charged_tenths: number;
  refunded_tenths: number;
}

interface StreamActionEvent {
  type: 'turn' | 'delta' | 'replace' | 'complete';
  data: Record<string, unknown>;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(telegramInitDataHeaders())) {
    headers.set(key, value);
  }
  if (sessionToken) headers.set('Authorization', `Bearer ${sessionToken}`);
  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
        message = body.detail;
      }
    } catch {
      // Keep the HTTP status when the server does not return JSON.
    }
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

async function streamRequest(
  path: string,
  init: RequestInit,
  onEvent: (event: StreamActionEvent) => void,
): Promise<void> {
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(telegramInitDataHeaders())) {
    headers.set(key, value);
  }
  if (sessionToken) headers.set('Authorization', `Bearer ${sessionToken}`);
  headers.set('Accept', 'text/event-stream');
  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
        message = body.detail;
      }
    } catch {
      // Keep the HTTP status when the server does not return JSON.
    }
    throw new ApiError(message, response.status);
  }
  if (!response.body) throw new Error('The streaming response has no readable body.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  const consume = (frame: string) => {
    let type = '';
    let data = '';
    for (const line of frame.split(/\r?\n/)) {
      if (line.startsWith('event:')) type = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (type && data) onEvent({ type: type as StreamActionEvent['type'], data: JSON.parse(data) as Record<string, unknown> });
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop() ?? '';
      frames.forEach(consume);
      if (done) break;
    }
    if (pending.trim()) consume(pending);
  } finally {
    reader.releaseLock();
  }
}

function LoadingScreen({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <main className="loading-screen" role="status">
      <span className="loading-sigil" aria-hidden="true">✦</span>
      <p className="eyebrow">{t('THE WHISPERING CELLAR')}</p>
      <h1>{message}</h1>
      <div className="loading-dots"><i /><i /><i /></div>
    </main>
  );
}

function App() {
  return (
    <LocaleProvider>
      <AppErrorBoundary>
        <AppContent />
      </AppErrorBoundary>
    </LocaleProvider>
  );
}

function AppContent() {
  const { t, locale, setLocale } = useI18n();
  const presentError = useCallback(
    (message: string) => presentPlayerFacingError(message, locale, t),
    [locale, t],
  );

  useLayoutEffect(() => {
    window.Telegram?.WebApp?.ready?.();
    applyTelegramViewport();
  }, []);

  const [characters, setCharacters] = useState<Character[]>([]);
  const [character, setCharacter] = useState<Character | null>(null);
  const [presets, setPresets] = useState<HeroPreset[]>([]);
  const [catalog, setCatalog] = useState<ReferenceCatalog | null>(null);
  const [spells, setSpells] = useState<Spell[]>([]);
  const [economy, setEconomy] = useState<Economy | null>(null);
  const [economyOutcome, setEconomyOutcome] = useState<EconomyOutcome | null>(null);
  const [events, setEvents] = useState<JournalEvent[]>([]);
  const [freshHeroHomeIds, setFreshHeroHomeIds] = useState<Set<string>>(() => new Set());
  const [narrationStatus, setNarrationStatus] = useState<'narrated' | 'fallback' | null>(null);
  const [screen, setScreen] = useState<AppScreen>('home');
  const [bootstrapPhase, setBootstrapPhase] = useState<BootstrapPhase>('checking_session');
  const [authFailureKind, setAuthFailureKind] = useState<AuthFailureKind | null>(null);
  const [authViaBrowser, setAuthViaBrowser] = useState(false);
  const authenticated = bootstrapPhase === 'authenticated';
  const [telegramLinkNotice, setTelegramLinkNotice] = useState<string | null>(null);
  const [telegramLinkBusy, setTelegramLinkBusy] = useState(false);
  const [dataDeleteBusy, setDataDeleteBusy] = useState(false);
  const [dataDeleteNotice, setDataDeleteNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('idle');
  const [pendingTurn, setPendingTurn] = useState<StoredPendingAction | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calculation, setCalculation] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastRetryableTurn, setLastRetryableTurn] = useState<StoredPendingAction | null>(null);
  const busyRef = useRef(false);
  const characterRef = useRef<Character | null>(null);
  const characterWriteSequenceRef = useRef(0);
  const characterRefreshSequenceRef = useRef(0);
  /** Beat-pinned hero HP — blocks stale GET refresh from erasing wounded vitals mid-combat. */
  const lastCombatHeroHpRef = useRef<{ characterId: string; hp: number } | null>(null);
  const narrationLanguageSyncRef = useRef<{ key: string; promise: Promise<boolean> } | null>(null);
  const navStackRef = useRef<AppScreen[]>([]);
  const bootstrapInFlightRef = useRef(false);
  const bootstrapPromiseRef = useRef<Promise<BootstrapOutcome> | null>(null);

  useEffect(() => {
    characterRef.current = character;
  }, [character]);

  const [turnDelta, setTurnDelta] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<ActionOutcomeFeedback | null>(null);
  const [questToast, setQuestToast] = useState<string | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<LevelUpNotice | null>(null);
  const [abilityChoiceSaving, setAbilityChoiceSaving] = useState(false);
  const [showDefeatOverlay, setShowDefeatOverlay] = useState(false);
  const [combatVictory, setCombatVictory] = useState<CombatVictoryRewards | null>(null);
  const [retainCombatSurface, setRetainCombatSurface] = useState(false);
  const [showEnergyExhaustedModal, setShowEnergyExhaustedModal] = useState(false);
  const [starsPurchaseBusy, setStarsPurchaseBusy] = useState(false);
  const [starsPurchaseNotice, setStarsPurchaseNotice] = useState<string | null>(null);
  const [showHardcoreDefeat, setShowHardcoreDefeat] = useState(false);

  const refreshEvents = useCallback(async (characterId: string) => {
    const history = await request<JournalEvent[]>(`/characters/${characterId}/events`);
    if (history.length > 0) {
      setFreshHeroHomeIds(previous => {
        if (!previous.has(characterId)) return previous;
        const next = new Set(previous);
        next.delete(characterId);
        return next;
      });
    }
    setEvents(previous => mergeJournalAfterRefresh(history, previous));
  }, []);

  const selectCharacter = useCallback(async (selected: Character) => {
    setCharacter(selected);
    setEvents([]);
    setTurnDelta(null);
    setActionFeedback(null);
    setQuestToast(null);
    setEconomyOutcome(null);
    localStorage.setItem(ACTIVE_CHARACTER_KEY, selected.id);
    navStackRef.current = [];
    setScreen('home');
    setError(null);
    try {
      await refreshEvents(selected.id);
    } catch (reason) {
      setError(reason instanceof Error ? `${t('Could not load the saved journal:')} ${presentError(reason.message)}` : t('Could not load the saved journal.'));
    }
  }, [refreshEvents]);

  useEffect(() => {
    if (!character) {
      setPendingTurn(null);
      return;
    }
    const pending = readPendingAction();
    if (pending?.characterId === character.id) {
      setPendingTurn(pending);
      // Session storage is written before stream turn clears — only treat as recovery
      // on a cold resume (idle), not mid-flight character refreshes during combat.
      setTurnPhase(phase => (phase === 'idle' ? 'recovering' : phase));
    } else {
      setPendingTurn(null);
    }
  }, [character?.id]);

  const navigate = useCallback((next: AppScreen) => {
    setScreen(current => {
      const transition = navigateScreen(navStackRef.current, current, next, {
        hasCharacter: Boolean(characterRef.current),
      });
      navStackRef.current = transition.stack;
      return transition.screen;
    });
    setError(null);
  }, []);

  const goBack = useCallback(() => {
    setScreen(current => {
      const transition = goBackScreen(navStackRef.current, current);
      navStackRef.current = transition.stack;
      return transition.screen;
    });
    setError(null);
  }, []);

  const canGoBack = canGoBackFrom(navStackRef.current, screen);

  useEffect(() => {
    return syncTelegramBackButton(goBack, canGoBack);
  }, [screen, goBack, canGoBack]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    if (screen !== 'game' || !character || character.hp <= 0) {
      teardownTelegramMainButton();
      return;
    }
    const input = document.getElementById('adventure-action-input') as HTMLInputElement | null;
    const readDraft = () => input?.value ?? '';
    const sendDraft = () => {
      const text = readDraft().trim();
      if (text && !busyRef.current) void takeAction(text);
    };
    const paint = () => syncTelegramMainButton(readDraft, sendDraft, !busyRef.current, t('Send'));
    paint();
    input?.addEventListener('input', paint);
    return () => {
      input?.removeEventListener('input', paint);
      teardownTelegramMainButton();
    };
  }, [screen, character?.id, character?.hp, busy, t, locale]);

  const bootstrapSession = useCallback((token: string, viaBrowser = false): Promise<BootstrapOutcome> => {
    if (bootstrapPromiseRef.current) {
      return bootstrapPromiseRef.current;
    }
    bootstrapInFlightRef.current = true;
    const run = async (): Promise<BootstrapOutcome> => {
      sessionToken = token;
      setBootstrapPhase('loading_account');
      setAuthFailureKind(null);
      setError(null);
      try {
        const [characterList, presetList, referenceData, economyData, spellList] = await Promise.all([
          request<Character[]>('/characters'),
          request<HeroPreset[]>('/characters/presets'),
          request<ReferenceCatalog>('/reference'),
          request<Economy>('/economy'),
          request<Spell[]>('/reference/spells'),
        ]);
        setCharacters(characterList);
        setPresets(presetList);
        setCatalog(referenceData);
        setEconomy(economyData);
        setSpells(spellList);
        const storedId = localStorage.getItem(ACTIVE_CHARACTER_KEY);
        const activeSummary = characterList.find(item => item.id === storedId) ?? characterList[0] ?? null;
        let bootCharacterId: string | null = null;
        if (activeSummary) {
          const active = await request<Character>(`/characters/${activeSummary.id}`);
          bootCharacterId = active.id;
          setCharacter(active);
          localStorage.setItem(ACTIVE_CHARACTER_KEY, active.id);
          setEvents(await request<JournalEvent[]>(`/characters/${active.id}/events`));
        } else {
          setCharacter(null);
          setEvents([]);
        }
        setAuthViaBrowser(viaBrowser);
        setBootstrapPhase('authenticated');
        if (!sessionStorage.getItem('funnel_app_open')) {
          sessionStorage.setItem('funnel_app_open', '1');
          trackFunnelClientEvent('app_open', {
            token,
            apiUrl: API_URL,
            characterId: bootCharacterId,
          });
        }
        return 'ok';
      } catch (reason) {
        const kind = classifyBootstrapFailure(reason);
        if (viaBrowser && shouldClearBrowserSession(kind)) {
          clearBrowserSessionToken();
        }
        if (shouldInvalidateSessionToken(kind)) {
          sessionToken = null;
          invalidateTelegramAuthCache();
        }
        setAuthFailureKind(kind);
        setBootstrapPhase('auth_error');
        setError(reason instanceof Error ? presentError(reason.message) : t('Could not load your adventure data.'));
        return kind;
      } finally {
        bootstrapInFlightRef.current = false;
        bootstrapPromiseRef.current = null;
      }
    };
    bootstrapPromiseRef.current = run();
    return bootstrapPromiseRef.current;
  }, [presentError, t]);

  const retryTelegramSignIn = useCallback(async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) return;
    setError(null);
    setAuthFailureKind(null);
    setBootstrapPhase('authenticating');
    try {
      invalidateTelegramAuthCache(initData);
      const token = await loginWithTelegramInitData(initData, { forceRefresh: true });
      await bootstrapSession(token, false);
    } catch (reason) {
      setAuthFailureKind('telegram_auth');
      setBootstrapPhase('auth_error');
      setError(reason instanceof Error ? presentError(reason.message) : t('Telegram sign-in failed.'));
    }
  }, [bootstrapSession, presentError, t]);

  const retryBootstrap = useCallback(async () => {
    if (!sessionToken) return;
    const outcome = await bootstrapSession(sessionToken, authViaBrowser);
    if (outcome !== 'ok') return;
  }, [authViaBrowser, bootstrapSession]);

  useEffect(() => {
    const telegram = window.Telegram?.WebApp;
    telegram?.ready?.();
    const unbindChrome = bindTelegramChrome();

    const initData = telegram?.initData;
    const browserToken = readBrowserSessionToken();

    void runAppInitOnce(async () => {
      setBootstrapPhase('checking_session');
      try {
        if (browserToken) {
          const outcome = await bootstrapSession(browserToken, true);
          if (outcome !== 'ok' && outcome === 'session_invalid' && initData) {
            setBootstrapPhase('authenticating');
            invalidateTelegramAuthCache(initData);
            const token = await loginWithTelegramInitData(initData, { forceRefresh: true });
            await bootstrapSession(token, false);
            return;
          }
          if (outcome !== 'ok') return;
          return;
        }
        if (initData) {
          setBootstrapPhase('authenticating');
          const token = await loginWithTelegramInitData(initData);
          await bootstrapSession(token, false);
          return;
        }
        setBootstrapPhase('awaiting_login');
      } catch (reason) {
        setAuthFailureKind(initData ? 'telegram_auth' : classifyAuthFailure(reason));
        setBootstrapPhase('auth_error');
        setError(reason instanceof Error ? presentError(reason.message) : t('Could not sign in or load your adventure.'));
      }
    });

    const onSessionEnd = () => {
      trackFunnelClientEvent('session_end', {
        apiUrl: API_URL,
        token: sessionToken,
        characterId: characterRef.current?.id ?? null,
      });
    };
    window.addEventListener('pagehide', onSessionEnd);

    return () => {
      window.removeEventListener('pagehide', onSessionEnd);
      unbindChrome();
      teardownTelegramMainButton();
    };
  }, [bootstrapSession, presentError, t]);

  const [browserUsername, setBrowserUsername] = useState('');
  const [browserPassword, setBrowserPassword] = useState('');
  const [browserBusy, setBrowserBusy] = useState(false);

  const linkTelegramFromSettings = async () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData || !sessionToken) {
      setTelegramLinkNotice(t('Open the Mini App from Telegram to confirm your identity.'));
      return;
    }
    setTelegramLinkBusy(true);
    setTelegramLinkNotice(null);
    try {
      await linkTelegramAccount(initData, sessionToken);
      setAuthViaBrowser(false);
      setTelegramLinkNotice(t('Telegram account linked. You can open the same heroes from Telegram or the browser.'));
      haptic('success');
    } catch (reason) {
      setTelegramLinkNotice(reason instanceof Error ? presentError(reason.message) : t('Could not link Telegram.'));
    } finally {
      setTelegramLinkBusy(false);
    }
  };

  const submitBrowserAuth = async (mode: 'login' | 'register') => {
    if (browserBusy || bootstrapInFlightRef.current) return;
    setBrowserBusy(true);
    setError(null);
    setAuthFailureKind(null);
    try {
      setBootstrapPhase('authenticating');
      const token = mode === 'login'
        ? await loginWithPassword(browserUsername.trim(), browserPassword)
        : await registerBrowserAccount(browserUsername.trim(), browserPassword);
      writeBrowserSessionToken(token);
      const outcome = await bootstrapSession(token, true);
      if (outcome !== 'ok') {
        setAuthFailureKind(outcome === 'bootstrap' ? 'browser_auth' : outcome);
      }
    } catch (reason) {
      setAuthFailureKind('browser_auth');
      setBootstrapPhase('auth_error');
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not sign in.'));
    } finally {
      setBrowserBusy(false);
    }
  };

  const updateCharacter = (updated: Character) => {
    const pinned = lastCombatHeroHpRef.current;
    let next = updated;
    if (pinned?.characterId === updated.id) {
      next = clampSpuriousFullHeal(updated, pinned.hp);
      if (typeof next.hp === 'number' && next.hp < pinned.hp) {
        lastCombatHeroHpRef.current = { characterId: updated.id, hp: next.hp };
      } else if (typeof next.hp === 'number' && next.hp > pinned.hp) {
        lastCombatHeroHpRef.current = { characterId: updated.id, hp: next.hp };
      }
    }
    characterWriteSequenceRef.current += 1;
    characterRef.current = next;
    setCharacter(next);
    setCharacters(previous => previous.map(item => item.id === next.id ? next : item));
  };

  const refreshCharacter = useCallback(async (characterId: string) => {
    // The streamed combat response already carries the authoritative hero
    // snapshot. Do not start a second GET while that live write is settling;
    // it only adds latency and can return the previous turn between the stream
    // commit and its database read. A later non-busy navigation refresh still
    // rehydrates the character normally.
    if (busyRef.current && characterRef.current?.id === characterId && characterRef.current.in_combat) {
      return;
    }
    const writeSequence = characterWriteSequenceRef.current;
    const refreshSequence = ++characterRefreshSequenceRef.current;
    let fresh = await request<Character>(`/characters/${characterId}`);
    // A GET may have started before a streamed action committed, then arrive
    // afterward and erase an engine-owned pending choice. Keep the latest
    // accepted character update authoritative in the client as well.
    if (
      writeSequence !== characterWriteSequenceRef.current
      || refreshSequence !== characterRefreshSequenceRef.current
      || localStorage.getItem(ACTIVE_CHARACTER_KEY) !== characterId
    ) return;
    // A navigation/visibility refresh can already be in flight when the
    // player submits a combat action.  Once the streamed turn has put the
    // authoritative combat snapshot in memory, a late GET is only an older
    // view of the same fight.  Accepting it would briefly unmount the deck,
    // and fixture/UI synchronizers then navigate through Character and race
    // the next combat turn.  Out-of-combat refreshes still run normally; the
    // stream is the source of truth while a live combat write is busy.
    if (busyRef.current && characterRef.current?.id === characterId && characterRef.current.in_combat) {
      return;
    }
    const pinnedHeroHp = lastCombatHeroHpRef.current;
    if (pinnedHeroHp?.characterId === characterId) {
      fresh = clampSpuriousFullHeal(fresh, pinnedHeroHp.hp);
    }
    if (fresh.in_combat) {
      setRetainCombatSurface(false);
    } else {
      // A lethal turn can temporarily keep CombatScreen mounted while the
      // victory card is on screen.  Once an authoritative refresh says the
      // hero is out of combat and there is no card waiting for the player's
      // Continue click, release that retained surface; otherwise navigation
      // back to Campaign can show a dead combat deck forever.
      if (!combatVictory) setRetainCombatSurface(false);
      if (typeof fresh.hp === 'number' && fresh.max_hp > 0 && fresh.hp < fresh.max_hp) {
        lastCombatHeroHpRef.current = { characterId, hp: fresh.hp };
      } else {
        lastCombatHeroHpRef.current = null;
      }
    }
    characterRef.current = fresh;
    setCharacter(fresh);
    setCharacters(previous => previous.map(item => (item.id === characterId ? fresh : item)));
  }, [combatVictory]);

  /** Open Campaign play and pull combat/adventure mode from the authoritative GET. */
  const focusPlayScreen = useCallback(() => {
    // Entering Adventure is refreshed by the screen-transition effect below.
    // Do not issue a second refresh from the button handler: an active combat
    // surface must never be replaced by a competing snapshot.
    continueToAdventure(navigate);
  }, [navigate]);

  const handleBottomNav = useCallback((next: AppScreen) => {
    navigate(next);
    // Fixture-driven resyncs use the active Campaign tab while the client is
    // still showing the pre-mutation scene. Preserve that refresh, but never
    // overwrite a combat surface that already has the authoritative combat
    // state in memory.
    if (
      next === 'game'
      && screen === 'game'
      && !characterRef.current?.in_combat
      && !busyRef.current
    ) {
      const id = characterRef.current?.id;
      if (id) void refreshCharacter(id);
    }
  }, [navigate, refreshCharacter, screen]);

  const prevScreenRef = useRef<AppScreen>(screen);
  useEffect(() => {
    const enteredGame = screen === 'game' && prevScreenRef.current !== 'game';
    prevScreenRef.current = screen;
    if (enteredGame && character?.id && !busy) {
      // Fixture-driven and background mutations can change both the current
      // character snapshot and the journal while the user is on another tab.
      // Re-entering Adventure must refresh both surfaces; refreshing only the
      // character leaves the play screen with a fresh scene but no journal.
      void Promise.all([
        refreshCharacter(character.id),
        refreshEvents(character.id),
      ]);
    }
  }, [screen, character?.id, busy, refreshCharacter, refreshEvents]);

  useEffect(() => {
    // Engine-owned choices survive a reload. Rehydrate the explanation that
    // accompanied the level-up so the player sees the reward context again,
    // not only the persisted buttons.
    const hasPendingChoice = Boolean(
      character?.pending_ability_score_improvement
      || character?.pending_expertise_choice
      || character?.pending_spell_choice,
    );
    // A completed level-up summary is intentionally ephemeral. Only an
    // unresolved engine choice needs rehydration; this prevents a stale local
    // character snapshot from reopening a dismissed confirmation overlay.
    if (levelUpNotice || !hasPendingChoice || !character?.pending_level_up_facts) return;
    const restored = noticeFromLevelUp(
      character,
      character,
      character.pending_level_up_facts as LevelUpFacts,
    );
    if (restored) setLevelUpNotice(restored);
  }, [character, levelUpNotice]);

  useEffect(() => {
    const syncFromServer = () => {
      if (document.visibilityState !== 'visible' || screen !== 'game' || !character?.id || busy) return;
      void refreshCharacter(character.id);
    };
    window.addEventListener('pageshow', syncFromServer);
    document.addEventListener('visibilitychange', syncFromServer);
    return () => {
      window.removeEventListener('pageshow', syncFromServer);
      document.removeEventListener('visibilitychange', syncFromServer);
    };
  }, [character?.id, screen, busy, refreshCharacter]);

  const reviveCharacter = async () => {
    if (!character || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await request<{ character: Character; gold_lost: number }>(`/characters/${character.id}/revive`, { method: 'POST' });
      updateCharacter(result.character);
      setTurnDelta(null);
      await refreshEvents(character.id);
      haptic('success');
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not revive the hero.'));
    } finally {
      setBusy(false);
    }
  };

  const createCharacter = async (draft: CharacterDraft) => {
    setBusy(true);
    setError(null);
    try {
      const created = await request<Character>('/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          language: locale === 'cs' ? 'cs' : 'en',
        }),
      });
      setCharacters(previous => [...previous, created]);
      characterRef.current = created;
      setCharacter(created);
      localStorage.setItem(ACTIVE_CHARACTER_KEY, created.id);
      setEvents([]);
      navStackRef.current = [];
      setFreshHeroHomeIds(previous => new Set(previous).add(created.id));
      setScreen('game');
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not create the character.'));
    } finally {
      setBusy(false);
    }
  };

  const createPreset = async (key: string) => {
    setBusy(true);
    setError(null);
    try {
      const lang = locale === 'cs' ? 'cs' : 'en';
      const created = await request<Character>(
        `/characters/presets/${key}${lang === 'cs' ? '?language=cs' : ''}`,
        { method: 'POST' },
      );
      setCharacters(previous => [...previous, created]);
      characterRef.current = created;
      setCharacter(created);
      localStorage.setItem(ACTIVE_CHARACTER_KEY, created.id);
      setEvents([]);
      navStackRef.current = [];
      setFreshHeroHomeIds(previous => new Set(previous).add(created.id));
      setScreen('game');
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not create the ready-made hero.'));
    } finally {
      setBusy(false);
    }
  };

  const takeAction = async (
    action: string,
    retryHeldOrInteractionId: StoredPendingAction | string | null = null,
  ) => {
    const retryHeld = typeof retryHeldOrInteractionId === 'string'
      ? null
      : retryHeldOrInteractionId;
    const interactionId = typeof retryHeldOrInteractionId === 'string'
      ? retryHeldOrInteractionId
      : retryHeld?.interaction_id;
    // React state can lag one frame — ref gate prevents silent no-op stream misses on combat deck taps.
    if (!character || busyRef.current) return;
    setRetainCombatSurface(false);
    // Fallen heroes cannot act — never silent-return after a chip/composer click (Stage C hang).
    const resolvesPendingAbilityChoice = character.pending_ability_score_improvement === true
      || character.pending_expertise_choice === true
      || character.pending_spell_choice === true;
    if (character.hp <= 0 && !resolvesPendingAbilityChoice) {
      setError(t('You have fallen. Revive at a safe hub to continue — this is a setback, not the end of the chapter.'));
      return;
    }
    if (resolvesPendingAbilityChoice) setAbilityChoiceSaving(true);
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setLastRetryableTurn(null);
    setTurnDelta(null);
    setActionFeedback(null);
    setQuestToast(null);
    setEconomyOutcome(null);
    let snapshot = characterRef.current?.id === character.id ? characterRef.current : character;
    const pendingEventId = -Date.now();
    let committed = false;
    let pendingReceipt: StoredPendingAction | null = null;
    let streamCompleted = false;
    let streamedNarration = '';
    let resolvedFacts: string[] = [];
    let pendingLevelUp: LevelUpNotice | null = null;
    let pendingDefeatOverlay = false;
    let pendingHardcoreDefeat = false;
    let pendingVictory: CombatVictoryRewards | null = null;
    let rejectedOutcome = false;
    setTurnPhase('sending');
    setLevelUpNotice(null);
    setShowDefeatOverlay(false);
    setShowHardcoreDefeat(false);
    setCombatVictory(null);
    const updatePendingNarration = (
      narration: string,
      facts: string[],
      resolution?: JournalEvent['resolution'],
    ) => {
      const result = formatJournalStreamResult(narration, facts, locale);
      setEvents(previous => patchPendingJournalEvent(previous, pendingEventId, {
        result,
        ...(resolution ? { resolution } : {}),
      }));
    };
    try {
      const savedLanguage = (snapshot.narration_language || 'en').toLowerCase().split('-')[0];
      if (savedLanguage !== locale) {
        const languageSaved = await syncNarrationLanguage(locale);
        if (!languageSaved) throw new Error(t('Could not save your language setting.'));
        const updatedCharacter = characterRef.current;
        if (updatedCharacter?.id === snapshot.id) snapshot = updatedCharacter;
      }
      const pending = resolvePendingTurnKey(character.id, action, retryHeld, interactionId);
      pendingReceipt = pending;
      setPendingTurn(pending);
      const idempotencyKey = pending.idempotencyKey;
      await streamRequest(`/characters/${character.id}/actions/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          action,
          ...(pending.interaction_id ? { interaction_id: pending.interaction_id } : {}),
        }),
      }, event => {
        if (event.type === 'turn') {
          committed = true;
          setTurnPhase('resolved');
          const result = event.data as unknown as ActionResponse;
          resolvedFacts = result.events;
          const outcomeStatus = result.resolution?.status;
          rejectedOutcome = Boolean(
            result.action_rejected
            || outcomeStatus === 'rejected'
            || outcomeStatus === 'clarification',
          );
          // Rejected / clarification are non-journal turns — Action Outcome panel only.
          // narrative_only is journal + offline narrator (row 15); no duplicate strip.
          if (rejectedOutcome) {
            const message = (
              result.resolution?.player_message
              || result.events[0]
              || result.narration
              || ''
            ).trim();
            const hasConcreteClarify = outcomeStatus === 'clarification'
              && clarifyOptionsFromMessage(message, locale).length > 0;
            const cellarHint = outcomeStatus === 'clarification'
              && !hasConcreteClarify
              && mentionsCellarPanel(message);
            setActionFeedback({
              status: outcomeStatus === 'clarification' ? 'clarification' : 'rejected',
              message,
              reasonCode: result.resolution?.reason_code,
              suggestion: cellarHint
                ? (locale === 'cs'
                  ? 'Zvol konkrétní postup — například poslouchat, nahlédnout, nebo prohlédnout objekt.'
                  : 'Pick a concrete approach — for example listen, peek, or inspect the object.')
                : result.resolution?.reason_code === 'range_denied'
                  ? (locale === 'cs' ? 'Nejdřív se přibliž k nepříteli.' : 'Move closer to the enemy first.')
                  : null,
              clarifyOptions: result.resolution?.clarify_options,
            });
          }
          const defeatRespawn = isCombatDefeatRespawn(result.events);
          // Resolution beats intentionally retain the lethal combat beat at
          // 0 HP for the turn delta.  The character payload, however, is the
          // committed post-turn state: MVP defeat has already respawned at
          // the safe hub with 1 HP.  Do not let the last damage beat resurrect
          // a stale FallenScreen over that authoritative respawn.
          let streamedCharacter = coalesceHeroHpForTurn(
            result.character,
            result.resolution,
            { defeatRespawn },
          );
          const beatHeroHp = heroHpFromResolution(result.resolution);
          const pinnedBeforeTurn = lastCombatHeroHpRef.current;
          if (
            beatHeroHp == null
            && pinnedBeforeTurn?.characterId === streamedCharacter.id
          ) {
            streamedCharacter = clampSpuriousFullHeal(streamedCharacter, pinnedBeforeTurn.hp);
          }
          if (beatHeroHp != null && streamedCharacter.in_combat) {
            lastCombatHeroHpRef.current = { characterId: streamedCharacter.id, hp: beatHeroHp };
          } else if (!streamedCharacter.in_combat) {
            lastCombatHeroHpRef.current = null;
          }
          const delta = formatTurnDelta(snapshot, streamedCharacter, locale, v => t(v), result.events);
          const combined = mergeTurnDeltaWithCombatStakes(delta, result.resolution, locale);
          if (combined && !rejectedOutcome) setTurnDelta(combined);
          if (
            streamedCharacter.hp === 0
            && streamedCharacter.death_state === 'fallen'
            && streamedCharacter.hardcore_mode === true
          ) {
            pendingHardcoreDefeat = true;
          } else if (defeatRespawn) {
            pendingDefeatOverlay = true;
          }
          if (shouldOfferCombatVictory(
            snapshot.in_combat,
            streamedCharacter.in_combat,
            streamedCharacter.hp,
            result.events,
          )) {
            pendingVictory = extractCombatVictory(result.events);
          }
          if (
            pendingVictory
            && shouldRetainCombatSurface(
              snapshot.in_combat,
              streamedCharacter.in_combat,
              streamedCharacter.hp,
              result.events,
              result.resolution,
            )
            && !shouldReleaseRetainForVictoryJournal(pendingVictory)
          ) {
            setRetainCombatSurface(true);
          } else if (!streamedCharacter.in_combat) {
            // The engine has already left combat.  Never let a stale combat
            // surface survive merely because a victory line was localized or
            // the reward parser could not classify it; the journal/overlay is
            // still the player-facing proof of the outcome.
            setRetainCombatSurface(false);
          } else {
            setRetainCombatSurface(false);
          }
          const levelNotice = noticeFromLevelUp(snapshot, streamedCharacter, result.level_up_facts);
          if (levelNotice) {
            pendingLevelUp = levelNotice;
            if (resolvesPendingAbilityChoice && levelNotice.abilityScoreImprovements?.length) {
              setLevelUpNotice(levelNotice);
            }
          }
          const mergedCharacter = mergeBellWardenChorusFromTurn(
            snapshot,
            streamedCharacter,
            result.events,
            result.class_facts,
          );
          if (!rejectedOutcome) {
            clearPendingAction();
            setPendingTurn(null);
          }
          updateCharacter(mergedCharacter);
          const completedStep = questStepCompletionLine(
            snapshot.quest_flags ?? {},
            result.character.quest_flags ?? {},
            t,
          );
          if (completedStep) setQuestToast(completedStep);
          const narrationBlob = `${result.events.join('\n')} ${streamedNarration}`;
          const strikeCue = combatStrikeCueFromTurn(result.resolution, narrationBlob);
          if (strikeCue) {
            playCombatStrikeCue(strikeCue);
            haptic(strikeCue === 'miss' ? 'warning' : 'heavy');
          }
          setEconomy(previous => previous ? { ...previous, balance: result.energy, balance_tenths: result.energy_tenths, tier: result.tier } : previous);
          // Rejected / clarification outcomes are not journal turns — keep them in
          // actionFeedback so refreshEvents cannot erase the player-facing reason.
          if (!rejectedOutcome) {
            setEvents(previous => [...previous, {
              id: result.journal_event_id ?? pendingEventId,
              client_event_id: pendingEventId,
              action,
              result: '',
              created_at: new Date().toISOString(),
              // Attach structured beats immediately so CombatMoment can show hit/miss
              // before journal refresh completes after narration.
              ...(result.resolution ? { resolution: result.resolution } : {}),
            }]);
            updatePendingNarration(
              streamedNarration,
              resolvedFacts,
              result.resolution ?? undefined,
            );
          }
        } else if (event.type === 'delta' && typeof event.data.text === 'string') {
          setTurnPhase('narrating');
          streamedNarration += event.data.text;
          updatePendingNarration(streamedNarration, resolvedFacts);
        } else if (event.type === 'replace' && typeof event.data.narration === 'string') {
          streamedNarration = event.data.narration;
          updatePendingNarration(streamedNarration, resolvedFacts);
        } else if (event.type === 'complete') {
          streamCompleted = true;
          if (typeof event.data.narration === 'string') streamedNarration = event.data.narration;
          updatePendingNarration(streamedNarration, resolvedFacts);
          setNarrationStatus(event.data.narration_status === 'narrated' ? 'narrated' : 'fallback');
          const chargedTenths = event.data.energy_charged_tenths;
          const refundedTenths = event.data.energy_refunded_tenths;
          if (typeof chargedTenths === 'number' && typeof refundedTenths === 'number') {
            setEconomyOutcome({ charged_tenths: chargedTenths, refunded_tenths: refundedTenths });
          }
          const energy = event.data.energy;
          const energyTenths = event.data.energy_tenths;
          if (typeof energy === 'number' && typeof energyTenths === 'number') {
            setEconomy(previous => previous ? {
              ...previous,
              balance: energy,
              balance_tenths: energyTenths,
            } : previous);
          }
          if (pendingHardcoreDefeat) setShowHardcoreDefeat(true);
          else if (pendingDefeatOverlay) setShowDefeatOverlay(true);
          if (pendingVictory) {
            setCombatVictory(pendingVictory);
            if (shouldReleaseRetainForVictoryJournal(pendingVictory)) {
              setRetainCombatSurface(false);
            }
          }
          if (resolvesPendingAbilityChoice) setAbilityChoiceSaving(false);
          if (pendingLevelUp) setLevelUpNotice(pendingLevelUp);
          haptic('success');
          clearPendingAction();
          setPendingTurn(null);
          setTurnPhase('idle');
        }
      });
      if (!streamCompleted) throw new Error('The turn stream ended before completion.');
      await refreshEvents(character.id);
      if (streamCompleted) {
        // The committed `turn` frame already contains the authoritative
        // character_api_payload and was applied above through updateCharacter.
        // A second GET here only re-reads the same row after the stream and can
        // briefly resurrect the pre-turn snapshot while combat/fixture state
        // is settling. Keep the GET for truncated/error recovery below, but do
        // not make every successful player action pay for a redundant read.
        clearPendingAction();
        setPendingTurn(null);
        setTurnPhase('idle');
      }
    } catch (reason) {
      if (committed) {
        setTurnPhase('recovering');
        setNarrationStatus('fallback');
        try {
          await refreshEvents(character.id);
          await refreshCharacter(character.id);
          if (pendingHardcoreDefeat) setShowHardcoreDefeat(true);
          else if (pendingDefeatOverlay) setShowDefeatOverlay(true);
          if (pendingVictory) {
            setCombatVictory(pendingVictory);
            if (shouldReleaseRetainForVictoryJournal(pendingVictory)) {
              setRetainCombatSurface(false);
            }
          }
          if (resolvesPendingAbilityChoice) setAbilityChoiceSaving(false);
          if (pendingLevelUp) setLevelUpNotice(pendingLevelUp);
          clearPendingAction();
          setPendingTurn(null);
          setTurnPhase('idle');
        } catch (refreshError) {
          setError(refreshError instanceof Error ? presentError(refreshError.message) : t('Could not load the saved journal.'));
        }
      } else {
        if (resolvesPendingAbilityChoice) setAbilityChoiceSaving(false);
        setTurnPhase(readPendingAction() ? 'recovering' : 'idle');
        setEvents(previous => previous.filter(
          event => event.id !== pendingEventId && event.client_event_id !== pendingEventId,
        ));
        const message = reason instanceof Error ? reason.message : t('The turn could not be completed.');
        if (reason instanceof ApiError && reason.status === 402) {
          setShowEnergyExhaustedModal(true);
          if (pendingReceipt) setLastRetryableTurn(pendingReceipt);
        } else if (
          reason instanceof ApiError
          && reason.status === 409
          && message === 'That scene interaction is no longer available; refresh the scene.'
        ) {
          // A stale scene click is not retryable: repeating the same ID would
          // deterministically produce the same 409. Drop its receipt and load
          // the authoritative ScenePackage before the player chooses again.
          clearPendingAction();
          setPendingTurn(null);
          setLastRetryableTurn(null);
          setTurnPhase('idle');
          setError(presentError(message));
          try {
            await refreshCharacter(character.id);
          } catch {
            // Keep the explicit stale-scene message if the refresh itself is offline.
          }
        } else if (reason instanceof ApiError && reason.status === 409 && isFallenError(message)) {
          setError(null);
          try {
            await refreshCharacter(character.id);
          } catch {
            updateCharacter({ ...character, hp: 0, in_combat: false, combatant: null });
          }
        } else {
          setError(presentError(message));
          if (pendingReceipt) setLastRetryableTurn(pendingReceipt);
        }
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const resumePendingTurn = () => {
    const pending = readPendingAction();
    if (!pending || !character || pending.characterId !== character.id || busyRef.current) return;
    void takeAction(pending.action, pending);
  };

  const updateCampaign = async (settings: Record<string, string | boolean>) => {
    if (!character || busy) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await request<Character>(`/characters/${character.id}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      updateCharacter(updated);
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not update campaign settings.'));
    } finally {
      setBusy(false);
    }
  };

  const changeTier = async (tier: string) => {
    setBusy(true);
    setError(null);
    try {
      await request(`/economy/tier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      });
      setEconomy(previous => previous ? { ...previous, tier } : previous);
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not change the narrator tier.'));
    } finally {
      setBusy(false);
    }
  };

  const refreshEconomy = useCallback(async () => {
    const economyData = await request<Economy>('/economy');
    setEconomy(economyData);
  }, []);

  const purchaseDevCheckoutPackage = async (packageKey: string) => {
    setStarsPurchaseBusy(true);
    setStarsPurchaseNotice(null);
    try {
      await purchaseNarratorCreditsDevCheckout(request, packageKey);
      setStarsPurchaseNotice(t('Dev checkout applied — narrator credits added to your balance.'));
      await refreshEconomy();
    } catch (reason) {
      setStarsPurchaseNotice(
        reason instanceof Error
          ? presentError(reason.message)
          : t('Payment failed. Try again or contact /paysupport in the bot.'),
      );
    } finally {
      setStarsPurchaseBusy(false);
    }
  };

  const purchaseStarsPackage = async (packageKey: string) => {
    setStarsPurchaseBusy(true);
    setStarsPurchaseNotice(null);
    try {
      const status = await purchaseNarratorCreditsWithStars(request, packageKey);
      if (status === 'paid') {
        setStarsPurchaseNotice(t('Credits added after Telegram confirms payment. Reopen Settings if balance looks stale.'));
        await refreshEconomy();
      } else if (status === 'cancelled') {
        setStarsPurchaseNotice(t('Payment cancelled.'));
      } else if (status === 'unsupported') {
        setStarsPurchaseNotice(t('Open this purchase inside the Telegram Mini App.'));
      } else {
        setStarsPurchaseNotice(t('Payment failed. Try again or contact /paysupport in the bot.'));
      }
    } catch (reason) {
      setStarsPurchaseNotice(
        reason instanceof Error
          ? presentError(reason.message)
          : t('Payment failed. Try again or contact /paysupport in the bot.'),
      );
    } finally {
      setStarsPurchaseBusy(false);
    }
  };

  const syncNarrationLanguage = useCallback((language: 'en' | 'cs'): Promise<boolean> => {
    const activeCharacter = characterRef.current ?? character;
    if (!activeCharacter) return Promise.resolve(false);
    const savedLanguage = (activeCharacter.narration_language || 'en').toLowerCase().split('-')[0];
    if (savedLanguage === language) return Promise.resolve(true);

    const key = `${activeCharacter.id}:${language}`;
    if (narrationLanguageSyncRef.current?.key === key) {
      return narrationLanguageSyncRef.current.promise;
    }

    const promise = request<Character>(`/characters/${activeCharacter.id}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    }).then(updated => {
      characterRef.current = updated;
      updateCharacter(updated);
      return true;
    }).catch(() => false).finally(() => {
      if (narrationLanguageSyncRef.current?.key === key) {
        narrationLanguageSyncRef.current = null;
      }
    });
    narrationLanguageSyncRef.current = { key, promise };
    return promise;
  }, [character]);

  const applyCharacterListAfterDelete = useCallback((nextList: Character[]) => {
    setCharacters(nextList);
    const storedId = localStorage.getItem(ACTIVE_CHARACTER_KEY);
    const active = nextList.find(item => item.id === storedId) ?? nextList[0] ?? null;
    if (active) {
      setCharacter(active);
      localStorage.setItem(ACTIVE_CHARACTER_KEY, active.id);
      void refreshEvents(active.id).catch(() => setEvents([]));
    } else {
      setCharacter(null);
      setEvents([]);
      localStorage.removeItem(ACTIVE_CHARACTER_KEY);
      navStackRef.current = [];
      setScreen('home');
    }
  }, [refreshEvents]);

  const deleteActiveCharacter = async () => {
    if (!character || dataDeleteBusy) return;
    setDataDeleteBusy(true);
    setDataDeleteNotice(null);
    setError(null);
    try {
      await request(`/characters/${character.id}`, { method: 'DELETE' });
      const nextList = characters.filter(item => item.id !== character.id);
      applyCharacterListAfterDelete(nextList);
      setDataDeleteNotice(t('Hero deleted.'));
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not delete this hero.'));
    } finally {
      setDataDeleteBusy(false);
    }
  };

  const deleteAllGameData = async (confirm: string) => {
    if (dataDeleteBusy) return;
    setDataDeleteBusy(true);
    setDataDeleteNotice(null);
    setError(null);
    try {
      const result = await request<{ deleted_characters: number }>('/account/game-data', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm }),
      });
      applyCharacterListAfterDelete([]);
      setDataDeleteNotice(
        result.deleted_characters > 0
          ? `${t('Heroes deleted')}: ${result.deleted_characters}`
          : t('No heroes were stored on this account.'),
      );
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not delete game data.'));
    } finally {
      setDataDeleteBusy(false);
    }
  };

  useEffect(() => {
    if (!authenticated || !character) return;
    const stored = (character.narration_language || 'en').toLowerCase().split('-')[0];
    if (stored !== locale) {
      void syncNarrationLanguage(locale);
    }
  }, [authenticated, character?.id, character?.narration_language, locale, syncNarrationLanguage]);

  useEffect(() => {
    if (localStorage.getItem('app_locale')) return;
    const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code?.toLowerCase();
    if (tgLang?.startsWith('cs') || tgLang?.startsWith('sk')) {
      setLocale('cs');
    }
  }, [setLocale]);

  useEffect(() => {
    if (!character || localStorage.getItem('app_locale')) return;
    const fromChar = (character.narration_language || '').toLowerCase().split('-')[0];
    if (fromChar === 'cs' || fromChar === 'en') setLocale(fromChar);
  }, [character?.id, character?.narration_language, setLocale]);

  const calculateEncounter = async (level: number, monsters: string[]) => {
    setCalculating(true);
    setCalculation(null);
    setError(null);
    try {
      const result = await request<Record<string, unknown>>('/tools/combat-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ party_levels: [level], monsters }),
      });
      setCalculation(result);
    } catch (reason) {
      setError(reason instanceof Error ? presentError(reason.message) : t('Could not rate the encounter.'));
    } finally {
      setCalculating(false);
    }
  };

  const loadingMessage =
    bootstrapPhase === 'checking_session'
      ? t('Checking your session…')
      : bootstrapPhase === 'authenticating'
        ? t('Signing you in…')
        : t('Opening your adventure…');

  if (isBootstrapLoading(bootstrapPhase)) {
    return <LoadingScreen message={loadingMessage} />;
  }

  if (!authenticated) {
    const inTelegram = Boolean(window.Telegram?.WebApp?.initData);
    const telegramFailed = authFailureKind === 'telegram_auth' || authFailureKind === 'session_invalid';
    const showTelegramRetry = inTelegram && bootstrapPhase === 'auth_error' && telegramFailed;
    const authBusy = browserBusy || isBootstrapLoading(bootstrapPhase);
    const authErrorMessage =
      authFailureKind === 'network'
        ? t('A network error stopped sign-in. Check your connection and try again.')
        : authFailureKind === 'server'
          ? t('The server is temporarily unavailable. Try again in a moment.')
          : authFailureKind === 'session_invalid'
            ? t('Your saved session expired. Sign in again.')
            : authFailureKind === 'telegram_auth'
              ? t('Telegram sign-in failed. Retry below or use a browser account.')
              : authFailureKind === 'bootstrap'
                ? t('Your account loaded but game data failed. Try again.')
                : null;
    return (
      <main className="login-screen">
        <span className="loading-sigil" aria-hidden="true">✦</span>
        <p className="eyebrow">{t('THE WHISPERING CELLAR')}</p>
        <h1>{inTelegram ? t('Your story begins in Telegram') : t('Sign in to continue')}</h1>
        {sessionToken && bootstrapPhase === 'auth_error' && (authFailureKind === 'bootstrap' || authFailureKind === 'server' || authFailureKind === 'network') && (
          <div className="browser-auth-actions">
            <button type="button" className="primary" disabled={authBusy} onClick={() => void retryBootstrap()}>
              {t('Retry loading adventure data')}
            </button>
          </div>
        )}
        {inTelegram ? (
          <>
            <p>
              {showTelegramRetry
                ? t('Telegram is the preferred sign-in inside the Mini App. You can retry or use a browser account below.')
                : t('Telegram sign-in is recommended here. You can also use a browser account and link Telegram in Settings.')}
            </p>
            {showTelegramRetry && (
              <div className="browser-auth-actions">
                <button
                  type="button"
                  className="primary auth-retry-telegram"
                  disabled={authBusy}
                  onClick={() => void retryTelegramSignIn()}
                >
                  {t('Retry Telegram sign-in')}
                </button>
              </div>
            )}
            <form
              className="browser-auth-form"
              onSubmit={event => {
                event.preventDefault();
                void submitBrowserAuth('login');
              }}
            >
              <label>
                {t('Username')}
                <input
                  autoComplete="username"
                  value={browserUsername}
                  onChange={event => setBrowserUsername(event.target.value)}
                />
              </label>
              <label>
                {t('Password')}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={browserPassword}
                  onChange={event => setBrowserPassword(event.target.value)}
                />
              </label>
              <div className="browser-auth-actions">
                <button type="submit" disabled={authBusy || !browserUsername.trim() || browserPassword.length < 6}>
                  {authBusy ? t('Signing you in…') : t('Sign in with browser account')}
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <p>{t('Sign in with your username and password. Link Telegram later from Settings when you open the Mini App.')}</p>
            <form
              className="browser-auth-form"
              onSubmit={event => {
                event.preventDefault();
                void submitBrowserAuth('login');
              }}
            >
              <label>
                {t('Username')}
                <input
                  autoComplete="username"
                  value={browserUsername}
                  onChange={event => setBrowserUsername(event.target.value)}
                />
              </label>
              <label>
                {t('Password')}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={browserPassword}
                  onChange={event => setBrowserPassword(event.target.value)}
                />
              </label>
              <div className="browser-auth-actions">
                <button type="submit" disabled={authBusy || !browserUsername.trim() || browserPassword.length < 6}>
                  {authBusy ? t('Signing you in…') : t('Sign in')}
                </button>
                <button
                  type="button"
                  disabled={authBusy || !browserUsername.trim() || browserPassword.length < 6}
                  onClick={() => void submitBrowserAuth('register')}
                >
                  {t('Create account')}
                </button>
              </div>
            </form>
          </>
        )}
        {(authErrorMessage || error) && (
          <p className="error" role="alert">{authErrorMessage ?? error}</p>
        )}
      </main>
    );
  }
  if (!catalog) {
    return (
      <main className="login-screen">
        <h1>{t('The reference library could not be loaded.')}</h1>
        <p role="alert">{error ?? t('Your account loaded but game data failed. Try again.')}</p>
        <div className="browser-auth-actions">
          <button type="button" className="primary" disabled={bootstrapInFlightRef.current} onClick={() => void retryBootstrap()}>
            {t('Retry loading adventure data')}
          </button>
        </div>
      </main>
    );
  }

  const accountAuth: 'telegram' | 'browser' | 'browser_pending_telegram' =
    authViaBrowser
      ? Boolean(window.Telegram?.WebApp?.initData)
        ? 'browser_pending_telegram'
        : 'browser'
      : 'telegram';

  return (
    <div
      className={`app-shell${screen === 'game' || screen === 'character' ? ' play-active' : ''}${
        screen === 'character' ? ' character-active' : ''
      }${character?.in_combat && screen === 'game' ? ' combat-active' : ''}`}
    >
      <header className="app-header">
        <button type="button" className="brand-mark" onClick={() => navigate('home')} aria-label={t('Go to home')}>
          <span className="brand-sigil">✦</span><span>Doupě Draka<small>{t('ADVENTURE COMPANION')}</small></span>
        </button>
        {character && economy && !isLiteOnlyNarration(economy) && (
          <div className="header-balance"><span>✧</span>{economy.balance.toFixed(1)} <small>⚡</small></div>
        )}
      </header>

      <main className="main-content" key={screen}>
        {screen === 'home' && (
          <HomeScreen
            character={character}
            characters={characters}
            presets={presets}
            economy={economy}
            events={events}
            freshHeroThisSession={Boolean(character && freshHeroHomeIds.has(character.id))}
            questCatalog={catalog?.quests}
            xpPerLevel={catalog?.ruleset?.xp_per_level ?? MVP_RULESET_DISPLAY_FALLBACK.xpPerLevel}
            maxLevel={catalog?.ruleset?.max_level ?? MVP_RULESET_DISPLAY_FALLBACK.maxLevel}
            unfinishedTurn={Boolean(
              pendingTurn && character && pendingTurn.characterId === character.id,
            )}
            onContinue={focusPlayScreen}
            onCreate={() => navigate('create')}
            onPreset={createPreset}
            onOpenMap={() => navigate('map')}
            onOpenQuests={() => navigate('quests')}
            onOpenJournal={() => navigate('journal')}
          />
        )}
        {screen === 'create' && (
          <Suspense fallback={<LoadingScreen message={t('Loading character creation…')} />}>
            <CharacterWizard
              catalog={catalog}
              presets={presets}
              spells={spells}
              busy={busy}
              error={error}
              onCreate={createCharacter}
              onPreset={createPreset}
              onCancel={() => navigate('home')}
            />
          </Suspense>
        )}
        {screen === 'game' && character && character.hp <= 0 && (
          <FallenScreen
            character={character}
            busy={busy}
            onRevive={reviveCharacter}
            onGoHub={() => navigate('home')}
          />
        )}
        {screen === 'game' && character && character.hp > 0 && (
          <Suspense fallback={<LoadingScreen message={t('Loading the adventure…')} />}>
            <GameScreen
              character={character}
              economy={economy}
              events={events}
              spells={spells}
              locations={catalog?.locations ?? []}
              busy={busy}
              turnPhase={turnPhase}
              error={error}
              turnDelta={turnDelta}
              actionFeedback={actionFeedback}
              questToast={questToast}
              narrationStatus={narrationStatus}
              economyOutcome={economyOutcome}
              onAction={takeAction}
              onResumePending={resumePendingTurn}
              onOpenSheet={() => navigate('character')}
              onOpenMap={() => navigate('map')}
              onOpenSettings={() => navigate('settings')}
              onOpenQuests={() => navigate('quests')}
              onOpenJournal={() => navigate('journal')}
              onOpenFeedback={() => navigate('feedback')}
              onDismissActionFeedback={() => setActionFeedback(null)}
              retainCombatSurface={retainCombatSurface}
              onRetryError={
                lastRetryableTurn
                  ? () => { if (!busy) void takeAction(lastRetryableTurn.action, lastRetryableTurn); }
                  : undefined
              }
            />
          </Suspense>
        )}
        {screen === 'more' && (
          <MoreScreen
            onNavigate={navigate}
            hasHero={Boolean(character)}
            onCreateHero={() => navigate('create')}
          />
        )}
        {screen === 'map' && (
          <Suspense fallback={<LoadingScreen message={t('Loading the world map…')} />}>
            <MapScreen
              character={character}
              locations={catalog?.locations ?? []}
              busy={busy}
              onTravel={(action, interactionId) => {
                // Land on Adventure (not Overview) after map travel so the journal
                // and quest chips remain the primary play surface.
                navStackRef.current = [];
                focusPlayScreen();
                void takeAction(action, interactionId ?? null);
              }}
              onOpenQuests={() => navigate('quests')}
              onOpenJournal={() => navigate('journal')}
              onContinueAdventure={focusPlayScreen}
              questCatalog={catalog?.quests}
            />
          </Suspense>
        )}
        {screen === 'quests' && (
          <Suspense fallback={<LoadingScreen message={t('Loading quests…')} />}>
            <QuestScreen
              character={character}
              questCatalog={catalog?.quests}
              journalEvents={events}
              onOpenJournal={() => navigate('journal')}
              onOpenMap={() => navigate('map')}
              onContinueAdventure={focusPlayScreen}
            />
          </Suspense>
        )}
        {screen === 'journal' && (
          <Suspense fallback={<LoadingScreen message={t('Loading journal…')} />}>
            <JournalScreen
              events={events}
              character={character}
              onContinueAdventure={focusPlayScreen}
            />
          </Suspense>
        )}
        {screen === 'character' && (
          <Suspense fallback={<LoadingScreen message={t('Loading character sheet…')} />}>
            <CharacterScreen
              character={character}
              characters={characters}
              spells={spells}
              maxLevel={catalog?.ruleset?.max_level ?? MVP_RULESET_DISPLAY_FALLBACK.maxLevel}
              xpPerLevel={catalog?.ruleset?.xp_per_level ?? MVP_RULESET_DISPLAY_FALLBACK.xpPerLevel}
              onSelect={selectCharacter}
              onCreate={() => navigate('create')}
              onOpenTools={() => navigate('tools')}
              onContinueAdventure={focusPlayScreen}
              busy={busy}
              error={screen === 'character' && error && !busy ? error : undefined}
              onInventoryAction={action => {
                void takeAction(action);
              }}
            />
          </Suspense>
        )}
        {screen === 'campaign' && (
          <CampaignScreen onOpenSettings={() => navigate('settings')} />
        )}
        {screen === 'tools' && (
          <Suspense fallback={<LoadingScreen message={t('Loading tools…')} />}>
            <ToolsScreen
              character={character}
              catalog={catalog!}
              spells={spells}
              calculating={calculating}
              calculation={calculation}
              error={calculating ? null : error}
              busy={busy}
              actionError={screen === 'tools' && error && !busy ? error : undefined}
              onCalculate={calculateEncounter}
              onCastAction={action => {
                void takeAction(action);
              }}
            />
          </Suspense>
        )}
        {screen === 'settings' && (
          <SettingsScreen
            character={character}
            economy={economy}
            busy={busy}
            error={error}
            onChangeTier={changeTier}
            onLanguageChange={syncNarrationLanguage}
            onUpdateCampaign={updateCampaign}
            onOpenTools={() => navigate('tools')}
            onOpenPrivacy={() => navigate('privacy')}
            onDeleteActiveCharacter={() => void deleteActiveCharacter()}
            onDeleteAllGameData={confirm => void deleteAllGameData(confirm)}
            dataDeleteBusy={dataDeleteBusy}
            dataDeleteNotice={dataDeleteNotice}
            accountAuth={accountAuth}
            showTelegramLink={authViaBrowser && Boolean(window.Telegram?.WebApp?.initData)}
            telegramLinkBusy={telegramLinkBusy}
            telegramLinkNotice={telegramLinkNotice}
            onLinkTelegram={() => void linkTelegramFromSettings()}
            onPurchaseStarsPackage={economy?.stars_payments_enabled ? key => void purchaseStarsPackage(key) : undefined}
            onDevCheckoutPackage={
              devCheckoutUiEnabled(economy?.dev_checkout_enabled)
                ? key => void purchaseDevCheckoutPackage(key)
                : undefined
            }
            purchaseBusy={starsPurchaseBusy}
            purchaseNotice={starsPurchaseNotice}
          />
        )}
        {screen === 'privacy' && (
          <Suspense fallback={<LoadingScreen message={t('Loading privacy…')} />}>
            <PrivacyScreen
              onBack={() => navigate('settings')}
              onOpenFeedback={() => navigate('feedback')}
            />
          </Suspense>
        )}
        {screen === 'feedback' && (
          <Suspense fallback={<LoadingScreen message={t('Loading feedback…')} />}>
            <PlaytestFeedbackScreen
              character={character}
              authToken={sessionToken}
              onBack={() => navigate(character ? 'game' : 'settings')}
            />
          </Suspense>
        )}
        {screen === 'game' && !character && <div className="empty-screen"><p role="alert">{t('Choose or create an adventurer before beginning the story.')}</p><button className="primary" onClick={() => navigate('home')}>{t('Back to home')}</button></div>}
      </main>

      {character && screen !== 'create' && (
        <BottomNav screen={screen} onNavigate={handleBottomNav} />
      )}

      {character && (levelUpNotice || character.pending_ability_score_improvement || character.pending_expertise_choice || character.pending_spell_choice || abilityChoiceSaving) && !combatVictory && !showDefeatOverlay && !showHardcoreDefeat && (
        <LevelUpModal
          notice={levelUpNotice}
          character={character}
          busy={busy}
          choiceSaving={abilityChoiceSaving}
          spells={spells}
          onChoose={action => { void takeAction(action); }}
          onDismiss={() => setLevelUpNotice(null)}
        />
      )}
      {showDefeatOverlay && !showHardcoreDefeat && (
        <DefeatOverlay
          character={character}
          onDismiss={() => setShowDefeatOverlay(false)}
        />
      )}
      {combatVictory && !showDefeatOverlay && !showHardcoreDefeat && (
        <CombatVictoryOverlay
          rewards={combatVictory}
          character={character}
          onDismiss={() => {
            setCombatVictory(null);
            setRetainCombatSurface(false);
          }}
        />
      )}
      {showHardcoreDefeat && character && (
        <HardcoreDefeatOverlay
          character={character}
          onNewGame={() => {
            setShowHardcoreDefeat(false);
            navigate('create');
          }}
        />
      )}
      {showEnergyExhaustedModal && (
        <EnergyExhaustedModal
          busy={busy}
          onClose={() => setShowEnergyExhaustedModal(false)}
          onSwitchToLite={() => {
            setShowEnergyExhaustedModal(false);
            void changeTier('lite');
          }}
          onOpenPurchase={
            economy?.stars_payments_enabled
              ? () => {
                  setShowEnergyExhaustedModal(false);
                  navigate('settings');
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

export default App;
