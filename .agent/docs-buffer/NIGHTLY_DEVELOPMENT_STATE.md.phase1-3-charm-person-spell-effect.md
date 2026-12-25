## Phase 1 #3 — Charm Person spell_effect chips (2026-12-25)

**Tip before push:** `72977c3e` · **CI #1884** green.

**Trace:** `service_spellcasting` charm_person → `commit_spell_effect` with `{target, target_id, social_advantage: True}` (`beat_spell_effect`). `presentSpellEffect` had no mapper → `beatToChips` empty / recurse on `spell_effect`.

**Fix:** Map `social_advantage` → `spell_utility` / `social_advantage` label in `combatResolution.ts`; vitest case in shared `spell_effect` table.

**Open:** Other unmigrated `spell_effect` fields still need per-spell proof before UI (faerie_fire concentration uses generic concentrate line — not empty).