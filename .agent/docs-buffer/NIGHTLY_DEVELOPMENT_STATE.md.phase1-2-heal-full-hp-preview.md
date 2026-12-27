# Phase 1 #2 — full-HP heal denial on combat_tactics.spells

**Gap:** Resolve rejected Cure Wounds / Healing Word at full HP while `combat_tactics.spells` kept `can_cast: true`.

**Fix:** `spell_heal_cast_denial` in `combat_spell_range.py` → `can_cast` / `denial`; `formatSpellRangeDenial` CS via existing `i18n` key.

**Proof:** `test_combat_tactics_spell_full_health_heal_denial_in_payload` (17 passed in `test_combat_p0a_spell_range.py`); vitest combatSpellRange + combatActions (47 passed).