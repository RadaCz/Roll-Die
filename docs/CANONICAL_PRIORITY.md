# Canonical priority — active execution list

**This is the only active product queue for `agent/nightly-development`.** It is not a second GDD, release report, or historical chronology. Product truth comes from code and tests; exact-SHA CI is build evidence; physical Telegram and human sessions are separate release evidence.

**Reconciled:** 2026-12-28T22:08Z
**Origin tip:** `34f6447499686bd14468be480209fe57514ba6ce`
**Product worktree before this re-baseline:** `8a3d1958b5d713fd17532e328d0a89acbf0e7166` (7 commits ahead; the re-baseline commit itself is local and not pushed)
**Exact CI:** run **#2031** (`52390342942`) on origin SHA `34f64474`, **in progress**. It is not green and no new push is allowed until it terminates.

## Operating rule

Finish one player-visible, cross-layer slice before selecting another. A slice is complete only when the player can understand the situation, express the intent, receive a truthful engine result on success and failure, see the mechanical consequence, continue, reload the same world, and use the same contract in Czech and English. Targeted tests are evidence, not a substitute for the player path.

Pending CI blocks a push, not safe local product work. Context-sync is bookkeeping, not a product or release gate. Historical documents, `.agent/docs-buffer/**`, old handoffs, sprint files, `ROADMAP.md`, `PROJECT_BRAIN.md`, and `docs/archive/**` cannot set priority.

## Phase 0 — baseline and operating truth (required before new product features)

| Item | Status | Evidence / boundary |
|---|---|---|
| Reconcile active documentation and product state | **active now** | This file is the sole queue; current state/evidence stays in `NIGHTLY_DEVELOPMENT_STATE.md`, `AGENT_CONTEXT.md`, `PROJECT_ALTITUDE_MAP.md`, `DOC_TRUTH_MAP.md`, and `CANONICAL.md`. |
| Preserve the single authoritative engine and persistent state | **done** | Existing engine/API/persistence contracts remain the implementation authority; no second engine or parallel memory system. |
| Context-sync feedback loop | **logic fixed; live listener unverified** | `473d90bf` scopes machine paths and workflow behavior; live `workflow_run` activation after promotion to `main` still requires one exact verification. It must stay quiet and green, or be disabled if it cannot. |
| Dirty local WIP and diagnostics | **protected** | Do not stage or delete user WIP, `.agent/docs-buffer/**`, temporary E2E files, caches, or competitor reference images. |

## Phase 1 — representative player experience (next after this baseline)

| Priority | Player problem | Status / acceptance |
|---|---|---|
| 1 | Whole-path coherence from new character to existing campaign consequences | **next product slice** — use a clean, natural path; no fixture flags, teleport, forced rolls, or god-mode. Prove intent → engine result → UI → persistence/reload → later recall in an existing Chapter One / Green Hand / Echo beat. |
| 2 | Onboarding and orientation | **implemented locally, awaiting push boundary** — identity motivation, tone, humor, and persisted story identity are visible in the existing wizard/character screen. Keep only if exact CI validates it. |
| 3 | Mobile scene/action readability | **repair under CI validation** — short-phone scene stakes must be in the first fold; primary authored actions remain visible and generic actions stay secondary. |
| 4 | Truthful supported mechanics | **open, bounded** — do not present deferred racial traits, Arcane Tradition, unmodeled spells, or unsupported opportunity-attack situations as complete. Either model a player-important mechanic across engine/API/UI/reload/CZ+EN or label it honestly and defer it. |
| 5 | Progression and economy | **partly implemented; product acceptance open** — level-up facts distinguish wizard spellbook, prepared cleric spells, and learned spells; Lite remains free and Normal charges only for delivered paid narration. Verify a complete player-facing level-up and billing/fallback path before expanding scope. |

## What is actually done

- The authoritative engine owns combat, action economy, inventory, equipment, quest state, narration billing boundaries, and persistence; the Director/narrator does not mutate mechanics.
- Chapter One, Green Hand, and Echo Ward content run on the same persistent engine. The nine Chapter One location plates are wired and covered by automated asset-load checks.
- The known combat/inventory P0 family (invalid action spending, bolts, weapon properties, damage types, Spare the Dying, locked-route display, and progression turn sequencing) has targeted regression evidence; it is not a reason to reopen those slices without a new regression.
- Local frontend proof on the current worktree is **137 test files / 1267 tests passed**, plus typecheck and targeted onboarding/action-layout suites. This proves automation, not human acceptance.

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
