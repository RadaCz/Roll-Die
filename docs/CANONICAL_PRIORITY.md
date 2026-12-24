# Canonical priority (single source — merged)

**Authority:** This file resolves **Rada build queue** + **EXECUTION_SEQUENCE** + **CI reality** for *what runs now*. Does not replace GDD or `AGENT_CONTRACT.md` gates.

**Last reconciled:** 2026-12-24T19:45Z · **origin tip:** `bf747e24` (pre-#5b push) · **Last verified green:** [CI **51651938810**](https://github.com/RadaCz/Roll-Die/actions/runs/51651938810) · `head_sha` **`bf747e24`** · **`success`**.

## Now running (one line)

**Rada Lane A #5b hub WebView scroll density → #5c responsive smoke + WebView checklist pointer → #6a spine (queue order).**

---

## Priority stack (when in doubt)

1. **Green gate** — stability gate blocks unrelated product on red `origin/agent/nightly-development`.  
2. **Rada Lane A** — **#5b** (active) → **5c** → **#6a** … per table below.  
3. **EXECUTION_SEQUENCE §2** — rows **18–19** (CPE human prep + WebView) run **in parallel** with product Lane A; they do **not** reorder Rada #5b. Row **20** is **PAK**.  
4. **No push during in-progress E2E CI** on origin (poll once before batch push).

---

## Active (none — ci-fix closed on green tip)

Harness rename drift on `bf747e24` is green; remaining hygiene (brittle nav anchor name) lands with #5b batch, not a separate queue gate.

---

## Rada Lane A (game)

| # | Item | Blast (short) | Status | Ship / blocked by |
|---|------|---------------|--------|---------------------|
| 1–4 | Combat HUD, density, inventory, campaign empty | med–low | **done** | `4cd292fe`…`e4011980` |
| **5a** | Combat narrow WebView safe-area | med | **done** | `67b9e843`, `51101c3a`, `e27709cf` |
| **5b** | Hub/home scroll density | med | **in progress** | product + responsive E2E asserts this session |
| 5c | Responsive smoke + WebView checklist pointer | low–med | **next** | after 5b; human WebView: [`FRIENDS_PLAYTEST_GUIDE.md`](FRIENDS_PLAYTEST_GUIDE.md), [`CLOSED_ALPHA_PLAYTEST_NOTES.md`](CLOSED_ALPHA_PLAYTEST_NOTES.md) |
| 6a→6c | Ch1→GH→Echo spine | very large | partial | after #5 parent slice |
| 7a→7b | Fantasy visual pass | large | partial | queue order |
| 8+ | Stars, Ch2, … | per `RADA_BUILD_QUEUE.md` | partial / not started | queue order |

## Rada Lane B (infra)

| Item | Status | Notes |
|------|--------|--------|
| Single `ci.yml` gate | **done** | `3d3f7142` |
| E2E plain-language rename | **done** on tip | `17ffedf9`, `48ad4d17`, `bf747e24` |
| DEPLOYMENT.md sync | partial | docs |
| **Altitude map + priority reflex** | landing with docs batch | map, rules, STATE header |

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