## Phase 1 #2 — loading weapon attack_strokes preview

**Gap:** L5+ fighters saw Attack ×2 in CombatUI while loading weapons (crossbow) resolve only one strike per Attack action.

**Fix:** `player_attack_strokes` in `combat_range.py` on `combat_tactics.weapon_range`; `combatActions` reads `attack_strokes` for Attack label/description parity with `service_player_combat`.

**Proof:** `test_p1_combat_contracts.py` loading + longsword strokes; `combatActions.test.ts` ×2 vs single label.