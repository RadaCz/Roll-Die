"""CI dispatch bridge — Phase 0 #6."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]
TOOLS = REPO / "tools"
import sys

sys.path.insert(0, str(TOOLS))
import ci_dispatch_next_worker as dispatch  # noqa: E402


PHASE1_FRAGMENT = """
## Phase 1 — Engine (mechanical spine first)

| # | Item | Status | Notes |
|---|------|--------|--------|
| 1 | **Persistence** | partial | open |
| 2 | **Engine** | **active product** | work |
| 10 | **Standing freezes** | **standing** | skip |
| 3 | **Combat beats** | queued | later |

## Phase 2 — Core loop
"""


def test_parse_phase1_next_open_skips_standing():
    row = dispatch.parse_phase1_next_open(PHASE1_FRAGMENT)
    assert row is not None
    assert row[0] == "Phase 1 #1"
    assert "Persistence" in row[1]


def test_dispatch_blocks_same_tip_pending():
    existing = {
        "status": "pending",
        "tip_sha": "abc123def456",
        "run_id": 99,
    }
    assert dispatch.dispatch_blocks_new_pending(existing, "abc123def4567890", 100)
    assert not dispatch.dispatch_blocks_new_pending(existing, "ffffffffffffffff", 100)


def test_write_dispatch_dry_run(tmp_path, monkeypatch):
    monkeypatch.setattr(dispatch, "DISPATCH_JSON", tmp_path / "ci_dispatch.json")
    monkeypatch.setattr(dispatch, "PROMPT_PATH", tmp_path / "prompt.md")
    changed = dispatch.write_dispatch(
        action="start_worker",
        tip_sha="deadbeef" * 4,
        run_id=1,
        run_number=42,
        conclusion="success",
        phase_row=("Phase 1 #2", "Engine", "active"),
        failure_summary="",
        dry_run=False,
    )
    assert changed
    data = json.loads((tmp_path / "ci_dispatch.json").read_text(encoding="utf-8"))
    assert data["status"] == "pending"
    assert data["action"] == "start_worker"
    assert (tmp_path / "prompt.md").is_file()