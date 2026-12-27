# Phase 1 #3 — saving_throw + spell_damage save HP chips

**Slice:** CombatMoment streams engine `hero`/`enemy` snapshots on standalone `saving_throw` beats (Bell Chorus, hazards) and consolidates `spell_damage` subtype saves through `participantHpChips`.

**Trace:** `beat_saving_throw` / `beat_spell_save_damage` → `attach_participant_hp` → stream `turn` → `beatToChips` → CombatUI hero/enemy chip rows.

**Proof:** `frontend/src/combat/combatResolution.test.ts` — 40/40 vitest (Node 24.24.0).

**Not claimed:** Mini App WebView playpass; #3 / #4 done.