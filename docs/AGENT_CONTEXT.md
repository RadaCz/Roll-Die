# Agent context (shared session memory)

**Single writer:** one worker or parent coordinator at a time. No parallel edits. Subagents do not inherit main-chat history — **this file is the stand-in.**

**How to update:** Read this file **first** in every session; do substantive work; if you are the sole writer, refresh **Last updated**, tip/CI, in-progress, and queue snapshot **at session end** (same turn when possible). Parent refreshes after milestones and after each Task handoff merge. Acquire [`sot-single-editor.mdc`](../.cursor/rules/sot-single-editor.mdc) lock before editing.

---

## Last updated / tip / CI

<!-- agent-context-ci-sync:start -->
| Field | Value |
|-------|--------|
| **Last updated (UTC)** | 2026-12-25T01:45:00Z |
| **origin tip (`agent/nightly-development`)** | **`c53af5a2`** — see latest commit on branch |
| **local HEAD** | **`c53af5a2`** (+ harness WIP movement reload assert) |
| **CI (`ci.yml`)** | Run **#1819** — `head_sha` **`c53af5a2`** — **success** (ci-as-truth: run 51694717222). |
| **CI row maintainer** | `tools/sync_agent_context_ci.py` + `.github/workflows/agent-context-ci-sync.yml` |

Poll: `gh run list --branch agent/nightly-development --workflow ci.yml --limit 3 --json number,headSha,status,conclusion`
<!-- agent-context-ci-sync:end -->

| Field | Value |
|-------|--------|
| **Owner commit gate** | **Lifted** — Phase 0 docs-rules + combat push authorized this session. |

Detail history: [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) · compressed map: [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md)

---

## Process violation (record)

**`d3899578` was pushed to `origin/agent/nightly-development` before Phase 0 process gate completed**, despite owner standing **process-before-engine**. Remediation **landed locally** as Phase 0 **#1–#5** docs-rules batch (this session); combat **`e98ed2c3`** pushes with it.

**`bd687d6e` pushed while CI #1806 (`63ffeb1b`) was still `in_progress`** — owner standing **no push until origin tip `ci.yml` green**; **#1807** cancelled on superseded `b272a010`. Standing rule added Dec 2025 across build-queue + PERMANENT_OPERATING_MODE.

---

## Program summary (Roll&Die / Doupě Draka)

- **Product:** Telegram Mini App SRD 5.1 adventure — **engine-first**, Open Intent on **existing** rooms, Complete Player Experience (GDD CPE mode).
- **Branch:** `agent/nightly-development` only for agent commits; `main` = owner promote + Railway.
- **Queue authority:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — **Phase 0** (blocking) + **four product phases**, each **#1…#n**. Cite **`Phase N #k`**.
- **Phase order:** **0** process → **1** engine (**#1–#4**) → **2** core loop → **3** platform → **4** proof & human WebView (**Phase 4 #8**).
- **Now running (CANONICAL one-liner):** **Phase 1 #3–#4** combat beats + tactical rail playpass (reload E2E); **#1** Alembic deferred.

---

## Canonical queue snapshot (top actionable)

| Cite | Item | Status |
|------|------|--------|
| **Phase 0 #1–#6** | Process & agent reliability | **shipped** — `be5bad11` / `0189d6dc` |
| **Phase 1 #1** | Persistence — GH/EW flags | **partial** | `d3899578`; Alembic/backfill open |
| **Phase 1 #2** | Engine — combat resolver + tactics | **active** | `b272a010` `combat_tactics.economy` |
| **Phase 1 #3** | Combat beats → CombatMoment | **partial** | `aa536198` combined-turn reload E2E |
| **Phase 1 #4** | Tactical rail playpass | **active** | battlefield distance reload harness |
| cross | CI on tip | **#1819** `c53af5a2` **success** | — |
| cross | Stability gate on red tip | standing | `stability-gate --working-tree` if origin CI red |
| **Phase 2 #5** | Green Hand content | queued | Behind Phase 1 spine |

---

## In progress / just completed

**Just completed (this session):**

- **`aa536198`** — Phase 1 **#3** combined-turn outcome chips survive reload (CI **#1818** success).
- **`7737e3e4`** — Phase 1 **#3** hero `combat_beat_focus` chips (vitest 32 passed).
- **`63ffeb1b`** — CANONICAL Phase 0 shipped + spine headers.
- **`7013e16d` / `9adb2f7e`** — PERMANENT_OPERATING_MODE + spawn validator (on origin).
- **`b272a010`** — Phase 1 **#2** `combat_tactics.economy` API + UI (pytest + vitest green local).

**In progress:**

- Phase 1 **#4** — `movement_remaining_ft` reload playpass E2E (after distance reload **#1819** green).

---

## Known bug classes (watch / trace data path)

| Class | Symptom / notes | Layer hint |
|-------|-----------------|------------|
| **Poison Spray / counter-attack chip timing** | Rider chip vs foe riposte / animation order | Engine beat → stream → CombatUI |
| **Goblin 7 HP death before chip render** | Death before player sees chip when save-fail pinned | persistence → API → stream → DOM |
| **Riposte / lastCombatBeat** | Spell chips after foe riposte | `finalize_turn_resolution` → `lastCombatBeat` |

**Rule:** Repeated same failure class → trace **engine → persistence → API → stream → React combatant** with evidence before harness-only tweaks.

---

## Automation

- **CI watcher (Phase 0 #6):** On each **CI test gate** completion for `agent/nightly-development`, **`Agent context CI sync`** runs `tools/sync_agent_context_ci.py` then `tools/ci_dispatch_next_worker.py`, commits AGENT_CONTEXT + **`.agent/ci_dispatch.json`** + **`.agent/docs-buffer/ci_dispatch_prompt.md`** when changed.
- **Sole spawn authority:** While dispatch `status` is **`pending`**, only that prompt may start the **next one** sequential worker (green → Phase 1 next open row; red → ci-fix + `local-repro-mark`, no push until local green). Coordinators HALT manual `Task` — see [`.cursor/rules/ci-context-watcher.mdc`](../.cursor/rules/ci-context-watcher.mdc).
- **Cursor bridge:** Actions cannot call `Task`; parent or Cursor Cloud Automation reads dispatch after pull ([`NIGHTLY_CLOUD_AGENT_SETUP.md`](NIGHTLY_CLOUD_AGENT_SETUP.md) §4.2).
- **`workflow_run` on `main`:** Auto-trigger requires sync workflow on default branch; until then, run both scripts locally after CI milestones.

---

## Standing rules (operators)

- **Permanent operating mode:** [`PERMANENT_OPERATING_MODE.md`](PERMANENT_OPERATING_MODE.md) — spawn template + validators, SOT locks, bootstrap pointers, CI dispatch sole spawn, handoff chain (ties rules without duplicating no-self-stop prose).
- **No autonomous halt:** open CANONICAL or RADA inventory → workers do not self-stop; only caller **`stop`**; fix environment and continue — [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) § **Standing worker contract (hard — permanent)**.
- **MiniApp RPG mission (standing):** on every item and session, build toward a quality full-featured Telegram Mini App RPG as a full dev team — player benefit, truly functional slices; not wholesale rewrite — [`PERMANENT_OPERATING_MODE.md`](PERMANENT_OPERATING_MODE.md) § **Owner standing — product mission** · GDD CPE.
- **Pre-item analysis (standing — hard):** Before **every** queue item, the worker **MUST** use the altitude map, blast-radius assessment, and per-task skills already designed for this repo — agree direction first; avoid fix-up work from skipped analysis. **Every edit:** blast radius first ([`agent-skills/blast-radius-map.md`](agent-skills/blast-radius-map.md) · [`tools/agent_gates.py`](../tools/agent_gates.py) SHARED list · [`.cursor/rules/blast-radius-map.mdc`](../.cursor/rules/blast-radius-map.mdc)). **Skills:** load per task ([`agent-skills/README.md`](agent-skills/README.md) · [`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §10). **Altitude / priority:** [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) (refresh when stale vs tip/CI/queue). No new process — canonical docs only.
- **No push until tip CI green (hard — owner):** **NEVER** push to `origin/agent/nightly-development` until **`ci.yml`** success on the **current origin tip** `head_sha`; if that run is `pending` / `in_progress`, **wait** before the next push (local work / `ci-fix-only` OK). [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc) § **No push until origin tip CI green**.
- **Read order:** this file → altitude map → CANONICAL (**Phase 0** first) → GDD before product/code.
- **Worker bootstrap:** [`AGENTS.md`](../AGENTS.md) five ordered steps; handoff cites steps completed.
- **SOT locks:** `tools/sot_editor_lock.py` — coordinator holds lock; no parallel SOT edits.
- **One worker sequential:** no parallel `Task` ([`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §17).
- **ci-as-truth:** green claims require run # + matching `head_sha` + success.

---

## Writer checklist (session end)

1. Tip SHA still correct? (`git rev-parse origin/agent/nightly-development` vs local HEAD)
2. CI row updated? (run #, `head_sha`, conclusion or “not verified”)
3. Process violations / owner HALTs recorded when new facts appear
4. Queue snapshot from CANONICAL — do not invent rows
5. Only one editor — use SOT lock