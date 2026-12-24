# Canonical priority (single source — Phase 0 + four product phases)

**Authority:** Sole *teď / pak* for `agent/nightly-development`. Does not replace [`design/GDD.md`](../design/GDD.md) or [`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) gates.

**Last reconciled:** 2025-12-24T21:45Z (Phase 0 complete **local** — **no commit** until CI green on origin tip) · **origin tip:** `d3899578` · **local HEAD:** `e98ed2c3` (**do not push**) · **CI:** run **#1802** on `d3899578` **queued** at last poll (not verified green).

**Structure (owner 2025-12-24):** **Phase 0 process & agent reliability** (**blocking**) → **Phase 1 engine** → **Phase 2 core-loop content** → **Phase 3 platform** → **Phase 4 proof & release**. **Rada #6a Green Hand** does not leapfrog **Phase 1** mechanical spine (**#1–#4**).

**Numbering:** Each phase restarts at **#1**. Cross-phase cite **`Phase N #k`** (e.g. **Phase 2 #5** for Green Hand) — **no** global queue. **Rada inventory #18** (physical WebView) = **Phase 4 #8**. Competitor refs: [`design/COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md) + local JPGs under `ruská konkurence fotky ui/` (never commit — hygiene **Phase 1 #5**).

**Phase 0 gate:** **Phase 1 #1+** (engine/product) **blocked** until **Phase 0 #1–#5** are **done** and landed (owner: process-before-engine; local implementation may complete before commit).

## Now running (one line)

**Phase 0 done locally — hold commit until CI #1802 green on `d3899578`; active work **Phase 1 #2** engine spine (pytest local); do not push `e98ed2c3`; one sequential worker.**

---

## Cross-cutting (every session)

| Id | Item | Status | Notes |
|----|------|--------|--------|
| **standing** | **Altitude + tip alignment** | **standing** | Read + refresh [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) before every slice; keep map + this file + STATE tip/CI aligned. |
| **standing** | **Stability gate on red tip** | **standing** | Unrelated product edits blocked until `python tools/agent_gates.py stability-gate --working-tree` exit **0** or owner override ([`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md) ≠ release). |
| **standing** | **Game-design CI gates** | **standing** | Hook FK graph, Ch1 encounter budget, mechanical registry — [`agent-skills/game-design-contract-gates.md`](agent-skills/game-design-contract-gates.md). |
| **standing** | **Rada #16 — GDD-complete spine tracker** | **standing** | Meta progress only — no single slice; tracks Phases **1–4** + human **Phase 4 #8** before “start→finish playable” claims ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **16**, GDD CPE mode). |
| — | **CI verify tip** (`9c1a031f` → `d3899578` stack) | **now** | Poll `ci.yml`; ci-as-truth run # + `head_sha`. |
| — | **Delete `COVERAGE_PLAN.md`** | **done** | Proof lives in harness + [`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md) + targeted specs. |
| — | **Docs archive consolidation** | **done** | `8d854fe1` — living set under `docs/archive/historical/`; no duplicate queue docs. |
| — | **Single `ci.yml` gate + E2E spec filename rename** | **done** | `3d3f7142` gate; plain-language spec paths through `ad12d44b` / `9c1a031f` — **comment** rename = **Phase 1 #6–#7**. |

---

## Phase 0 — Process & agent reliability

**Blocking** for **Phase 1 #1+** until all rows **done** and committed. Owner directive: process-before-engine (Dec 2025-12-24).

| # | Item | Status | Notes |
|---|------|--------|--------|
| 1 | **Prompt validation before worker spawn (parent Task)** | **done (local)** | Mandatory checklist in [`.cursor/rules/task-spawn-require-prompt.mdc`](../.cursor/rules/task-spawn-require-prompt.mdc); `tools/validate_coordinator_task.py` + `tools/validate_spawn_prompt.py` (section markers). HALT on empty/generic prompt. |
| 2 | **Single-editor lock on queue/SOT files** | **done (local)** | `.agent/locks/` + `tools/sot_editor_lock.py`; [`.cursor/rules/sot-single-editor.mdc`](../.cursor/rules/sot-single-editor.mdc); `agent_gates.py` pre-commit hook. Paths: CANONICAL_PRIORITY, AGENT_CONTEXT, NIGHTLY_DEVELOPMENT_STATE, RADA_BUILD_QUEUE headers. |
| 3 | **Mandatory worker bootstrap before code** | **done (local)** | [`AGENTS.md`](../AGENTS.md) **Worker bootstrap**; handoff cites steps completed. Read **Phase 0** in CANONICAL before Phase 1 rows. |
| 4 | **Docs unification** | **done (local)** | Synced: `HANDOFF_TEMPLATE.md`, `AGENTS.md`, `autonomous-backlog.mdc`, `.cursor/agents/nightly-game-dev.md` → **CANONICAL / Phase N #k**; EXECUTION_SEQUENCE = redirect only. **Land with Phase 0 commit batch after CI green on `d3899578`.** |
| 5 | **Resume + handoff rule (no blank Task spawns)** | **done (local)** | [`.cursor/rules/coordinator-workflow.mdc`](../.cursor/rules/coordinator-workflow.mdc) + [`subagent-model.mdc`](../.cursor/rules/subagent-model.mdc): prefer `resume` + agent id **or** full `## Prior worker handoff` + AGENT_CONTEXT delta; forbid one-line generic prompts. |
| 6 | **CI watcher → AGENT_CONTEXT + worker dispatch** | **done (local)** | `sync_agent_context_ci.py` + `ci_dispatch_next_worker.py` + `agent-context-ci-sync.yml` + [ci-context-watcher.mdc](../.cursor/rules/ci-context-watcher.mdc). Post–**CI test gate**: sync CI row → **`.agent/ci_dispatch.json`** (sole spawn when `pending`). **Push with Phase 0 #6 batch**; **`workflow_run` live after merge to `main`**. |

---

## Phase 1 — Engine (mechanical spine first)

**Product slices:** Phase 0 **done locally** — land docs-rules batch after CI green on **`d3899578`**; **Phase 1 #2** active for local engine/pytest (**no push** of `e98ed2c3` until owner gate clears).

Resolver, persistence keys, combat beat payload, tactics rail — **before** new journey prose or room expansion. No second action engine; no new Open Intent **rooms** ([`OPEN_INTENT_GAMEPLAY_ROADMAP.md`](OPEN_INTENT_GAMEPLAY_ROADMAP.md) freeze).

**Mechanical spine:** **#1** persistence → **#2** engine → **#3** combat beats → **#4** tactical rail.

| # | Item | Status | Notes / discussed gaps |
|---|------|--------|-------------------------|
| 1 | **Persistence — save migration + rename policy** | partial | [`RENAME_MAP_PLAYER_FACING.md`](RENAME_MAP_PLAYER_FACING.md): ids **stable** in saves; display/i18n only until **Alembic + backfill** in same change set. **Landed:** `d3899578` GH/EW quest flags via `persisted_save_flags` (**parallel with #2**; Alembic/backfill still open). |
| 2 | **Engine — combat resolver + tactics spine** | **active product** | `app/engine/service.py`, `turn_resolution.py`, `combat_tactics` / `combat_positioning.py`, SRD combat/spellcast surfaces; **leads** product until slice lands. |
| 3 | **Combat beats — resolution → CombatMoment** | queued | `finalize_turn_resolution` → stream → `CombatMoment` / `lastCombatBeat`; close “Structured turn facts unavailable” class (`ad12d44b` unit lineage). Vitest + class-cellar pytest (**after #1–#2**). |
| 4 | **Tactical rail — HoMM hybrid (evaluate)** | **partial** | **Shipped:** 1D rail `CombatBattlefieldTrack.tsx`, `combatBattlefield.ts`, engine reach/move/melee. **Not in repo:** hex grid, click-to-move. **Policy:** deepen track + `combat-action-grid` only; no second combat UI ([GDD](../design/GDD.md), owner [Dec 6](cdfbf7b5-4dff-4023-bb0b-f3139252de99)) (**PAK** deepen after **#3**). |
| 5 | **Repo size / untracked hygiene** | queued | Dev tree ~2.5 GB (disk audit `ddf74c75`): `reports/`, `.npm-cache/`, `data/_fence_*.txt`, `ruská konkurence fotky ui/` local-only; never commit competitor JPGs as product assets. |
| 6 | **Harness rename Phase 2 comments** | queued | `Phase 2 * Vertical Finish` + residual `JOURNEY_*_PHASES` → `CHAPTER_ONE_*_PHASES` (`e2e-harness-config.mjs`, `test-config.ts`, `*-finish.spec.ts`; `tools/e2e_plain_language_rename.py`). |
| 7 | **Harness rename Phase 3 comments** | queued | `Phase 3` / `Phase 3A` titles → plain language (`bandit-camp-open-intent`, `mara-corridor-open-intent*`); **no** mechanic reopen. |
| 8 | **Spawn rules commit when CI green** | queued | Coordinator spawn coverage: `.cursor/rules/subagent-model.mdc`, `coordinator-workflow.mdc`, `task-spawn-require-prompt.mdc`, `coordinator-handoff.mdc`, `AGENT_CONTRACT.md` §17; `tools/validate_coordinator_task.py` + tests. |
| 9 | **ENGINE_EXTENSION_MAP tip box sync** | queued | Align “Exact tip” table with tip after tranche 7+ work; appendix rows vs `chapter_one_srd_scoped_closure_ready` ([`ENGINE_EXTENSION_MAP.md`](ENGINE_EXTENSION_MAP.md)). |
| 10 | **Standing freezes (engine)** | **standing** | Cellar M1.3, Bandit Phase 2, Mara Phase 3, Mara→River, Uncanny Dodge — regression-only without proven bug ([`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §16). |
| 11 | **Open Intent — supported intents reach engine** | queued | Reduce false `narrative_only` on Chapter One **supported** mechanics ([`CORE_LOOP.md`](CORE_LOOP.md) soft-agency row; OI roadmap §3); clarify vs reject — never fake world mutation. Existing rooms only. |
| 12 | **Spell riders — class cellar gaps** | partial | **Done:** Poison Spray (`wizard-poison-spray.spec.ts`, `a572d09a`). **Open:** Eldritch Blast / adjacent `SPELL_UNMAPPED_RIDERS` beats — vertical pytest + one UI beat each, not bulk harness sprawl. |
| 13 | **Bell Warden / combat cleanup regression watch** | **standing** | Phase II chorus + post-defeat marker cleanup shipped (`f162013c` lineage); **no** weaken phase assertions; watch journey-spine job on tip pushes. |
| 14 | **Journey spine helper contracts** | queued | Natural clean path: evidence-report chip demand bug; `waitForAdventureComposerReady()` after Echo Ward combat fallback (composer vs combat deck); align helpers with valid branches (paid Vex hush, etc.). |

---

## Phase 2 — Core loop & content (player journey)

Chapter spine, authored chips, scene stakes, CS/EN parity — **after Phase 1 #1–#4**. Unit of progress = integrated player experience per GDD CPE mode ([`CORE_LOOP.md`](CORE_LOOP.md)).

| # | Item | Status | Notes / discussed gaps |
|---|------|--------|-------------------------|
| 1 | **Core loop — visible “what next?” on Play** | queued | Player answers goal without Overview/More; Scene Context objective + journal tie-in ([`CORE_LOOP.md`](CORE_LOOP.md) tune #1). |
| 2 | **Core loop — primary chips = distinct outcomes** | queued | Object/NPC/quest-tied; demote generic **Survey the area** / d6 explore as hero verb (#2–#3 CORE_LOOP). |
| 3 | **Scene-first stakes on transitions** | partial | ORIENT → STAKES → chips ([`friend-player-scene-first-ux-contract.json`](friend-player-scene-first-ux-contract.json)); combat/explore handoffs; static visual slice ≠ live stream proof. |
| 4 | **CS — travel & survey chip authorship** | queued | **Gaps:** `Prozkoumat okolí` → engine path not `narrative_only`; CS travel e.g. `Cesta do Potopené chodby`, `Cesta ke Svatyni zapomenutých`; EN hospitality chips (`Call on rustic hospitality` / `Spolehnout na lidovou pohostinnost`). |
| 5 | **Rada #6a — Green Hand spine (content)** | queued | `green-hand-handoff`: Chapter One → Green Hand tolls + playable segment ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **6a**, [`RENAME_MAP_PLAYER_FACING.md`](RENAME_MAP_PLAYER_FACING.md)). **Demoted** behind Phase 1 mechanical spine. |
| 6 | **Green Hand — toll branches (product)** | queued | Pay gold / toll fight / intimidate-deceive paths — engine flags + journal beats before harness marathon (**Phase 4 #1**). |
| 7 | **Rada #6b — Echo Ward continuity** | not started | Green Hand → Echo Ward segment; Mara→River surface **frozen** (regression only). |
| 8 | **Rada #6c — chapter-one-spine E2E matrix** | not started | Matrix poll + reload persistence; `chapter-one-*-helpers.ts`; no silent `No tests found`. |
| 9 | **Visible chip / i18n honor gaps** | queued | CS/EN labels match `data-interaction-id`; token/honor/nib/obelhat class chips; unauthored alias cleanup (parent verified slices — extend to remaining spine beats). |
| 10 | **Corridor / vault affordances (content)** | queued | Corridor crack **false-button** affordances; vault text overlap — product copy + interaction ids, pair **Phase 3 #5** layout. |
| 11 | **OI — existing rooms journal persist (12a)** | partial | Dispatcher + validators + journal on **existing** graph only; no new rooms ([`OPEN_INTENT_GAMEPLAY_ROADMAP.md`](OPEN_INTENT_GAMEPLAY_ROADMAP.md)). |
| 12 | **Investigation / brass / moon-seal beats** | queued | CS gaps: `Prozkoumat mosazný žeton v bahně`, `Sledovat pečeť zlomeného měsíce k Tržišti` — mechanical or honest clarify, not flavor-only ack. |
| 13 | **Cantrip — organic creation + cast** | partial | `wizard-cantrip-finish.spec.ts`, `wizard-ray-of-frost.spec.ts`; **pause** bulk new harness cantrip specs ([`COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md) FREEZE). |
| 14 | **Primary journey — no god-mode on gate** | **standing** | `chapter-one-same-hero-ui.spec.ts` clean first run; companions + `__e2e/` seeds labeled non-primary ([`quality-gate-16-spine.json`](quality-gate-16-spine.json)). |
| 15 | **Journal reload — story not only flags** | queued | Critical beats assert journal/event substrings after reload (spine Caldus coda pattern); reduce `quest_flags`-only polls ([`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md)). |
| 16 | **Rada #14a — races/classes wizard tranche** | partial | One class or race family per landing — rules data + `CharacterWizard` validation CS/EN ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **14a**; GDD catalog narrower than pin files). |
| 17 | **Rada #14b — class combat/feature hooks** | not started | Engine combatant features + spell lists for new classes; pytest combat + regression shard if Play combat changes (**after #16**). |
| 18 | **Rada #15 — level-up copy/UX** | partial | Level-up UI, narrative copy CS/EN, engine XP→level payload; vitest level-up screen ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **15**). |
| 19 | **Rada #20 — NPC/social without GEN-1** | partial | Dialogue chips, social intents, journal — **no** second memory store (`app/director/*`, `npc_interactions`; GDD core loop step 6). |

---

## Phase 3 — Platform (UI, mobile, presentation)

Telegram Mini App surfaces, fantasy chrome, responsive stacking — **after** Phase 2 spine slices unless **red CI** forces harness-only. Playwright ≠ Telegram WebView.

| # | Item | Status | Notes / discussed gaps |
|---|------|--------|-------------------------|
| 1 | **Competitor UI sprint — spell surfaces** | queued | [`COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md) rows **2**, **4**, **5** — `SpellPickerRow` (Cantrips / Leveled), `CharacterSpellChipGrid`, picker chevron; ref `ruská konkurence fotky ui/` (`photo_49`, `photo_9`/`photo_7`, `photo_12`). **FREEZE:** 5-tab hub, new cantrip harness sprawl. |
| 2 | **Competitor matrix row 3 — spell row subtitle** | queued | `photo_11` — „Cantrip · School“ subtitle + meta pattern on Play picker rows (share `SpellDetailSheet` copy rules); pair **#1**. |
| 3 | **Fantasy visual pass 7a — Play + Combat** | queued | [`FANTASY_PLAY_VISUAL_SYSTEM.md`](../design/FANTASY_PLAY_VISUAL_SYSTEM.md); matrix row **1** (`photo_48`) combat deck tabs = **PAK**. Pair with **#1–#2** when possible. |
| 4 | **Fantasy visual pass 7b — Character + Campaign/Journal** | queued | CharacterScreen, campaign/journal modals; inventory/spell chip layout (RADA **7b**; matrix **8–10** largely shipped Rada **1–4** — polish only). |
| 5 | **Mobile UI overlap / layout stacking (320–430 px)** | **partial** | SOT [`frontend-layout-stacking.md`](frontend-layout-stacking.md). **Shipped:** combat hub chrome vs deck taps (`3ebe1ce1`). **Open:** vault overlap, coaching vs chip row on short phones; `narrow-combat-character-visuals` + W6 rules (RADA **5a–5c** regression). |
| 6 | **Chip affordances — enabled + outcome** | queued | Disabled chips not primary CTAs; harness pattern: visible chip + `fetchCharacterState` / resolution beat ([`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md)). |
| 7 | **Telegram Stars UX in-app (mock)** | partial | RADA **#8** — billing UI, read-only/mock flows; **no** prod `BOT_TOKEN`/Stars secrets; preserve Lite/Normal contract. |
| 8 | **Lane B docs sync** | queued | `DEPLOYMENT.md` manual-only deploy; refresh [`TEST_SUITE_AUDIT.md`](TEST_SUITE_AUDIT.md) CI slug table after harness **Phase 1 #6–#7** rename lands. |

---

## Phase 4 — Proof, deploy & human release

Harness marathons, Railway SHA, WebView prep, friends gate — does **not** idle Phase 1–3 coding; human **#8** blocks `main` promotion claims only.

| # | Item | Status | Notes / discussed gaps |
|---|------|--------|-------------------------|
| 1 | **Coverage — Green Hand toll branches (harness)** | queued | Extend [`green-hand-adventure-ui.spec.ts`](../frontend/e2e/green-hand-adventure-ui.spec.ts) or `green-hand-toll-pay-fight-ui.spec.ts` (**M**); **after Phase 2 #5–#6**. |
| 2 | **Coverage — Fighter GH spine marathon** | queued | `chapter-one-fighter-bind-ui.spec.ts` + silence/fight siblings mirroring cleric/wizard/rogue (**L**). |
| 3 | **Coverage — Map vault + GH gates** | queued | `map-campaign-gates-ui.spec.ts` — locked Vault / Bell Warden + Green Hand map nodes after `chapter_one_complete` (**M**). |
| 4 | **WebView harness + agent smoke prep** | partial | `mockTelegramWebApp` (`frontend/e2e/telegram.ts`), `telegram-webview-resume.spec.ts`, responsive shard contracts; extend scene context on resume — still **not** physical WebView. |
| 5 | **Railway deploy / invite SHA gate** | partial | `GET /health` → `git_sha`, [`tools/verify_railway_invite_sha.py`](../tools/verify_railway_invite_sha.py), CPE **#29**; deploy **`main` only**. **Human:** Railway runtime SHA, BotFather URL. |
| 6 | **Lite/Normal billing boundaries in CI narrative** | partial | pytest lite + Settings copy; **no** full paid Normal Mini App marathon in CI — human CPE **27–30** ([`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md)). |
| 7 | **Full-loop OI E2E regression (12b)** | not started | Existing rooms only; no assert weakening ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **12b**). |
| 8 | **Physical Telegram WebView + CPE human 27–30** | human | **Rada inventory #18** — Android + iOS W1–W11 ([`TELEGRAM_PHONE_QA.md`](TELEGRAM_PHONE_QA.md)); unguided **#27**, triage **#28**, invite **#29**, friends **#30** (owner merge `main`). |
| 9 | **Rada #10 — Chapter 2 module** | partial | Post–Ch1-lock only; new journey module + encounters — **no** Ch1 spine regression overlap (GDD “next adventure” line; **after #8** evidence). |
| 10 | **Rada #11 — L6–10 + Adventure 2** | not started | Level bands, encounter tables, adventure JSON + combat scaling; game-design registry + **one** band or adventure per slice ([`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) **11**). |

| Id | Item | Status | Notes |
|----|------|--------|--------|
| **standing** | **RNG / pin policy in harness** | **standing** | `pin-next-skill-success` etc. only in non-primary specs; document pins in failing diagnostics ([`PLAYER_PROOF_GAPS.md`](PLAYER_PROOF_GAPS.md)). |

---

## PAK (after Phase 4 human gate — not agent queue lead)

| Topic | Notes |
|-------|--------|
| **EXECUTION_SEQUENCE §2 row 20** — Architecture phases 2–5 | Journal SSOT extensions — **PAK** after **Phase 4 #8** evidence. |
| **5-tab hub / combat tab deck** | COMPETITOR_UI_MATRIX row **1** PAK + Rada **#13** freeze; EXECUTION_SEQUENCE freeze on five-tab nav. |
| **Matrix rows 6–7** (`photo_22` / `photo_28`) | Creation flow + class catalog — **out of scope** for competitor copy sprint. |
| **HoMM hex grid** | Out of scope unless owner reopens evaluate ([`CANONICAL.md`](../CANONICAL.md) §3). |

---

## Priority stack (when in doubt)

1. **Green gate** — stability gate on red `origin/agent/nightly-development`.
2. **Phase 0** — process **#1–#5** landed (commit after CI green on tip).
3. **Phase order** — **1** engine (**#1–#4** spine) → **2** core loop/content (**#1–#19**, GH **#5**) → **3** platform (**#1–#8**) → **4** proof/release (**#1–#8** human gate, then **#9–#10**).
4. **Infra Phase 1 #5–#9** — interleave when tip green or docs-rules/harness-only on red tip.
5. **EXECUTION_SEQUENCE §2** — historical SRD/backbone **HOTOVO**; ES **18–19** map to **Phase 4 #4–#8**; ES **20** = **PAK**.
6. **No push during in-progress E2E CI** on origin (poll once before batch push).

---

## Rada inventory map (detail in RADA_BUILD_QUEUE)

| Rada # | Canonical | Phase |
|--------|-----------|-------|
| 1–4 | shipped (`4cd292fe`…`e4011980`) | — (matrix **1, 8–10** evidence) |
| 5a–5c | **Phase 3 #5** + human **Phase 4 #8** | 3 / 4 |
| **6a** | **Phase 2 #5** | 2 |
| **6b** | **Phase 2 #7** | 2 |
| **6c** | **Phase 2 #8** | 2 |
| **7a** | **Phase 3 #3** | 3 |
| **7b** | **Phase 3 #4** | 3 |
| **8** Stars | **Phase 3 #7** | 3 |
| **9** monetization model | — | **skipped** (design / owner lock) |
| **10** Chapter 2 | **Phase 4 #9** | 4 (post–#8) |
| **11** L6–10 / Adv 2 | **Phase 4 #10** | 4 |
| **12a** | **Phase 2 #11** | 2 |
| **12b** | **Phase 4 #7** | 4 |
| **13** five-tab hub | — | **skipped** (EXECUTION_SEQUENCE freeze) |
| **14a** | **Phase 2 #16** | 2 |
| **14b** | **Phase 2 #17** | 2 |
| **15** level-up | **Phase 2 #18** | 2 |
| **16** GDD-complete meta | **standing** | cross-cutting |
| **17** paid beta invites | — | **skipped** (human / secrets) |
| **18** human WebView | **Phase 4 #8** | 4 |
| **19** procedural D&D | — | **skipped** (GDD out of scope) |
| **20** NPC/social | **Phase 2 #19** | 2 |

---

**Policy:** No standalone planning docs; **no parallel Task** ([`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §17). One worker, full chain per [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc).

**Read order:** this file → [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) → [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) blast detail → [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §2 history.