# Project altitude map (40k-foot)

**Last updated:** 2025-12-24T20:05Z · **tip SHA:** `8d854fe1` (`origin/agent/nightly-development`)

**Queue:** [`docs/CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) — **Now running:** Rada **#6a**.

**CI (`ci.yml`):** [51657935404](https://github.com/RadaCz/DoupeDraka/actions/runs/51657935404) on `8d854fe1` — **pending**; prior `5e76d30d` / [51655549066](https://github.com/RadaCz/DoupeDraka/actions/runs/51655549066) success.

## Alive (ships / active)

- **Branch:** `agent/nightly-development` only for agents; **`main`** = owner merge + Railway phone test.
- **CI:** single **CI gate** (`ci.yml`); matrix slugs plain-language (`chapter-one-spine`, `regression-class-cellar`, `extended-smoke`, …).
- **Rada Lane A:** #1–4 + **#5** sub-rows **done** (`5c` harness `1803edc4`); **#6a** Ch1→GH **active**.
- **E2E rename:** landed through `bf747e24`; hub/combat narrow layout on tip.

## Dead (gone / human-only)

- **Removed workflows:** `docs-daily-flush`, deploy/noise paths — only `ci.yml` remains.
- **Old spec filenames:** `alpha-chapter-ui-stage-*`, `player-journey-hub`, `fantasy-combat-character-visual-slice` — replaced under `chapter-one-stage-*-ui`, `home-hub-navigation`, `narrow-combat-character-visuals`.
- **Agent queue skips:** #9, #13, #17–#19 human/freeze.

## At risk

- **Local E2E runner:** `.venv-e2e` / stdlib corruption can block `run-tests.mjs` locally; CI remains truth on push.
- **Physical WebView:** Rada **#18** human; #5c adds checklist pointers only (Playwright ≠ Telegram).

**Read next:** CANONICAL_PRIORITY → GDD. Queue duplicates removed; detail in `docs/archive/historical/` only.