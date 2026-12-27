#!/usr/bin/env python3
"""Sync CI gate status for origin tip into docs/AGENT_CONTEXT.md (harness-ci / docs-rules).

Read-only regarding game code. Safe to run locally or from agent-context-ci-sync.yml after CI test gate completes.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
AGENT_CONTEXT = REPO / "docs" / "AGENT_CONTEXT.md"
ALTITUDE_MAP = REPO / "docs" / "PROJECT_ALTITUDE_MAP.md"
BRANCH = "agent/nightly-development"
CI_WORKFLOW_FILE = "ci.yml"

_MARKER_START = "<!-- agent-context-ci-sync:start -->"
_MARKER_END = "<!-- agent-context-ci-sync:end -->"
_ALT_CI_RE = re.compile(
    r"(\*\*CI \(`ci\.yml`\):\*\* run )\*\*#?\d+\*\* on `([0-9a-f]+)`",
    re.IGNORECASE,
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _short_sha(sha: str) -> str:
    s = (sha or "").strip().lower()
    return s[:8] if len(s) >= 8 else s


def _sha_matches(head_sha: str, run_head: str) -> bool:
    head_sha = head_sha.strip().lower()
    run_head = (run_head or "").strip().lower()
    return bool(run_head) and (run_head == head_sha or run_head.startswith(head_sha[:12]))


def _git_origin_tip() -> str:
    import os

    for key in ("GITHUB_EVENT_WORKFLOW_RUN_HEAD_SHA", "GITHUB_SHA"):
        v = os.environ.get(key, "").strip()
        if v and len(v) >= 7:
            return v
    proc = subprocess.run(
        ["git", "rev-parse", f"origin/{BRANCH}"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode == 0:
        return proc.stdout.strip()
    proc = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode == 0:
        return proc.stdout.strip()
    raise SystemExit("could not resolve tip SHA (fetch origin or pass --tip-sha)")


def _fetch_ci_run(tip_sha: str) -> dict | None:
    _TOOLS = REPO / "tools"
    if str(_TOOLS) not in sys.path:
        sys.path.insert(0, str(_TOOLS))
    import gh_with_env  # noqa: E402

    gh_with_env.ensure_gh_token()
    proc = gh_with_env.run_gh(
        [
            "run",
            "list",
            f"--workflow={CI_WORKFLOW_FILE}",
            f"--branch={BRANCH}",
            "-L",
            "12",
            "--json",
            "databaseId,number,headSha,status,conclusion,url",
        ],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout, file=sys.stderr)
        return None
    try:
        runs = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return None
    for run in runs:
        if _sha_matches(tip_sha, run.get("headSha", "")):
            return run
    return None


def _format_ci_row(run: dict | None, tip_sha: str) -> str:
    short = _short_sha(tip_sha)
    if not run:
        return (
            f"Run **—** — `head_sha` **`{short}`** — **no matching `gh` run** (poll manually; not verified)."
        )
    num = run.get("number") or run.get("databaseId") or "—"
    status = (run.get("status") or "unknown").lower()
    conclusion = run.get("conclusion") or ""
    head = _short_sha(run.get("headSha", tip_sha))
    if status == "completed":
        label = (conclusion or "unknown").lower()
        if label == "success":
            return f"Run **#{num}** — `head_sha` **`{head}`** — **success** (ci-as-truth: verify run # + SHA match)."
        return f"Run **#{num}** — `head_sha` **`{head}`** — **{label}** (completed)."
    return f"Run **#{num}** — `head_sha` **`{head}`** — **{status}** (not verified green)."


def _local_head_short() -> str:
    proc = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode == 0:
        return _short_sha(proc.stdout.strip())
    return "—"


def _machine_block(polled_utc: str, tip_short: str, local_short: str, ci_row: str) -> str:
    return f"""{_MARKER_START}
| Field | Value |
|-------|--------|
| **Last updated (UTC)** | {polled_utc} |
| **origin tip (`{BRANCH}`)** | **`{tip_short}`** — see latest commit on branch |
| **local HEAD** | **`{local_short}`** |
| **CI (`ci.yml`)** | {ci_row} |
| **CI row maintainer** | `tools/sync_agent_context_ci.py` + `.github/workflows/agent-context-ci-sync.yml` |

Poll: `gh run list --branch {BRANCH} --workflow ci.yml --limit 3 --json number,headSha,status,conclusion`
{_MARKER_END}"""


def _replace_machine_block(text: str, block: str) -> str:
    if _MARKER_START in text and _MARKER_END in text:
        pattern = re.compile(
            re.escape(_MARKER_START) + r".*?" + re.escape(_MARKER_END),
            re.DOTALL,
        )
        return pattern.sub(block, text, count=1)
    # Bootstrap: replace legacy table under "## Last updated / tip / CI"
    section = re.compile(
        r"(## Last updated / tip / CI\s*\n)\| Field \| Value \|.*?\n\n(?=Detail history:|Poll:)",
        re.DOTALL,
    )
    if section.search(text):
        return section.sub(rf"\1{block}\n\n", text, count=1)
    raise SystemExit(f"could not locate CI sync markers or table in {AGENT_CONTEXT}")


def _touch_altitude_map(text: str, polled_utc: str, tip_short: str, run: dict | None) -> str:
    ci_bit = "no matching run"
    if run:
        num = run.get("number") or run.get("databaseId")
        st = (run.get("status") or "").lower()
        conc = run.get("conclusion") or st
        ci_bit = f"run **#{num}** on `{tip_short}` **{conc or st}**"
    new_first = (
        f"**Last updated:** {polled_utc} · **origin tip:** `{tip_short}` · **CI:** {ci_bit}"
    )
    lines = text.splitlines()
    if lines and lines[0].startswith("# Project altitude map"):
        for i, line in enumerate(lines[1:6], start=1):
            if line.startswith("**Last updated:"):
                lines[i] = new_first
                return "\n".join(lines) + ("\n" if text.endswith("\n") else "")
    return text


def sync_agent_context(
    *,
    tip_sha: str,
    touch_altitude: bool,
    dry_run: bool,
) -> bool:
    """Update AGENT_CONTEXT (and optionally altitude map). Returns True if files changed."""
    polled = _utc_now()
    tip_short = _short_sha(tip_sha)
    local_short = _local_head_short()
    run = _fetch_ci_run(tip_sha)
    ci_row = _format_ci_row(run, tip_sha)
    block = _machine_block(polled, tip_short, local_short, ci_row)

    if not AGENT_CONTEXT.is_file():
        raise SystemExit(f"missing {AGENT_CONTEXT}")

    ctx = AGENT_CONTEXT.read_text(encoding="utf-8")
    new_ctx = _replace_machine_block(ctx, block)
    changed = new_ctx != ctx

    new_alt = None
    if touch_altitude and ALTITUDE_MAP.is_file():
        alt = ALTITUDE_MAP.read_text(encoding="utf-8")
        new_alt = _touch_altitude_map(alt, polled, tip_short, run)
        changed = changed or new_alt != alt

    if dry_run:
        print(json.dumps({"changed": changed, "tip": tip_short, "run": run}, indent=2))
        return changed

    if new_ctx != ctx:
        AGENT_CONTEXT.write_text(new_ctx, encoding="utf-8")
        print(f"updated {AGENT_CONTEXT.relative_to(REPO)}")
    if new_alt is not None and new_alt != ALTITUDE_MAP.read_text(encoding="utf-8"):
        ALTITUDE_MAP.write_text(new_alt, encoding="utf-8")
        print(f"updated {ALTITUDE_MAP.relative_to(REPO)}")

    if not changed:
        print("no change")
    return changed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--tip-sha",
        help="Tip SHA to match (default: workflow run head or origin/agent/nightly-development)",
    )
    parser.add_argument(
        "--touch-altitude-map",
        action="store_true",
        help="Refresh PROJECT_ALTITUDE_MAP first-line CI/tip summary",
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    tip = (args.tip_sha or "").strip() or _git_origin_tip()
    try:
        sync_agent_context(
            tip_sha=tip,
            touch_altitude=args.touch_altitude_map,
            dry_run=args.dry_run,
        )
    except SystemExit as exc:
        print(exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())