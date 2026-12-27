# Nightly worker Task prompt (fill before spawn)

Canonical template and validator mapping: [`docs/agent-skills/spawn-worker-prompt-template.md`](../../docs/agent-skills/spawn-worker-prompt-template.md).

**Parent must run before `CallDynamicTool` → Task:**

```text
python tools/validate_spawn_prompt.py path/to/this-filled-file.md
python tools/validate_coordinator_task.py coordinator-task-payload.json
```

---

## Goal
**Phase _N_ #_k_** — 

## Tip
- origin tip: 
- local HEAD: 
- CI: 

## Files forbidden (SOT / single editor)
No parallel SOT edits; single editor; coordinator holds locks. See AGENT_CONTEXT.

## Read AGENT_CONTEXT (excerpt)


## Return HANDOFF
Seven-section HANDOFF per HANDOFF_TEMPLATE before exit.

## Prior worker handoff
none — first worker in chain