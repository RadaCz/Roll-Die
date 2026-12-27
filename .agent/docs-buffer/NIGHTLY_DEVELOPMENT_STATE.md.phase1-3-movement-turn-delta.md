# Phase 1 #3 — movement TurnDelta stakes (buffer)

**Parent tip:** `a02f7d1a` · **CI #1854** in flight on same SHA.

## Gap

When `combat_beat_focus` pins a **movement** hero beat and the foe swings in the same turn, `formatResolutionStakes` fell through to `firstAttack` and surfaced the **enemy** attack line as hero stakes — duplicate/mislabeled TurnDelta vs `formatResolutionFoeStakes`.

## Fix

- `resolutionStakes.ts`: movement/disengage compact stakes; stop fallthrough when hero beat is pinned tactic (movement/disengage/defend/flee).

## Proof

- vitest `resolutionStakes.test.ts` — movement + foe swing case (10/10 exit **0** local).

## Open

- **#3** / **#4** not closed from tests; push after **CI #1854** success on `a02f7d1a` + this commit.