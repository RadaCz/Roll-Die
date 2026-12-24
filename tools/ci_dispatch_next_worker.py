#!/usr/bin/env python3
"""After CI sync: write single-flight worker dispatch for Cursor coordinator / cloud wake.

GitHub Actions cannot invoke Cursor Task directly — this file + prompt are the bridge.
See docs/NIGHTLY_CLOUD_AGENT_SETUP.md §4.2 and .cursor/rules/ci-context-watcher.mdc.
"""

from __future__ import annotations

import argparse
import json
import re
import secrets
import sys
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
DISPATCH_JSON = REPO / ".agent" / "ci_dispatch.json"
PROMPT_PATH = REPO / ".agent" / "docs-buffer" / "ci_dispatch_prompt.md"
AGENT_CONTEXT = REPO / "docs" / "AGENT_CONTEXT.md"
CANONICAL = REPO / "docs" / "CANONICAL_PRIORITY.md"
HANDOFF = REPO / "docs" / "HANDOFF_TEMPLATE.md"
BRANCH = "agent/nightly-development"
LOG_SNIPPET_MAX = 12_000

_PHASE1_HEADER = re.compile(r"^## Phase 1 —", re.MULTILINE)
_PHASE2_HEADER = re.compile(r"^## Phase 2 —", re.MULTILINE)
_TABLE_ROW = re.compile(
    r"^\|\s*(\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|",
    re.MULTILINE,
)
_SKIP_STATUS = re.compile(r"\b(standing|done|landed|hoto)\b", re.IGNORECASE)
_OPEN_STATUS = re.compile(
    r"\b(queued|partial|active|open|not started)\b", re.IGNORECASE
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _short_sha(sha: str) -> str:
    s = (sha or "").strip().lower()
    return s[:8] if len(s) >= 8 else s


def parse_phase1_next_open(canonical_text: str) -> tuple[str, str, str] | None:
    """Return (cite, title, status) for first actionable Phase 1 row, e.g. Phase 1 #1."""
    m1 = _PHASE1_HEADER.search(canonical_text)
    if not m1:
        return None
    m2 = _PHASE2_HEADER.search(canonical_text, m1.end())
    section = canonical_text[m1.start() : (m2.start() if m2 else len(canonical_text))]
    for row in _TABLE_ROW.finditer(section):
        num, title, status = row.group(1), row.group(2).strip(), row.group(3).strip()
        if _SKIP_STATUS.search(status) and not _OPEN_STATUS.search(status):
            continue
        if _OPEN_STATUS.search(status) or not re.search(
            r"\*\*done\*\*|^\s*done\s*$", status, re.IGNORECASE
        ):
            return (f"Phase 1 #{num}", title, status)
    return None


def load_dispatch() -> dict:
    if not DISPATCH_JSON.is_file():
        return {"status": "idle"}
    try:
        data = json.loads(DISPATCH_JSON.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {"status": "idle"}
    except json.JSONDecodeError:
        return {"status": "idle"}


def _tip_sha_same(a: str, b: str) -> bool:
    a, b = (a or "").strip().lower(), (b or "").strip().lower()
    if not a or not b:
        return False
    return a == b or a.startswith(b[:12]) or b.startswith(a[:12])


def dispatch_blocks_new_pending(existing: dict, tip_sha: str, run_id: int) -> bool:
    """Single-flight: idempotent same run; block duplicate pending for same tip until claimed."""
    if existing.get("status") != "pending":
        return False
    if existing.get("run_id") == run_id:
        return True
    if _tip_sha_same(existing.get("tip_sha", ""), tip_sha):
        return True
    return False


def _fetch_failed_jobs_summary(run_id: int) -> str:
    _TOOLS = REPO / "tools"
    if str(_TOOLS) not in sys.path:
        sys.path.insert(0, str(_TOOLS))
    import gh_with_env  # noqa: E402

    gh_with_env.ensure_gh_token()
    proc = gh_with_env.run_gh(
        ["run", "view", str(run_id), "--json", "jobs,url,conclusion"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    lines: list[str] = []
    if proc.returncode == 0:
        try:
            data = json.loads(proc.stdout)
            lines.append(f"Run URL: {data.get('url', '')}")
            for job in data.get("jobs") or []:
                if (job.get("conclusion") or "") not in ("success", "skipped", None, ""):
                    lines.append(
                        f"- job {job.get('name')}: {job.get('conclusion')} "
                        f"(databaseId={job.get('databaseId')})"
                    )
        except json.JSONDecodeError:
            pass
    log_proc = gh_with_env.run_gh(
        ["run", "view", str(run_id), "--log-failed"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    if log_proc.returncode == 0 and log_proc.stdout.strip():
        snippet = log_proc.stdout.strip()
        if len(snippet) > LOG_SNIPPET_MAX:
            snippet = snippet[-LOG_SNIPPET_MAX:]
            lines.append("\n--- log-failed (tail truncated) ---\n" + snippet)
        else:
            lines.append("\n--- log-failed ---\n" + snippet)
    return "\n".join(lines) if lines else "(gh run view failed — fetch logs manually)"


def build_worker_prompt(
    *,
    action: str,
    tip_sha: str,
    run_id: int,
    run_number: int | str,
    conclusion: str,
    phase_row: tuple[str, str, str] | None,
    failure_summary: str,
) -> str:
    ctx_excerpt = ""
    if AGENT_CONTEXT.is_file():
        ctx_excerpt = AGENT_CONTEXT.read_text(encoding="utf-8")[:6000]
    phase_block = ""
    if phase_row:
        phase_block = (
            f"**Canonical next row:** {phase_row[0]} — {phase_row[1]} (status: {phase_row[2]})\n"
        )
    if action == "start_ci_fix":
        body = f"""# CI fix worker (machine dispatch)

**Branch:** `{BRANCH}` only · **ONE worker** · **no parallel Task**

## CI evidence
- tip_sha: `{tip_sha}` (`{_short_sha(tip_sha)}`)
- Actions run **#{run_number}** (databaseId `{run_id}`)
- conclusion: **{conclusion}**

## Mandatory repair gate
1. Diagnose from failed jobs / logs below (ci-as-truth: run # + head_sha match).
2. **Local repro before push:** `python tools/agent_gates.py local-repro-mark --failure-class ci-gate --command "<repro>"` then fix until repro passes and marker cleared.
3. **No push** until local reproducer is green.
4. Only `ci-fix-only` / harness / STATE paths while origin tip CI is red (stability gate).

## Failed run summary
```
{failure_summary}
```

## Session bootstrap
Read in order: `docs/AGENT_CONTEXT.md` (full) → `docs/PROJECT_ALTITUDE_MAP.md` → `docs/CANONICAL_PRIORITY.md` Phase 0 → `design/GDD.md` before product edits.

## Handoff
Emit **seven sections** per `docs/HANDOFF_TEMPLATE.md` before ending.

## AGENT_CONTEXT excerpt (sync at dispatch)
```
{ctx_excerpt}
```
"""
    else:
        body = f"""# Phase 1 worker (machine dispatch — CI green on tip)

**Branch:** `{BRANCH}` only · **ONE worker** · **no parallel Task**

## CI evidence
- tip_sha: `{tip_sha}` (`{_short_sha(tip_sha)}`)
- Actions run **#{run_number}** (databaseId `{run_id}`)
- conclusion: **{conclusion}** (ci-as-truth verified on this SHA)

## Queue assignment
{phase_block or "**Canonical:** take first open **Phase 1** row from `docs/CANONICAL_PRIORITY.md` after reading Phase 0 gate."}

## Worker contract
- Model: **composer-2.5** · subagent: **nightly-game-dev** (or parent inline equivalent).
- AUTONOMIE: complete integrated player stage → local verify → gates → batch push; stability gate if tip goes red.
- Read **full** `docs/AGENT_CONTEXT.md` — excerpt below may be stale for non-CI sections.

## Handoff
Emit **seven sections** per `docs/HANDOFF_TEMPLATE.md` before ending.

## AGENT_CONTEXT excerpt (sync at dispatch)
```
{ctx_excerpt}
```
"""
    return body.strip() + "\n"


def write_dispatch(
    *,
    action: str,
    tip_sha: str,
    run_id: int,
    run_number: int | str,
    conclusion: str,
    phase_row: tuple[str, str, str] | None,
    failure_summary: str,
    dry_run: bool,
) -> bool:
    lock_id = secrets.token_hex(8)
    PROMPT_PATH.parent.mkdir(parents=True, exist_ok=True)
    prompt = build_worker_prompt(
        action=action,
        tip_sha=tip_sha,
        run_id=run_id,
        run_number=run_number,
        conclusion=conclusion,
        phase_row=phase_row,
        failure_summary=failure_summary,
    )
    payload = {
        "status": "pending",
        "lock_id": lock_id,
        "lock": f"single-flight-{lock_id}",
        "action": action,
        "tip_sha": tip_sha,
        "tip_short": _short_sha(tip_sha),
        "run_id": run_id,
        "run_number": run_number,
        "conclusion": conclusion,
        "canonical_cite": phase_row[0] if phase_row else None,
        "prompt_path": ".agent/docs-buffer/ci_dispatch_prompt.md",
        "spawned_at": _utc_now(),
        "spawn_authority": "ci-context-watcher",
        "consumer": "cursor-coordinator-or-cloud-automation",
        "claim_instructions": "Coordinator reads prompt_path, spawns ONE Task, sets status to claimed with worker id, then completed after handoff.",
    }
    if dry_run:
        print(json.dumps(payload, indent=2))
        return True
    PROMPT_PATH.write_text(prompt, encoding="utf-8")
    DISPATCH_JSON.parent.mkdir(parents=True, exist_ok=True)
    DISPATCH_JSON.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    try:
        rel = DISPATCH_JSON.relative_to(REPO)
    except ValueError:
        rel = DISPATCH_JSON
    print(f"wrote {rel} action={action}")
    return True


def run_dispatch(
    *,
    tip_sha: str,
    run_id: int,
    run_number: int | str,
    conclusion: str,
    dry_run: bool,
    force: bool,
) -> int:
    conclusion = (conclusion or "").lower()
    if conclusion not in ("success", "failure"):
        print(f"skip dispatch: conclusion={conclusion!r} (only success|failure)")
        return 0

    existing = load_dispatch()
    if not force and dispatch_blocks_new_pending(existing, tip_sha, run_id):
        print("skip: single-flight pending dispatch still active")
        return 0

    canonical = CANONICAL.read_text(encoding="utf-8") if CANONICAL.is_file() else ""
    phase_row = parse_phase1_next_open(canonical) if conclusion == "success" else None
    failure_summary = ""
    action = "start_worker" if conclusion == "success" else "start_ci_fix"
    if action == "start_ci_fix":
        failure_summary = _fetch_failed_jobs_summary(run_id)

    write_dispatch(
        action=action,
        tip_sha=tip_sha,
        run_id=run_id,
        run_number=run_number,
        conclusion=conclusion,
        phase_row=phase_row,
        failure_summary=failure_summary,
        dry_run=dry_run,
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tip-sha", required=True)
    parser.add_argument("--run-id", type=int, required=True)
    parser.add_argument("--run-number", required=True)
    parser.add_argument("--conclusion", required=True)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true", help="Replace pending dispatch")
    args = parser.parse_args()
    return run_dispatch(
        tip_sha=args.tip_sha.strip(),
        run_id=args.run_id,
        run_number=args.run_number,
        conclusion=args.conclusion.strip(),
        dry_run=args.dry_run,
        force=args.force,
    )


if __name__ == "__main__":
    raise SystemExit(main())