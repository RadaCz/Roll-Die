#!/usr/bin/env python3
"""E2E spec + CI matrix plain-language rename (path-safe replacements only)."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
E2E = REPO / "frontend" / "e2e"

FILE_RENAMES: dict[str, str] = {
    "ac15-screenshots.spec.ts": "narrow-first-session-ui.spec.ts",
    "ac18-before-snapshot.spec.ts": "character-sheet-before-snapshot.spec.ts",
    "ac18-character-screenshots.spec.ts": "character-sheet-screenshots.spec.ts",
    "ac18-level-cap-ui.spec.ts": "character-sheet-level-cap.spec.ts",
    "ac18-pr-screenshots.spec.ts": "character-sheet-pr-screenshots.spec.ts",
    "adventure.spec.ts": "mini-app-adventure-turn.spec.ts",
    "adventure-chronicle-nib-discount.spec.ts": "nib-discount-chronicle.spec.ts",
    "adventure-chronicle-screenshots.spec.ts": "adventure-chronicle-visuals.spec.ts",
    "alpha-chapter-ui-stage-cellar.spec.ts": "chapter-one-stage-cellar-ui.spec.ts",
    "alpha-chapter-ui-stage-finale.spec.ts": "chapter-one-stage-finale-ui.spec.ts",
    "alpha-chapter-ui-stage-market.spec.ts": "chapter-one-stage-market-ui.spec.ts",
    "altar-moral-aftermath-ui-playpass.spec.ts": "altar-moral-aftermath-ui.spec.ts",
    "bandit-moral-aftermath-ui-playpass.spec.ts": "bandit-moral-aftermath-ui.spec.ts",
    "vault-captive-pit-ui-playpass.spec.ts": "vault-captive-pit-ui.spec.ts",
    "open-intent-cellar-ui-playpass.spec.ts": "cellar-open-intent-ui.spec.ts",
    "open-intent-npc-mara-ui-playpass.spec.ts": "mara-corridor-open-intent-ui.spec.ts",
    "open-intent-npc-mara.spec.ts": "mara-corridor-open-intent-api.spec.ts",
    "campaign-continuous-same-hero-ui.spec.ts": "chapter-one-same-hero-ui.spec.ts",
    "campaign-ch1-green-hand-spine-ui-helpers.ts": "chapter-one-green-hand-spine-ui-helpers.ts",
    "campaign-ch1-entry-ui.spec.ts": "chapter-one-rogue-entry-ui.spec.ts",
    "campaign-ch1-fight-ui.spec.ts": "chapter-one-rogue-fight-ui.spec.ts",
    "campaign-ch1-silence-ui.spec.ts": "chapter-one-rogue-silence-ui.spec.ts",
    "campaign-ch1-cleric-bind-ui.spec.ts": "chapter-one-cleric-bind-ui.spec.ts",
    "campaign-ch1-cleric-fight-ui.spec.ts": "chapter-one-cleric-fight-ui.spec.ts",
    "campaign-ch1-cleric-silence-ui.spec.ts": "chapter-one-cleric-silence-ui.spec.ts",
    "campaign-ch1-wizard-bind-ui.spec.ts": "chapter-one-wizard-bind-ui.spec.ts",
    "campaign-ch1-wizard-fight-ui.spec.ts": "chapter-one-wizard-fight-ui.spec.ts",
    "campaign-ch1-wizard-silence-ui.spec.ts": "chapter-one-wizard-silence-ui.spec.ts",
    "exploration-discovery-loop.spec.ts": "cellar-panel-discovery.spec.ts",
    "first-session-living.spec.ts": "first-session-npc-chain.spec.ts",
    "player-journey-hub.spec.ts": "home-hub-navigation.spec.ts",
    "phase3a-bandit-open-intent.spec.ts": "bandit-camp-open-intent.spec.ts",
    "nl-bell-quest.spec.ts": "bell-quest-natural-language.spec.ts",
    "fantasy-combat-character-visual-slice.spec.ts": "narrow-combat-character-visuals.spec.ts",
    "play-fantasy-visual-slice.spec.ts": "fantasy-play-visuals.spec.ts",
    "playtest-4-action-retry.spec.ts": "action-retry-clarify.spec.ts",
    "playtest-5-mobile-ui.spec.ts": "wizard-creation-mobile-layout.spec.ts",
    "playtest-5-screenshots.spec.ts": "wizard-creation-screenshots.spec.ts",
    "playtest-6-mobile-spells.spec.ts": "spell-picker-mobile-layout.spec.ts",
    "playtest-6-screenshots.spec.ts": "character-spell-screenshots.spec.ts",
    "playtest-7-screenshots.spec.ts": "character-sheet-detail-screenshots.spec.ts",
    "loc-tvorba-screenshots.spec.ts": "location-creation-screenshots.spec.ts",
    "combat-p0a-spell-range-screenshots.spec.ts": "combat-spell-range-screenshots.spec.ts",
    "combat-pr3-screenshots.spec.ts": "combat-pr3-visuals.spec.ts",
    "combat-v2-screenshots.spec.ts": "combat-v2-visuals.spec.ts",
    "text-batch-1-screenshots.spec.ts": "ui-text-batch-screenshots.spec.ts",
    "fallen.spec.ts": "defeat-recovery.spec.ts",
    "railway-live-smoke.spec.ts": "deployed-app-health.spec.ts",
}

SUITE_RENAMES: dict[str, tuple[str, str]] = {
    "critical": ("chapter-one-critical", "chapter one critical"),
    "journey-spine": ("chapter-one-spine", "chapter one spine"),
    "journey-rogue": ("chapter-one-rogue", "chapter one rogue"),
    "journey-fighter": ("chapter-one-fighter", "chapter one fighter"),
    "journey-cleric": ("chapter-one-cleric", "chapter one cleric"),
    "journey-wizard": ("chapter-one-wizard", "chapter one wizard"),
    "journey-alt": ("chapter-one-alternate", "chapter one alternate"),
    "regression-combat": ("regression-combat-saves", "combat saves"),
    "regression-open-intent": ("regression-open-intent", "open intent rooms"),
    "regression-class-slices": ("regression-class-cellar", "class cellar spells"),
    "regression-coupling-smoke": ("regression-resume-inventory", "resume and inventory"),
    "responsive": ("responsive-layout", "responsive layout"),
    "visual": ("visual-play-screen", "visual play screen"),
    "extended": ("extended-smoke", "extended smoke"),
}

OLD_E2E_LABEL_TO_NEW: dict[str, str] = {
    "e2e (critical journeys)": "e2e (chapter one critical)",
    "e2e (critical)": "e2e (chapter one critical)",
    "e2e (journey spine)": "e2e (chapter one spine)",
    "e2e (journey rogue)": "e2e (chapter one rogue)",
    "e2e (journey fighter)": "e2e (chapter one fighter)",
    "e2e (journey cleric)": "e2e (chapter one cleric)",
    "e2e (journey wizard)": "e2e (chapter one wizard)",
    "e2e (journey alternate)": "e2e (chapter one alternate)",
    "e2e (regression combat)": "e2e (combat saves)",
    "e2e (regression open intent)": "e2e (open intent rooms)",
    "e2e (regression class slices)": "e2e (class cellar spells)",
    "e2e (regression coupling smoke)": "e2e (resume and inventory)",
    "e2e (extended flows)": "e2e (extended smoke)",
    "e2e (extended)": "e2e (extended smoke)",
    "backend + e2e (critical journeys)": "backend + e2e (chapter one critical)",
    "backend + e2e (journey spine)": "backend + e2e (chapter one spine)",
}

SKIP_IN_REL = (".git/", "node_modules/", ".npm-cache/", "docs/archive/", ".agent/docs-buffer/")
TEXT_SUFFIXES = {".py", ".mjs", ".mts", ".ts", ".tsx", ".md", ".json", ".yml", ".yaml", ".mdc"}


def git_mv(old: Path, new: Path) -> None:
    subprocess.run(["git", "mv", str(old), str(new)], cwd=REPO, check=True)


def path_replace_pairs() -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = []
    for old, new in FILE_RENAMES.items():
        pairs.extend(
            [
                (f"frontend/e2e/{old}", f"frontend/e2e/{new}"),
                (f"e2e/{old}", f"e2e/{new}"),
                (f"**/{old}", f"**/{new}"),
                (old, new),
            ]
        )
    return pairs


def suite_replace_pairs() -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = []
    for old, (new_slug, _) in SUITE_RENAMES.items():
        pairs.extend(
            [
                (f"'{old}'", f"'{new_slug}'"),
                (f'"{old}"', f'"{new_slug}"'),
                (f"--suite={old}", f"--suite={new_slug}"),
            ]
        )
    return pairs


def should_touch(path: Path) -> bool:
    rel = path.relative_to(REPO).as_posix()
    if any(skip in rel for skip in SKIP_IN_REL):
        return False
    return path.suffix in TEXT_SUFFIXES or path.name in ("ci.yml", "CHANGELOG.md")


def apply_pairs(text: str, pairs: list[tuple[str, str]]) -> str:
    for old, new in pairs:
        text = text.replace(old, new)
    return text


def patch_ci_yml() -> None:
    ci = REPO / ".github" / "workflows" / "ci.yml"
    text = ci.read_text(encoding="utf-8")
    text = text.replace("name: CI gate\n", "name: CI test gate\n")
    for job_id, display in {
        "changes": "classify changed files",
        "docs-buffer-gate": "docs buffer gate",
        "contracts": "contract gates",
        "backend": "backend tests",
        "backend-postgres": "postgres backend tests",
        "backend-slow": "slow backend tests",
        "frontend": "frontend unit tests",
        "e2e-deps": "e2e browser deps",
    }.items():
        block = f"\n  {job_id}:\n"
        if block in text and f"\n  {job_id}:\n    name:" not in text:
            text = text.replace(block, f"\n  {job_id}:\n    name: {display}\n")
    for old, (new_slug, label) in SUITE_RENAMES.items():
        text = re.sub(
            rf"- suite: {re.escape(old)}\n\s+label: [^\n]+",
            f"- suite: {new_slug}\n            label: {label}",
            text,
        )
    ci.write_text(text, encoding="utf-8")


def patch_harness() -> None:
    path = E2E / "e2e-harness-config.mjs"
    text = path.read_text(encoding="utf-8")
    const_map = {
        "REGRESSION_COUPLING_SMOKE_BODY": "REGRESSION_RESUME_INVENTORY_BODY",
        "REGRESSION_COUPLING_SMOKE_PHASES": "REGRESSION_RESUME_INVENTORY_PHASES",
        "JOURNEY_SPINE_PHASES": "CHAPTER_ONE_SPINE_PHASES",
        "JOURNEY_ROGUE_PHASES": "CHAPTER_ONE_ROGUE_PHASES",
        "JOURNEY_FIGHTER_PHASES": "CHAPTER_ONE_FIGHTER_PHASES",
        "JOURNEY_CLERIC_PHASES": "CHAPTER_ONE_CLERIC_PHASES",
        "JOURNEY_WIZARD_PHASES": "CHAPTER_ONE_WIZARD_PHASES",
        "JOURNEY_ALT_PHASES": "CHAPTER_ONE_ALTERNATE_PHASES",
        "JOURNEY_PHASES": "CHAPTER_ONE_JOURNEY_PHASES",
    }
    text = apply_pairs(text, list(const_map.items()))
    text = text.replace("fallen: 'e2e/fallen.spec.ts'", "defeatRecovery: 'e2e/defeat-recovery.spec.ts'")
    text = text.replace("DEDICATED_SPECS.fallen", "DEDICATED_SPECS.defeatRecovery")
    text = text.replace("/** Coupling smoke:", "/** Resume + inventory smoke:")
    path.write_text(text, encoding="utf-8")

    d_mts = E2E / "e2e-harness-config.d.mts"
    if d_mts.exists():
        d = d_mts.read_text(encoding="utf-8")
        d = d.replace("REGRESSION_COUPLING_SMOKE_PHASES", "REGRESSION_RESUME_INVENTORY_PHASES")
        d_mts.write_text(d, encoding="utf-8")


def patch_tests() -> None:
    brittle = REPO / "tests" / "test_e2e_brittle_selector_gate.py"
    b = brittle.read_text(encoding="utf-8")
    b = b.replace("'player-journey-hub.spec.ts'", "'home-hub-navigation.spec.ts'")
    b = b.replace(
        "['regression-combat', 'regression-open-intent', 'regression-class-slices', 'regression-coupling-smoke', 'extended']",
        "['regression-combat-saves', 'regression-open-intent', 'regression-class-cellar', 'regression-resume-inventory', 'extended-smoke']",
    )
    brittle.write_text(b, encoding="utf-8")

    ht = (REPO / "tests" / "test_e2e_harness_validation.py").read_text(encoding="utf-8")
    ht = ht.replace("regression-coupling-smoke", "regression-resume-inventory")
    ht = ht.replace(
        "test_regression_shards_cover_full_coupling_suite",
        "test_regression_shards_cover_full_resume_inventory_suite",
    )
    (REPO / "tests" / "test_e2e_harness_validation.py").write_text(ht, encoding="utf-8")

    docs_inv = REPO / "tests" / "test_docs_invariants.py"
    di = docs_inv.read_text(encoding="utf-8")
    di = di.replace(
        '"backend + e2e (critical journeys)": ["backend", "critical"]',
        '"backend + e2e (chapter one critical)": ["backend", "chapter-one-critical"]',
    )
    di = di.replace(
        '"backend + e2e (journey spine)": ["backend", "journey spine"]',
        '"backend + e2e (chapter one spine)": ["backend", "chapter one spine"]',
    )
    docs_inv.write_text(di, encoding="utf-8")

    cc = (REPO / "tests" / "test_ci_workflow_run_chain.py").read_text(encoding="utf-8")
    cc = cc.replace('"journey-cleric"', '"chapter-one-cleric"')
    (REPO / "tests" / "test_ci_workflow_run_chain.py").write_text(cc, encoding="utf-8")


def main() -> None:
    for old, new in FILE_RENAMES.items():
        if not (E2E / old).exists():
            raise SystemExit(f"Missing spec: {old}")
        git_mv(E2E / old, E2E / new)

    pairs = path_replace_pairs() + suite_replace_pairs()
    pairs.extend(OLD_E2E_LABEL_TO_NEW.items())

    touched = 0
    for path in REPO.rglob("*"):
        if not path.is_file() or not should_touch(path):
            continue
        if path.name == "e2e_plain_language_rename.py":
            continue
        text = path.read_text(encoding="utf-8")
        updated = apply_pairs(text, pairs)
        if updated != text:
            path.write_text(updated, encoding="utf-8")
            touched += 1

    patch_ci_yml()
    patch_harness()
    patch_tests()

    qg = REPO / "docs" / "quality-gate-16-spine.json"
    if qg.exists():
        t = qg.read_text(encoding="utf-8")
        t = t.replace('"ci_matrix_label": "journey spine"', '"ci_matrix_label": "chapter one spine"')
        t = t.replace('"ci_job_name": "e2e (journey spine)"', '"ci_job_name": "e2e (chapter one spine)"')
        t = t.replace('"harness_suite": "journey-spine"', '"harness_suite": "chapter-one-spine"')
        qg.write_text(t, encoding="utf-8")

    inv = REPO / "reports" / "e2e-rename-inventory.txt"
    inv.parent.mkdir(parents=True, exist_ok=True)
    lines = ["# Spec renames"] + [f"{a} -> {b}" for a, b in sorted(FILE_RENAMES.items())]
    lines += ["", "# CI matrix"] + [f"{a} -> {b[0]} / e2e ({b[1]})" for a, b in SUITE_RENAMES.items()]
    inv.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Renamed {len(FILE_RENAMES)} specs; updated {touched} files.")


if __name__ == "__main__":
    main()