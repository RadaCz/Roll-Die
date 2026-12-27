# Rada build queue (inventory 8768b2d9)

**Authority:** Player-facing **detail** (blast radius, sub-slices). **Single priority source (now / blocked-by):** [`docs/CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md). Process history: [`docs/EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md). **Auto-advance:** [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc).

**Tip header:** `7a31a335` — **blocked-by:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) **Phase 1 #1–#4** before **Phase 2 #5** (#6a). CI **#1805** green on harness tip.

**Source transcript:** [Full Rada game feature inventory](8768b2d9) (coordinator chat 2025-12-24). Infra/CI slices are a **secondary lane** after game-facing rows unless they block the gate.

## Standing worker contract (hard — permanent)

Implementation workers on `agent/nightly-development` **must never** self-stop, voluntary HALT, or end a turn idle while **any** open agent item remains in [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) or this inventory (partial, not started, or next numbered row).

- **Only valid stop:** the **caller** explicitly writes **`stop`** (case-insensitive). No other wording authorizes ending the chain.
- **Scope:** blast-radius splits, skills, altitude map, every queue item — **sequential**; **no** pausing for permission, status ack, or “should I continue?”
- **Environment breaks:** diagnose, repair (`ci-fix-only`, harness, gates), and **continue** — **do not** wait on the caller unless AUTONOMIE **ask-only** blocks (destructive ops, secrets).

`AGENT_CONTRACT` HALT gates govern **unsafe commits/edits**, not **open-queue continuation**. Pairs with [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc) § **No autonomous halt**.

**MiniApp RPG mission (standing):** on every item, act as the full dev team toward a quality Telegram Mini App RPG ([`PERMANENT_OPERATING_MODE.md`](PERMANENT_OPERATING_MODE.md) § **Owner standing — product mission**) — understand the whole product, decide for player benefit, finish each part functionally; **not** bulk rewrite or code volume.

**Blast radius (standing policy):** Every **new** row added to this table must include a **Blast radius** cell (files/systems/flows, what could break, test/smaller-slice note). Reference [`docs/agent-skills/blast-radius-map.md`](agent-skills/blast-radius-map.md), [`tools/agent_gates.py`](../tools/agent_gates.py) `SHARED_MODULE_GLOBS`, and [`.cursor/rules/blast-radius-map.mdc`](../.cursor/rules/blast-radius-map.mdc). Items with **large** radius (shared modules, combat engine, journey spine, i18n-wide, E2E matrix-wide) → **split** into sub-rows (`5a`, `5b`, …) or ordered nested bullets **here** before implementation — without duplicating EXECUTION_SEQUENCE order.

## Lane A — Game-facing (execute in order)

| # | Item | Status (tip `edaafd74`) | Ship evidence | Blast radius |
|---|------|-------------------------|---------------|--------------|
| 1 | Combat HUD strip + deck tabs (matrix §1) | **done** | `4cd292fe` | **Retro (med):** `CombatUI`*, fantasy play CSS, deck tab state. Break: wrong tab deck, HUD clip on narrow WebView. Tests: CombatUI vitest (shipped). CI: `frontend`, `regression` if combat selectors shift. |
| 2 | Combat + hub density, End Turn pin, one tap | **done** | `7eb8616f` | **Retro (med):** `CombatUI`, hub/play chrome, submit/action paths. Break: double-tap actions, End Turn off-screen. Tests: CombatUI + submit vitest. CI: `frontend`, combat E2E coupling if pin selectors change. |
| 3 | Inventory rows + slot labels + inline Unequip (photo_52) | **done** | `1c569837` | **Retro (low–med):** `CharacterInventoryPanel`, inventory CSS/i18n slot badges. Break: unequip persist, CS labels. Tests: CharacterInventoryPanel vitest 16/16. CI: `frontend` only unless API equip touched. |
| 4 | Campaign empty state + quest Active badge (photo_4 / photo_51) | **done** | `e4011980` | **Retro (low):** `HomeScreen` campaign empty, `QuestChronicle`/journal modal badge. Break: empty CTA routing, quest status display. Tests: HomeScreen + QuestChronicle vitest. CI: `frontend`; no engine/API. |
| 5 | Responsive WebView combat/hub polish | partial — **execute 5a→5b→5c** | — | **Parent (large):** mobile safe-area, overflow, tap targets across play hub — see sub-rows. Reflection if `sharedPlayUI.tsx`. CI: `frontend` + **`e2e (responsive)`** shard. Human WebView ≠ Playwright. |
| 5a | Combat HUD + composer safe-area / narrow width | **done** | `67b9e843`, `51101c3a` | **Med:** `CombatUI`, `docs/frontend-layout-stacking.md`, play fantasy CSS. Break: clipped HP/deck, composer under Telegram chrome. **Slice first:** combat-only; vitest + one responsive spec. |
| 5b | Hub/home + quiet nav scroll density | **done** | `62721cb8`, `9d720d28` | **Med:** `HomeScreen`/hub shells, 4-tab nav (not matrix #13 five-tab). Break: scroll trap, CTA hidden. Vitest hub screens; avoid EXECUTION_SEQUENCE hub freeze scope creep. |
| 5c | Responsive E2E smoke + WebView checklist pointer | **done** | `1803edc4` + playtest docs | **Low–med:** `frontend/e2e/**` responsive suite, harness validate. Break: matrix misconfig (`blast-radius-map` silent-config). Run `e2e (responsive)` locally before push; #18 remains human acceptance. |
| 6 | Vertical Chapter One → Green Hand → Echo Ward | partial — **execute 6a→6b→6c** | — | **Parent (very large):** journey spine, directors, `app/engine/service.py`, persistence, **all `chapter-one-spine` E2E shards**. Split mandatory; reflection on engine service + chapter-one helpers. |
| 6a | green-hand-handoff: Chapter One → Green Hand playable segment | partial | — | **Large:** journey JSON, scene directors, engine resolvers, save/load. Break: stuck scene, broken flags. Pytest journey/unit; **one** chapter-one-spine shard green before widening. |
| 6b | echo-ward-continuity: Green Hand → Echo Ward segment | not started | — | **Large:** same as 6a + Mara→River regression surface (frozen — regression only). Targeted pytest; dedicated spine shard. |
| 6c | chapter-one-spine-e2e: matrix poll + reload persistence | not started | — | **Large:** `chapter-one-*-helpers.ts`, `run-tests.mjs` if sharded. Break: silent `No tests found`. Harness validate + one matrix job proof per SHA. |
| 7 | Full-product fantasy visual pass | partial — **execute 7a→7b** | — | **Parent (large):** tokens/CSS across many screens; `design/FANTASY_PLAY_VISUAL_SYSTEM.md`. CI: `frontend` + **`e2e (visual)`**. Split by surface to limit churn. |
| 7a | Play + Combat chrome (matrix HUD alignment) | partial | — | **Med–large:** Play/combat components, shared play UI. Break: contrast/regression on combat legibility. Vitest + visual shard subset. |
| 7b | Character + Campaign/Journal fantasy surfaces | partial | — | **Med:** CharacterScreen, campaign/journal modals. Break: inventory/spell chips layout. Screen-level vitest; no engine. |
| 8 | Telegram Stars UX in-app (no prod secrets) | partial | — | **Med:** billing UI components, read-only/mock purchase flows; **avoid** staging `app/api.py` / Alembic unless required. Break: Lite/Normal contract, energy display lies. Pytest billing tests if API touched (`backend-surface` gate). No prod `BOT_TOKEN`/Stars secrets in repo. |
| 10 | Chapter 2 module (when Ch1 locked) | partial | — | **Large (gated):** new journey module, content, encounters — post–Ch1-lock only. Break: Ch1 regression if spine edits overlap. New content tranche + encounter budget gates; **not** until Ch1 CPE lock explicit in STATE. |
| 11 | L6–10 + Adventure 2 situations | not started | — | **Large:** leveling rules, encounter tables, adventure JSON, combat scaling. Break: CR budget, dead encounters. `game-design-standing` registry + pytest slow layer if mechanics new. Slice: **one level band** or **one adventure** per row before full 11. |
| 12 | Open intent through full play loop | partial — **execute 12a→12b** | — | **Parent (very large):** open-intent dispatcher, validators, engine, journal persistence; matrix-wide E2E. **Frozen:** no new OI rooms — extend existing graph only. |
| 12a | OI resolver + journal persist (existing rooms) | partial | — | **Large:** `app/engine/**`, directors (allowlist), no parallel engines. Break: rejected intent mutates world (forbidden). Targeted pytest per intent class. |
| 12b | Full-loop E2E (regression + one journey shard) | not started | — | **Large:** `regression` + coupling specs. Reflection on `chapter-one-complete-ui-helpers.ts`. Do not weaken asserts. |
| 14 | Races/classes beyond MVP | partial — **execute 14a→14b** | — | **Parent (large):** rules data, character wizard, combat features, i18n CS/EN. Break: creation soft-lock, illegal builds. |
| 14a | Data + wizard validation (one tranche) | partial | — | **Med–large:** rules JSON/YAML, `CharacterWizard` — **one** class or race family per landing. Vitest wizard; backend if proficiencies/spells expand. |
| 14b | Combat/feature hooks for new classes | not started | — | **Large:** engine combatant features, spell lists. Pytest combat; `regression` shard if UI combat changes. |
| 15 | Level-up copy/UX | partial | — | **Med:** level-up UI, narrative copy CS/EN, engine XP→level payload. Break: skipped choices, wrong HP/spell slots display. Vitest level-up screen; pytest if level resolver touched. |
| 16 | GDD-complete start→finish spine | partial | — | **Meta (tracking):** not a single build slice — tracks EXECUTION_SEQUENCE + rows 6–12 completion. Blast: any premature “done” claim without human WebView (#18). Update STATUS here only; implement via child rows. |
| 20 | NPC/social without second memory store | partial | — | **Med–large:** NPC dialogue chips, social intents, journal — **no** GEN-1 / second memory store. Break: duplicate memory, OI rejects. Engine + director pytest; UI vitest for social chips. |

**Skipped in agent queue (owner/human or frozen):** #9 monetization model (design), #13 five-tab hub nav (EXECUTION_SEQUENCE freeze), #17 paid beta friend invites (human), #18 human CPE WebView (human), #19 procedural D&D (out of scope).

| # | Blast radius (skipped) |
|---|-------------------------|
| 9 | **N/A (design):** product/pricing doc only — no agent implementation until owner model locked. |
| 13 | **N/A (frozen):** five-tab hub — EXECUTION_SEQUENCE freeze; competitor matrix defers; touching `sharedPlayUI` risks full nav regression. |
| 17 | **N/A (human):** invites/billing prod — secrets + friend flow; agent documents only. |
| 18 | **N/A (human):** Telegram WebView Android+iOS acceptance; Playwright ≠ WebView; pairs with #5c checklist. |
| 19 | **N/A (out of scope):** procedural D&D — excluded per GDD/inventory. |

## Lane B — Infra / CI (after game slice or when gate-red)

| Item | Status | Evidence | Blast radius |
|------|--------|----------|----------------|
| Remove deploy/noise workflows; single `ci.yml` gate | **done** | `3d3f7142` | **Retro (high CI, low product):** `.github/workflows/**`, `ci.yml`. Break: missing jobs, false green/red. Tests: `tests/test_*workflow*` 14 passed. All future pushes hit full matrix. |
| DEPLOYMENT.md sync to manual-only deploy | partial | docs lag | **Low:** `docs/DEPLOYMENT.md` only. Break: owner deploy confusion — not CI. No reflection; land with docs-rules commit. |
| **E2E/harness drift after rename** | **done** on `bf747e24` | CI **51651938810** green | Brittle nav anchor hygiene with #5b (`9d720d28`). |

## Next open agent item

**Phase 2 #5** (Rada **#6a** green-hand-handoff) — **after** **Phase 1 #1–#4** mechanical spine. Parent **#5** closed after 5c. See [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) and [`RENAME_MAP_PLAYER_FACING.md`](RENAME_MAP_PLAYER_FACING.md).