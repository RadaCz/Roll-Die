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
from app.engine.models import CharacterState
from app.settings import Settings

from .models import StructuredActionProposal
from app.engine.social_inquiry import (
    claimed_social_evidence,
    fold_social_text,
    is_ask_price_inquiry,
    is_conditional_intent,
    is_explicit_pay_consent,
    is_refuse_pay_at_scene,
    is_shared_social_attempt,
    resolve_social_skill,
    scene_subject_re_for_package,
)

logger = logging.getLogger(__name__)

# Stable ScenePackage IDs — never pick the first substring hit.
_PRICE_INTERACTION_BY_LOCATION = {
    "The Moonbroken Landing": "landing.ask_toll_price",
    "The Broken Moon Wharf": "wharf.ask_crate_hush_price",
}
_PAY_INTERACTION_BY_LOCATION = {
    "The Moonbroken Landing": "landing.pay_toll",
    "The Broken Moon Wharf": "wharf.buy_hush",
}
_SOCIAL_INTERACTION_BY_LOCATION = {
    "The Moonbroken Landing": "landing.persuade_rell",
    "The Broken Moon Wharf": "wharf.persuade_sera",
}


def _interaction_by_id(package: dict[str, Any], interaction_id: str) -> dict[str, Any] | None:
    for row in package.get("interactions") or []:
        if row.get("interaction_id") == interaction_id:
            return row
    return None


def _scene_interaction(package: dict[str, Any], kind: str) -> dict[str, Any] | None:
    location = str(package.get("location_id") or "")
    table = {
        "price": _PRICE_INTERACTION_BY_LOCATION,
        "pay": _PAY_INTERACTION_BY_LOCATION,
        "social": _SOCIAL_INTERACTION_BY_LOCATION,
    }[kind]
    interaction_id = table.get(location)
    if not interaction_id:
        return None
    return _interaction_by_id(package, interaction_id)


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
    player = text.strip()

    if is_ask_price_inquiry(folded, subject_re=subject_re):
        row = _scene_interaction(package, "price")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=player,
                intent_kind="talk",
                confidence=0.86,
            )

    if is_conditional_intent(folded) and _PAY_HINT_RE.search(folded):
        question = (
            "To zní jako podmínka — chceš teď zaplatit, zeptat se na cenu, nebo vyjednávat?"
            if cs
            else "That sounds conditional — do you want to pay now, ask the price, or negotiate?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=player,
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )

    if is_explicit_pay_consent(folded, subject_re=subject_re):
        row = _scene_interaction(package, "pay")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=player,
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
            normalized_action=player,
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )

    if not is_shared_social_attempt(folded, package):
        return None

    row = _scene_interaction(package, "social")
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
            normalized_action=player,
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    evidence = claimed_social_evidence(text)
    return StructuredActionProposal(
        interaction_id=row["interaction_id"],
        normalized_action=player,
        intent_kind="talk",
        confidence=0.84,
        ability=skill,
        item_reference=evidence,
    )


_PAY_HINT_RE = re.compile(
    r"\b(pay|bribe|zapla[tťí]\w*|podplat\w*)\b",
    re.I,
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
    approach = data.get("approach")
    skill = resolve_social_skill(text, package)
    interaction = _interaction_by_id(package, str(iid))
    # A Normal provider may understand the player's intent while using prose
    # the deterministic engine does not recognize. Keep social wording when a
    # resolved skill carries the method/evidence into the social resolver; for
    # every other bounded interaction, send the authored engine action instead
    # of letting arbitrary LLM prose become an unknown command.
    normalized_action = text.strip()
    if skill is None and interaction is not None:
        normalized_action = str(
            interaction.get("suggested_action_text") or normalized_action
        ).strip()
    return StructuredActionProposal(
        interaction_id=iid,
        normalized_action=normalized_action,
        approach=str(approach).strip() if approach else None,
        ability=skill,
        item_reference=claimed_social_evidence(text),
        confidence=float(data.get("confidence") or 0.7),
    )


async def interpret_with_llm(
    text: str,
    package: dict[str, Any],
    *,
    settings: Settings,
    character: CharacterState | None = None,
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
    capabilities = package.get("capabilities") or {}
    hero_lines = [
        f"- class: {capabilities.get('character_class') or getattr(character, 'character_class', 'unknown')}",
        f"- race: {capabilities.get('race') or getattr(character, 'race', 'unknown')}",
        f"- level: {capabilities.get('level') or getattr(character, 'level', 1)}",
    ]
    background = getattr(character, "background", None)
    if background:
        hero_lines.append(f"- background: {background}")
    skills = capabilities.get("skill_proficiencies") or getattr(character, "skill_proficiencies", None) or []
    if skills:
        hero_lines.append(f"- trained skills: {', '.join(str(skill) for skill in skills)}")
    features = capabilities.get("class_features") or []
    feature_names = [
        str(row.get("name") or row.get("id") or row)
        for row in features
        if isinstance(row, dict)
    ]
    if feature_names:
        hero_lines.append(f"- available class features: {', '.join(feature_names[:12])}")
    prepared = capabilities.get("prepared_spells") or getattr(character, "prepared_spells", None) or []
    if prepared:
        hero_lines.append(f"- prepared spells: {', '.join(str(spell) for spell in prepared[:12])}")

    user = (
        f"Scene: {package.get('location_id')}\n"
        "Hero identity and available capabilities (use only as context; never grant a new rule):\n"
        f"{chr(10).join(hero_lines)}\n"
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
        provider_name = getattr(entry, "name", type(entry).__name__)
        take_provider_call_stats()
        try:
            raw = await entry.complete(request)
        except _RETRYABLE as exc:
            take_provider_call_stats()
            logger.info("intent_llm_fallback: %s: %s", provider_name, exc)
            continue
        except Exception as exc:
            take_provider_call_stats()
            logger.info("intent_llm_fallback: %s: %s", provider_name, exc)
            continue
        take_provider_call_stats()
        if not raw.strip():
            continue
        proposal = _proposal_from_llm_content(text, raw, allowed=allowed, package=package)
        if proposal is not None:
            return proposal
        logger.info("intent_llm_fallback: %s returned unparseable intent JSON", provider_name)
    return None
