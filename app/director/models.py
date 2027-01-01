"""Typed shapes for ScenePackage DM-1 and action proposals."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal


@dataclass(frozen=True)
class StructuredActionProposal:
    interaction_id: str | None
    normalized_action: str
    intent_kind: str | None = None
    target_refs: tuple[str, ...] = ()
    approach: str | None = None
    item_reference: str | None = None
    ability: str | None = None
    confidence: float = 0.0
    needs_clarification: bool = False
    clarification_question: str | None = None
    narrative_only: bool = False
    narrative_hint: str | None = None
    unsupported: bool = False
    unsupported_message: str | None = None
    # Concrete, scene-bound choices for a non-committed orientation question.
    # Each entry carries the same interaction id the ScenePackage exposes, so
    # the UI can route the follow-up through the authoritative chip path.
    clarify_options: tuple[dict[str, str], ...] = ()


InterpretKind = Literal[
    "passthrough",
    "normalized",
    "narrative",
    "clarification",
    "unsupported",
]


@dataclass(frozen=True)
class InterpretResult:
    kind: InterpretKind
    action_text: str = ""
    player_message: str = ""
    proposal: StructuredActionProposal | None = None


def interaction_to_dict(
    *,
    interaction_id: str,
    label: str,
    category: str,
    suggested_action_text: str | None,
    preconditions: dict[str, Any] | None = None,
    resolution: dict[str, Any] | None = None,
    requires_roll: bool = False,
    outcomes_summary: str = "",
    intent_binding: dict[str, Any] | None = None,
) -> dict[str, Any]:
    row = {
        "interaction_id": interaction_id,
        "label": label,
        "category": category,
        "suggested_action_text": suggested_action_text,
        "preconditions": preconditions or {},
        "resolution": resolution or {"type": "engine_intent"},
        "consumes_turn": True,
        "requires_roll": requires_roll,
        "outcomes_summary": outcomes_summary,
    }
    if intent_binding is not None:
        row["intent_binding"] = intent_binding
    return row
