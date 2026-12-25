## Phase 1 #2 — Spare the Dying while standing denial mirror

**Trace:** Resolve early-returns in `service_spellcasting` (no action/slot); `combat_tactics.spells` had `can_cast: true`.

**Ship:** `spell_spare_dying_cast_denial` on `combat_spell_range.combat_spell_tactics`; UI `formatSpellRangeDenial` + CS i18n.

**Not shipped:** Shield-while-active — reaction-only path; deck filters Shield on player turn per prior handoff.