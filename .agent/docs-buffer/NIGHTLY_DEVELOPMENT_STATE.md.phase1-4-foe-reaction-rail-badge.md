# Phase 1 #4 — foe reaction / Shocking Grasp rail badges

## Pre-item inventory (#2 then #4)

- **#2:** Lethal beat HP, OA risk API (`foe_opportunity_attack_risk`), Shocking Grasp flags — engine→API path verified (`test_combat_tactics_foe_opportunity_attack_risk_*`, `combatRange.ts` fallbacks). No new resolver code needed.
- **#4 gap:** When risk clears because `enemy_reaction_used` or `enemy_shocking_grasp_no_reactions`, battlefield hid OA hint but gave no positive “safe retreat” affordance (unlike `disengaged` → `combat-battlefield-oa-safe`).

## Fix

- `CombatBattlefieldTrack`: `combat-battlefield-foe-reaction-spent` / `combat-battlefield-foe-no-reactions` badges (gold safe styling), CS/EN copy.

## Proof

- vitest `AC16-3-battlefield-ui.test.tsx`