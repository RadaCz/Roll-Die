# Project altitude map (40k-foot)

**Last updated:** 2026-12-30T20:01:00Z · **origin tip:** `50e5ac1b` · **last exact green:** [CI #2196](https://github.com/RadaCz/Roll-Die/actions/runs/52815342864) on `418019a298285ce690b14ccc7c4b72305c45ae90`; current gate [#2197](https://github.com/RadaCz/Roll-Die/actions/runs/52819019834) queued on `50e5ac1b`

**Queue:** [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) is the only active execution list. The bounded alpha path has no known internal P0/P1; the next evidence is the closed-alpha release pass. Do not let historical phase rows, docs-buffer files, or old handoffs choose work.

**CI (`ci.yml`):** Prior exact run **#2196** was green with all 30 jobs complete; the new product fix is in run **#2197** and is currently queued. This is build evidence, not a product-quality or Telegram acceptance claim.

## Alive (ships / active)

- Existing engine, persistence, combat/action economy, inventory/equipment rules, Chapter One, Green Hand, Echo Ward, and location art are implemented with substantial automated evidence.
- Local frontend proof is 137 files / 1283 tests passed, with typecheck/build and onboarding/action-layout targets green. The current backend migration regression `v003 → head` passes 5/5 on SQLite.
- The clean same-hero journey through Chapter One → Green Hand → Echo Ward and the waterway coda are automated evidence only; WebView/human acceptance remains open.
- Closed alpha remains Lite-first. Normal/provider, Railway, and physical Telegram evidence are not locally interchangeable with Chromium tests.
- Supported cleric spell preparation is now modeled end-to-end through the safe-refuge path; broader level-up choices and deferred SRD mechanics remain open or deferred according to the canonical priority.
- Wizard spellbook, fighter ASI and rogue Expertise choices now preserve turn economy through engine/API/UI/reload; broader progression and deferred SRD mechanics remain open or deferred according to the canonical priority.

## Dead / at risk

- The local CUA transport is currently closed, so physical Telegram WebView evidence cannot be claimed from this session.
- Selecting work from historical phase rows or `.agent/docs-buffer/**` instead of the canonical priority.
- Claiming CI green, Railway, Telegram WebView, human validation, or public alpha without direct evidence.
- Staging dirty SOT, docs-buffer, caches, temporary E2E helpers, or competitor reference images.

**Read next:** follow [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md) for the next complete player slice. Do not replay resolved work or start another feature from historical documents.
