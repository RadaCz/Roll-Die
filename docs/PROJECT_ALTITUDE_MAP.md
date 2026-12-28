# Project altitude map (40k-foot)

**Last updated:** 2026-12-28T22:08:00Z · **origin tip:** `34f6447499686bd14468be480209fe57514ba6ce` · **CI:** **#2031** in progress on `34f64474` (run `52390342942`) — not green

**Queue:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) is the only active execution list. The mandatory current phase is documentation/product re-baseline; no new product feature starts until that phase is committed and validated. Do not let historical phase rows, docs-buffer files, or old handoffs choose work.

**CI (`ci.yml`):** Exact run **#2031** (`52390342942`) matches origin `34f64474` and is in progress. Product HEAD before this re-baseline was `8a3d1958b5d713fd17532e328d0a89acbf0e7166`; the re-baseline commit is local and must not be pushed until the run terminates.

## Alive (ships / active)

- Existing engine, persistence, combat/action economy, inventory/equipment rules, Chapter One, Green Hand, Echo Ward, and location art are implemented with substantial automated evidence.
- Local frontend proof is 137 files / 1267 tests passed, with typecheck and onboarding/action-layout targets green.
- Local onboarding identity slice is committed at `8a3d1958` but not yet pushed. The current responsive repair is under exact CI validation.
- Closed alpha remains Lite-first. Normal/provider, Railway, and physical Telegram evidence are not locally interchangeable with Chromium tests.

## Dead / at risk

- Push while origin tip CI `#2031` is in flight.
- Selecting work from historical phase rows or `.agent/docs-buffer/**` instead of the canonical priority.
- Claiming CI green, Railway, Telegram WebView, human validation, or public alpha without direct evidence.
- Staging dirty SOT, docs-buffer, caches, temporary E2E helpers, or competitor reference images.

**Read next:** finish the documentation/product re-baseline, then follow [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) for the next complete player slice. Do not replay resolved work or start another feature before the baseline is closed.
