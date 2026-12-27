"""Spawn prompt checklist — tools/validate_spawn_prompt.py."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
VALIDATOR = REPO / "tools" / "validate_spawn_prompt.py"
AGENT_CONTEXT = REPO / "docs" / "AGENT_CONTEXT.md"
ALTITUDE_MAP = REPO / "docs" / "PROJECT_ALTITUDE_MAP.md"

# Import extractors for building valid prompts in tests.
sys.path.insert(0, str(REPO / "tools"))
from validate_spawn_prompt import (  # noqa: E402
    extract_agent_context_markers,
    extract_altitude_map_markers,
)


def _run(text: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(VALIDATOR), "-"],
        input=text,
        capture_output=True,
        text=True,
        cwd=REPO,
    )


def _minimal_valid_tail() -> str:
    agent = extract_agent_context_markers(AGENT_CONTEXT.read_text(encoding="utf-8"))
    altitude = extract_altitude_map_markers(ALTITUDE_MAP.read_text(encoding="utf-8"))
    agent_line = (
        f"AGENT_CONTEXT sync: Last updated (UTC) {agent['last_updated']} "
        f"origin tip {agent['origin_tip']}"
    )
    altitude_line = (
        f"Altitude map: Last updated {altitude['last_updated']} "
        f"origin tip {altitude['origin_tip']}"
    )
    return f"{agent_line}\n{altitude_line}"


def _base_checklist_body(*, include_live_excerpts: bool) -> str:
    live = f"\n{_minimal_valid_tail()}\n" if include_live_excerpts else "\nRead docs/AGENT_CONTEXT.md first for owner gates.\n"
    return f"""
## Goal
Phase 1 #2 engine combat resolver spine — extend turn_resolution tests.

## Tip
origin tip on branch (paste live excerpt below — not validator proof by itself).

## SOT
No parallel SOT edits; single editor; coordinator holds locks.
{live}
Return seven-section HANDOFF per HANDOFF_TEMPLATE before exit.

## Prior worker handoff
none — first worker in chain
"""


def test_validate_spawn_prompt_rejects_empty() -> None:
    proc = _run("")
    assert proc.returncode != 0


def test_validate_spawn_prompt_rejects_filename_only_agent_context() -> None:
    proc = _run(_base_checklist_body(include_live_excerpts=False))
    assert proc.returncode != 0, proc.stderr
    assert "live excerpt" in proc.stderr


def test_validate_spawn_prompt_accepts_checklist_with_live_excerpts() -> None:
    proc = _run(_base_checklist_body(include_live_excerpts=True))
    assert proc.returncode == 0, proc.stderr


def test_validate_spawn_prompt_rejects_stale_agent_context_excerpt() -> None:
    agent = extract_agent_context_markers(AGENT_CONTEXT.read_text(encoding="utf-8"))
    body = _base_checklist_body(include_live_excerpts=True)
    for value in agent.values():
        body = body.replace(value, "1999-01-01T00:00Z-stale")
    proc = _run(body)
    assert proc.returncode != 0
    assert "AGENT_CONTEXT live excerpt" in proc.stderr