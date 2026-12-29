# Project altitude map (40k-foot)

**Last updated:** 2026-12-29T00:00:00Z · **origin tip:** `f8e3e87d1255c737eba6131923c33778a21bf5b6` · **local tip:** `f8e3e87d1255c737eba6131923c33778a21bf5b6` · **CI:** **#2044** success on exact SHA; product tip `f9032c0d` was green in **#2041**

**Queue:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) is the only active execution list. The documentation/product re-baseline is done at `f98b604b`, with current-state alignment in `b4787296` and `7cbbb2e5`; Phase 1 #1 is the next product slice. Do not let historical phase rows, docs-buffer files, or old handoffs choose work.

**CI (`ci.yml`):** Exact run **#2044** (`52452263456`) matches branch tip `f8e3e87d` and succeeded; product tip `f9032c0d` also succeeded in **#2041**. Phase 1 #1 remains the next product slice after this baseline.

## Alive (ships / active)

- Existing engine, persistence, combat/action economy, inventory/equipment rules, Chapter One, Green Hand, Echo Ward, and location art are implemented with substantial automated evidence.
- Local frontend proof is 137 files / 1273 tests passed, with typecheck/build and onboarding/action-layout targets green.
- Identity/narration (`1868d775`), mobile scene/risk first-fold repair (`34ba4d00`), and Quest Chronicle phase alignment (`9effd599`) are pushed and covered by exact-CI #2034 (`9801aafd`). The clean same-hero journey through Chapter One → Green Hand → Echo Ward is automated evidence only; WebView/human acceptance remains open.
- Closed alpha remains Lite-first. Normal/provider, Railway, and physical Telegram evidence are not locally interchangeable with Chromium tests.

## Dead / at risk

- Treat exact CI #2041 on product tip `f9032c0d` as the current product green baseline; verify the docs-only tip separately before the next push. Do not replay resolved product slices without a new regression.
- Selecting work from historical phase rows or `.agent/docs-buffer/**` instead of the canonical priority.
- Claiming CI green, Railway, Telegram WebView, human validation, or public alpha without direct evidence.
- Staging dirty SOT, docs-buffer, caches, temporary E2E helpers, or competitor reference images.

**Read next:** follow [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) for the next complete player slice. Do not replay resolved work or start another feature from historical documents.
