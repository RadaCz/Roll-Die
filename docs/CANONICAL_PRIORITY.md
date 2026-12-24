# Canonical priority (single source — merged)

**Authority:** Resolves **Rada build queue** + **EXECUTION_SEQUENCE** + **CI reality** for *what runs now*. Does not replace GDD or `AGENT_CONTRACT.md` gates.

**Last reconciled:** 2025-12-24T22:35Z · **local tip:** `ad12d44b` · **CI on tip:** verify `ad12d44b` (`ci.yml`, `head_sha` match) before green claims. Prior repair chain: `8d854fe1` (consolidation) → allowlist red → `be2eac4f` → rename batch through `ad12d44b`. Last verified green **`5e76d30d`** / [51655549066](https://github.com/RadaCz/DoupeDraka/actions/runs/51655549066).

## Now running (one line)

**CI verify `ad12d44b`; Rada Lane A #6a Green Hand spine (product); one sequential worker — no parallel Task.**

---

## Post-green ordered queue (agent) — items **1–17**

Execute in order; **done** rows stay for audit. **Standing** rows apply every session. Human WebView **Rada #18** unchanged.

| # | Item | Status | Notes |
|---|------|--------|--------|
| 1 | **CI verify `ad12d44b`** | **now** | Poll `ci.yml`; ci-as-truth run # + `head_sha`. Stability gate before unrelated product if origin tip red. |
| 2 | **Delete `COVERAGE_PLAN.md`** | **done** | Removed — no standalone coverage plans; proof in harness + [`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md) + targeted specs. |
| 3 | **Docs archive consolidation** | **done** | `8d854fe1` — living set under `docs/archive/historical/`; do not reopen duplicate queue docs. |
| 4 | **Altitude consolidation** | **standing** | Read + refresh [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) before every slice; keep map + this file + STATE tip/CI header aligned ([`.cursor/rules/project-altitude-map.mdc`](../.cursor/rules/project-altitude-map.mdc)). |
| 5 | **Repo size / untracked hygiene** | queued | Keep competitor JPGs local-only (`ruská konkurence fotky ui/` — **58** reference shots, not product assets); `.gitignore` for `.npm-cache/`, `reports/` artifacts, `data/_fence_*.txt`; no secrets in git. |
| 6 | **Rename Phase 2 (harness)** | queued | `Phase 2 * Vertical Finish` comments + residual `JOURNEY_*_PHASES` → `CHAPTER_ONE_*_PHASES` in `e2e-harness-config.mjs`, `test-config.ts`, class `*-finish.spec.ts` headers (`tools/e2e_plain_language_rename.py` map). |
| 7 | **Rename Phase 3 (harness)** | queued | `Phase 3` / `Phase 3A` / `Phase 3 UI` comment + test titles → plain language (`bandit-camp-open-intent`, `mara-corridor-open-intent*`, `bandit-camp-skill`); no mechanic reopen. |
| 8 | **Spawn rules commit when CI green** | queued | Land coordinator spawn coverage: `.cursor/rules/subagent-model.mdc`, `coordinator-workflow.mdc`, `task-spawn-require-prompt.mdc`, `coordinator-handoff.mdc`, `AGENT_CONTRACT.md` §17 mirrors; `tools/validate_coordinator_task.py` + tests; **docs-rules** batch after tip green. |
| 9 | **Telegram competitor UI sprint** | queued | [`design/COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md) — ref folder `ruská konkurence fotky ui/` (`photo_48`–`photo_52`, `photo_4`, `photo_9`/`photo_11`/`photo_12`). **TEĎ:** rows **2**, **4**, **5** — Play `SpellPickerRow` (Cantrips / Leveled), `CharacterSpellChipGrid`, picker chevron. **FREEZE:** 5-tab hub, new cantrip harness sprawl. |
| 10 | **Fantasy visual pass 7a** | queued | Play + Combat chrome per [`design/FANTASY_PLAY_VISUAL_SYSTEM.md`](../design/FANTASY_PLAY_VISUAL_SYSTEM.md); matrix row **1** combat deck tabs = **PAK**. Pair with #9 same player stage when possible. |
| 11 | **Rada #6a Green Hand spine** | **active product** | `green-hand-handoff`: Chapter One → Green Hand tolls + playable segment ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md), [`RENAME_MAP_PLAYER_FACING.md`](RENAME_MAP_PLAYER_FACING.md)). |
| 12 | **Cantrip product path** | partial | Organic creation + cast: `wizard-cantrip-finish.spec.ts`, `wizard-ray-of-frost.spec.ts`; Character/Play chip groups (#9). **Paused:** bulk new harness cantrip specs per matrix FREEZE. |
| 13 | **Poison Spray (class cellar)** | **done** harness | `wizard-poison-spray.spec.ts` — Constitution rider chip on `regression-class-cellar` (`a572d09a`). **Open:** Eldritch Blast / adjacent rider beats (not queue lead). |
| 14 | **Lane B docs sync** | queued | `DEPLOYMENT.md` manual-only deploy; refresh [`TEST_SUITE_AUDIT.md`](TEST_SUITE_AUDIT.md) CI slug table after #6–#7 rename lands. |
| 15 | **Coverage: Green Hand toll branches** | queued harness | Pay gold / toll fight reload / intimidate-deceive UI proof — extend [`green-hand-adventure-ui.spec.ts`](../frontend/e2e/green-hand-adventure-ui.spec.ts) or add `green-hand-toll-pay-fight-ui.spec.ts` (**M**); after #11 product handoff slice. |
| 16 | **Coverage: Fighter GH spine marathon** | queued harness | Create `chapter-one-fighter-bind-ui.spec.ts` + silence/fight siblings mirroring cleric/wizard/rogue (**L**). |
| 17 | **Coverage: Map vault + GH gates** | queued harness | Create `map-campaign-gates-ui.spec.ts` — locked Vault / Bell Warden nodes + Green Hand map nodes after `chapter_one_complete` (**M**). |

**Policy:** No standalone planning docs; **no parallel Task** or `run_in_background` implementation workers ([`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §17). One worker runs the chain per [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc).

---

## Priority stack (when in doubt)

1. **Green gate** — stability gate blocks unrelated product on red `origin/agent/nightly-development`.
2. **Ordered queue** — rows **1–17** above (**15–17** = deferred harness proof; do not reorder **#11** product).
3. **EXECUTION_SEQUENCE §2** — rows **18–19** (CPE human prep + WebView) are **owner/human** tracks; they do **not** reorder **#11** or spawn a second agent. Row **20** = **PAK**.
4. **No push during in-progress E2E CI** on origin (poll once before batch push).

---

## Rada Lane A (game) — inventory pointer

| # | Item | Blast (short) | Status | Ship / blocked by |
|---|------|---------------|--------|---------------------|
| 1–4 | Combat HUD, density, inventory, campaign empty | med–low | **done** | `4cd292fe`…`e4011980` |
| **5a–5c** | Responsive WebView polish | med | **done** | `1803edc4`; human #18 |
| **6a→6c** | Chapter One → Green Hand → Echo Ward | very large | partial | **#6a** = queue **#11** |
| **7a→7b** | Fantasy visual pass | large | partial | **7a** = queue **#10** |
| 8+ | Stars, Ch2, OI, races, … | per [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) | partial / not started | after spine + sprint |

## Rada Lane B (infra) — inventory pointer

| Item | Status | Notes |
|------|--------|--------|
| Single `ci.yml` gate | **done** | `3d3f7142` |
| E2E plain-language rename (spec filenames) | **done** on tip | through `ad12d44b`; Phase 2/3 **comment** rename = queue **#6–#7** |
| Docs archive consolidation | **done** | queue **#3** / `8d854fe1` |
| Spawn + coordinator validation | partial | queue **#8** |
| Competitor UI matrix sprint | partial | queue **#9–#10** |
| DEPLOYMENT + audit doc sync | partial | queue **#14** |

## EXECUTION_SEQUENCE alignment (not duplicate queue)

| ES §2 row | Meaning | vs agent queue |
|-----------|---------|----------------|
| **18** | CPE billing / human prep | Human track |
| **19** | Telegram WebView (owner) | Human; Rada **#18** |
| **20** | Architektura 2–5 | **PAK** after 19 |

**ES §4 UI sprint** — folded into queue **#9–#10** (COMPETITOR_UI_MATRIX); cantrip harness freeze per matrix footer.

---

## Skipped (agent does not queue)

Rada **#9, #13, #17–#19** — design / freeze / human / out of scope (see `RADA_BUILD_QUEUE.md`).

---

**Read order:** this file → [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) (~1 min) → [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) blast detail → [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §2 history.