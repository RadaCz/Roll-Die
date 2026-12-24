"""Contract for live Railway smoke tier (parallel to mockTelegramWebApp E2E)."""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
CI = REPO / ".github" / "workflows" / "ci.yml"
HARNESS = REPO / "frontend" / "e2e" / "e2e-harness-config.mjs"
SMOKE_SCRIPT = REPO / "tools" / "smoke_railway_live.mjs"
DEPLOYMENT = REPO / "docs" / "DEPLOYMENT.md"


def test_smoke_script_skips_without_base_url():
    env = os.environ.copy()
    for key in ("RAILWAY_PUBLIC_BASE_URL", "RAILWAY_PUBLIC_URL", "INVITE_BASE_URL"):
        env.pop(key, None)
    proc = subprocess.run(
        ["node", str(SMOKE_SCRIPT)],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
        env=env,
    )
    assert proc.returncode == 0, proc.stdout + proc.stderr
    assert "SKIP" in (proc.stdout + proc.stderr)


def test_ci_wires_optional_railway_live_smoke_job():
    text = CI.read_text(encoding="utf-8")
    assert "railway-live-smoke:" in text
    assert "smoke_railway_live.mjs" in text
    assert "vars.RAILWAY_PUBLIC_BASE_URL" in text


def test_harness_excludes_live_smoke_from_extended_batch():
    text = HARNESS.read_text(encoding="utf-8")
    assert "'railway-live-smoke.spec.ts'" in text


def test_deployment_docs_mention_live_smoke():
    text = DEPLOYMENT.read_text(encoding="utf-8")
    assert "smoke_railway_live.mjs" in text
    assert "mockTelegramWebApp" in text