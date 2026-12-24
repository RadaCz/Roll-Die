# Player-facing rename map (coordinated codenames)

**Status:** Working authority for internal → player-aligned naming. **Persistence:** campaign flag keys and location ids in saves stay **stable** unless a dedicated migration ships in the same change set.

**Inventory date:** 2025-12-24 · **Tip context:** `35432897` (local; CI green pending before push).

---

## Principles

| Rule | Action |
|------|--------|
| Saved `campaign_facts` flag keys (`green_hand_*`, `echo_ward_*`, …) | **Keep** — document player label beside key in code/comments/`campaign_display_names.py` |
| Engine location ids (`The Moonbroken Landing`, …) | **Keep** — already match UI (`localization/chapter_one_display.json`) |
| Queue slice ids (`6a`, `5c`) | **Keep numeric id**; replace shorthand **Ch1 / GH** in prose with full player arc names |
| E2E / harness filenames | Rename `campaign-ch1-*` → `chapter-one-*` where not already done |
| Player-visible copy (quest journal, chips) | **Already canonical** in `questStory.ts` / `adventureChronicle.ts` — do not rewrite for this pass |

---

## Inventory (codename → usage → player string)

| Internal codename | Approx. files | Player-visible string (EN) | CS (when localized) |
|-------------------|---------------|----------------------------|---------------------|
| `Ch1` | ~71 docs/tests/E2E comments | **Chapter One** (cellar → Warden arc) | Kapitola 1 |
| `GH` / `Ch1→GH` | ~32 docs | **Green Hand** brass campaign (tolls, yard, wharf) | Zelená ruka (in copy where used) |
| `Ch1→GH→Echo` | queue docs | **Chapter One → Green Hand → Echo Ward** | — |
| Rada queue `#6a` | CANONICAL, RADA_BUILD_QUEUE | Slice label: **green-hand-handoff** (Chapter One exit → Moonbroken Landing playable) | — |
| Rada queue `#6b` | same | **echo-ward-continuity** (Green Hand close → Echo Ward segment) | — |
| Rada queue `#6c` | same | **chapter-one-spine-e2e** (matrix poll + reload) | — |
| `green_hand_*` flags / modules | ~111 | **Green Hand** | — |
| `echo_ward_*` flags / `echo_ward.py` | ~108 | **Echo Ward** (crypt haunt) | — |
| `silt_heart_*` / `waterway_silt_heart_*` | ~43 | **silt-heart** (river ledger remnant; hyphen in journal) | srdce v kalu |
| `broken_moon_*` | ~58 | **The Broken Moon Wharf** / “broken-moon” crate seals in prose | Molo zlomeného měsíce |
| `echo shard` (item) | engine + i18n | **echo shard** / **střep ozvěny** | `gameDisplay.ts` |
| `Caldus` | NPC id / copy | **Caldus** (Shrine keeper) | Caldus |
| `Soft Ledger` / `ledger` beat | locations + flags | **The Soft Ledger Cut** / **Soft Ledger** side door | Měkký výřez |
| `North Brass Yard` | location id | **The North Brass Yard** | Mosazný dvůr |
| `Moonbroken Landing` | location id | **The Moonbroken Landing** | Rozbitý měsíční břeh |
| `campaign-ch1-green-hand-spine-ui-helpers.ts` | 11 E2E imports | N/A (harness) → **`chapter-one-green-hand-spine-ui-helpers.ts`** | — |
| `_hero_after_ch1_coda` (pytest) | test_green_hand_arc.py | N/A → **`_hero_after_chapter_one_coda`** | — |
| MERGED / master queue numbers | TERMINOLOGY_GLOSSARY | Unchanged — not campaign codenames | — |

---

## Old → new (execution rows)

| Old (internal) | New (docs / comments / filenames) | Rationale |
|----------------|-----------------------------------|-----------|
| `Ch1` (prose) | `Chapter One` | Matches friend journey + GDD chapter naming |
| `GH` (prose, not GitHub) | `Green Hand` | Matches journal (“false Green Hand tolls”) |
| `Ch1→GH` | `Chapter One → Green Hand` | Player-visible arc |
| `Ch1→GH→Echo` | `Chapter One → Green Hand → Echo Ward` | Echo is the ward name, not generic “Echo” |
| `#6a` shorthand “Ch1→GH” | `#6a` **green-hand-handoff** | Slice id kept; product name spelled out |
| `#6b` “GH→Echo” | `#6b` **echo-ward-continuity** | |
| `#6c` spine poll | `#6c` **chapter-one-spine-e2e** | Aligns with matrix `chapter-one-spine` |
| `campaign-ch1-green-hand-spine-ui-helpers.ts` | `chapter-one-green-hand-spine-ui-helpers.ts` | Matches `chapter-one-*` E2E family |
| `_hero_after_ch1_coda` | `_hero_after_chapter_one_coda` | Test readability |
| `green_hand_*` persistence keys | *(no rename)* | Save migration risk — display only |
| `echo_ward_*` persistence keys | *(no rename)* | Save migration risk — display only |
| `green_hand_arc.py` module file | *(no rename)* | Import blast radius; docstring points to display map |
| `echo_ward.py` module file | *(no rename)* | Same |

---

## Systems touched (this project)

| Layer | Files / areas |
|-------|----------------|
| **Docs + queue** | `RENAME_MAP_PLAYER_FACING.md`, `CANONICAL_PRIORITY.md`, `PROJECT_ALTITUDE_MAP.md`, `RADA_BUILD_QUEUE.md`, `TERMINOLOGY_GLOSSARY.md`, `PLAYER_PROOF_GAPS.md`, `TEST_SUITE_AUDIT.md` |
| **Engine display registry** | `app/campaign_display_names.py`; comment in `app/campaign_facts.py` |
| **Harness / E2E** | `chapter-one-green-hand-spine-ui-helpers.ts` (git mv), spec imports, `e2e-harness-config.mjs` comments, `tools/e2e_plain_language_rename.py` |
| **Tests** | `tests/test_green_hand_arc.py` helper rename |
| **Deferred (follow-up)** | Bulk comment pass in `app/engine/*`; rules mirrors; STATE/NIGHTLY_DEVELOPMENT_LOG historical logs |

---

## Verification (pre-push)

```bash
python -m pytest tests/test_docs_invariants.py tests/test_agent_gates.py -q --tb=no
python -m pytest tests/test_green_hand_arc.py -q --tb=no
node frontend/e2e/validate-e2e-harness.mjs
python -m pytest tests/test_e2e_harness_validation.py -q --tb=no
```

**CI:** No push until **success** on tip with contract bundle + matrix (ci-as-truth: run # + `head_sha`).