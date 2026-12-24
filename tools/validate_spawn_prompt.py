#!/usr/bin/env python3
"""Validate Task spawn prompt text has mandatory parent checklist sections.

Template: docs/agent-skills/spawn-worker-prompt-template.md
Rule: .cursor/rules/task-spawn-require-prompt.mdc (HALT if this script exits non-zero)

Reads stdin or a file path. Complements validate_coordinator_task.py (JSON shape).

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
    ("read AGENT_CONTEXT", re.compile(r"(?i)AGENT_CONTEXT")),
    ("return HANDOFF / seven-section", re.compile(r"(?i)HANDOFF|seven.section|HANDOFF_TEMPLATE")),
]


def validate_prompt_text(text: str) -> list[str]:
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
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate Task prompt checklist sections")
    parser.add_argument(
        "path",
        nargs="?",
        default="-",
        help="Prompt file or - for stdin",
    )
    args = parser.parse_args()
    if args.path == "-":
        text = sys.stdin.read()
    else:
        text = Path(args.path).read_text(encoding="utf-8")
    errors = validate_prompt_text(text)
    for e in errors:
        print(f"spawn-prompt GATE: {e}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())