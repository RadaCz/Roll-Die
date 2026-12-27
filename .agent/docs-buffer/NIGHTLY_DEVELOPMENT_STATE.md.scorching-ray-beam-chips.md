# Phase 1 #2 / #3 — Scorching Ray multi-beam beats + CombatMoment chips

**Slice:** Engine recorded `beam_index` / `beam_total` only for Eldritch Blast; Scorching Ray (3× spell attack) omitted indices so `combat_beat_focus` pinned the last ray without earlier beam chips in `CombatMoment`.

**Fix:**
- `service_spellcasting.py`: `multi_beam = beams > 1` on all multi-beam spell attacks.
- `chipsFromResolution`: when hero focus pins a multi-beam beat, merge prior same-spell beam chips (mirror Acid Splash rider).
- `test_spell_riders.py` beam index assertions; `combatResolution.test.ts` focus fixture.

**Proof:** pytest `test_scorching_ray_lethal_multi_attack_beat_retains_enemy_hp_snapshot` exit **0**; vitest `combatResolution.test.ts` 38 passed (direct vitest.mjs).

**Inventory note:** Reverse spell pairing (action leveled → bonus leveled) already mirrored via `validate_spell_turn_pairing` on payload — no extra slice.