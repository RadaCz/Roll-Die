# AGENTS.md — Doupě Draka (entry router)

**Binding operations:** [`AGENT_CONTRACT.md`](AGENT_CONTRACT.md) — single merged contract (sixteen skills, HALT gates, AUTONOMIE, Git/CI).  
**Product vision:** [`design/GDD.md`](design/GDD.md) — read **in full** before code, docs, or queue work.

Do not duplicate process prose in this file. Tooling and Cloud prompts may still link here; depth lives in **AGENT_CONTRACT** and linked skills.

---

## Authority hierarchy (on conflict)

| Priority | Source | Role |
|----------|--------|------|
| 1 | **This file** | Short router + hierarchy only |
| 2 | [`design/GDD.md`](design/GDD.md) | Product vision, scope, CPE; do not rewrite to bypass doc gates |
| 3 | [`AGENT_CONTRACT.md`](AGENT_CONTRACT.md) | Agent/operator process, skills, gates, autonomy |
| 4 | [`docs/RULESET_AUTHORITY.md`](docs/RULESET_AUTHORITY.md) | Ruleset / SRD 5.1 pins / approved deviations |
| 5 | [`docs/NIGHTLY_DEVELOPMENT_STATE.md`](docs/NIGHTLY_DEVELOPMENT_STATE.md) | Handoff snapshot (tip, CI evidence, blockers) — **not** a second queue order |
| 6 | **Code, config, Git HEAD, CI on exact SHA** | Implementation truth |
| 7 | **Scoped tech SOT** | e.g. [`docs/frontend-layout-stacking.md`](docs/frontend-layout-stacking.md), [`docs/GAMEPLAY_CONTRACTS_V1.md`](docs/GAMEPLAY_CONTRACTS_V1.md) |
| 8 | **Historical** | [`docs/DOC_TRUTH_MAP.md`](docs/DOC_TRUTH_MAP.md), [`docs/HISTORY_INDEX.md`](docs/HISTORY_INDEX.md), archives |

**Execution order (teď / pak):** [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) only — **Phase 0** (process, blocking) then **four product phases**, each **#1…#n**; cite **`Phase N #k`** (e.g. **Phase 0 #2** SOT locks, **Phase 1 #2** engine spine, **Phase 2 #5** Green Hand). **Tip / CI claims:** [`docs/NIGHTLY_DEVELOPMENT_STATE.md`](docs/NIGHTLY_DEVELOPMENT_STATE.md) + ci-as-truth (Actions run # + `head_sha` + success). Historical MERGED / EXECUTION_SEQUENCE ladders: [`docs/archive/historical/`](docs/archive/historical/) (redirect stubs at `docs/EXECUTION_SEQUENCE.md`, `docs/MERGED_WORK_QUEUE.md`).

**Not independent “what to build next” authorities:** [`docs/MASTER_PLAN_STATUS.md`](docs/MASTER_PLAN_STATUS.md) (historical), `.agent/docs-buffer/**` (draft mirror only), sprint archives.

---

## Startup (minimal)

**Order is mandatory.** Step 0 is a hard gate — do not skip for “small” tasks.

0. **[Coordinator operating sequence](.cursor/rules/coordinator-workflow.mdc)** (every queue item; **HALT** if any sub-step skipped) — full rule: [`.cursor/rules/coordinator-workflow.mdc`](.cursor/rules/coordinator-workflow.mdc). Sub-steps:
   1. Read **[`docs/AGENT_CONTEXT.md`](docs/AGENT_CONTEXT.md)** — tip, CI state, queue position, completed items (**single writer**; workers without chat history use this as parent memory).
   2. Read **[`docs/PROJECT_ALTITUDE_MAP.md`](docs/PROJECT_ALTITUDE_MAP.md)** — priority / alive-dead-risk; refresh if stale vs tip or CI ([`.cursor/rules/project-altitude-map.mdc`](.cursor/rules/project-altitude-map.mdc)).
   3. **Blast-radius assessment** before any edit ([`.cursor/rules/blast-radius-map.mdc`](.cursor/rules/blast-radius-map.mdc) · [`docs/agent-skills/blast-radius-map.md`](docs/agent-skills/blast-radius-map.md)).
   4. **Select skills** per task from [`docs/agent-skills/`](docs/agent-skills/) ([`README.md`](docs/agent-skills/README.md) · **AGENT_CONTRACT** §10).
   5. **Verify previous queue item’s CI green** on prior pushed `head_sha` (run # + SHA) before starting this item — owner override per ci-as-truth; see coordinator-workflow for boundary vs AUTONOMIE.
   - Also load [`.cursor/rules/main-agent-context.mdc`](.cursor/rules/main-agent-context.mdc) for single-writer and read-order pointers.
1. [`.cursor/rules/project-altitude-map.mdc`](.cursor/rules/project-altitude-map.mdc) + **[`docs/PROJECT_ALTITUDE_MAP.md`](docs/PROJECT_ALTITUDE_MAP.md)** — ~1 min alive/dead/risk; refresh on tip/CI/queue/workflow change (step 0.2 if not already fresh).  
2. [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) — **sole** *what to do next*; read **Phase 0** first, then active product phase rows.  
3. [`design/GDD.md`](design/GDD.md) — mandatory full read before product/code; then [`design/GAME_DIRECTOR_MANDATE.md`](design/GAME_DIRECTOR_MANDATE.md) on product slices.  
4. [`AGENT_CONTRACT.md`](AGENT_CONTRACT.md) — especially §1–§4 when claiming limits, CI, or verification.

## Worker bootstrap (before first code edit)

Mandatory ordered steps after startup reads above (**handoff must cite which steps completed**):

1. [`docs/AGENT_CONTEXT.md`](docs/AGENT_CONTEXT.md) — tip/CI, owner gates, process violations, in-progress.
2. [`docs/PROJECT_ALTITUDE_MAP.md`](docs/PROJECT_ALTITUDE_MAP.md) — alive/dead/risk; refresh if stale vs tip/CI.
3. [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) — **Phase 0** rows before **Phase 1 #1+** when process gate active.
4. Scoped **blast-radius** + **pre-action reflection** when editing SHARED paths (`tools/agent_gates.py`).
5. **`python tools/agent_gates.py stability-gate --working-tree`** when `origin/agent/nightly-development` tip CI is red (exit **0** before unrelated product/engine edits).

6. **Skills on relevance** — load procedures from [`docs/agent-skills/README.md`](docs/agent-skills/README.md) when paths apply; numbered index in [`AGENT_CONTRACT.md`](AGENT_CONTRACT.md) §10; mirrors under [`.cursor/rules/`](.cursor/rules/).

**Bootstrap pointers (same pass as steps 1–5):**

| Step | Topic | Rule / doc |
|------|--------|------------|
| 2 | Altitude map | [`PROJECT_ALTITUDE_MAP.md`](docs/PROJECT_ALTITUDE_MAP.md) · [`.cursor/rules/project-altitude-map.mdc`](.cursor/rules/project-altitude-map.mdc) |
| 4 | Blast radius | [`.cursor/rules/blast-radius-map.mdc`](.cursor/rules/blast-radius-map.mdc) · [`docs/agent-skills/blast-radius-map.md`](docs/agent-skills/blast-radius-map.md) · `tools/agent_gates.py` SHARED list |
| 4 | Pre-action reflection | [`.cursor/rules/pre-action-reflection.mdc`](.cursor/rules/pre-action-reflection.mdc) · [`docs/agent-skills/pre-action-reflection.md`](docs/agent-skills/pre-action-reflection.md) |

**Operating mode (parent + workers):** [`docs/PERMANENT_OPERATING_MODE.md`](docs/PERMANENT_OPERATING_MODE.md) — spawn gate, SOT locks, CI dispatch, handoff chain (no-self-stop: reference only → RADA_BUILD_QUEUE standing contract).

If `docs/AGENT_CONTEXT.md` is missing, create it in the same docs-rules batch — do not fork parallel queue memory.

**Evidence / deploy / technical SOT (on demand, not queue order):** [`docs/NIGHTLY_DEVELOPMENT_STATE.md`](docs/NIGHTLY_DEVELOPMENT_STATE.md) (CI/tip history), [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/DOC_TRUTH_MAP.md`](docs/DOC_TRUTH_MAP.md).

**Historical duplicates:** redirect stubs and [`docs/archive/historical/`](docs/archive/historical/) — see [`CANONICAL.md`](CANONICAL.md) and DOC_TRUTH_MAP; do not treat archived audits as queue order.

Prior handoff: seven-section block per [`docs/HANDOFF_TEMPLATE.md`](docs/HANDOFF_TEMPLATE.md).

---

## Cursor rules (tiering)

| Tier | Rules | Load |
|------|--------|------|
| **Always** | `main-agent-context.mdc`, `coordinator-workflow.mdc`, `sot-single-editor.mdc`, `project-altitude-map.mdc`, `agent-contract-router.mdc`, `agent-hard-gates.mdc`, `autonomy.mdc`, `continuous-product-until-complete.mdc`, `subagent-model.mdc`, `verify-data-path-first.mdc`, `coordinator-handoff.mdc` | Every agent session |
| **On relevance** | Other [`.cursor/rules/`](.cursor/rules/) mirrors + [`docs/agent-skills/`](docs/agent-skills/) | When paths/skills apply; canonical prose in **AGENT_CONTRACT** + skill files |

List and dedup status: [`AGENT_CONTRACT.md` §19](AGENT_CONTRACT.md#19-source-inventory-owner-dedup-complete).

---

## Architecture & product (pointers)

- **Ten immutables**, Open Intent pipeline, engine vs content, player-feel bar → **AGENT_CONTRACT §7**.  
- **Layer SOT** (UI / engine / E2E) → **AGENT_CONTRACT §8**.  
- **Complete Player Experience** locks, five gates, scene-transition hygiene → **AGENT_CONTRACT §14** + GDD CPE mode.  
- **HTTP rate limits** (same-change) → **AGENT_CONTRACT §15**.  
- **Forbidden shortcuts** → **AGENT_CONTRACT §16**.

---

## Git / branch (pointer)

Agents commit on **`agent/nightly-development`** only; never `main` force-push or production deploy. **Commit/push:** AUTONOMIE + gate exits **0** (prior tip CI green is enough; no per-slice owner commit ping) → **AGENT_CONTRACT §12**. Push discipline and docs buffer → **§13** and [`docs/CI_AND_QUEUE_FOUNDATION.md`](docs/CI_AND_QUEUE_FOUNDATION.md).

**Subagent model:** `composer-2.5` for implementation workers; parent **Task** must set `model` explicitly → **AGENT_CONTRACT §17**.

**Coordinator spawn (sequential):** **One Task at a time** on this repo — no parallel `Task` / `run_in_background` overlap on `agent/nightly-development`; spawn the next worker only after the prior **finishes** or **seven-section handoff** → **AGENT_CONTRACT §17** + [`.cursor/rules/coordinator-workflow.mdc`](.cursor/rules/coordinator-workflow.mdc).