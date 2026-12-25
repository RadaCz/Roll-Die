# Phase 1 #4 — battlefield rail range disadvantage caption (buffer)

- **Tip parent:** `75d24d67`
- **Gap:** Engine `weapon_range.disadvantage_reason` surfaced in tactics strip + coaching hint only; 1D rail caption still showed misleading **Out of melee** / **Melee range** while a legal attack carried long-range or ranged-in-melee disadvantage.
- **Fix:** `battlefieldRangeCaption` in `combatBattlefield.ts`; `CombatBattlefieldTrack` uses it for `combat-battlefield-range-tag` (+ warn tone when disadvantaged).
- **Proof:** vitest `combatBattlefield.test.ts`, `AC16-3-battlefield-ui.test.tsx`.
- **Push:** after CI **#1860** success on `75d24d67`; then new CI watch.