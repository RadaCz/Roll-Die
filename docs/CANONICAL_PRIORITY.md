# Canonical priority — active execution list

**This is the only active product queue for `agent/nightly-development`.** It is not a second GDD, release report, or historical chronology. Product truth comes from code and tests; exact-SHA CI is build evidence; physical Telegram and human sessions are separate release evidence.

**Reconciled:** 2026-12-29 — active docs, GDD, state/evidence, queue detail and historical role boundaries reviewed together.
**Latest pushed tip:** `49c72691` (level-up choices kept outside turn economy with Mini App reload proof; exact product CI result pending)
**Current branch tip:** Git HEAD and `origin/agent/nightly-development` are authoritative; this docs-only snapshot does not self-chase its own commit SHA.
**Last exact green proof:** run **#2054** (`52473185543`) on `abca2aff82ed916ecf5e59b5d3e201ef83479f5d`, **success**. Product tip `49c72691` is pushed and awaiting its own exact CI result. These are build proofs, not Telegram or human acceptance.

**Re-baseline boundary:** `design/GDD.md` owns product scope and design decisions; `AGENT_CONTRACT.md` owns operating rules; `docs/NIGHTLY_DEVELOPMENT_STATE.md` and `docs/PROJECT_ALTITUDE_MAP.md` own live evidence and risk orientation; `docs/DOC_TRUTH_MAP.md` and `CANONICAL.md` own document roles. `docs/RADA_BUILD_QUEUE.md` is player-facing blast-radius detail only. Its historical or stale “next item” lines never override this list. Archived audits, handoffs, sprint files and `.agent/docs-buffer/**` are history or coordination material, not active priority.

## Operating rule

Finish one player-visible, cross-layer slice before selecting another. A slice is complete only when the player can understand the situation, express the intent, receive a truthful engine result on success and failure, see the mechanical consequence, continue, reload the same world, and use the same contract in Czech and English. Targeted tests are evidence, not a substitute for the player path.

Pending CI blocks a push, not safe local product work. Context-sync is bookkeeping, not a product or release gate. Historical documents, `.agent/docs-buffer/**`, old handoffs, sprint files, `ROADMAP.md`, `PROJECT_BRAIN.md`, and `docs/archive/**` cannot set priority.

## Phase 0 — baseline and operating truth (required before new product features)

| Item | Status | Evidence / boundary |
|---|---|---|
| Reconcile active documentation and product state | **done** | The active roles, GDD scope, state/evidence, queue detail, and historical boundaries were reviewed together; this file remains the sole execution list. |
| Preserve the single authoritative engine and persistent state | **done** | Existing engine/API/persistence contracts remain the implementation authority; no second engine or parallel memory system. |
| Context-sync feedback loop | **closed / verified** | `079cfc52` covers the workflow's three `GH_TOKEN` exports and `df4d46cf` makes the live-tip parser accept the current context-table format. `ecaec07c` removes automatic completion→dispatch looping; exact CI **#2052** on that SHA is green. The workflow ignores machine-only paths in product CI. Keep it manual/bookkeeping-only; do not make it a product gate. |
| Dirty local WIP and diagnostics | **protected** | Do not stage or delete user WIP, `.agent/docs-buffer/**`, temporary E2E files, caches, or competitor reference images. |

## Phase 1 — representative player experience (next after this baseline)

| Priority | Player problem | Status / acceptance |
|---|---|---|
| 1 | Whole-path coherence from new character to existing campaign consequences | **automated path verified; human/WebView open** — exact CI #2034 passed the clean same-hero journey (the clean-first-run test makes no `/__e2e/` mutation calls) through Chapter One → Green Hand → Echo Ward with reload and persisted consequences. Do not call this human acceptance. |
| 2 | Onboarding and orientation | **implemented and CI-validated** — identity motivation, tone, humor, persisted story identity, and a bounded first Lite narration cue share one contract in `1868d775`, covered by exact CI #2033. |
| 3 | Mobile scene/action readability | **implemented and CI-validated** — the immediate risk stays in the first fold on short phones; primary authored actions remain visible and generic actions stay secondary in `34ba4d00`. |
| 4 | Truthful supported mechanics | **open, bounded** — deferred class features are surfaced honestly in the level-up UI in CZ/EN, supported cleric preparation is a real safe-refuge choice, and valid level-up choices now avoid consuming a turn. Do not present deferred racial traits, Arcane Tradition, unmodeled spells, or unsupported opportunity-attack situations as complete. Either model a player-important mechanic across engine/API/UI/reload/CZ+EN or label it honestly and defer it. |
| 5 | Progression and economy | **partly implemented; product acceptance open** — level-up facts distinguish wizard spellbook, prepared cleric spells, and learned spells; cleric preparation and wizard/ASI/Expertise choices now preserve turn economy; Lite remains free and Normal charges only for delivered paid narration. The complete player-facing level-up and billing/fallback path still needs one integrated acceptance pass. |

## What is actually done

- The authoritative engine owns combat, action economy, inventory, equipment, quest state, narration billing boundaries, and persistence; the Director/narrator does not mutate mechanics.
- Chapter One, Green Hand, and Echo Ward content run on the same persistent engine. The nine Chapter One location plates are wired and covered by automated asset-load checks.
- The known combat/inventory P0 family (invalid action spending, bolts, weapon properties, damage types, Spare the Dying, locked-route display, and progression turn sequencing) has targeted regression evidence; it is not a reason to reopen those slices without a new regression.
- Safe-refuge spell preparation is now a modeled player choice for supported clerics: the same contract is exposed by intent, engine/API facts, mobile UI, persistence/reload, and CZ/EN tests; invalid choices do not spend a turn.
- Valid wizard spellbook, ASI and rogue Expertise choices are configuration decisions rather than gameplay turns; engine, API counter behavior, and the real Mini App reload path now preserve `turn_count`.
- Local frontend proof on the current worktree is **137 test files / 1277 tests passed**, plus typecheck, production build, and the clean-path evidence above. This proves automation, not human acceptance.

## Representative closed-alpha gate

The product is a **technically strong pre-release / closed-alpha candidate**, not a publicly validated alpha. The remaining release evidence is:

1. exact deployed Railway SHA and health/readiness proof;
2. `/start` → Mini App with the real `MINI_APP_URL`;
3. Telegram Android and iOS WebView smoke, including safe-area, reload, auth, and mobile interaction;
4. two or three unguided players on the same candidate build, with observations and fixes;
5. a clean first account path without fixture flags or manual state injection.

These are release-evidence gates, not reasons to stop local coding on known product gaps.

## Beta-only / later campaign / out of scope

- Paid Normal at production scale, real Stars/payment operations, Pro tier, and pricing validation belong after Lite-first closed-alpha proof and provider/runtime evidence.
- Chapter Two, L6–10 expansion, broad SRD catalog completion, a generic adventure generator, a second engine, a second memory store, a five-tab navigation rewrite, and a HoMM hex-grid combat rewrite are outside the current alpha slice. They may return only through an explicit product decision, not historical queue text.
- Competitor screenshots are visual references only; no competitor assets or copied UI are product scope.

## Historical and process classification

- `docs/archive/historical/**`, sprint documents, old audits, old handoffs, `ROADMAP.md`, `PROJECT_BRAIN.md`, and redirect stubs preserve history or orientation only.
- `.agent/docs-buffer/**` and machine-maintained context files are coordination artifacts, not product authority.
- `docs/DOC_TRUTH_MAP.md`, `CANONICAL.md`, `design/GDD.md`, `AGENT_CONTRACT.md`, and scoped rules/SOT documents define roles and constraints; they do not create an alternate queue.

## Selection rule after each slice

Re-read this file and the current state evidence. Choose the highest player-impact item still marked **open**, finish it across the affected layers, and record only the resulting evidence in the existing authority files. Do not return to a resolved item, create a parallel roadmap, or turn a warning/test harness detail into a product priority.
