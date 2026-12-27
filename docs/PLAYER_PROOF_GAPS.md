# Player proof gaps (CI vs what friends should feel)

**Purpose:** Green CI is necessary, not sufficient. This table maps **player expectations** to **what automation actually proves**, so harness work does not masquerade as release acceptance.

**Authority:** Product shell contract [`friend-player-scene-first-ux-contract.json`](friend-player-scene-first-ux-contract.json); spine gate [`quality-gate-16-spine.json`](quality-gate-16-spine.json); competitor UI intent [`design/COMPETITOR_UI_MATRIX.md`](../design/COMPETITOR_UI_MATRIX.md) (folder `ruská konkurence fotky ui/`). **Playwright ≠ Telegram WebView** (stated in registries; human path: `docs/TELEGRAM_PHONE_QA.md`, EXECUTION_SEQUENCE §19).

| Player expectation | What CI actually proves | Gap severity | Fix type |
|--------------------|-------------------------|--------------|----------|
| **Telegram Mini App** in real WebView (safe areas, BackButton, theme, scroll, network on phone) | Chromium desktop/mobile viewport; `mockTelegramWebApp()` injects `window.Telegram.WebApp` with signed `init_data` against E2E bot token (`frontend/e2e/telegram.ts`). Auth and API are real; **host is not Telegram**. | **Critical** (release gate) | **Visual** — owner Android/iOS WebView + Railway SHA (MERGED **9**). **Harness** — keep disclaimers on every “resume” spec. |
| **Same session after kill/reopen** — place, **scene stakes**, journal role | `telegram-webview-resume.spec.ts`: API `location`/flags + cellar heading; tightened to require `adventure-scene-context` + `play-world-location` after reload (scene-first `play_reload` criterion). Still **no** physical WebView. | **High** | **Harness** — assert shell regions on resume paths; **visual** — WebView replay. |
| **Primary friend journey** without god-mode shortcuts | `chapter-one-same-hero-ui.spec.ts` (chapter one spine): UI Chapter One → Green Hand → Echo Ward with **no** `chapter-one-natural-closure`, spell grants, or `__e2e/` on the **clean first run** test; main test allows skill **pins** only where documented. | **Medium** | **Harness** — keep companion specs out of primary gate (`quality-gate-16-spine.json`). |
| **Chapter progress** from natural play only | Many companion E2E files call `POST …/__e2e/chapter-one-natural-closure`, `green-hand-post-coda`, `echo-ward-offered`, payoff seeds, combat seeds (`app/api.py` guarded by E2E token). Proves UI given **injected** quest/combat state. | **High** | **Harness** — label tiers; prefer UI-only marathons for RC. **Product** only when seed reveals real engine bug. |
| **RNG / skill outcomes** when persuasion or saves matter | `pin-next-skill-success`, `pin-next-monster-save-fail` (and similar) force outcomes on retry. Spine documents pin-on-retry; cantrip harness specs use double pin for saves. | **Medium** | **Harness** — restrict pins to non-primary specs; log pin usage in failing diagnostics. |
| **Learn and cast spells** through creation / progression | **Product path:** `wizard-ray-of-frost.spec.ts`, `wizard-cantrip-finish.spec.ts` (creation + UI spine). **Harness path:** `grant-character-spells.py` SQLite patch + `__e2e/cellar-*-combat` (+ pytest `grant_wizard_spell`) for Acid Splash, Chill Touch, Shocking Grasp, Vicious Mockery, combat tiles, etc. CI green **does not** mean a fresh wizard earned those spells in-session. | **High** (cantrip matrix) | **Harness** — frozen new cantrip playpass this sprint (`COMPETITOR_UI_MATRIX` + STATE). **Product** — expand organic finish specs. |
| **Scene-first Play** — ORIENT (plate + title) → STAKES (objective, risks, NPCs, echo) → chips/composer | `fantasy-hub-feel.spec.ts`, `play-layout.spec.ts`, `green-hand-adventure-ui.spec.ts` assert `play-scene-illustration`, `adventure-scene-context`, objectives. `play-fantasy-visual-slice.spec.ts` uses **static** `/scene-context-preview.html` fixtures (real React subtree, **not** live stream/turn). Registry gate `friend-player-scene-first-ux-contract` checks **file presence**, not pixel truth. | **Medium** | **Product** — wire stakes on all combat/explore transitions. **Visual** — item 23 screenshot proof vs `play-screen-fantasy-target.jpg`. |
| **Reload persistence** of journal **story**, not only flags | Assertion–intent audit tightened `chapter-one-spine-ui` for Caldus coda journal text; many specs still end on `quest_flags` polls. | **Medium** | **Harness** — journal/event substring asserts on critical beats (`friend-player-assertion-intent-audit.json`). |
| **Suggested chips** = real affordances (enabled, correct id, outcome) | Widespread pattern: `expect(chip).toBeVisible()` or `data-interaction-id` presence (`exploration-discovery-loop`, `first-session-living`, alpha stage specs). Proves **label surfacing**, not that click mutates world correctly unless followed by state/event assert. | **Medium** | **Harness** — pair chip asserts with `fetchCharacterState` / resolution beats. **Product** — disabled chips must not render as primary CTAs. |
| **Competitor-style combat hub** — Weapons / Spells / Items tabs + 5-item bottom nav (`photo_48`, `ruská konkurence fotky ui/`) | CI exercises **4-tab** quiet nav + composer-first spell sheet sprint (`COMPETITOR_UI_MATRIX` rows **2**, **5** TEĎ). No CI proof for 5-tab hub or in-combat tab deck (explicitly **PAK**). | **Medium** | **Product** + **visual** — `SpellPickerRow` groups (Cantrips / Leveled); defer tab deck to PAK rows. |
| **Pick a spell** sheet density (icons, slot cost, chevron — `photo_49`, `photo_12`) | Modeled-spell / ruleset pytest + limited Playwright; **no** full pixel gate on picker sheet in CI unless visual project + `E2E_WRITE_PR_SCREENSHOTS=1`. | **Low–Medium** | **Product** (UI sprint) + **visual** snapshot review. |
| **Engine combat / spells** correct | Large pytest surface (`test_spells`, `test_spell_riders`, combat matrix). Proves resolver + persistence, **not** Mini App UX. | **Low** (for engine truth) / **High** (if mistaken for UX) | **Harness** — do not conflate in release narrative (`AGENT_CONTRACT` proof types). |
| **Lite free / Normal billing** boundaries | pytest lite narration / facts; Settings copy in `fantasy-hub-feel.spec.ts`. No full paid Normal Mini App journey in CI. | **Medium** | **Product** + **human** CPE **27–30**. |

## CI layers (how to read green)

1. **Chapter one spine** (`quality-gate-16-spine.json`) — `chapter-one-same-hero-ui.spec.ts` + dedicated CI job `e2e (chapter one spine)`.
2. **Companion marathons** — `chapter-one-natural-closure` and echo/green-hand seeds; high value for regression, **not** primary RC.
3. **Harness cantrip / combat fixtures** — DB grant + `__e2e/` combat; proves mechanic slices under freeze.
4. **Static visual slice** — `play-fantasy-visual-slice.spec.ts` preview HTML; proves layout hierarchy with fixture data, not live turn pipeline.
5. **Scene-first registry pytest** — contract JSON + gate exit 0; does not replace screenshots or WebView.

## Related work (this repo)

| Track | Status |
|-------|--------|
| **Parallel C — test audit** | This document; one harness tighten on `telegram-webview-resume.spec.ts` (scene context on reload). |
| **UI competitor sprint** | ACTIVE per [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §4 — spell picker rows; cantrip E2E harness **paused**. |

**Last updated:** 2025-12-24 (track C audit).