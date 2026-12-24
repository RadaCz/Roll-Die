# SOT editor locks

JSON lock files (`*.lock`) for single-editor guarded paths. See `tools/sot_editor_lock.py` and `.cursor/rules/sot-single-editor.mdc`.

Coordinator acquires before spawning workers that might touch SOT; release after handoff merge. Pre-commit runs `check-staged` when guarded paths are staged.