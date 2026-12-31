# Canonical priority — active execution list

**This is the only active product queue for `agent/nightly-development`.** It is not a second GDD, release report, or historical chronology. Product truth comes from code and tests; exact-SHA CI is build evidence; physical Telegram and human sessions are separate release evidence.

**Reconciled:** 2026-12-31 — aligned with [`design/GAME_DIRECTOR_MANDATE.md`](../design/GAME_DIRECTOR_MANDATE.md): Phase 1 representative alpha contracts complete; **Phase 2** is player-fun and living-campaign work on the existing engine (not new process layers).
**Live tip and CI evidence:** read `docs/NIGHTLY_DEVELOPMENT_STATE.md` and verify the exact `head_sha`/run in GitHub Actions. This file is the only active execution list; volatile tip/status text must not be copied here or used as a second queue.

**Re-baseline boundary:** `design/GDD.md` owns product scope and design decisions; `AGENT_CONTRACT.md` owns operating rules; `docs/NIGHTLY_DEVELOPMENT_STATE.md` and `docs/PROJECT_ALTITUDE_MAP.md` own live evidence and risk orientation; `docs/DOC_TRUTH_MAP.md` and `CANONICAL.md` own document roles. `docs/RADA_BUILD_QUEUE.md` is player-facing blast-radius detail only. Its historical or stale “next item” lines never override this list. Archived audits, handoffs, sprint files and `.agent/docs-buffer/**` are history or coordination material, not active priority.

## Operating rule

Finish one player-visible, cross-layer slice before selecting another. A slice is complete only when the player can understand the situation, express the intent, receive a truthful engine result on success and failure, see the mechanical consequence, continue, reload the same world, and use the same contract in Czech and English. Targeted tests are evidence, not a substitute for the player path.

Pending CI blocks a push, not safe local product work. Context-sync is bookkeeping, not a product or release gate. Historical documents, `.agent/docs-buffer/**`, old handoffs, sprint files, `ROADMAP.md`, `PROJECT_BRAIN.md`, and `docs/archive/**` cannot set priority.

## Re-baselined product image

This is the single current classification. A source not listed as an active authority is evidence, detail, coordination, or history; it cannot create a competing next item.

| Classification | Current truth |
|---|---|
| **Done / preserve** | One authoritative engine and persistent world; Chapter One → Green Hand → Echo Ward on the same hero; combat/action economy/inventory/equipment P0 family; 13/13 painted location plates; safe-refuge cleric preparation; wizard spellbook, fighter ASI and rogue Expertise choices without turn consumption; spell effect, class-feature and modeled racial-trait explanations; truthful Lite/Normal narration billing states including fallback, refund, charged and zero-cost outcomes; clean automated journey/reload evidence. |
| **Fix now** | No known internal P0/P1 in the bounded alpha path. **Active coding:** Phase 2 rows below (director mandate). Fix regressions immediately; defer unmodeled SRD catalog until players can use it. |
| **Closed-alpha evidence** | After the product slice is stable: deployed Railway SHA + health/readiness, real `/start` → Mini App URL, Telegram Android/iOS WebView smoke, clean first account, and 2–3 unguided players on one candidate build. These validate release readiness; they do not choose daily coding priority. |
| **Beta / later** | Production-scale paid Normal/Stars and pricing validation, broad SRD catalog, additional campaign chapters and higher-level expansion, and other scale/content work after Lite-first closed-alpha evidence. |
| **Out of scope for this alpha** | Second engine or memory store, generic adventure generator, five-tab/navigation rewrite, HoMM-style grid combat rewrite, copied competitor assets/UI, and historical queue ladders. |
| **Process / historical only** | `docs/archive/**`, old audits/handoffs/sprints, `ROADMAP.md`, `PROJECT_BRAIN.md`, redirect stubs, `.agent/docs-buffer/**`, machine-maintained context, and stale “next item” prose in `RADA_BUILD_QUEUE.md`. `RADA_BUILD_QUEUE.md` remains blast-radius detail only. |

### Re-baseline checks

- **Reviewed for role and conflict:** `AGENTS.md`, `design/GDD.md`, `AGENT_CONTRACT.md`, `docs/RULESET_AUTHORITY.md`, `CANONICAL.md`, `docs/DOC_TRUTH_MAP.md`, `docs/AGENT_CONTEXT.md`, `docs/PROJECT_ALTITUDE_MAP.md`, `docs/NIGHTLY_DEVELOPMENT_STATE.md`, `docs/RADA_BUILD_QUEUE.md`, scoped gameplay/UI/deployment SOTs, CI/context-sync workflows, and the historical archive/index.
- **Resolved authority conflict:** `CANONICAL_PRIORITY.md` is the only “what next” source. `RADA_BUILD_QUEUE.md`, old execution ladders, handoffs, sprint files, and docs-buffer are explicitly detail/history and cannot reorder work.
- **Preserved durable lessons:** keep one engine and one persistent state; never let narrator text imply an unmodeled mechanic; invalid actions must not spend economy/history; every player-facing mechanic needs success/failure, reload, CZ/EN and UI truth; automated E2E is not Telegram or human acceptance; context-sync is bookkeeping, not a product gate.
- **Current evidence boundary:** targeted intent/consequence proof is 293/293 locally. Railway runtime SHA, real Mini App URL, physical WebView and independent-player evidence remain unverified and are not represented as done; exact CI evidence is maintained in `docs/NIGHTLY_DEVELOPMENT_STATE.md` and GitHub Actions.

## Phase 0 — baseline and operating truth (required before new product features)

| Item | Status | Evidence / boundary |
|---|---|---|
| Reconcile active documentation and product state | **done** | The active roles, GDD scope, state/evidence, queue detail, and historical boundaries were reviewed together; this file remains the sole execution list. |
| Preserve the single authoritative engine and persistent state | **done** | Existing engine/API/persistence contracts remain the implementation authority; no second engine or parallel memory system. |
| Context-sync feedback loop | **closed / verified** | `079cfc52` covers the workflow's three `GH_TOKEN` exports, `df4d46cf` accepts the current context-table format, and `ecaec07c` removes automatic completion→dispatch looping. Exact CI **#2052** on that SHA and the later branch proof **#2056** were green. Keep it manual/bookkeeping-only; do not make it a product gate. |
| Dirty local WIP and diagnostics | **protected** | Do not stage or delete user WIP, `.agent/docs-buffer/**`, temporary E2E files, caches, or competitor reference images. |

## Phase 1 — representative player experience (next after this baseline)

| Priority | Player problem | Status / acceptance |
|---|---|---|
| 1 | Whole-path coherence from new character to existing campaign consequences | **automated path verified; human/WebView open** — exact CI #2034 passed the clean same-hero journey (the clean-first-run test makes no `/__e2e/` mutation calls) through Chapter One → Green Hand → Echo Ward with reload and persisted consequences. Do not call this human acceptance. |
| 2 | Onboarding and orientation | **implemented and CI-validated** — identity motivation, tone, humor, persisted story identity, and a bounded first Lite narration cue share one contract in `1868d775`, covered by exact CI #2033. |
| 3 | Mobile scene/action readability | **implemented and CI-validated** — the immediate risk stays in the first fold on short phones; primary authored actions remain visible and generic actions stay secondary in `34ba4d00`. |
| 4 | Truthful supported mechanics | **automated alpha contract complete; human/WebView open** — deferred class features and racial traits are surfaced honestly, modeled racial traits have player-readable explanations, supported cleric preparation is a real safe-refuge choice, and valid level-up choices avoid consuming a turn. Unmodeled spells, Arcane Tradition and unsupported situations remain explicitly labeled/deferred rather than presented as complete. |
| 5 | Progression and economy | **automated acceptance complete; human/WebView open** — level-up facts distinguish wizard spellbook, prepared cleric spells, and learned spells; cleric preparation and wizard/ASI/Expertise choices now preserve turn economy; Lite remains free; Normal charges delivered paid narration, including accepted `narrative_only` story moments, while rejected/clarification/no-op responses remain free and fallback refunds the hold. Exact CI #2068 covered the wizard path and #2066 covered billing; remaining evidence is a clean live player pass. |

## Phase 2 — director mandate (backlog inventory — not spawn order)

**Execution:** per [`design/GAME_DIRECTOR_MANDATE.md`](../design/GAME_DIRECTOR_MANDATE.md) — play local Mini App as unknown hero → worst gap → one integrated fix → play verify. Rows below are **inventory**, not a checklist to march `#1 → #5`. Rada detail: [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md).

Finish **one integrated slice** across engine, directors, API, UI, persistence, and CS/EN before the next **play-discovered** gap.

| Priority | Player problem | Status / acceptance |
|---|---|---|
| 1 | **Unauthored but realizable intents** on the existing campaign graph (look, brief manipulate/social, class-appropriate tactics) via Open Intent + engine — not narration fiction | **open** — Lite binds to real `interaction_id` or honest clarification; invalid input spends nothing |
| 2 | **Green Hand handoff coherence** — quest/journal/objective truth from Chapter One exit through Moonbroken Landing (Rada **#6a**) | **open** — same hero; reload-stable flags; Quest vs Play timeline agree |
| 3 | **Class-distinct play** in one shared campaign — Fighter/Rogue/Cleric/Wizard feel different in fight, scout, social, magic | **open** — bounded scenes; no second engine |
| 4 | **Mobile fantasy readability** — first fold shows situation + risk + honest chips; journal does not hide the scene on 390×844 | **open / bounded** — presentation layer unless engine fact is wrong |
| 5 | **Closed-alpha release evidence** | **human / ops** — Railway SHA, real Mini App URL, Telegram WebView, 2–3 unguided players; does not block Phase 2 coding |

## What is actually done

- The authoritative engine owns combat, action economy, inventory, equipment, quest state, narration billing boundaries, and persistence; the Director/narrator does not mutate mechanics.
- Chapter One, Green Hand, and Echo Ward content run on the same persistent engine. The nine Chapter One location plates are wired and covered by automated asset-load checks.
- The known combat/inventory P0 family (invalid action spending, bolts, weapon properties, damage types, Spare the Dying, locked-route display, and progression turn sequencing) has targeted regression evidence; it is not a reason to reopen those slices without a new regression.
- Safe-refuge spell preparation is now a modeled player choice for supported clerics: the same contract is exposed by intent, engine/API facts, mobile UI, persistence/reload, and CZ/EN tests; invalid choices do not spend a turn.
- Valid wizard spellbook, ASI and rogue Expertise choices are configuration decisions rather than gameplay turns; engine, API counter behavior, and the real Mini App reload path now preserve `turn_count`.
- Local frontend proof on the current worktree is **137 test files / 1283 tests passed**, plus typecheck, production build, and the clean-path evidence above. This proves automation, not human acceptance.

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
