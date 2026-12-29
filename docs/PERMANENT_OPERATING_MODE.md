# Permanent operating mode (parent + workers)

**Short SOT** — ties process architecture on `agent/nightly-development`. **Queue order** remains [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) only; this doc is **how** parent and workers run, not *what* to build next.

**Last updated:** 2025-12-24T22:10Z · **origin tip:** `7a31a335` (refresh in session)

---

## 1. Shared memory — `AGENT_CONTEXT`

| Role | Rule |
|------|------|
| **File** | [`docs/AGENT_CONTEXT.md`](AGENT_CONTEXT.md) — tip/CI, in-progress, bug classes, queue snapshot, owner gates |
| **Read order** | [`.cursor/rules/main-agent-context.mdc`](../.cursor/rules/main-agent-context.mdc): AGENT_CONTEXT → altitude map → CANONICAL (**Phase 0** first) → GDD before product/code |
| **Writers** | **One editor** at a time; coordinator refreshes after milestones and Task handoff merge |
| **Workers** | No parent chat history — **read AGENT_CONTEXT first**; parent pastes excerpt into spawn prompt |

Detail history: [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md). Compressed risk: [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md).

---

## 2. Parent spawn gate (template + validators)

| Step | Action |
|------|--------|
| Template | [`docs/agent-skills/spawn-worker-prompt-template.md`](agent-skills/spawn-worker-prompt-template.md) or [`.cursor/prompts/nightly-worker.md`](../.cursor/prompts/nightly-worker.md) |
| Rule | [`.cursor/rules/task-spawn-require-prompt.mdc`](../.cursor/rules/task-spawn-require-prompt.mdc) |
| Validate | `python tools/validate_spawn_prompt.py` **then** `python tools/validate_coordinator_task.py` — both exit **0** before `CallDynamicTool` → `Task` |
| Shape | Goal · tip SHA · SOT forbidden · AGENT_CONTEXT excerpt · HANDOFF return · `## Prior worker handoff` |

**HALT** on empty, &lt;120 chars, or missing sections.

---

## 3. Single-writer SOT locks

| Piece | Location |
|-------|----------|
| Tool | `tools/sot_editor_lock.py` (`acquire` / `release` / `status` / `check-staged`) |
| Rule | [`.cursor/rules/sot-single-editor.mdc`](../.cursor/rules/sot-single-editor.mdc) |
| Paths | `CANONICAL_PRIORITY`, `AGENT_CONTEXT`, `NIGHTLY_DEVELOPMENT_STATE`, `RADA_BUILD_QUEUE` headers |
| Coordinator | Acquire before worker touches SOT; **release after** handoff merge — [`.cursor/rules/coordinator-workflow.mdc`](../.cursor/rules/coordinator-workflow.mdc) |
| Pre-commit | `python tools/agent_gates.py pre-commit` → `check-staged` on guarded paths |

---

## 4. Worker bootstrap (before first code edit)

Ordered checklist in [`AGENTS.md`](../AGENTS.md) **Worker bootstrap**:

1. `AGENT_CONTEXT` — tip, gates, violations, in-progress  
2. `PROJECT_ALTITUDE_MAP` — alive/dead/risk; refresh if stale  
3. `CANONICAL_PRIORITY` — **Phase 0** rows before **Phase 1 #1+** when gate active  
4. **Blast radius** + **pre-action reflection** on SHARED paths (`tools/agent_gates.py`)  
5. **`stability-gate --working-tree`** if origin tip CI is red  

**On relevance:** load mirrors under `.cursor/rules/` and skills in [`docs/agent-skills/`](agent-skills/) — index in [`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md) §10 + [`docs/agent-skills/README.md`](agent-skills/README.md).

| Topic | Pointer |
|-------|---------|
| Map | [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) + [`project-altitude-map.mdc`](../.cursor/rules/project-altitude-map.mdc) |
| Blast radius | [`.cursor/rules/blast-radius-map.mdc`](../.cursor/rules/blast-radius-map.mdc) · [`docs/agent-skills/blast-radius-map.md`](agent-skills/blast-radius-map.md) |
| Reflection | [`.cursor/rules/pre-action-reflection.mdc`](../.cursor/rules/pre-action-reflection.mdc) · [`docs/agent-skills/pre-action-reflection.md`](agent-skills/pre-action-reflection.md) |
| Gates | [`.cursor/rules/agent-hard-gates.mdc`](../.cursor/rules/agent-hard-gates.mdc) |

Handoff **must cite** which bootstrap steps completed.

---

## 5. Resume + handoff chaining

| Rule | Source |
|------|--------|
| No blank / one-line Task | [`.cursor/rules/subagent-model.mdc`](../.cursor/rules/subagent-model.mdc) · **Phase 0 #5** |
| Prefer `resume` + agent id | Same session only if HANDOFF + AGENT_CONTEXT current |
| Fresh spawn | Full prompt + `## Prior worker handoff` (seven sections) |
| Coordinator capstone | [`.cursor/rules/coordinator-handoff.mdc`](../.cursor/rules/coordinator-handoff.mdc) · [`HANDOFF_TEMPLATE.md`](HANDOFF_TEMPLATE.md) |
| Sequential | **One** `Task` at a time — [`.cursor/rules/coordinator-workflow.mdc`](../.cursor/rules/coordinator-workflow.mdc) |

---

## 6. CI evidence sync — no automatic worker dispatch

| Piece | Location |
|-------|----------|
| Rule | [`.cursor/rules/ci-context-watcher.mdc`](../.cursor/rules/ci-context-watcher.mdc) |
| Queue | [`docs/CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) only |
| Sync | Manual `tools/sync_agent_context_ci.py`; no GitHub workflow or automatic dispatch |
| AGENT_CONTEXT | CI row refreshed locally when exact-SHA evidence is requested |

The old `.agent/ci_dispatch.json` and prompt buffer are historical coordination
artifacts. A pending value must not halt a valid task or choose the next product
item. The coordinator follows the canonical priority and the existing
single-writer/model rules directly.

---

## 7. No autonomous halt (reference only — do not duplicate prose)

Standing contract lives in:

- [`docs/RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) § **Standing worker contract (hard — permanent)**
- [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc)
- [`docs/AGENT_CONTEXT.md`](AGENT_CONTEXT.md) **Standing rules**

Workers continue the numbered inventory / CANONICAL chain until **caller `stop`**, hard external blocker, or context limit with handoff (next item id + tip SHA).

---

## 7.1 No push until origin tip CI green (hard — owner)

**NEVER** push to `origin/agent/nightly-development` until the **`ci.yml`** test gate is **success** on the **current origin tip** `head_sha` (ci-as-truth: run # + matching SHA). If that run is **pending** or **in_progress**, **wait** for completion before the **next** push. Continue local commits and queue execution; only **push** is gated. Canonical mirror: [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc) § **No push until origin tip CI green** · [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) standing contract.

---

## 8. Authority stack (one line)

`AGENTS.md` → `GDD.md` → `AGENT_CONTRACT.md` → **CANONICAL Phase N #k** → code/CI. Historical ladders: [`docs/EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §2 **history only** — not live queue (**Phase 0 #4 partial**).

---

## Parent session flow (compressed)

```text
Read AGENT_CONTEXT + altitude map + CANONICAL
→ acquire SOT locks if worker will touch queue files
→ fill spawn-worker-prompt-template.md
→ validate_spawn_prompt + validate_coordinator_task (exit 0)
→ CallDynamicTool Task (one worker, model explicit)
→ merge seven-section HANDOFF + refresh AGENT_CONTEXT
→ release SOT locks
→ emit coordinator seven-section handoff before turn end
```

---

## Design audit (binding contract)

| Design element | Status |
|----------------|--------|
| Parent spawn prompt gate + fixed template | **Present** — template, `validate_spawn_prompt.py`, `task-spawn-require-prompt.mdc` HALT |
| Single-writer lock on queue/SOT files | **Present** — `sot_editor_lock.py`, `sot-single-editor.mdc`, coordinator acquire/release |
| Blast radius assessment before edits | **Present** — bootstrap step 4, RADA blast policy, `blast-radius-map` skill + rule |
| Skills selection | **Present** — AGENTS bootstrap step 6, AGENT_CONTRACT §10, `agent-skills/README.md` |
| Map of elements (`PROJECT_ALTITUDE_MAP`) | **Present** — bootstrap step 2, `project-altitude-map.mdc` |
| No-self-stop rule | **Present** — reference only in this doc §7; authority in RADA_BUILD_QUEUE + `build-queue-auto-advance.mdc` |
| Bootstrap + resume/handoff | **Present** — AGENTS checklist, `subagent-model` resume table, HANDOFF_TEMPLATE, coordinator-workflow |

**Out of band (not blocking operating mode):** EXECUTION_SEQUENCE §1 legacy “sole authority” prose — queue lives in CANONICAL **Phase N #k** only.

---

**Pairs with:** [`CI_AND_QUEUE_FOUNDATION.md`](CI_AND_QUEUE_FOUNDATION.md) · [`NIGHTLY_CLOUD_AGENT_SETUP.md`](NIGHTLY_CLOUD_AGENT_SETUP.md) §4.2 (historical dispatch bridge; not active queue authority).
