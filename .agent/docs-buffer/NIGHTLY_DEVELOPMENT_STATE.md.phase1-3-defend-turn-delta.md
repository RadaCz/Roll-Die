# Phase 1 #3 — defend/flee TurnDelta stakes (buffer)

**Prior tip CI:** run **#1855** success on `e1a7c4d2` (ci-as-truth).

## Gap (data-path)

- `formatResolutionStakes` pinned `movement` / `disengage` via `combat_beat_focus` after `e1a7c4d2`.
- **`defend` / `flee`** were in `isPinnedHeroTacticBeat` but `formatHeroTacticStakesBeat` returned `null` → fallthrough showed foe **attack** as hero TurnDelta on combined defend + enemy swing turns.

## Fix

- Compact stakes labels for defend/flee aligned with `combatResolution` chip copy.
- Vitest: combined defend + foe miss case.

## Still partial

- Phase 1 **#3** / **#4** CANONICAL — not closed from vitest; Mini App playpass N/A this slice.