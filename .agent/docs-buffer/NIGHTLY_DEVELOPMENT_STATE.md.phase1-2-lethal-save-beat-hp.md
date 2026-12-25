# Phase 1 #2 — lethal save-damage beat HP snapshot (buffer)

**Tip extended:** after push — ci-as-truth pending.

## Inventory (#2 engine→API→UI)

| Area | Status |
|------|--------|
| `combat_beat_focus` combined turns | Shipped (`e98ed2c3`, `311e2f89` stakes/chronicle) |
| OA risk / disengage / prisoner-freed | API+UI (`5c966cdf`, `7a64ae46`, `6fa0cd09`) |
| Riposte chip selection | `lastPlayerResolutionCombatBeat` + focus (`CombatUI.tsx`) |
| **Lethal save-damage beats** | **Fixed this slice** — foe HP now on beat when kill clears `monster` ref |
| SRD catalog / Alembic | No save-break evidence — **#1** unchanged |

## #3 / #4

- **#3:** Mini App playpass for combined-turn chips — **Telegram/human gate**; vitest/E2E do not close.
- **#4:** 1D rail shipped; hex grid out of scope.

## Slice

- `service_spellcasting.py`: `lethal_monster_for_beat` → `monster_for_beat` on `beat_spell_save_damage` / auto hit.
- `test_spell_riders.py`: cellar 7 HP goblin lethal spray regression.
- `combatResolution.test.ts`: enemy HP chip on lethal beat fixture.