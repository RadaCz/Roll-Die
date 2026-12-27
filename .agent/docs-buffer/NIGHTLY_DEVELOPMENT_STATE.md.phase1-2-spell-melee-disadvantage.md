# Phase 1 #2 — spell melee disadvantage API + UI surfacing (buffer)

## Gap
- Engine `spell_ranged_disadvantage` applied at cast for Fire Bolt / Scorching Ray / Eldritch Blast.
- `combat_tactics.spells` omitted `disadvantage_reason`; weapon path already had `weapon_range.disadvantage_reason`.

## Fix
- `combat_spell_tactics` adds `disadvantage_reason: "ranged in melee"` when resolver applies.
- Combat spell tile description + tactical hint read engine field (no new rail badge / tactic chip).

## Proof
- `pytest tests/test_combat_p0a_spell_range.py::test_combat_tactics_spell_melee_disadvantage_in_payload`
- vitest: `combatActions.test.ts`, `combatTacticalHint.test.ts`