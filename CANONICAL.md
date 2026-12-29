# CANONICAL.md — which document owns which topic

**Updated:** 2026-12-29 (active product/documentation re-baseline reviewed against GDD, live state, queue detail and history).
**Hierarchy:** code + exact-SHA CI are implementation/build truth. [`design/GDD.md`](design/GDD.md) owns product vision and scope. [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) is the only active execution list. [`docs/NIGHTLY_DEVELOPMENT_STATE.md`](docs/NIGHTLY_DEVELOPMENT_STATE.md) records current tip, CI and evidence; this file only names roles.

## 1) One source per topic

| Topic | Canonical source |
|-------|------------------|
| Vision, scope, content map, development order | [`design/GDD.md`](design/GDD.md) |
| How to run and build | [`README.md`](README.md) |
| Milestone timeline | [`docs/HISTORY_INDEX.md`](docs/HISTORY_INDEX.md) (chronology only); `ROADMAP.md` is orientation/history, not queue |
| Orientation index | `PROJECT_BRAIN.md` is orientation only, not queue |
| 40k-foot orientation | [`docs/PROJECT_ALTITUDE_MAP.md`](docs/PROJECT_ALTITUDE_MAP.md) |
| What runs **now** (queue SOT) | [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) |
| Live tip, CI, handoff (no duplicate queue order) | [`docs/NIGHTLY_DEVELOPMENT_STATE.md`](docs/NIGHTLY_DEVELOPMENT_STATE.md) |
| Active execution order | [`docs/CANONICAL_PRIORITY.md`](docs/CANONICAL_PRIORITY.md) only |
| Player-facing blast-radius detail | [`docs/RADA_BUILD_QUEUE.md`](docs/RADA_BUILD_QUEUE.md) — detail only; its next-item text is not executable priority |
| Blast-radius / operating detail | [`AGENT_CONTRACT.md`](AGENT_CONTRACT.md) and scoped rules; historical queue appendices cannot set priority |
| Process / ladder history | [`docs/archive/historical/EXECUTION_SEQUENCE.md`](docs/archive/historical/EXECUTION_SEQUENCE.md) (stub: `docs/EXECUTION_SEQUENCE.md`) |
| MERGED 1–10 detail (historical) | [`docs/archive/historical/MERGED_WORK_QUEUE.md`](docs/archive/historical/MERGED_WORK_QUEUE.md) |
| Player polish plan (not queue) | [`docs/POLISH_PLAN.md`](docs/POLISH_PLAN.md) |
| Run log | [`docs/NIGHTLY_DEVELOPMENT_LOG.md`](docs/NIGHTLY_DEVELOPMENT_LOG.md) |
| Product bible (outside docs/) | [`design/GDD.md`](design/GDD.md) |
| Agent operating rules | [`AGENTS.md`](AGENTS.md) |
| Living vs historical docs | [`docs/DOC_TRUTH_MAP.md`](docs/DOC_TRUTH_MAP.md) |
| Architecture and turn transaction | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Engine rules as implemented | `app/engine/*` (prose in [`docs/ENGINE.md`](docs/ENGINE.md) is secondary) |
| Player loop | [`docs/CORE_LOOP.md`](docs/CORE_LOOP.md) |
| Billing words (Adventure Mana vs spell slots) | This file §2, then [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Open Intent contract (rooms frozen) | [`docs/OPEN_INTENT_GAMEPLAY_ROADMAP.md`](docs/OPEN_INTENT_GAMEPLAY_ROADMAP.md) |
| Closed alpha / phone QA | [`docs/CLOSED_ALPHA_PLAYTEST_NOTES.md`](docs/CLOSED_ALPHA_PLAYTEST_NOTES.md), [`docs/TELEGRAM_PHONE_QA.md`](docs/TELEGRAM_PHONE_QA.md) |
| Privacy | [`docs/PRIVACY_AND_DATA.md`](docs/PRIVACY_AND_DATA.md) |
| Decisions | [`DECISIONS.md`](DECISIONS.md) |
| Chronology | [`docs/HISTORY_INDEX.md`](docs/HISTORY_INDEX.md) |
| Cloud agent safety | [`docs/NIGHTLY_CLOUD_AGENT_SETUP.md`](docs/NIGHTLY_CLOUD_AGENT_SETUP.md) |
| Deploy, staging, agent local test workflow | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) |

`docs/SPRINT_*`, old acceptance packs, [`docs/MASTER_PLAN_STATUS.md`](docs/MASTER_PLAN_STATUS.md), `ROADMAP.md`, `PROJECT_BRAIN.md`, old handoffs, and bodies under [`docs/archive/historical/`](docs/archive/historical/) are **historical or orientation-only**. Do not take product order from them. `.agent/docs-buffer/**` is machine/coordination material and is never product authority.

## 2) Contested terms

| Term | Meaning | Not this |
|------|---------|----------|
| **Adventure Mana / ⚡** (`users.energy_tenths`) | Narrator billing credits. Lite is free. Normal debits only when paid narration is delivered. | Spell fuel. Hit points. |
| **Spellcasting** | Spell slots only. | Adventure Mana. `CharacterState.mana`. |

`CharacterState.mana` still exists in code as a legacy field. It does not cast spells and it is not Adventure Mana. Do not delete the player-facing Mana wording in README to “clean this up.”

## 3) Hybrid combat

Evaluate only. The owner cancelled implementation. Do not build a second combat UI or a second resolver. The note in the GDD is the design record.

## 4) Update rule

Update this file in the same commit when the canonical owner of a topic changes, or when the meanings in §2 change. Do not copy vision or the development order into this file.
