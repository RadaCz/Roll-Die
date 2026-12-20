"""Optional LLM intent interpreter for Normal tier (constrained JSON).

Deterministic goal+method binding for social/exploration verbs lives in
``lite_interpreter`` + location open-intent hooks backed by
``app.engine.social_inquiry`` and ``open_intent_engine`` — same engine resolvers
for Lite and Normal. This module only upgrades soft narrative stubs via LLM.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

import httpx

from app.ai.base import NarrationContext, NarrationRequest
from app.ai.errors import RETRYABLE_PROVIDER_ERRORS
from app.ai.provider_call_stats import take_provider_call_stats
from app.ai.registry import narration_gateway_for
from app.settings import Settings

from .models import StructuredActionProposal
from app.engine.social_inquiry import (
    fold_social_text,
    is_ask_price_inquiry,
    is_explicit_pay_consent,
    is_refuse_pay_at_scene,
    is_shared_social_attempt,
    resolve_social_skill,
    scene_subject_re_for_package,
)

logger = logging.getLogger(__name__)


def _interaction_row(package: dict[str, Any], *needles: str) -> dict[str, Any] | None:
    for row in package.get("interactions") or []:
        iid = str(row.get("interaction_id") or "").casefold()
        if any(needle in iid for needle in needles):
            return row
    return None


def _normalized_persuade_action(
    row: dict[str, Any],
    skill: str,
    *,
    cs: bool,
) -> str:
    base = str(row.get("suggested_action_text") or "").strip()
    folded = base.casefold()
    if skill == "Intimidation":
        if "rell" in folded:
            return "intimidate Rell to drop the false toll"
        if "sera" in folded:
            return "intimidate Sera to release the crate"
        return base or "intimidate to end the standoff"
    if skill == "Deception":
        if "rell" in folded:
            return "bluff Rell as a Green Hand courier" if not cs else "oklamat Rella jako posla"
        if "sera" in folded:
            return "bluff Sera about the crate ledger" if not cs else "oklamat Seru ohledně knihy"
        return base or "bluff through the conflict"
    return base or "persuade to resolve the standoff"


def interpret_deterministic_normal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    """Goal+method binding for Normal tier using the same ScenePackage + engine skills as Lite."""
    folded = fold_social_text(text)
    subject_re = scene_subject_re_for_package(package)
    cs = language == "cs"

    if is_ask_price_inquiry(folded, subject_re=subject_re):
        row = _interaction_row(package, "ask_", "price")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="talk",
                confidence=0.86,
            )

    if is_explicit_pay_consent(folded, subject_re=subject_re):
        row = _interaction_row(package, "pay", "bribe")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="talk",
                confidence=0.88,
            )

    if is_refuse_pay_at_scene(folded, package):
        question = (
            "Nechceš platit — chceš vyjednávat, nebo jít do konfliktu?"
            if cs
            else "You refuse to pay — do you want to negotiate or escalate?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )

    if not is_shared_social_attempt(folded, package):
        return None

    row = _interaction_row(package, "persuade", "bluff", "negotiate", "social")
    if not row:
        return None

    skill = resolve_social_skill(text, package)
    if skill is None:
        question = (
            "Chceš přesvědčit, oklamat, nebo zastrašit?"
            if cs
            else "Do you want to persuade, bluff, or intimidate?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    return StructuredActionProposal(
        interaction_id=row["interaction_id"],
        normalized_action=_normalized_persuade_action(row, skill, cs=cs),
        intent_kind="talk",
        confidence=0.84,
        ability=skill,
    )

_RETRYABLE = RETRYABLE_PROVIDER_ERRORS + (httpx.ConnectError, httpx.ReadError)


def _interaction_roster(package: dict[str, Any]) -> str:
    lines = []
    for row in package.get("interactions") or []:
        iid = row.get("interaction_id")
        label = row.get("label")
        action = row.get("suggested_action_text") or ""
        lines.append(f"- {iid}: {label} | canonical={action!r}")
    return "\n".join(lines) or "- (none)"


def _proposal_from_llm_content(
    text: str,
    content: str,
    *,
    allowed: set[str],
    package: dict[str, Any],
) -> StructuredActionProposal | None:
    match = re.search(r"\{.*\}", content, re.S)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
    if data.get("unsupported") is True:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            unsupported=True,
            unsupported_message=str(data.get("unsupported_message") or "That request is not possible here."),
            confidence=float(data.get("confidence") or 0.6),
        )
    if data.get("needs_clarification"):
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=str(data.get("clarification_question") or "What do you want to do?"),
            confidence=float(data.get("confidence") or 0.5),
        )
    if data.get("narrative_only") is True:
        hint = data.get("narrative_hint") or data.get("scene_response")
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            narrative_only=True,
            narrative_hint=str(hint).strip() if hint else None,
            confidence=float(data.get("confidence") or 0.5),
        )
    iid = data.get("interaction_id")
    if not iid or iid not in allowed:
        return None
    row = next(r for r in package["interactions"] if r["interaction_id"] == iid)
    action = row.get("suggested_action_text") or text.strip()
    approach = data.get("approach")
    return StructuredActionProposal(
        interaction_id=iid,
        normalized_action=action,
        approach=str(approach).strip() if approach else None,
        confidence=float(data.get("confidence") or 0.7),
    )


async def interpret_with_llm(
    text: str,
    package: dict[str, Any],
    *,
    settings: Settings,
) -> StructuredActionProposal | None:
    """Returns None on any failure so caller can fall back to Lite."""
    gateway = narration_gateway_for(settings)
    if not gateway.has_online_providers:
        return None
    allowed = {row["interaction_id"] for row in package.get("interactions") or []}
    if not allowed:
        return None
    system = (
        "Classify player roleplay for a tabletop scene. Respond with JSON only. "
        "Use exactly one outcome: "
        '(1) {"interaction_id":"<id from list>","confidence":0-1,"needs_clarification":false,'
        '"approach":"inspect|listen|pry|force|find_support|optional"} '
        '(2) {"narrative_only":true,"narrative_hint":"short in-scene description, no dice or rewards"} '
        '(3) {"needs_clarification":true,"clarification_question":"..."} '
        '(4) {"unsupported":true,"unsupported_message":"why impossible"}. '
        "Never invent interaction_id not in the list. Never claim rolls, HP, loot, or quest flags changed. "
        "Prefer a listed interaction over narrative_only when the player targets a scene object or NPC."
    )
    objects = package.get("objects") or []
    object_lines = "\n".join(
        f"- {row.get('object_id')}: {row.get('label')} ({row.get('state')})"
        for row in objects
    ) or "- (none)"
    user = (
        f"Scene: {package.get('location_id')}\n"
        f"Objects present:\n{object_lines}\n"
        f"Allowed interactions:\n{_interaction_roster(package)}\n"
        f"Player text: {text}"
    )
    request = NarrationRequest(
        context=NarrationContext(
            action=text.strip(),
            events=(),
            location=str(package.get("location_id") or ""),
            memories=(),
        ),
        system_prompt=system,
        user_prompt=user,
    )

    for entry in gateway.providers:
        take_provider_call_stats()
        try:
            raw = await entry.complete(request)
        except _RETRYABLE as exc:
            take_provider_call_stats()
            logger.info("intent_llm_fallback: %s: %s", entry.name, exc)
            continue
        except Exception as exc:
            take_provider_call_stats()
            logger.info("intent_llm_fallback: %s: %s", entry.name, exc)
            continue
        take_provider_call_stats()
        if not raw.strip():
            continue
        proposal = _proposal_from_llm_content(text, raw, allowed=allowed, package=package)
        if proposal is not None:
            return proposal
        logger.info("intent_llm_fallback: %s returned unparseable intent JSON", entry.name)
    return None