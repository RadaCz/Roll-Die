# Phase 1 #4 — dodge active in decision context

**Parent tip:** `db4f00ae` · **CI #1862** in progress at slice start

## Gap

After **Defend**, engine sets `CharacterState.dodging` (E2E `combat-ui-resolve.spec.ts` asserts persistence) but Mini App showed no player-facing stance — unlike disengage on the battlefield rail.

## Ship

- `CombatTacticsStrip` surfaces `character.dodging` on player turn (`data-testid="combat-dodge-active-status"`).
- `Character.dodging` typed on frontend payload.
- CS/EN i18n key for defend-active line.

## Not in scope

- Tactic-card chips, `data-*` badges, range-denial lines, TurnDelta.