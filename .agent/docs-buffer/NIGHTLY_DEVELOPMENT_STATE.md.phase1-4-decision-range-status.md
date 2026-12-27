# Phase 1 #4 — decision context reach status (buffer)

**Parent tip at slice start:** `9960899e` · CI #1861 in_progress on same SHA.

## Slice

- `combatDecisionRangeStatus.ts` — engine-backed weapon (weapons tab) and spell (all spells out of range) copy in `combat-decision-context`, not rail caption / tactic chips / tab default.
- `CombatUI.tsx` — `data-testid="combat-decision-range-status"`.
- `play.css` — warn styling for reach line.
- Vitest: `combatDecisionRangeStatus.test.ts`, `CombatUI.test.tsx`.

## Why (#4)

When every modeled spell is beyond `combat_tactics.spells` range the deck often lands on Abilities/Tactics; players saw disabled spell tiles only after opening Spells — no consolidated engine denial next to target/distance. Melee OOR on **Weapons** tab mirrors existing short denial above the strip.

## Proof

- `npx vitest run src/combat/combatDecisionRangeStatus.test.ts src/combat/CombatUI.test.tsx` — exit 0 (local).

## Open

- Push after CI #1861 **success** on `9960899e`; then poll new tip CI.