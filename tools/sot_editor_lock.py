#!/usr/bin/env python3
"""Single-editor locks for queue / SOT markdown files.

Lock files live under `.agent/locks/` (one `*.lock` per guarded repo path).
Only the coordinator should hold locks while workers run; workers acquire only
when explicitly delegated SOT edits (sequential one-worker).

Usage:
  python tools/sot_editor_lock.py acquire --holder coordinator --path docs/CANONICAL_PRIORITY.md
  python tools/sot_editor_lock.py release --holder coordinator --path docs/CANONICAL_PRIORITY.md
  python tools/sot_editor_lock.py status
  python tools/sot_editor_lock.py check-staged   # exit 1 if violation (used by agent_gates)
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LOCKS_DIR = REPO / ".agent" / "locks"

# Paths guarded by single-editor policy (headers / queue SOT).
SOT_SINGLE_EDITOR_PATHS = frozenset(
    {
        "docs/CANONICAL_PRIORITY.md",
        "docs/AGENT_CONTEXT.md",
        "docs/NIGHTLY_DEVELOPMENT_STATE.md",
        "docs/RADA_BUILD_QUEUE.md",
    }
)


def _normalize(path: str) -> str:
    p = path.replace("\\", "/")
    if p.startswith("./"):
        p = p[2:]
    return p


def _lock_file_for(repo_path: str) -> Path:
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", _normalize(repo_path)).strip("_")
    return LOCKS_DIR / f"{slug}.lock"


def _read_lock(lock_path: Path) -> dict | None:
    if not lock_path.is_file():
        return None
    try:
        return json.loads(lock_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"holder": "<unreadable>", "path": "?", "since": "?"}


def _write_lock(lock_path: Path, payload: dict) -> None:
    LOCKS_DIR.mkdir(parents=True, exist_ok=True)
    lock_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def acquire(path: str, holder: str, force: bool = False) -> int:
    repo_path = _normalize(path)
    if repo_path not in SOT_SINGLE_EDITOR_PATHS:
        print(f"sot-lock: path not in SOT allowlist: {repo_path}", file=sys.stderr)
        return 1
    lock_path = _lock_file_for(repo_path)
    existing = _read_lock(lock_path)
    if existing and existing.get("holder") != holder and not force:
        print(
            f"sot-lock GATE: {repo_path} locked by {existing.get('holder')!r} "
            f"since {existing.get('since')!r}; release or use --force",
            file=sys.stderr,
        )
        return 1
    payload = {
        "holder": holder,
        "path": repo_path,
        "since": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pid": os.getpid(),
    }
    _write_lock(lock_path, payload)
    return 0


def release(path: str, holder: str) -> int:
    repo_path = _normalize(path)
    lock_path = _lock_file_for(repo_path)
    existing = _read_lock(lock_path)
    if not existing:
        return 0
    if existing.get("holder") != holder:
        print(
            f"sot-lock GATE: cannot release {repo_path}: held by {existing.get('holder')!r}, "
            f"not {holder!r}",
            file=sys.stderr,
        )
        return 1
    lock_path.unlink(missing_ok=True)
    return 0


def status_cmd() -> int:
    LOCKS_DIR.mkdir(parents=True, exist_ok=True)
    any_lock = False
    for repo_path in sorted(SOT_SINGLE_EDITOR_PATHS):
        lock_path = _lock_file_for(repo_path)
        data = _read_lock(lock_path)
        if data:
            any_lock = True
            print(f"{repo_path}: holder={data.get('holder')} since={data.get('since')}")
        else:
            print(f"{repo_path}: (unlocked)")
    return 0 if not any_lock else 0


def _staged_paths() -> list[str]:
    import subprocess

    proc = subprocess.run(
        ["git", "diff", "--cached", "--name-only"],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        return []
    return [_normalize(p) for p in proc.stdout.splitlines() if p.strip()]


def check_staged(holder: str | None = None) -> list[str]:
    """Return human-readable errors (empty = ok)."""
    errors: list[str] = []
    staged = _staged_paths()
    if not staged:
        return errors

    sot_staged = [p for p in staged if p in SOT_SINGLE_EDITOR_PATHS]
    if not sot_staged:
        return errors

    for repo_path in sot_staged:
        lock_path = _lock_file_for(repo_path)
        data = _read_lock(lock_path)
        if not data:
            continue
        lock_holder = data.get("holder")
        effective = holder or os.environ.get("SOT_LOCK_HOLDER", "")
        if effective and lock_holder == effective:
            continue
        if not effective:
            errors.append(
                f"SOT lock active for staged {repo_path} (holder={lock_holder!r}). "
                "Set SOT_LOCK_HOLDER to match holder or release lock before commit."
            )
        else:
            errors.append(
                f"SOT lock mismatch on {repo_path}: lock held by {lock_holder!r}, "
                f"committer declares {effective!r}"
            )

    return errors


def count_sot_staged(staged: list[str] | None = None) -> list[str]:
    paths = staged if staged is not None else _staged_paths()
    return [p for p in paths if p in SOT_SINGLE_EDITOR_PATHS]


def main() -> int:
    parser = argparse.ArgumentParser(description="SOT single-editor locks")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_acq = sub.add_parser("acquire")
    p_acq.add_argument("--holder", required=True)
    p_acq.add_argument("--path", action="append", required=True)
    p_acq.add_argument("--force", action="store_true")

    p_rel = sub.add_parser("release")
    p_rel.add_argument("--holder", required=True)
    p_rel.add_argument("--path", action="append", required=True)

    sub.add_parser("status")
    p_chk = sub.add_parser("check-staged")
    p_chk.add_argument("--holder", default="")

    args = parser.parse_args()
    if args.cmd == "acquire":
        code = 0
        for path in args.path:
            code = acquire(path, args.holder, force=args.force) or code
        return code
    if args.cmd == "release":
        code = 0
        for path in args.path:
            code = release(path, args.holder) or code
        return code
    if args.cmd == "status":
        return status_cmd()
    if args.cmd == "check-staged":
        errs = check_staged(holder=args.holder or None)
        for e in errs:
            print(f"sot-lock GATE: {e}", file=sys.stderr)
        return 1 if errs else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())