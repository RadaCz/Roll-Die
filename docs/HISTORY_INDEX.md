# History index — Doupě Draka

**Living chronology spine.** One place to find *what happened when* without reading 100 sprint files.  
**Code truth:** `git log` / GitHub commit messages + diffs beat any summary here.  
**Current product truth:** [`DOC_TRUTH_MAP.md`](DOC_TRUTH_MAP.md) → `CORE_LOOP.md` + `NIGHTLY_DEVELOPMENT_STATE.md`.

Do **not** treat this file as a backlog. Append rows when a milestone ships; do not rewrite sprint MD into prose novels.

---

## How to dig deeper

| Need | Where |
|------|--------|
| Exact code change | `git show <sha>` / GitHub commit |
| Nightly narrative | [`NIGHTLY_DEVELOPMENT_LOG.md`](NIGHTLY_DEVELOPMENT_LOG.md) |
| Decision “why” | [`../DECISIONS.md`](../DECISIONS.md) |
| Session changelog | [`../CHANGELOG.md`](../CHANGELOG.md) |
| Old sprint acceptance | `docs/archive/sprints/SPRINT_*` (**HISTORICAL** — link only) |
| Pre-Alpha audits / Closed Beta / staging V1 | `docs/archive/historical/` (**HISTORICAL** — 2025-12-24 consolidation) |
| PR to `main` (Alpha 1.0) | [#49](https://github.com/RadaCz/DoupeDraka/pull/49) → merge `48bfe37` |

---

## Chronology (newest first)

| Period | What happened (1–2 sentences) | Evidence |
|--------|-------------------------------|----------|
| **2026-12-28 — Active product/documentation re-baseline** | Reconciled the active documentation around one execution list. `CANONICAL_PRIORITY.md` now contains the only live queue; STATE, AGENT_CONTEXT, ALTITUDE, DOC_TRUTH_MAP and CANONICAL record scoped evidence and roles. Historical queues, handoffs, sprint files and docs-buffer are explicitly non-authoritative. | Current local re-baseline; origin `34f64474`, exact CI **#2031** in progress. |
| **2026-12-28 — Warnings and mobile action layout** | Closed the live HTTP stderr resource-warning source and aligned the mobile suggested-action rail to a readable two-column layout. Full backend warning-as-error proof passed before the UI slice; the UI slice passed targeted Vitest, typecheck and build. | `4c9bce10`, `7f443d8d`; exact CI for `7f443d8d` was still in progress at the time of this entry. |
| **2026-12-28 — Truthful level-up spell acquisition (local)** | Level-up facts now identify whether spells entered a wizard spellbook, became prepared spells, or were learned, and the modal plus Czech copy says the same thing. This is a local, tested commit pending the next safe push boundary. | `b8f48ce3` local; backend **32 passed**, frontend **11 passed**, typecheck and production build passed. |
| **2025-12-24 — Queue doc dedup (local)** | Removed NORTH_STAR, RADA_BUILD_QUEUE, REPO_STATUS, BACKLOG; CANONICAL sole now SOT; EXECUTION_SEQUENCE/MERGED → stub + `archive/historical/`. | no commit per owner; STATE § Docs consolidation |
| **2025-12-24 — Docs consolidation** | 23 duplicate audits/runbooks → `docs/archive/historical/`; 7 redirect stubs; living minimal set in CANONICAL + DOC_TRUTH_MAP. | commit TBD on `agent/nightly-development`; [`DOC_TRUTH_MAP.md`](DOC_TRUTH_MAP.md) § historical |
| **2026-12-06 — Core loop feel + CI** | Fantasy hub feel (Play/Overview/Map/Inventory); CORE_LOOP: visible “What next?”, Survey demoted; chip uncap repair so Chapter One verbs stay visible. | `034c86d`→`c3fc267`→`bd78fba`→**`757988f`** green [#47651108207](https://github.com/RadaCz/DoupeDraka/actions/runs/47651108207); docs tip `e1fce18`; [`CORE_LOOP.md`](CORE_LOOP.md) |
| **2026-12-06 — Docs truth + fun thesis** | Living vs historical map; friends invite guide; product fun thesis. Sole lead = friends-ready Closed Alpha RC. | `e1cfb9e`, `6f483a2`, `d9f5a86`; [`DOC_TRUTH_MAP.md`](DOC_TRUTH_MAP.md), [`PRODUCT_FUN_THESIS.md`](PRODUCT_FUN_THESIS.md), [`FRIENDS_PLAYTEST_GUIDE.md`](FRIENDS_PLAYTEST_GUIDE.md) |
| **2026-12-06 — Closed Alpha RC UX** | Merge-commit honesty + Play Scene/composer mobile caps after tip red. | `89e4d33`→**`091afaa`** green [#47645493147](https://github.com/RadaCz/DoupeDraka/actions/runs/47645493147); screenshots `docs/pr-screenshots/rc-responsive/` |
| **2026-12-06 — Alpha 1.0 on `main`** | PR #49 merged Chapter One Mini App Stages A–C + continuity + Open Intent rooms + fantasy chrome to **`main`**. | Merge **`48bfe37`** green [#47641720403](https://github.com/RadaCz/DoupeDraka/actions/runs/47641720403); PR [#49](https://github.com/RadaCz/DoupeDraka/pull/49) |
| **2026-12-06 — Alpha Stage C** | Vault → Bell Warden → chapter complete → Caldus ending + reload (Mini App). | **`f150683`** green [#47639397212](https://github.com/RadaCz/DoupeDraka/actions/runs/47639397212); `alpha-chapter-ui-stage-finale.spec.ts` |
| **2026-12-06 — Alpha Stage B** | Mara → Caldus → altar → Market Nib → vault unlock + reload. | **`e048319`** green [#47637680244](https://github.com/RadaCz/DoupeDraka/actions/runs/47637680244) |
| **2026-12-06 — Alpha Stage A** | Wizard → Cellar free-text inspect → reload keeps clue; Play chrome readability. | **`f76bd42`** green [#47635683611](https://github.com/RadaCz/DoupeDraka/actions/runs/47635683611) |
| **2026-12-06 — Open Intent rooms (then STOP)** | Corridor, Market, Crypt, Vault, River free-text → existing resolvers. Owner then **stopped** further room expansion. | `2701476`…`9bcb0f6`; Crypt green `c1b9c67`; see frozen [`OPEN_INTENT_GAMEPLAY_ROADMAP.md`](OPEN_INTENT_GAMEPLAY_ROADMAP.md) |
| **2026-12-06 — Fantasy chrome** | Play then Combat/Character `--fantasy-*` visual slices. | `91c2440`, `7bc413b`; `docs/pr-screenshots/play-fantasy-visual/`, `fantasy-combat-character/` |
| **2026-12-06 — World continuity / morals** | Mara→River; bandit mercy→Nib/Caldus; help/refuse aftermath; altar Market aftermath; combat↔exploration. | `0e54461`, `239ea4d`, `39500c1`, `965d725`, `f59ff29` (#329) |
| **2026-12-06 — Mara Open Intent P3** | Natural CS/EN talk → `corridor.talk_mara`; composer playpass. | `ddbba48`→`677a644` (#326) |
| **2026-12-05…06 — Bandit Open Intent P2** | Stealth/social free text → skill challenges. | **`8db9373`** (#322) |
| **2026-12-05 — On `main`: Open Intent Cellar M1.x** | Natural CS listen/force; Scene Context; mid-adventure reload; Action Outcome contract. | `caaf903`…`e78e381` baseline; screenshots `open-intent-m13/` |
| **2026-12-04…05 — Living world (DM-2…4)** | Mara/Caldus/Nib talk; campaign facts; Mara waterway; chapter depth / AE consequences. | `c7c2e16`, `991ce85`, `617c8ac`, … — detail in CHANGELOG |
| **Earlier — Combat / class / spells / chapter journey** | Action economy, reactions, spellcasting contracts, character creation, Chapter One E2E spine. | `docs/archive/sprints/SPRINT_16_*`…`SPRINT_38_*` (**HISTORICAL**); CHANGELOG older sections |

---

## Commit hygiene (ongoing)

Prefer messages that state **player value**: `feat:`, `fix:`, `docs:`, `polish:`.  
Agents reconstructing history should prefer **`git log --oneline`** and this index over reading every `SPRINT_*` body.
