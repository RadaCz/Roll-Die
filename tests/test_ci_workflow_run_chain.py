"""CI same-workflow gate → verify chain contracts (Texera-style queue)."""

from __future__ import annotations

from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
CI_GATE = REPO / ".github" / "workflows" / "ci.yml"
CI_AUTO = REPO / ".github" / "workflows" / "ci-autoadvance.yml"
WORKFLOWS_DIR = REPO / ".github" / "workflows"
AGENT_GATES = REPO / "tools" / "agent_gates.py"
PRE_COMMIT = REPO / ".githooks" / "pre-commit"
PRE_PUSH = REPO / ".githooks" / "pre-push"


def _text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def test_gate_workflow_includes_light_and_heavy_jobs():
    text = _text(CI_GATE)
    assert 'name: CI test gate' in text
    assert "workflow_run:" not in text
    assert "one-commit-per-push" not in text
    assert "cancel-in-progress: ${{ github.ref == 'refs/heads/agent/nightly-development' }}" in text
    assert "contracts:" in text
    assert "backend-postgres:" in text
    assert "needs.contracts.result" in text
    assert "docs-contracts:" in text
    assert "push-range-meta:" not in text


def test_local_commit_and_push_gates_do_not_enforce_commit_count():
    gates = _text(AGENT_GATES)
    ci = _text(CI_GATE)
    assert "one-push" not in gates
    assert "MAX_COMMITS_PER_PUSH" not in gates
    assert "one-commit-per-push" not in ci
    assert "cost-push" in _text(PRE_PUSH)
    assert "cost-push" not in _text(PRE_COMMIT)


def test_no_secondary_ci_verify_workflow_file():
    assert not (WORKFLOWS_DIR / "ci-verify.yml").exists()


def test_autoadvance_artifact_workflow_has_no_in_repo_consumer():
    assert not CI_AUTO.exists()


def test_agent_gates_ci_conclusion_targets_ci_yml():
    gates = (REPO / "tools" / "agent_gates.py").read_text(encoding="utf-8")
    assert 'CI_WORKFLOW_FILE = "ci.yml"' in gates
    assert '"--workflow=ci.yml"' in gates or "CI_WORKFLOW_FILE" in gates


def test_context_sync_paths_are_excluded_from_product_ci_pushes():
    text = CI_GATE.read_text(encoding="utf-8")
    assert "paths-ignore:" in text
    for path in (
        "docs/AGENT_CONTEXT.md",
        "docs/PROJECT_ALTITUDE_MAP.md",
        ".agent/ci_dispatch.json",
        ".agent/docs-buffer/ci_dispatch_prompt.md",
    ):
        assert f"      - {path}" in text


def test_context_sync_workflow_is_retired():
    """The bookkeeping bridge must not remain an available GitHub workflow."""
    assert not (WORKFLOWS_DIR / "agent-context-ci-sync.yml").exists()


def test_ci_evidence_does_not_schedule_or_block_workers():
    watcher = (REPO / ".cursor" / "rules" / "ci-context-watcher.mdc").read_text(encoding="utf-8")
    coordinator = (REPO / ".cursor" / "rules" / "coordinator-workflow.mdc").read_text(encoding="utf-8")
    validator = (REPO / "tools" / "validate_coordinator_task.py").read_text(encoding="utf-8")
    assert "workflow_run" not in watcher
    assert "ci_dispatch_next_worker.py" not in watcher
    assert "status=pending" not in coordinator
    assert "DISPATCH_SPAWN_OVERRIDE" not in coordinator
    assert "_ci_dispatch_pending_error" not in validator


def test_heavy_jobs_require_classification_and_e2e_can_start_independently():
    import re

    text = _text(CI_GATE)
    assert "needs: [changes, docs-buffer-gate]" in text
    assert "needs.contracts.result == 'skipped'" not in text
    for job in (
        "backend",
        "backend-postgres",
        "runtime-image-proof",
        "backend-slow",
        "frontend",
        "e2e-deps",
        "e2e",
    ):
        block = re.split(r"\n  [\w-]+:\n", text.split(f"\n  {job}:\n", 1)[1], maxsplit=1)[0]
        condition = re.search(r"    if: \|\n((?:      [^\n]*\n)+)", block).group(1)
        assert "needs.changes.result == 'success'" in condition
        if job not in ("e2e-deps", "e2e"):
            assert "needs.contracts.result == 'success'" in condition
        if job == "e2e":
            assert "needs.e2e-deps.result == 'success'" in condition
            assert "needs.frontend.result" not in condition
            assert "needs.contracts.result" not in condition

    e2e_deps_needs = re.search(r"\n  e2e-deps:\n.*?needs: (\[[^\]]+\])", text, re.DOTALL)
    assert e2e_deps_needs and "frontend" not in e2e_deps_needs.group(1)
    assert "contracts" not in e2e_deps_needs.group(1)

    e2e_needs = re.search(r"\n  e2e:\n.*?needs: (\[[^\]]+\])", text, re.DOTALL)
    assert e2e_needs and "e2e-deps" in e2e_needs.group(1)
    assert "contracts" not in e2e_needs.group(1)
    assert "e2e-installed-${{ hashFiles('requirements-dev.lock', 'frontend/package-lock.json') }}" in text
    assert ".venv-e2e" in text

    assert "needs.e2e.result == 'success'" in text
    docs_contracts = re.split(r"\n  [\w-]+:\n", text.split("\n  docs-contracts:\n", 1)[1], maxsplit=1)[0]
    assert "needs.changes.outputs.docs_only == 'true'" in docs_contracts
    assert "cache-dependency-path: requirements-docs.lock" in docs_contracts
    assert "pip install --require-hashes -r requirements-docs.lock" in docs_contracts
    assert "requirements-dev.lock" not in docs_contracts
    assert (REPO / "requirements-docs.lock").is_file()
    contracts = re.split(r"\n  [\w-]+:\n", text.split("\n  contracts:\n", 1)[1], maxsplit=1)[0]
    assert "needs.changes.outputs.docs_only != 'true'" in contracts
    assert not (REPO / ".github" / "workflows" / "ci-fast.yml").exists()
    assert "agent/nightly-development" in text
    assert "chapter-one-cleric" in text

    assert not (WORKFLOWS_DIR / "post-ci-deploy.yml").exists()
