# Phase 1 #3 — half damage on successful spell saves (CombatMoment)

**Slice:** Engine already tags `damage_rolled` + `half_damage_on_success` on Dex-save AoE (Burning Hands, Fireball, …); CombatMoment spell-save chip showed flat damage only.

**Trace:** `beat_spell_save_damage` → `resolution_json` → stream `turn` → `beatToChips` / `spellDamageDetail` — not HP-chip stacking.

**Proof:** vitest `combatResolution.test.ts` — half damage EN/CS labels on `spell-save` chip.