# Agent context (shared session memory)

**Single writer:** one worker or parent coordinator at a time. No parallel edits. Subagents do not inherit main-chat history — **this file is the stand-in.**

**How to update:** Read this file **first** in every session; do substantive work; if you are the sole writer, refresh **Last updated**, tip/CI, in-progress, and queue snapshot **at session end** (same turn when possible). Parent refreshes after milestones and after each Task handoff merge. Acquire [`sot-single-editor.mdc`](../.cursor/rules/sot-single-editor.mdc) lock before editing.

---

## Last updated / tip / CI

| Field | Value |
|-------|--------|
| **Last updated (UTC)** | 2025-12-24T21:30Z |
| **origin tip (`agent/nightly-development`)** | *(pushing)* — local HEAD **`a264eaf8`** (`docs-rules: Phase 0 #1-#5`) on **`e98ed2c3`** combat |
| **local HEAD** | **`a264eaf8`** — Phase 0 landed; **`e98ed2c3`** combat beats below |
| **CI (`ci.yml`)** | Run **#1802** — `head_sha` **`d38995789257b04b9866ffc4a70f932fe48f26c6`** — **success** (owner override ci-as-truth). Next run: poll after push. |
| **Owner commit gate** | **Lifted** — Phase 0 docs-rules + combat push authorized this session. |

Poll: `gh run list --branch agent/nightly-development --workflow ci.yml --limit 3 --json number,headSha,status,conclusion`

Detail history: [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) · compressed map: [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md)

---

## Process violation (record)

**`d3899578` was pushed to `origin/agent/nightly-development` before Phase 0 process gate completed**, despite owner standing **process-before-engine**. Remediation **landed locally** as Phase 0 **#1–#5** docs-rules batch (this session); combat **`e98ed2c3`** pushes with it.

---

## Program summary (Roll&Die / Doupě Draka)

- **Product:** Telegram Mini App SRD 5.1 adventure — **engine-first**, Open Intent on **existing** rooms, Complete Player Experience (GDD CPE mode).
- **Branch:** `agent/nightly-development` only for agent commits; `main` = owner promote + Railway.
- **Queue authority:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — **Phase 0** (blocking) + **four product phases**, each **#1…#n**. Cite **`Phase N #k`**.
- **Phase order:** **0** process → **1** engine (**#1–#4**) → **2** core loop → **3** platform → **4** proof & human WebView (**Phase 4 #8**).
- **Now running (CANONICAL one-liner):** **Phase 0** landed (docs-rules); **Phase 1 #2** engine spine active; combat beats on tip after push.

---

## Canonical queue snapshot (top actionable)

| Cite | Item | Status |
|------|------|--------|
| **Phase 0 #1–#5** | Process & agent reliability | **landed** (docs-rules commit this session) |
| **Phase 1 #1** | Persistence — GH/EW flags | on origin (`d3899578`) | Alembic/backfill still open |
| **Phase 1 #2** | Engine — combat resolver + tactics | **active** | `e98ed2c3` combat_beat_focus; pytest **44 passed** local |
| **Phase 1 #3** | Combat beats → CombatMoment | on stack `e98ed2c3` | pushed with this batch |
| cross | CI on new tip | **poll after push** | — |
| cross | Stability gate on red tip | standing | `stability-gate --working-tree` if origin CI red |
| **Phase 2 #5** | Green Hand content | queued | Behind Phase 1 spine |

---

## In progress / just completed

**Just completed (this session):**

- **Phase 0 #1–#5** — spawn validation, SOT locks, AGENTS bootstrap, single-writer AGENT_CONTEXT, coordinator spawn discipline.
- **`e98ed2c3`** — `engine(combat): attach combat_beat_focus on finalized turns` (pytest 44 passed).

**In progress:**

- Push batch + CI poll on new tip.

---

## Known bug classes (watch / trace data path)

| Class | Symptom / notes | Layer hint |
|-------|-----------------|------------|
| **Poison Spray / counter-attack chip timing** | Rider chip vs foe riposte / animation order | Engine beat → stream → CombatUI |
| **Goblin 7 HP death before chip render** | Death before player sees chip when save-fail pinned | persistence → API → stream → DOM |
| **Riposte / lastCombatBeat** | Spell chips after foe riposte | `finalize_turn_resolution` → `lastCombatBeat` |

**Rule:** Repeated same failure class → trace **engine → persistence → API → stream → React combatant** with evidence before harness-only tweaks.

---

## Standing rules (operators)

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