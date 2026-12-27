# Phase 1 #3 — OA combat_beat_focus pin (buffer)

**Slice:** Player opportunity attack recorded attack beat then `reaction` preamble (`service_player_combat.py`). `combat_beat_focus` pinned the preamble → CombatMoment showed only “Opportunity attack” with no roll/damage.

**Fix:** `combat_beat_focus` skips `reaction` beats with `name: opportunity_attack`; focus stays on the preceding attack (enemy step-back still pins the enemy swing when reaction precedes attack).

**Proof:** `test_combat_beat_focus_skips_opportunity_attack_preamble_beat`; vitest `shows hero OA swing chips when focus pins the attack beat`.