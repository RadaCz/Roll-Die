# Phase 1 #2 slice — combat_range_facts resolver parity

- **Gap:** `heavy_weapon_disadvantage`, `has_ammunition`, and `weapon_shield_conflict` applied at attack resolve but not on `combat_tactics.weapon_range` preview.
- **Fix:** `combat_range_facts` mirrors denials + `disadvantage_reason: "heavy weapon"`; UI `rangeDisadvantageLabel` + tactical hint already consume `weapon_range.disadvantage_reason`.
- **Proof:** `test_combat_tactics_weapon_*_in_payload` (pytest); vitest `combatRange.test.ts`, `combatTacticalHint.test.ts`.
- **CI:** push after tip **#1866** green on `ed479326`.