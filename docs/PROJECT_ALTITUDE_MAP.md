# Project altitude map (40k-foot)

**Last updated:** 2026-12-24T20:45Z · **tip SHA:** `edaafd74` (`origin/agent/nightly-development`)

**Priority SOT:** [`docs/CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — **Now running:** Rada **#5c** → **#6a**.

**CI gate (`ci.yml`):** poll tip before push — [run **51654389849**](https://github.com/RadaCz/Roll-Die/actions/runs/51654389849) on `edaafd74` may be `in_progress` until conclusion; prior green [run **51651938810**](https://github.com/RadaCz/Roll-Die/actions/runs/51651938810) on `bf747e24`.

## Alive (ships / active)

- **Branch:** `agent/nightly-development` only for agents; **`main`** = owner merge + Railway phone test.
- **CI:** single **CI gate** (`ci.yml`); matrix slugs plain-language (`chapter-one-spine`, `regression-class-cellar`, `extended-smoke`, …).
- **Rada Lane A:** #1–4 + **#5a** + **#5b** **done** (`62721cb8`, `9d720d28`); **#5c** responsive smoke + WebView checklist **active**.
- **E2E rename:** landed through `bf747e24`; hub/combat narrow layout on tip.

## Dead (gone / human-only)

- **Removed workflows:** `docs-daily-flush`, deploy/noise paths — only `ci.yml` remains.
- **Old spec filenames:** `alpha-chapter-ui-stage-*`, `player-journey-hub`, `fantasy-combat-character-visual-slice` — replaced under `chapter-one-stage-*-ui`, `home-hub-navigation`, `narrow-combat-character-visuals`.
- **Agent queue skips:** #9, #13, #17–#19 human/freeze.

## At risk

- **Local E2E runner:** `.venv-e2e` / stdlib corruption can block `run-tests.mjs` locally; CI remains truth on push.
- **Physical WebView:** Rada **#18** human; #5c adds checklist pointers only (Playwright ≠ Telegram).

**Read next:** [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) · [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) · [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §4.