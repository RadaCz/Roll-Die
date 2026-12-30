import type { TurnPhase } from '../pendingTurn';
import type { Character, Economy, LocationReference, JournalEvent, Spell } from '../types';
import type { ActionOutcomeFeedback } from './sharedPlayUI';
import { GameScreenRouter } from './GameScreenRouter';

export function GameScreen(props: {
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
  onAction: (action: string) => void;
  onResumePending?: () => void;
  onOpenSheet: () => void;
  onOpenMap?: () => void;
  onOpenSettings?: () => void;
  onOpenQuests?: () => void;
  onOpenJournal?: () => void;
  onOpenFeedback?: () => void;
  onCancelTurn?: () => void;
  onRetryError?: () => void;
  onDismissActionFeedback?: () => void;
  retainCombatSurface?: boolean;
}) {
  return <GameScreenRouter {...props} turnPhase={props.turnPhase ?? 'idle'} />;
}
