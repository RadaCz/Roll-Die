## Snapshot delta (pending merge into STATE after push)

| Field | Value |
|-------|--------|
| **Branch tip** | Pending product commit — Chill Touch / Shocking Grasp attack-beat rider flags + UI chips + `wizard-chill-touch.spec.ts` (local verified). Prior docs tip **`fd735575`** — [CI **51518295915**](https://github.com/RadaCz/Roll-Die/actions/runs/51518295915) **`success`** (`head_sha` match). Product code tip **`0d2766c9`**. |
| **Last verified green** | **`fd735575`** — CI **51518295915** (docs-only on tip; product **`0d2766c9`** included in same run). |

### 2026-12-24 — Chill Touch + Shocking Grasp rider chips (attack beats)

**Shipped (local, uncommitted):** `chill_touch_healing_blocked` and `shocking_grasp_no_reactions` on surviving spell-attack hits; Play combat chips EN/CS; regression `wizard-chill-touch.spec.ts` in class-slices harness.

**Verify (local):** pytest rider beat flags **2 passed**; `combatResolution.test.ts` **29 passed** (Node **24.24.0**); `wizard-chill-touch.spec.ts` **1 passed** (runner exit **0**). Exact-SHA CI **not run yet** (no push).

**Open:** Acid Splash secondary already has chip; Shocking Grasp metal-advantage E2E optional; Poison Spray skipped (no rider beats); WebView + Railway SHA.