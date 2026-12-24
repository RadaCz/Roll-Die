"""Deploy / promote workflow contracts (no secret values)."""

from __future__ import annotations

from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
FLY = REPO / ".github" / "workflows" / "fly-deploy.yml"
POST = REPO / ".github" / "workflows" / "post-ci-deploy.yml"
RAIL = REPO / ".github" / "workflows" / "railway-env-sync.yml"
CI = REPO / ".github" / "workflows" / "ci.yml"


def _text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def test_fly_deploy_requires_token_or_fails_clearly():
    text = _text(FLY)
    assert "FLY_API_TOKEN" in text
    assert "missing-fly-token" in text
    assert "setChatMenuButton" in text or "telegram_set_menu_button" in text
    assert "workflow_call:" in text
    assert "workflow_dispatch:" in text
    assert "\n  push:\n" not in text


def test_post_ci_deploy_is_manual_bundle_not_ci_chained():
    text = _text(POST)
    assert "workflow_dispatch:" in text
    assert "workflow_run:" not in text
    assert "fly-deploy.yml" in text
    assert "railway_sync_env.sh" in text


def test_ci_gate_has_no_deploy_jobs():
    text = _text(CI)
    assert "workflow_run:" not in text
    assert "fly-deploy.yml" not in text
    assert "railway_sync_env.sh" not in text
    assert "railway-live-smoke:" not in text
    assert "flyctl deploy" not in text


def test_railway_sync_workflow_is_dispatch_only():
    text = _text(RAIL)
    assert "workflow_dispatch:" in text
    assert "railway_sync_env.sh" in text


def test_ci_optional_promote_behind_flag():
    text = _text(CI)
    assert "promote-main:" in text
    assert "NIGHTLY_PROMOTE_ENABLED" in text
    assert "NIGHTLY_PROMOTE_TOKEN" in text