# Phase 1 #3 — hero HP on healing CombatMoment chips (buffer)

## Slice

Engine `beat_healing` / potion / Cure Wounds already snapshot `hero` via `attach_participant_hp`; `CombatMoment` showed heal amount only. UI now appends `participantHpChips` on healing beats (matches attack / spell_damage).

## Proof (local — worker)

- `frontend`: vitest `combatResolution.test.ts` (healing + hero snapshot)
- Gates: `pre-commit`, `clean-commit`, `cost-push` before push

## Not claimed

- Phase 1 **#3** Mini App WebView playpass
- Phase 1 **#4** rail inventory