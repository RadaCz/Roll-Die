# Project altitude map (40k-foot)

**Last updated:** 2026-12-24T18:42Z · **tip SHA:** `fceab2fd` (`origin/agent/nightly-development`)

**CI gate (`ci.yml`):** run [**51645176668**](https://github.com/RadaCz/DoupeDraka/actions/runs/51645176668) — **`in_progress`** on `fceab2fd` (**not verified**). Last **verified green:** `2fbf0906` — run **51524332148** `success`.

## Alive (ships / active)

- **Branch:** `agent/nightly-development` only for agents; **`main`** = owner merge + Railway phone test.
- **CI:** single **CI gate** matrix (`3d3f7142`); every push runs full product jobs.
- **Product order:** [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) CPE — finish existing Ch1 path, modeled cantrips, no new rooms/Open Intent modules.
- **Rada Lane A:** #1–4 **done**; **#5a** combat WebView safe-area (tip = rules + deck policy); **next agent item #5b** hub/home scroll density (parent #5).
- **Recent player value:** cantrip combat chips (RoF, VM, Chill, Shocking, Acid Splash E2E hooks), combat economy + HUD/inventory/campaign empty slices.

## Dead (gone / human-only)

- **Removed workflows:** deploy/noise paths including **`docs-daily-flush`**, `fly-deploy`, `post-ci-deploy`, `railway-env-sync`, standalone `docs-contracts`, `ci-verify` — enforced by workflow tests; deploy **manual** per `DEPLOYMENT.md`.
- **Agent queue skips:** #9 pricing design, #13 five-tab nav (EXECUTION_SEQUENCE freeze), #17 invites, #18 physical WebView CPE, #19 procedural D&D.

## At risk

- **Tip CI** unfinished — hold stability-sensitive product edits if gate goes **red** on `fceab2fd`.
- **Doc lag:** `NIGHTLY_DEVELOPMENT_STATE.md` / `RADA_BUILD_QUEUE.md` header still cite older tip (`e4011980` / pending-push narrative) vs `fceab2fd`.
- **`DEPLOYMENT.md`** partial sync to manual-only deploy.
- **Stale test/doc refs** to deleted **`docs-daily-flush`** class (grep cleanup outstanding).
- **Pending coordinator audits** (owner): `c6814007`, `dd3580b3`, `acc400b4`.
- **Dirty working tree:** local `CombatUI.test.tsx` + fantasy E2E spec — not on tip.

**Read next:** [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) · [`RADA_BUILD_QUEUE.md`](RADA_BUILD_QUEUE.md) (#5b) · [`EXECUTION_SEQUENCE.md`](EXECUTION_SEQUENCE.md) §4.