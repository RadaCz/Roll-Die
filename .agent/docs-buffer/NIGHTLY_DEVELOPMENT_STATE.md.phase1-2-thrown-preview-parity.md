## Phase 1 #2 — thrown weapon preview + resolve parity

**Tip when written:** `ab0988fd` → new commit pending push

**Gap:** `combat_range_facts` evaluated melee-only; handaxe/dagger at 15 ft showed `can_attack: false` while thrown range allows strike. Generic UI `attack {foe}` never set `attack_is_thrown`, so resolve denied even if payload were fixed.

**Fix:** `player_attack_range_context` in `combat_range.py` — infer thrown when melee denied and thrown in range; used by `combat_range_facts` and `service_player_combat` resolve. Thrown ammo denial aligned on both paths.

**Proof:** `test_combat_tactics_thrown_weapon_in_range_in_payload`, `test_melee_only_weapon_still_denied_beyond_reach_in_payload` in `test_p1_combat_contracts.py`.