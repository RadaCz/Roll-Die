"""Spawn prompt checklist — tools/validate_spawn_prompt.py."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
VALIDATOR = REPO / "tools" / "validate_spawn_prompt.py"


def _run(text: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(VALIDATOR), "-"],
        input=text,
        capture_output=True,
        text=True,
        cwd=REPO,
    )


def test_validate_spawn_prompt_rejects_empty() -> None:
    proc = _run("")
    assert proc.returncode != 0


def test_validate_spawn_prompt_accepts_checklist() -> None:
    body = """
## Goal
Phase 1 #2 engine combat resolver spine — extend turn_resolution tests.

## Tip
origin tip d3899578; CI #1802 queued.

## SOT
No parallel SOT edits; single editor; coordinator holds locks.

Read docs/AGENT_CONTEXT.md first for owner gates.

Return seven-section HANDOFF per HANDOFF_TEMPLATE before exit.

## Prior worker handoff
none — first worker in chain
"""
    proc = _run(body)
    assert proc.returncode == 0, proc.stderr