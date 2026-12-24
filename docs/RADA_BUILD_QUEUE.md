# Rada build queue (inventory 8768b2d9)

**Authority:** Player-facing product order for `agent/nightly-development` — **not** [`docs/EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md). **Auto-advance:** [`.cursor/rules/build-queue-auto-advance.mdc`](../.cursor/rules/build-queue-auto-advance.mdc).

**Source transcript:** [Full Rada game feature inventory](8768b2d9) (coordinator chat 2025-12-24). Infra/CI slices are a **secondary lane** after game-facing rows unless they block the gate.

## Lane A — Game-facing (execute in order)

| # | Item | Status (tip `3d3f7142` family) | Ship evidence |
|---|------|--------------------------------|---------------|
| 1 | Combat HUD strip + deck tabs (matrix §1) | **done** | `4cd292fe` |
| 2 | Combat + hub density, End Turn pin, one tap | **done** | `7eb8616f` |
| 3 | Inventory rows + slot labels + inline Unequip (photo_52) | **done** | `1c569837` (absorbed stash `wip-inventory-labels`) |
| 4 | Campaign empty state + quest Active badge (photo_4 / photo_51) | **active** | — |
| 5 | Responsive WebView combat/hub polish | partial | — |
| 6 | Vertical Ch1 → GH → Echo | partial | — |
| 7 | Full-product fantasy visual pass | partial | — |
| 8 | Telegram Stars UX in-app (no prod secrets) | partial | — |
| 10 | Chapter 2 module (when Ch1 locked) | partial | — |
| 11 | L6–10 + Adventure 2 situations | not started | — |
| 12 | Open intent through full play loop | partial | — |
| 14 | Races/classes beyond MVP | partial | — |
| 15 | Level-up copy/UX | partial | — |
| 16 | GDD-complete start→finish spine | partial | — |
| 20 | NPC/social without second memory store | partial | — |

**Skipped in agent queue (owner/human or frozen):** #9 monetization model (design), #13 five-tab hub nav (EXECUTION_SEQUENCE freeze), #17 paid beta friend invites (human), #18 human CPE WebView (human), #19 procedural D&D (out of scope).

## Lane B — Infra / CI (after game slice or when gate-red)

| Item | Status | Evidence |
|------|--------|----------|
| Remove deploy/noise workflows; single `ci.yml` gate | **done** | `3d3f7142` |
| DEPLOYMENT.md sync to manual-only deploy | partial | docs lag |

## Next open agent item

**#4** — campaign empty + quest modal polish, then **#5**.