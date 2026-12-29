# Project altitude map (40k-foot)

**Last updated:** 2026-12-29T08:41:00Z · **origin tip:** `49c72691` (level-up choices outside turn economy, exact product CI pending) · **local worktree:** user WIP remains unstaged; read Git HEAD directly · **last exact green:** **#2054** on `abca2aff`

**Queue:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) is the only active execution list. The documentation/product re-baseline is being finalized in the current docs slice; Phase 1 #4/#5 are the next product rows after the process boundary. Do not let historical phase rows, docs-buffer files, or old handoffs choose work.

**CI (`ci.yml`):** Exact run **#2054** (`52473185543`) on `abca2aff` is green. Product tip `49c72691` is pushed but its exact-SHA result is pending. This is build evidence, not a product-quality or Telegram acceptance claim.

## Alive (ships / active)

- Existing engine, persistence, combat/action economy, inventory/equipment rules, Chapter One, Green Hand, Echo Ward, and location art are implemented with substantial automated evidence.
- Local frontend proof is 137 files / 1273 tests passed, with typecheck/build and onboarding/action-layout targets green.
- Identity/narration (`1868d775`), mobile scene/risk first-fold repair (`34ba4d00`), and Quest Chronicle phase alignment (`9effd599`) are pushed and covered by exact-CI #2034 (`9801aafd`). The clean same-hero journey through Chapter One → Green Hand → Echo Ward is automated evidence only; WebView/human acceptance remains open.
- Closed alpha remains Lite-first. Normal/provider, Railway, and physical Telegram evidence are not locally interchangeable with Chromium tests.
- Supported cleric spell preparation is now modeled end-to-end through the safe-refuge path; broader level-up choices and deferred SRD mechanics remain open or deferred according to the canonical priority.
- Wizard spellbook, fighter ASI and rogue Expertise choices now preserve turn economy through engine/API/UI/reload; broader progression and deferred SRD mechanics remain open or deferred according to the canonical priority.

## Dead / at risk

- Treat `079cfc52` as unverified until its exact-SHA CI completes. Do not replay resolved product slices without a new regression.
- Selecting work from historical phase rows or `.agent/docs-buffer/**` instead of the canonical priority.
- Claiming CI green, Railway, Telegram WebView, human validation, or public alpha without direct evidence.
- Staging dirty SOT, docs-buffer, caches, temporary E2E helpers, or competitor reference images.

**Read next:** follow [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) for the next complete player slice. Do not replay resolved work or start another feature from historical documents.
