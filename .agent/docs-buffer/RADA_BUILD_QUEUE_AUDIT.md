# Rada build queue — stash + audits + blast radius (2025-12-24)

**Tip verified:** `e4011980` (local = `origin/agent/nightly-development`).  
**Canonical queue SOT:** [`docs/RADA_BUILD_QUEUE.md`](../docs/RADA_BUILD_QUEUE.md) — table includes **Blast radius** column + standing policy for future rows.

## Stash `wip-inventory-labels`

| Check | Result |
|-------|--------|
| Stash vs `1c569837` | Same four files; tip adds list layout CSS, vitest inline unequip + Czech slot badges |
| Action | **Absorbed** — no separate stash commit; safe to `git stash drop stash@{0}` after tip push |
| Missing from stash | None — stash was strict subset of shipped #3 |

## Self-audit (session → tip)

| Row | Shipped SHA | Local proof |
|-----|-------------|-------------|
| #1 HUD deck | `4cd292fe` | CombatUI vitest |
| #2 hub density | `7eb8616f` | CombatUI vitest + submit tests |
| #3 inventory | `1c569837` | CharacterInventoryPanel vitest 16/16 |
| CI prune (Lane B) | `3d3f7142` | pytest workflow contracts 14 passed |
| #4 campaign/quest | `e4011980` | HomeScreen + QuestChronicle vitest |

## Missing-items (agent queue vs inventory 8768b2d9)

- **Done on tip:** #1–#4, Lane B workflow prune (`3d3f7142`), `build-queue-auto-advance.mdc`, `docs/RADA_BUILD_QUEUE.md` baseline
- **Open (agent):** #5a–5c, #6a–6c, #7a–7b, #8, #10, #11 (slice per landing), #12a–12b, #14a–14b, #15, #20; meta #16 tracks spine
- **Excluded:** #9, #13, #17–#19 (see skipped table in queue doc)
- **Added this audit:** per-item blast radius + splits for large rows (#5, #6, #7, #12, #14)
- **CI green on `e4011980`:** not verified this docs-only pass (no push)

---

## Per-item blast radius (full prose)

Reference: [`docs/agent-skills/blast-radius-map.md`](../docs/agent-skills/blast-radius-map.md), [`design/COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md), [`docs/frontend-layout-stacking.md`](../docs/frontend-layout-stacking.md), [`docs/GAMEPLAY_CONTRACTS_V1.md`](../docs/GAMEPLAY_CONTRACTS_V1.md).

### Lane A — done (retrospective)

#### #1 Combat HUD strip + deck tabs (`4cd292fe`)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `frontend` Combat/play HUD components, fantasy CSS tokens, combat deck tab state (matrix §1). |
| **Flows** | Enter combat → switch Weapons/Spells/Items/Abilities tabs → act via composer. |
| **Could break** | Tab content mismatch; stat strip overflow on narrow viewports; E2E combat selectors if `data-testid`/roles change. |
| **Tests / slice** | Shipped CombatUI vitest. If revisiting: add narrow-width assertion before touching shared play layout. |
| **CI jobs** | `frontend`; `e2e (regression)` if combat smoke paths change. |

#### #2 Combat + hub density, End Turn pin (`7eb8616f`)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `CombatUI`, play/hub chrome, primary action submit wiring. |
| **Flows** | Exploration hub ↔ combat; single-tap primary; pinned End Turn. |
| **Could break** | Accidental double submit; End Turn below fold; hub density hiding campaign CTAs. |
| **Tests / slice** | CombatUI + submit vitest (shipped). |
| **CI jobs** | `frontend`; combat coupling specs on pin/CTA changes. |

#### #3 Inventory rows + slot labels + Unequip (`1c569837`)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `CharacterInventoryPanel`, inventory list CSS, CS slot label i18n. |
| **Flows** | Character → inventory → equip/unequip inline → persist reload. |
| **Could break** | Unequip not persisting; wrong slot labels; stash layout regression. |
| **Tests / slice** | 16/16 CharacterInventoryPanel vitest (shipped). |
| **CI jobs** | `frontend` only unless equip API contracts change. |

#### #4 Campaign empty + quest Active badge (`e4011980`)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `HomeScreen` campaign empty illustration/CTA; quest/journal modal Active badge (matrix photo_4 / photo_51). |
| **Flows** | New player campaign home → start CTA; open quest chronicle → Active badge. |
| **Could break** | CTA routes to wrong screen; badge on wrong quest state. |
| **Tests / slice** | HomeScreen + QuestChronicle vitest (shipped). |
| **CI jobs** | `frontend`. |

---

### Lane A — open / partial

#### #5 Responsive WebView combat/hub (split **5a → 5b → 5c**)

**Why split:** Large — crosses layout SOT, combat + hub, `sharedPlayUI` (SHARED/reflection), and **`e2e (responsive)`** matrix shard. Playwright ≠ Telegram WebView (#18).

##### #5a Combat safe-area / narrow width

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `CombatUI`, composer, `docs/frontend-layout-stacking.md`, play CSS. |
| **Flows** | Combat on phone-sized viewport inside Telegram chrome. |
| **Could break** | Clipped HUD; composer obscured; tap targets &lt; 44px effective. |
| **Tests / slice** | **Smaller slice first** — combat-only CSS/layout; CombatUI vitest + one responsive Playwright case. |
| **CI jobs** | `frontend`, `e2e (responsive)`. |

##### #5b Hub/home scroll density

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Home/hub shells, 4-tab quiet nav (not #13 five-tab). |
| **Flows** | Hub navigation, campaign entry, scroll regions. |
| **Could break** | Scroll jail; hidden primary CTA; overlap with fantasy header. |
| **Tests / slice** | Hub screen vitest; avoid expanding into frozen five-tab EXECUTION_SEQUENCE row. |
| **CI jobs** | `frontend`, `e2e (responsive)` if layout selectors used. |

##### #5c Responsive E2E + WebView checklist

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `frontend/e2e/**` responsive suite, harness validate. |
| **Flows** | CI responsive shard; human #18 WebView sign-off. |
| **Could break** | Harness phase `No tests found` (silent-config per blast-radius-map). |
| **Tests / slice** | Local `e2e (responsive)` before push; document human checklist pointer only. |
| **CI jobs** | `e2e (responsive)` exclusively for this sub-row. |

#### #6 Vertical Ch1 → GH → Echo (split **6a → 6b → 6c**)

**Why split:** Very large — `app/engine/service.py` (SHARED), journey JSON, directors, save/load, **six `journey-spine` shards** + helpers. Mara→River / Cellar regressions frozen.

##### #6a Ch1→GH handoff + GH segment

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Journey spine data, scene directors, engine resolvers, persistence. |
| **Flows** | Complete Ch1 exit → GH entry → playable GH beat. |
| **Could break** | Soft-lock; flag corruption; wrong scene on reload. |
| **Tests / slice** | Pytest journey/unit per scene; **one** journey-spine E2E shard green before 6b. |
| **CI jobs** | `backend`, `backend-postgres`, selected `e2e (journey-spine *)`. |

##### #6b GH→Echo segment

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Same stack as 6a; touch only GH/Echo boundary content. |
| **Flows** | GH completion → Echo entry; continuity with prior saves. |
| **Could break** | Regression on frozen Mara→River if spine edited carelessly. |
| **Tests / slice** | Dedicated pytest + second spine shard; no broad refactors. |
| **CI jobs** | Backend + one additional journey shard. |

##### #6c Spine matrix poll + reload

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `chapter-one-complete-ui-helpers.ts`, `chapter-one-e2e-helpers.ts`, `run-tests.mjs` if re-sharding. |
| **Flows** | Full vertical reload persistence across spine. |
| **Could break** | Matrix misconfiguration; helper API drift across shards. |
| **Tests / slice** | Harness validate; expand shard coverage incrementally. |
| **CI jobs** | Full journey-spine matrix only after 6a/6b local green. |

#### #7 Full-product fantasy visual pass (split **7a → 7b**)

**Why split:** Large visual surface area → `frontend` wide + **`e2e (visual)`** (`adventure-visuals`).

##### #7a Play + Combat chrome

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Play/combat components, `FANTASY_PLAY_VISUAL_SYSTEM`, possible `sharedPlayUI.tsx`. |
| **Flows** | Primary play loop legibility (combat + composer). |
| **Could break** | Contrast/HUD unreadability; SHARED reflection if shared play UI edited. |
| **Tests / slice** | Vitest per touched component; visual E2E subset. |
| **CI jobs** | `frontend`, `e2e (visual)`. |

##### #7b Character + Campaign/Journal

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | CharacterScreen, campaign/journal modals. |
| **Flows** | Character sheet, quest chronicle after #4 badge work. |
| **Could break** | Chip grids (spells/inventory) layout from matrix rows 4/8. |
| **Tests / slice** | Screen vitest; land separately from 7a to bisect visual regressions. |
| **CI jobs** | `frontend`, `e2e (visual)`. |

#### #8 Telegram Stars UX (no prod secrets)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | In-app purchase UX mocks/stubs; billing display components; **minimize** `app/api.py` / Alembic unless required. |
| **Flows** | User sees Stars/energy affordance; no live prod charge in agent env. |
| **Could break** | Lite/Normal billing contract; false “purchased” state; `backend-surface` if API energy helpers change signatures. |
| **Tests / slice** | UI vitest with mocks; pytest `test_api_*billing*` only if API touched. |
| **CI jobs** | `frontend`; `backend` if API staged. |

#### #10 Chapter 2 module (Ch1 locked gate)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | New chapter journey module, encounters, content pipeline. |
| **Flows** | Post–Ch1 campaign progression. |
| **Could break** | Ch1 regressions if spine files shared; encounter budget violations. |
| **Tests / slice** | **Do not start** until Ch1 lock explicit in STATE/GDD gate; then one module tranche. |
| **CI jobs** | `backend`, content gates, new E2E when module exists. |

#### #11 L6–10 + Adventure 2

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Leveling tables, adventure JSON, combat scaling, mechanical registry. |
| **Flows** | Mid-game progression + second adventure situations. |
| **Could break** | Dead encounters, XP skew, illegal spell slots at level. |
| **Tests / slice** | **Slice:** one level band **or** one adventure situation per landing; game-design-standing pytest. |
| **CI jobs** | `backend`, `backend-slow` if new slow tests. |

#### #12 Open intent full play loop (split **12a → 12b**)

**Why split:** Very large — engine + allowlisted directors + persistence; matrix regression. **No new OI rooms** (frozen expansion).

##### #12a OI resolver + journal (existing graph)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Open-intent dispatcher, validators, `app/engine/**`, journal writes. |
| **Flows** | Free-text intent → validate → resolve → journal entry; reject/clarify must not mutate world. |
| **Could break** | World mutation on reject; duplicate dispatchers (architecture violation). |
| **Tests / slice** | Pytest per intent class; no new `*_open_intent.py` without allowlist. |
| **CI jobs** | `backend`, targeted regression specs. |

##### #12b Full-loop E2E

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `regression` suite, chapter-one UI helpers if journey UI asserts OI outcomes. |
| **Flows** | Play loop from intent through visible outcome. |
| **Could break** | Weakened asserts; coupling spec flakes. |
| **Tests / slice** | One journey shard + regression; reflection on SHARED e2e helpers. |
| **CI jobs** | `e2e (regression)`, optional one journey shard. |

#### #14 Races/classes beyond MVP (split **14a → 14b**)

**Why split:** Large data + wizard + combat feature surface.

##### #14a Data + wizard (one tranche)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Rules data, `CharacterWizard`, validation, i18n CS/EN. |
| **Flows** | Create character with non-MVP race/class. |
| **Could break** | Illegal builds passing validation; wizard soft-lock. |
| **Tests / slice** | **One** race or class family per commit batch. |
| **CI jobs** | `frontend`, `backend` if proficiencies/spells in API. |

##### #14b Combat/feature hooks

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Engine combatant features, spell/feature lists. |
| **Flows** | Combat with class-specific actions. |
| **Could break** | SRD hook graph violations; combat regression. |
| **CI jobs** | `backend`, `e2e (regression)` if combat UI changes. |

#### #15 Level-up copy/UX

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Level-up UI, CS/EN copy, engine XP→level payload to UI. |
| **Flows** | Level gain → choices → apply → reload. |
| **Could break** | Skipped mandatory choices; HP/spell slot display wrong. |
| **Tests / slice** | Vitest level-up UI; pytest if resolver changes. |
| **CI jobs** | `frontend` + `backend` if engine. |

#### #16 GDD-complete start→finish spine (meta)

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | Tracking row — implementation via #6, #10–#12, EXECUTION_SEQUENCE. |
| **Flows** | Entire product spine. |
| **Could break** | False completion claim without human WebView (#18). |
| **Tests / slice** | No direct slice — update status as child rows land. |
| **CI jobs** | N/A (aggregate). |

#### #20 NPC/social without second memory store

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | NPC dialogue/social chips, social intents, journal — **no** GEN-1 parallel store. |
| **Flows** | Talk/social actions in play loop. |
| **Could break** | Second memory store; OI reject mutates relationship state incorrectly. |
| **Tests / slice** | Engine pytest social intents; vitest chip labels. |
| **CI jobs** | `backend`, `frontend`. |

---

### Lane A — skipped

| # | Note |
|---|------|
| 9 | Design-only monetization model — agent N/A until owner locks model. |
| 13 | EXECUTION_SEQUENCE freeze on five-tab hub — high nav blast if attempted. |
| 17 | Human paid beta invites — prod secrets. |
| 18 | Human CPE WebView — complements #5c, not agent-automatable. |
| 19 | Out of scope procedural D&D. |

---

### Lane B

#### CI prune (`3d3f7142`) — done

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `.github/workflows/ci.yml`, removed noise workflows. |
| **Could break** | Missing required jobs; false confidence. |
| **Tests / slice** | Workflow contract pytest 14 passed (shipped). |
| **CI jobs** | Entire matrix on every push going forward. |

#### DEPLOYMENT.md manual-only sync — partial

| Dimension | Assessment |
|-----------|------------|
| **Files / systems** | `docs/DEPLOYMENT.md` only. |
| **Could break** | Owner deploy procedure drift — no product blast. |
| **Tests / slice** | Doc review; no pytest. |

---

## Splits created (summary)

| Parent | Sub-slices | Execution order |
|--------|------------|-----------------|
| #5 WebView polish | 5a, 5b, 5c | 5a → 5b → 5c |
| #6 Ch1→GH→Echo | 6a, 6b, 6c | 6a → 6b → 6c |
| #7 Fantasy visual | 7a, 7b | 7a → 7b |
| #12 OI full loop | 12a, 12b | 12a → 12b |
| #14 Races/classes | 14a, 14b | 14a → 14b |

**#11** — slice by level band or adventure situation at implementation time (no sub-row IDs yet; note in queue table).

---

## Standing policy (mirror)

All **future** rows in `docs/RADA_BUILD_QUEUE.md` must include a **Blast radius** column entry (systems, failure modes, test/smaller-slice). Large radius → split into sub-rows before coding. Canonical policy paragraph lives in the queue doc header.