# STATE buffer — forced-movement OA visibility (2026-12-24)

## Parent tip (start)

| Field | Value |
|-------|--------|
| **SHA** | `2de4a8558cbe3bdd07cc5bcea0553aca4a7330d4` |
| **Run #** | **51496191847** — **`success`** |

## Slice shipped

- **Thunderwave** failed Con save: 10 ft forced push via `apply_forced_enemy_push_away` — does not spend reactions or fire OA preamble.
- **Misty Step** combat teleport: `provokes_opportunity_attack: false` in spell facts + journal clarity.
- Resolution **movement** beats carry `provokes_opportunity_attack: false`; Combat UI chip (EN/CS).
- Contract constants: `FORCED_MOVEMENT_PROVOKES_OA = False` in `combat_reactions.py`.

## Local proof

- `pytest` — `test_thunderwave_failed_save_pushes_without_opportunity_attack`, Misty Step teleport, sprint30 contract — **exit 0**.

## Still deferred (unchanged)

- Bulk spell catalog, Arcane Tradition, Halfling Nimbleness (no grid), physical WebView + Railway SHA.

## CI

- Pending push — watch new run after product commit.