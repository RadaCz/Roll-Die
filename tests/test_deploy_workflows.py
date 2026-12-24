"""CI gate must stay test-only; deploy/sync workflows are not in-repo."""

from __future__ import annotations

from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
WORKFLOWS = REPO / ".github" / "workflows"
CI = WORKFLOWS / "ci.yml"

REMOVED_DEPLOY_WORKFLOWS = (
    "fly-deploy.yml",
    "post-ci-deploy.yml",
    "railway-env-sync.yml",
)

REMOVED_NOISE_WORKFLOWS = (
    "docs-contracts.yml",
    "docs-daily-flush.yml",
    "ci-verify.yml",
)


def _text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def test_deploy_workflow_files_removed():
    for name in REMOVED_DEPLOY_WORKFLOWS + REMOVED_NOISE_WORKFLOWS:
        assert not (WORKFLOWS / name).exists(), f"expected removed: {name}"


def test_only_ci_gate_workflow_remains():
    yml_files = sorted(p.name for p in WORKFLOWS.glob("*.yml"))
    assert yml_files == ["agent-context-ci-sync.yml", "ci.yml"]


def test_ci_gate_has_no_deploy_jobs():
    text = _text(CI)
    assert "workflow_run:" not in text
    assert "fly-deploy.yml" not in text
    assert "railway_sync_env.sh" not in text
    assert "railway-live-smoke:" not in text
    assert "flyctl deploy" not in text


def test_ci_optional_promote_behind_flag():
    text = _text(CI)
    assert "promote-main:" in text
    assert "NIGHTLY_PROMOTE_ENABLED" in text
    assert "NIGHTLY_PROMOTE_TOKEN" in text
    assert "flyctl" not in text
    assert "railway-live-smoke" not in text