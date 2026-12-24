# Canonical priority (single source — merged)

**Authority:** This file resolves **Rada build queue** + **EXECUTION_SEQUENCE** + **CI reality** for *what runs now*. Does not replace GDD or `AGENT_CONTRACT.md` gates.

**Last reconciled:** 2025-12-24T21:10Z · **origin tip:** `be2eac4f` (post-push poll) · **CI on tip:** poll after push (`head_sha` match); last verified green **`5e76d30d`** / [51655549066](https://github.com/RadaCz/DoupeDraka/actions/runs/51655549066). Runs **51657935404** / **51658021497** failed contract gates (allowlist drift) — repaired in `be2eac4f`.

## Now running (one line)

**Rada Lane A #6a (green-hand-handoff): Chapter One → Green Hand spine (queue order); #5 parent slice closed after 5c.**

---

## Priority stack (when in doubt)

1. **Green gate** — stability gate blocks unrelated product on red `origin/agent/nightly-development`.  
2. **Rada Lane A** — **#6a** (active) … per table below.  
3. **EXECUTION_SEQUENCE §2** — rows **18–19** (CPE human prep + WebView) run **in parallel** with product Lane A; they do **not** reorder Rada #5c. Row **20** is **PAK**.  
4. **No push during in-progress E2E CI** on origin (poll once before batch push).

---

## Active

Rada **#6a** (green-hand-handoff) — Chapter One → Green Hand tolls handoff + playable Green Hand segment (large; see `RADA_BUILD_QUEUE.md` + `RENAME_MAP_PLAYER_FACING.md`). Human WebView **#18** unchanged.

---

## Rada Lane A (game)

| # | Item | Blast (short) | Status | Ship / blocked by |
|---|------|---------------|--------|---------------------|
| 1–4 | Combat HUD, density, inventory, campaign empty | med–low | **done** | `4cd292fe`…`e4011980` |
| **5a** | Combat narrow WebView safe-area | med | **done** | `67b9e843`, `51101c3a`, `e27709cf` |
| **5b** | Hub/home scroll density | med | **done** | `62721cb8`, `9d720d28` |
| **5c** | Responsive smoke + WebView checklist pointer | low–med | **done** | `1803edc4`; human WebView: [`FRIENDS_PLAYTEST_GUIDE.md`](FRIENDS_PLAYTEST_GUIDE.md), [`CLOSED_ALPHA_PLAYTEST_NOTES.md`](CLOSED_ALPHA_PLAYTEST_NOTES.md) |
| 6a→6c | Chapter One → Green Hand → Echo Ward spine | very large | partial | after #5 parent slice |
| 7a→7b | Fantasy visual pass | large | partial | queue order |
| 8+ | Stars, Ch2, … | per `RADA_BUILD_QUEUE.md` | partial / not started | queue order |

## Rada Lane B (infra)

| Item | Status | Notes |
|------|--------|--------|
| Single `ci.yml` gate | **done** | `3d3f7142` |
| E2E plain-language rename | **done** on tip | `17ffedf9`, `48ad4d17`, `bf747e24` |
| DEPLOYMENT.md sync | partial | docs |
| **Altitude map + priority reflex** | current on tip | map + CANONICAL + STATE header |

## EXECUTION_SEQUENCE alignment (not duplicate queue)

| ES §2 row | Meaning | vs Rada now |
|-----------|---------|-------------|
| **18** | CPE billing / machine 23–26 closed; human 27–30 prep | Parallel |
| **19** | Telegram WebView acceptance (owner) | Human; Rada **#18** inventory |
| **20** | Architektura 2–5 | **PAK** after 19 |

**ES §4 historical “UI sprint ACTIVE”** — superseded for *immediate* work by this file until #5 parent slice advances.

---

## Skipped (agent does not queue)

Rada **#9, #13, #17–#19** — design / freeze / human / out of scope (see `RADA_BUILD_QUEUE.md`).

---

**Read order:** this file → [`PROJECT_ALTITUDE_MAP.md`](PROJECT_ALTITUDE_MAP.md) (~1 min) → [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) blast detail → [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §2 history.