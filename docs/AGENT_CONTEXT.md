# Agent context (shared session memory)

**Single writer:** one worker or parent coordinator at a time. No parallel edits. Subagents do not inherit main-chat history — **this file is the stand-in.**

**How to update:** Read this file **first** in every session; do substantive work; if you are the sole writer, refresh **Last updated**, tip/CI, in-progress, and queue snapshot **at session end** (same turn when possible). Parent refreshes after milestones and after each Task handoff merge. Acquire [`sot-single-editor.mdc`](../.cursor/rules/sot-single-editor.mdc) lock before editing.

---

## Last updated / tip / CI

<!-- agent-context-ci-sync:start -->
| Field | Value |
|-------|--------|
| **Last updated (UTC)** | 2026-12-29T00:00:00Z |
| **origin tip (`agent/nightly-development`)** | **`7cbbb2e5e751d1999f07984d8eb61453c332e7a3`** |
| **local product tip** | **`7cbbb2e5e751d1999f07984d8eb61453c332e7a3`** (state/schema authority alignment) |
| **CI (`ci.yml`)** | Product tip **`f9032c0db9ed8ad559d33ab2c6b2871f9c0f306b`** — run **#2041** success; docs tip **`7cbbb2e5e751d1999f07984d8eb61453c332e7a3`** — exact run not yet recorded. |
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
- **Queue authority:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — the only active execution list. It now uses a short player-impact queue; historical phase rows do not order work.
- **Phase order:** the current mandatory phase is the player-impact queue in `CANONICAL_PRIORITY.md`. Release evidence (Railway, Telegram WebView, human players) is separate from local coding and does not become a daily gate.
- **Now running:** Phase 1 #1 has automated whole-path evidence from #2034; human/WebView acceptance remains open. Phase 1 #2 identity/narration and Phase 1 #3 mobile first-fold readability are pushed and exact-CI validated. Public alpha is not claimed.

**Authority boundary:** this file records shared memory and evidence, not queue order. Historical notes below are retained for context and cannot override the current canonical priority. `.agent/docs-buffer/**` is coordination-only.

---

## Canonical queue snapshot (top actionable)

| Cite | Item | Status |
|------|------|--------|
| **Phase 0** | Documentation/product re-baseline | **done** — `f98b604b`, `b4787296`, `7cbbb2e5`; no parallel queue or authority was introduced |
| **Phase 1 #1** | Clean organic consequence path in the existing campaign | **automated evidence green; human/WebView open** — #2034 includes the clean same-hero journey through Chapter One → Green Hand → Echo Ward, with reload/consequence assertions and no harness mutation in its clean-first-run test |
| **Phase 1 #2** | Onboarding identity and orientation | **done / CI-validated** — `1868d775` carries saved identity into the first Lite/Normal narration context; covered by #2033 |
| **Phase 1 #3** | Mobile scene/action first-fold readability | **done / CI-validated** — `34ba4d00` keeps immediate risk in the short-phone first fold; covered by #2033 |
| **Phase 1 #4** | Honest supported/deferred mechanic boundaries | **open, bounded** — model only player-important gaps |
| cross | CI on product tip | **#2041** on `f9032c0d` **success** (run `52444924337`); docs tip `7cbbb2e5` pending exact-SHA verification |
| release | Railway + Telegram Android/iOS + unguided players | **not verified** — release evidence, not daily coding queue |

---

## Historical notes below

The remainder of this file is preserved chronology and prior handoffs. It is not an active queue. If a historical entry conflicts with the snapshot above or [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md), the current snapshot and canonical priority win.

## In progress / just completed (historical)

**Just completed (living notes; CI sync table above is machine-stale):**

- Baseline **`f13ea190`**: CI **#1933** success. Local Ch1 complete + same-hero journeys passed. Do not re-proof those journeys.
- Origin tip **`1b43aea2`**: GH/Echo Scene Context approaches. CI **#1938** **failure** (run 51914554637) on `v engine`.
- Local unpushed: **`492b0533`** Czech GH labels + `v enginu`; **`ba6831ae`** corridor tracks pin.
- Worker `7333bbc1`: narrowed market-hop WIP (no new SHA). Coordinator independently re-ran related vitest **103/103** and shrine dump still showed Goblin Market travel.
- Worker `7a3dcd51`: no new SHA. Coordinator independently confirmed bell return + reload vault hook.
- Worker `ae5f3e7f`: no new SHA. Coordinator independently confirmed vault kobold combat.
- Worker `628ac706`: no new SHA. Coordinator independently confirmed market prep state.
- Worker `71fc5af3`: no new SHA. Coordinator independently confirmed character `fd381a90-0863-4ae3-981e-61d894b89f31`: shrine, level 6, hp 27/52, not in combat. Flags: `chapter_one_complete`, `caldus_warden_victory_reported`, `green_hand_quest_accepted`. Event log: travel to Bell Warden's Pit; attacks until Bell Warden 0/38 HP; Caldus report; then Green Hand toll ask. Coordinator independently reloaded CS 390×844 Play: heading *Svatyně zapomenutých*; objective *Silence the false tolls*. Echo Ward not complete.
- Worker `8b725847`: pushed `dd62094c` (red-tip gate + governance) and `0c3b6c92` (composer quest-travel chips). Coordinator independently: origin=HEAD `0c3b6c92`; hero unchanged shrine L6; vitest **106/106**; pytest green_ci/red_tip **8 passed**; `textBatch1CsUi` forbids `v engine` and current i18n has `v enginu`; CI **#1939 in_progress** on matching SHA — **not** claimed green. Independent Play reload after push: heading *Svatyně zapomenutých*; objective *Silence the false tolls*; primary ledger/Caldus/vault/survey. Engine still exposes `travel.to_goblin_market`, not on primary or More list.

**In progress:**

- Owner **t727u**. Origin **`1f55f913`** pushed Play/CS/quest/engine progression repair. CI **#1941** in_progress — not green. Saved hero RC T690u: crypt L10, HP 69/94, GH complete, Echo fought. Local uncommitted: Rogue Expertise 6. Do not replay Chapter One. WebView remains a release-claim condition only.
- Public playable alpha **not** claimed. Do not force-push `main`. Do not push while **#1941** is in flight.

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
- **Push / CI (t704u):** Never push while origin-tip `ci.yml` is `pending` / `in_progress`. The old “wait for green forever” rule deadlocks a locally verified repair of a red tip; t704u orders that deadlock repaired while keeping in-flight wait, `pre-commit`, `clean-commit`, `local-repro`, and other safety checks.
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
