"""Combat open-intent: in-fight free text → mechanical engine intents or scene attacks.

Runs before location hooks so mid-fight phrasing reaches the same interpret path as
combat deck chips without replacing bandit-camp exploration behavior out of combat.
"""

from __future__ import annotations

import re
from typing import Any

from app.engine.intent import (
    ABILITY_SCORE_IMPROVEMENT,
    parse_action_intent,
)

from .models import StructuredActionProposal
from .open_intent_engine import fold_open_intent_text

_COMBAT_MECHANICAL = frozenset(
    {
        "attack",
        "cast_spell",
        "flee",
        "defend",
        "use_item",
        "equip",
        "end_turn",
        "combat_move",
        "disengage",
        "decline_reaction",
        "class_feature",
        "ability_check",
        ABILITY_SCORE_IMPROVEMENT,
    }
)

_ATTACK_INTERACTION_RE = re.compile(
    r"(?:attack|fight|strike|hit|za[uú]to|zautoc|boj).{0,48}"
    r"(?:bell\s+)?warden|"
    r"(?:captain|bandit|goblin|hobgoblin|armor|warden|str[aá]žce)",
    re.I,
)


def _bind_scene_attack_interaction(
    text: str,
    package: dict[str, Any],
) -> StructuredActionProposal | None:
    if not _ATTACK_INTERACTION_RE.search(fold_open_intent_text(text)):
        return None
    for row in package.get("interactions") or []:
        resolution = row.get("resolution") or {}
        if resolution.get("intent_kind") != "attack":
            continue
        iid = str(row.get("interaction_id") or "")
        if not iid:
            continue
        return StructuredActionProposal(
            interaction_id=iid,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="attack",
            confidence=0.88,
        )
    return None


def _package_in_combat(package: dict[str, Any]) -> bool:
    if package.get("in_combat"):
        return True
    caps = package.get("capabilities") or {}
    return bool(caps.get("in_combat"))


def combat_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if not _package_in_combat(package):
        return None

    bound = _bind_scene_attack_interaction(text, package)
    if bound:
        return bound

    # Delegate bandit-camp fallout/social when those interaction rows are still live in combat.
    location = str(package.get("location_id") or "")
    if location == "The Bandit Camp":
        from .bandit_open_intent import bandit_open_intent_proposal

        bandit = bandit_open_intent_proposal(text, package, language=language)
        if bandit is not None:
            return bandit

    intent = parse_action_intent(text)
    if intent.kind in _COMBAT_MECHANICAL and not intent.needs_clarification:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind=intent.kind,
            confidence=max(intent.confidence, 0.85),
        )
    return None