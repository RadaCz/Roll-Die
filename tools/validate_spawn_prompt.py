#!/usr/bin/env python3
"""Validate Task spawn prompt text has mandatory parent checklist sections.

Template: docs/agent-skills/spawn-worker-prompt-template.md
Rule: .cursor/rules/task-spawn-require-prompt.mdc (HALT if this script exits non-zero)

Reads stdin or a file path. Complements validate_coordinator_task.py (JSON shape).

Requires concrete excerpts copied from live docs/AGENT_CONTEXT.md and
docs/PROJECT_ALTITUDE_MAP.md (Last updated and/or origin tip) — filename-only
mentions do not pass.

Usage:
  type prompt.txt | python tools/validate_spawn_prompt.py -
  python tools/validate_spawn_prompt.py path/to/prompt.md

Exit 0 when all required markers present; stderr + exit 1 otherwise.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

# Flexible: section title OR inline keyword (case-insensitive).
REQUIRED_MARKERS: list[tuple[str, re.Pattern[str]]] = [
    ("goal / slice objective", re.compile(r"(?im)^#+\s*goal\b|\bgoal\s*:")),
    ("origin tip SHA", re.compile(r"(?i)\b(9c1a031f|[0-9a-f]{7,40})\b.*tip|tip.*\b[0-9a-f]{7,40}\b")),
    ("forbid parallel SOT / single editor", re.compile(r"(?i)parallel.*(sot|AGENT_CONTEXT|CANONICAL)|single.editor|no parallel.*edit")),
    ("return HANDOFF / seven-section", re.compile(r"(?i)HANDOFF|seven.section|HANDOFF_TEMPLATE")),
]

AGENT_CONTEXT_PATH = Path("docs/AGENT_CONTEXT.md")
ALTITUDE_MAP_PATH = Path("docs/PROJECT_ALTITUDE_MAP.md")

_RE_AGENT_LAST_UPDATED = re.compile(
    r"\*\*Last updated \(UTC\)\*\*\s*\|\s*([^|\n]+)",
)
_RE_AGENT_ORIGIN_TIP = re.compile(
    # The live table has had two compatible shapes over time: the older
    # ``origin tip | **`sha`**`` cell and the current cell that says
    # ``Git HEAD is authoritative; last recorded exact proof is `sha``.
    # Parse the first SHA in the value cell instead of coupling the gate to
    # one prose sentence.
    r"\*\*origin tip[^|]*\*\*\s*\|[^\n]*?`([0-9a-f]{7,40})`",
    re.IGNORECASE,
)
_RE_ALTITUDE_LAST_UPDATED = re.compile(
    r"\*\*Last updated:\*\*\s*([^\s·]+)",
)
_RE_ALTITUDE_ORIGIN_TIP = re.compile(
    r"\*\*origin tip:\*\*\s*`([0-9a-f]{7,40})`",
    re.IGNORECASE,
)


def extract_agent_context_markers(content: str) -> dict[str, str]:
    """Parse sync-table fields used as live-read proof in spawn prompts."""
    markers: dict[str, str] = {}
    m = _RE_AGENT_LAST_UPDATED.search(content)
    if m:
        markers["last_updated"] = m.group(1).strip()
    m = _RE_AGENT_ORIGIN_TIP.search(content)
    if m:
        markers["origin_tip"] = m.group(1).lower()
    return markers


def extract_altitude_map_markers(content: str) -> dict[str, str]:
    markers: dict[str, str] = {}
    m = _RE_ALTITUDE_LAST_UPDATED.search(content)
    if m:
        markers["last_updated"] = m.group(1).strip()
    m = _RE_ALTITUDE_ORIGIN_TIP.search(content)
    if m:
        markers["origin_tip"] = m.group(1).lower()
    return markers


def prompt_contains_live_excerpt(prompt: str, markers: dict[str, str]) -> bool:
    """True when prompt includes at least one current marker value from the live file."""
    for key in ("last_updated", "origin_tip"):
        value = markers.get(key)
        if value and value in prompt:
            return True
    return False


def live_excerpt_errors(
    prompt: str,
    repo_root: Path,
) -> list[str]:
    errors: list[str] = []
    agent_path = repo_root / AGENT_CONTEXT_PATH
    altitude_path = repo_root / ALTITUDE_MAP_PATH

    if not agent_path.is_file():
        errors.append(f"missing live file: {AGENT_CONTEXT_PATH} — cannot verify read receipt")
        return errors
    if not altitude_path.is_file():
        errors.append(f"missing live file: {ALTITUDE_MAP_PATH} — cannot verify read receipt")
        return errors

    agent_text = agent_path.read_text(encoding="utf-8")
    altitude_text = altitude_path.read_text(encoding="utf-8")
    agent_markers = extract_agent_context_markers(agent_text)
    altitude_markers = extract_altitude_map_markers(altitude_text)

    if not agent_markers:
        errors.append(
            f"could not parse Last updated / origin tip from {AGENT_CONTEXT_PATH} — fix file or parser"
        )
    elif not prompt_contains_live_excerpt(prompt, agent_markers):
        errors.append(
            "AGENT_CONTEXT live excerpt missing or stale — paste Last updated (UTC) "
            f"and/or origin tip from {AGENT_CONTEXT_PATH} "
            f"(current: last_updated={agent_markers.get('last_updated', '?')}, "
            f"tip={agent_markers.get('origin_tip', '?')})"
        )

    if not altitude_markers:
        errors.append(
            f"could not parse Last updated / origin tip from {ALTITUDE_MAP_PATH} — fix file or parser"
        )
    elif not prompt_contains_live_excerpt(prompt, altitude_markers):
        errors.append(
            "PROJECT_ALTITUDE_MAP live excerpt missing or stale — paste Last updated "
            f"and/or origin tip from {ALTITUDE_MAP_PATH} "
            f"(current: last_updated={altitude_markers.get('last_updated', '?')}, "
            f"tip={altitude_markers.get('origin_tip', '?')})"
        )

    return errors


def validate_prompt_text(text: str, repo_root: Path | None = None) -> list[str]:
    errors: list[str] = []
    if not text or not text.strip():
        return ["prompt is empty — HALT; do not spawn Task"]
    if len(text.strip()) < 120:
        errors.append(
            "prompt suspiciously short (<120 chars) — generic one-line prompts are forbidden"
        )
    for label, pattern in REQUIRED_MARKERS:
        if not pattern.search(text):
            errors.append(f"missing required prompt content: {label}")
    if "## Prior worker handoff" not in text and "prior worker handoff" not in text.lower():
        errors.append(
            "missing ## Prior worker handoff section (required when chaining; "
            "use 'none — first worker' if first spawn)"
        )

    root = repo_root if repo_root is not None else Path(__file__).resolve().parents[1]
    errors.extend(live_excerpt_errors(text, root))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate Task prompt checklist sections")
    parser.add_argument(
        "path",
        nargs="?",
        default="-",
        help="Prompt file or - for stdin",
    )
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=None,
        help="Repository root (default: parent of tools/)",
    )
    args = parser.parse_args()
    if args.path == "-":
        text = sys.stdin.read()
    else:
        text = Path(args.path).read_text(encoding="utf-8")
    errors = validate_prompt_text(text, repo_root=args.repo_root)
    for e in errors:
        print(f"spawn-prompt GATE: {e}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
