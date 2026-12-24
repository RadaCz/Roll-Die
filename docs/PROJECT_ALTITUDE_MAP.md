# Project altitude map (40k-foot)

**Last updated:** 2026-12-24T19:45Z · **tip SHA:** `bf747e24` (`origin/agent/nightly-development`; #5b push pending)

**Priority SOT:** [`docs/CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — **Now running:** Rada **#5b** → **5c**.

**CI gate (`ci.yml`):** **green** on tip — [run **51651938810**](https://github.com/RadaCz/Roll-Die/actions/runs/51651938810), `head_sha` **`bf747e24`**, **`success`**. Poll before push if a new run is `in_progress`.

## Alive (ships / active)

- **Branch:** `agent/nightly-development` only for agents; **`main`** = owner merge + Railway phone test.
- **CI:** single **CI gate** (`ci.yml`); matrix slugs plain-language (`chapter-one-spine`, `regression-class-cellar`, `extended-smoke`, …).
- **Rada Lane A:** #1–4 + **#5a** **done**; **#5b** hub scroll density **active**; **5c** next.
- **E2E rename:** landed through `bf747e24`.

## Dead (gone / human-only)

- **Removed workflows:** `docs-daily-flush`, deploy/noise paths — only `ci.yml` remains.
- **Old spec filenames:** `alpha-chapter-ui-stage-*`, `player-journey-hub`, `fantasy-combat-character-visual-slice` — replaced under `chapter-one-stage-*-ui`, `home-hub-navigation`, `narrow-combat-character-visuals`.
- **Agent queue skips:** #9, #13, #17–#19 human/freeze.

## At risk

- **Local E2E runner:** `.venv-e2e` / stdlib corruption can block `run-tests.mjs` locally; CI remains truth on push.
- **Uncommitted docs batch:** `CANONICAL_PRIORITY`, altitude rules/map, STATE header — land separate from product commits.

**Read next:** [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) · [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) · [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §4.