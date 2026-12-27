# Phase 1 #4 — Spells tab default when out of melee (buffer)

**Tip at slice:** `ff52257b` · CI **#1859** on same SHA (poll ci-as-truth before push).

## Gap (data-path)

- `buildTacticalCombatHint` coaches **Cast {spell} from here** when `weapon_range.can_attack === false` and a modeled ranged spell is in range.
- `pickPreferredCombatDeckTab` used `COMBAT_DECK_TAB_PRIORITY` (`abilities` before `spells`) once Attack was disabled — wizard at 60 ft landed on **Abilities** (tactics row) instead of the spell the hint names.

## Fix (local)

- `CombatUI.tsx` `pickPreferredCombatDeckTab`: when range blocked + enabled spell actions on deck → default **Spells** tab on new encounter.
- Vitest: wizard + Fire Bolt at 60 ft opens Spells tab (cleric-without-spells test unchanged).

## Still partial

- Phase 1 **#4** CANONICAL — not closed from harness; no new chips/`data-*`.
- **#3** / **#2** unchanged.