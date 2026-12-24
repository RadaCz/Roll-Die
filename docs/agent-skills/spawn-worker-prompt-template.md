# Spawn worker prompt template (parent coordinator)

**Authority:** [**Phase 0 #1**](../CANONICAL_PRIORITY.md) · Enforced by `tools/validate_spawn_prompt.py` before every `CallDynamicTool` → `Task`.

**Usage**

1. Copy the block below into `prompt-body.md` (or pipe the filled body to the validator).
2. Run `python tools/validate_spawn_prompt.py prompt-body.md` — exit **0** required.
3. Run `python tools/validate_coordinator_task.py` on the JSON envelope — exit **0** required.
4. Paste validated prose into `arguments.prompt` (or `$file:/path` per platform).

Mirror for Cursor UI: [`.cursor/prompts/nightly-worker.md`](../../.cursor/prompts/nightly-worker.md).

---

## Copy-paste template (fill every section)

```markdown
## Goal
**Phase N #k** — one-line slice objective from [`CANONICAL_PRIORITY.md`](../CANONICAL_PRIORITY.md) plus acceptance (commands / files / “done when”).

## Tip
- **origin `agent/nightly-development` tip:** `<short SHA>`
- **local HEAD:** `<short SHA>` (if different, say why)
- **CI:** run # / conclusion / `head_sha` — or “not verified yet” (ci-as-truth)

## Files forbidden (SOT / single editor)
- Do **not** edit in parallel: `docs/CANONICAL_PRIORITY.md`, `docs/AGENT_CONTEXT.md`, `docs/NIGHTLY_DEVELOPMENT_STATE.md`, `docs/RADA_BUILD_QUEUE.md` headers unless coordinator delegated lock to you.
- Coordinator holds `tools/sot_editor_lock.py` locks while you run unless explicitly transferred (`SOT_LOCK_HOLDER`).
- One sequential worker — no parallel `Task` on this branch.

## Read AGENT_CONTEXT (live excerpt — required for validator)
Copy-paste **verbatim** from live [`docs/AGENT_CONTEXT.md`](../AGENT_CONTEXT.md) (CI sync table): **Last updated (UTC)** and/or **origin tip** `agent/nightly-development` short SHA, plus CI row / active Phase cite / in-progress as needed for the worker.

## PROJECT_ALTITUDE_MAP (live excerpt — required for validator)
Copy-paste **verbatim** from live [`docs/PROJECT_ALTITUDE_MAP.md`](../PROJECT_ALTITUDE_MAP.md): the **Last updated** timestamp and/or **origin tip** short SHA from the header line.

`validate_spawn_prompt.py` compares these strings to the files on disk — stale SHAs or filename-only mentions **fail**.

Worker bootstrap: [`AGENTS.md`](../../AGENTS.md) **Worker bootstrap** (steps 1–5); [`docs/PERMANENT_OPERATING_MODE.md`](../PERMANENT_OPERATING_MODE.md) chain overview.

## Return HANDOFF
Before exit, emit the **seven-section** block (exact `###` headings) from [`HANDOFF_TEMPLATE.md`](../HANDOFF_TEMPLATE.md): Assumptions → tried/rejected → decided → **Why** → done (SHAs) → open/blocked → single next step.

Cite which bootstrap steps you completed.

## Prior worker handoff
Paste the prior worker’s full seven-section block here, **or** write: `none — first worker in chain`.

## AUTONOMIE (implementation workers)
- Finish integrated stage → local proof → commit/push when gates exit 0 → next queue slice without owner ping.
- `python tools/agent_gates.py stability-gate --working-tree` before unrelated product edits if origin tip CI is red.
- No autonomous halt while CANONICAL / RADA inventory has open agent work — caller **`stop`** only.
```

---

## Validator mapping

| Template section | `validate_spawn_prompt.py` marker |
|------------------|-----------------------------------|
| ## Goal | `goal` heading or `goal:` |
| ## Tip | tip + 7–40 char hex SHA |
| Files forbidden | parallel SOT / single editor |
| Read AGENT_CONTEXT | live excerpt: `Last updated (UTC)` and/or origin tip SHA from sync table |
| PROJECT_ALTITUDE_MAP | live excerpt: header **Last updated** and/or **origin tip** |
| Return HANDOFF | HANDOFF / seven-section / HANDOFF_TEMPLATE |
| ## Prior worker handoff | exact `## Prior worker handoff` (or lowercase variant) |

**Minimum length:** 120 characters total — generic one-line prompts **fail**.

---

## Coordinator lock ritual (before spawn)

```text
python tools/sot_editor_lock.py acquire --holder coordinator --path docs/AGENT_CONTEXT.md
# … repeat per guarded path the worker may touch …
```

After handoff merged and AGENT_CONTEXT refreshed:

```text
python tools/sot_editor_lock.py release --holder coordinator --path docs/AGENT_CONTEXT.md
```

See [`.cursor/rules/coordinator-workflow.mdc`](../../.cursor/rules/coordinator-workflow.mdc).