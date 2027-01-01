"""Scene-aware deterministic interpreter (Lite DM)."""

from __future__ import annotations

import re
from dataclasses import replace
from typing import Any

from app.engine.intent import (
    AMBIGUOUS,
    CRAFT,
    EQUIP,
    IMBUE,
    REJECTED,
    SCENE_SURVEY_PATTERN,
    SHOP,
    TALK,
    TRAVEL,
    UNKNOWN,
    USE_ITEM,
    parse_action_intent,
)
from app.engine.social_inquiry import skill_attempt_is_uncommitted

from .aliases import match_interaction_ids
from .chip_label_map import match_live_ui_chip_label
from .impossible import is_clearly_impossible
from .models import StructuredActionProposal
from .scene_interaction_match import bind_scene_spell_method
from .open_intent import (
    dispatch_open_intent_after_engine_intent,
    dispatch_open_intent_before_engine_intent,
    npc_open_intent_early,
    npc_open_intent_late,
)

_CLARIFY_MULTI_EN = "Which do you mean: {labels}?"
_CLARIFY_MULTI_CS = "Které z toho myslíš: {labels}?"
_CLARIFY_AMBIGUOUS_EN = "Your action mixes conflicting goals — what do you want to do first?"
_CLARIFY_AMBIGUOUS_CS = "Ta akce míchá několik cílů — co chceš udělat jako první?"
_CLARIFY_TRAVEL_EN = "Where do you want to travel?"
_CLARIFY_TRAVEL_CS = "Kam chceš cestovat?"
_UNSUPPORTED_WORLD_EN = "That request is not possible in this world."
_UNSUPPORTED_WORLD_CS = "Tohle v tomto světě nejde."
_UNCOMMITTED_ACTION_EN = "That is a question, not a committed action. Do you want to do it now?"
_UNCOMMITTED_ACTION_CS = "To je dotaz, ne potvrzená akce. Chceš to provést teď?"
_CAPABILITY_QUESTION_RE = re.compile(
    r"\b(?:can\s+i|could\s+i|may\s+i|should\s+i|m[ůu][žz]u|mohu|"
    r"je\s+(?:nějak\s+)?možné|je\s+(?:nejak\s+)?mozne|šlo\s+by|slo\s+by|"
    r"what\s+(?:are|is)\s+(?:my|the)\s+options?|"
    r"what\s+(?:can|should|do)\s+i\s+do|"
    r"how\s+(?:do|can|should)\s+i\b|"
    r"is\s+it\s+(?:somehow\s+)?possible\s+to\b|"
    r"is\s+there\s+a\s+way\s+to\b|"
    r"do\s+i\s+have\s+to\b|"
    r"jak\s+(?:m[aá]m|m[ůu]žu|mohu)\b|"
    r"co\s+(?:m[ůu]žu|mohu)\s+(?:tady\s+)?(?:d[ěe]lat|ud[ěe]lat)|"
    r"co\s+m[aá]m\s+d[ěe]lat|"
    r"jak[ée]\s+(?:m[aá]m\s+)?mo[žz]nosti|"
    r"co\s+lze\s+(?:tady\s+)?ud[ěe]lat)\b",
    re.I,
)
_HOW_TO_QUESTION_RE = re.compile(r"^\s*(?:how|jak)\s+.+\?\s*$", re.I)
_YES_NO_QUESTION_RE = re.compile(
    r"^\s*(?:can|could|may|should|would|do|does|did|is|are|"
    r"je|jsou|jsem|m[aá]m|mus[ií]m)\s+.+\?\s*$",
    re.I,
)

_ORIENTATION_QUESTION_RE = re.compile(
    r"^\s*(?:"
    r"what\s+should\s+i\s+do(?:\s+(?:now|here|next))?|"
    r"what(?:\s+do\s+i\s+do)?\s+next|"
    r"where\s+should\s+i\s+go(?:\s+(?:now|next|from\s+here))?|"
    r"where\s+(?:do\s+i\s+go)?\s+now|"
    r"co\s+m[aá]m\s+d[eě]lat(?:\s+(?:ted|teď|tady|nyni|nyní|d[aá]l))?|"
    r"co\s+(?:teď|ted|nyní|nyni)?\s*d[aá]l|"
    r"kam\s+m[aá]m\s+j[ií]t(?:\s+(?:ted|teď|ted\s+dal|teď\s+d[aá]l|d[aá]l))?|"
    r"kam\s+d[aá]l"
    r")\s*[?!.]*\s*$",
    re.I,
)

# Generic talk phrasing — topic keywords mean the player already named a specific thread.
_GENERIC_TALK_RE = re.compile(
    r"(?:talk|speak|ask|mluv|mluvit|promluv|promluv[ií]m|zept|zeptat|"
    r"chci\s+(?:si\s+)?(?:promluvit|mluvit)|I'd like to talk)",
    re.I,
)
_SPECIFIC_TOPIC_RE = re.compile(
    r"\b(?:about|o|na|regarding|concerning)\b|"
    r"\b(?:bell|zvon|vault|krypt|echo|ledger|doklad|bandit|green\s*hand|green\s*map|"
    r"zelen\w*|značk\w*|znack\w*|fragment|útržek|utrzek|altar|mísa|misa|"
    r"warden|str[aá][zž]ce|strazce|pit|j[aá]m[auy]?|report|ohl[aá]s|"
    r"victory|fell|padl|poraz)\b",
    re.I,
)
# Show/press/present to an NPC is a concrete scene action — not generic small talk.
_EVIDENCE_PRESENT_RE = re.compile(
    r"\b(?:show|present|press|confront|hand|give|wave|d[eé]j|dám|dam|předlož|predloz|"
    r"předám|predam|ukáz|ukaž|ukaz|konfront)\b",
    re.I,
)

_SCENE_PRICE_QUERY_RE = re.compile(
    r"\b(?:how\s+much|what\s+(?:is|are)\s+the\s+price|what\s+.*\bcost|"
    r"price|cost|kolik|cena|stoj[ií])\b",
    re.I,
)
_SCENE_PRICE_INTERACTION_IDS = frozenset(
    {
        "landing.ask_toll_price",
        "brass_yard.ask_hush_price",
        "wharf.ask_crate_hush_price",
    }
)


def _exact_interaction_match(text: str, interactions: list[dict[str, Any]]) -> StructuredActionProposal | None:
    folded = re.sub(r"\s+", " ", text.casefold()).strip()
    for row in interactions:
        action = row.get("suggested_action_text")
        if action and re.sub(r"\s+", " ", action.casefold()).strip() == folded:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=action,
                confidence=1.0,
            )
    return None


def _proposal_from_hits(
    text: str,
    interactions: list[dict[str, Any]],
    hits: list[tuple[str, float]],
    *,
    language: str,
) -> StructuredActionProposal | None:
    if not hits:
        return None
    cs = language == "cs"
    if len(hits) > 1:
        by_id = {row["interaction_id"]: row for row in interactions}
        labels = [by_id.get(iid, {}).get("label", iid) for iid, _ in hits[:3]]
        template = _CLARIFY_MULTI_CS if cs else _CLARIFY_MULTI_EN
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=template.format(labels=", ".join(labels)),
            confidence=0.4,
        )
    iid, conf = hits[0]
    # Echo Ward exposes method-specific stable IDs. The generic alias matcher
    # can still hit the legacy objective ID first, so prefer the explicit
    # player method before resolving the canonical action text.
    folded_player = text.casefold()
    method_aliases = {
        ("crypt.bind_echo_ward", "history"): "crypt.bind_echo_history",
        ("crypt.bind_echo_ward", "religion"): "crypt.bind_echo_religion",
        ("crypt.silence_echo_ward", "arcana"): "crypt.silence_echo_arcana",
        ("crypt.silence_echo_ward", "intimidation"): "crypt.silence_echo_intimidation",
    }
    for (legacy_id, method), method_id in method_aliases.items():
        if iid == legacy_id and re.search(rf"\b{method}\b", folded_player):
            if any(str(row.get("interaction_id") or "") == method_id for row in interactions):
                iid = method_id
                break
    row = next(r for r in interactions if r["interaction_id"] == iid)
    player = text.strip()
    suggested = row.get("suggested_action_text") or ""
    action = suggested or player
    # A class-shaped chip is only a suggestion. Preserve a player's explicit
    # rumormonger approach so the engine can resolve Stealth, Intimidation,
    # Persuasion, or Investigation from what they actually typed.
    if iid == "market.sting_ferry_rumormonger" and player:
        action = player
    if (
        iid == "river.scout_silt_breach"
        and player
        and re.search(r"\b(listen|hear|heartbeat|naslouch|poslouch|srdce)\b", player, re.I)
    ):
        action = player
    return StructuredActionProposal(
        interaction_id=iid,
        normalized_action=action,
        confidence=conf,
    )


def _npc_tokens(package: dict[str, Any]) -> list[tuple[str, str]]:
    """Return (match_token, display_name) for NPCs present in the scene package."""
    tokens: list[tuple[str, str]] = []
    for npc in package.get("npcs_present") or []:
        npc_id = str(npc.get("npc_id") or "").strip()
        name = str(npc.get("name") or npc.get("display_name") or "").strip()
        for raw in (name, npc_id):
            token = raw.casefold().strip()
            if token and (token, name or npc_id) not in tokens:
                tokens.append((token, name or npc_id))
    return tokens


def _mentioned_npc_token(text: str, package: dict[str, Any]) -> str | None:
    folded = text.casefold()
    # Prefer longer tokens (e.g. full name over short id) when multiple match.
    hits = sorted(
        (token for token, _ in _npc_tokens(package) if token and token in folded),
        key=len,
        reverse=True,
    )
    return hits[0] if hits else None


def _is_generic_npc_talk(text: str, intent_kind: str | None) -> bool:
    """True when the player asks to talk without naming a specific quest topic."""
    if _SPECIFIC_TOPIC_RE.search(text):
        return False
    if _EVIDENCE_PRESENT_RE.search(text):
        return False
    if intent_kind == TALK:
        return True
    return bool(_GENERIC_TALK_RE.search(text))


def _interactions_for_npc(interactions: list[dict[str, Any]], npc_token: str) -> list[dict[str, Any]]:
    token = npc_token.casefold()
    out: list[dict[str, Any]] = []
    for row in interactions:
        blob = " ".join(
            [
                str(row.get("interaction_id") or ""),
                str(row.get("label") or ""),
                str(row.get("suggested_action_text") or ""),
            ]
        ).casefold()
        if token not in blob:
            continue
        category = str(row.get("category") or "").casefold()
        iid = str(row.get("interaction_id") or "").casefold()
        # Talk / quest dialogue with the NPC — never travel/survey/inspect clutter.
        if category in {"talk", "quest"} or "talk" in iid or "speak" in iid or "ask" in iid:
            out.append(row)
    return out


def _bind_generic_npc_talk(
    text: str,
    package: dict[str, Any],
    *,
    language: str,
    intent_kind: str | None,
) -> StructuredActionProposal | None:
    """Map plain 'talk to <NPC>' onto the single safe available scene interaction."""
    if not _is_generic_npc_talk(text, intent_kind):
        return None
    npc_token = _mentioned_npc_token(text, package)
    if not npc_token:
        return None
    interactions = package.get("interactions") or []
    candidates = _interactions_for_npc(interactions, npc_token)
    if not candidates:
        return None
    hits = [(row["interaction_id"], 0.8) for row in candidates]
    return _proposal_from_hits(text, interactions, hits, language=language)


def _uncommitted_inventory_action(
    text: str,
    intent_kind: str,
    *,
    confidence: float,
    language: str,
) -> StructuredActionProposal | None:
    """Hold inventory/economy questions before an Open Intent hook can spend state."""
    if intent_kind not in (SHOP, USE_ITEM, EQUIP, CRAFT, IMBUE):
        return None
    if not _is_uncommitted_capability_question(text):
        return None
    question = _UNCOMMITTED_ACTION_CS if language == "cs" else _UNCOMMITTED_ACTION_EN
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        intent_kind=intent_kind,
        needs_clarification=True,
        clarification_question=question,
        confidence=min(confidence, 0.6),
    )


def _uncommitted_engine_action(
    text: str,
    intent_kind: str,
    *,
    confidence: float,
    language: str,
) -> StructuredActionProposal | None:
    """Hold any capability question before scene aliases or engine passthrough.

    The old guard only covered inventory verbs. That let Czech capability
    questions such as ``Mohu cestovat ...?`` miss the English alias path and
    fall through as a committed travel/explore command. Questions must have
    the same non-mutating contract in both languages and for every engine
    action, including an action whose exact scene alias is not present.
    """
    if intent_kind == REJECTED or not _is_uncommitted_capability_question(text):
        return None
    question = _UNCOMMITTED_ACTION_CS if language == "cs" else _UNCOMMITTED_ACTION_EN
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        intent_kind=intent_kind,
        needs_clarification=True,
        clarification_question=question,
        confidence=min(confidence, 0.6),
    )


def _is_uncommitted_capability_question(text: str) -> bool:
    # Observation questions are a real exploration request, even when they
    # contain "can I" ("What can I see here?"). Keep them on the survey
    # path instead of turning them into a generic capability clarification.
    if SCENE_SURVEY_PATTERN.search(text):
        return False
    if _HOW_TO_QUESTION_RE.search(text):
        return True
    if _YES_NO_QUESTION_RE.search(text):
        return True
    return bool(
        skill_attempt_is_uncommitted(text)
        and _CAPABILITY_QUESTION_RE.search(text)
    )


def _is_scene_price_query(text: str, package: dict[str, Any]) -> bool:
    """Price quotes are safe observations, not capability questions to defer."""
    if not _SCENE_PRICE_QUERY_RE.search(text):
        return False
    return any(
        str(row.get("interaction_id") or "") in _SCENE_PRICE_INTERACTION_IDS
        for row in (package.get("interactions") or [])
    )


def _orientation_options(
    package: dict[str, Any],
    *,
    language: str,
    travel_only: bool = False,
) -> tuple[dict[str, str], ...]:
    """Return a small set of current ScenePackage choices for "what now?".

    This is guidance only: it never resolves or mutates a turn. The returned
    interaction ids are looked up again by the API when the player taps one,
    which keeps stale scene text from becoming an alternate action engine.
    """
    from app.display_localization import display_ui_chip_label

    interactions = {
        str(row.get("interaction_id") or ""): row
        for row in (package.get("interactions") or [])
        if row.get("interaction_id")
    }
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    for suggestion in package.get("ui_suggestions") or []:
        iid = str(suggestion.get("interaction_id") or "")
        row = interactions.get(iid, suggestion)
        action = str(row.get("suggested_action_text") or suggestion.get("action") or "").strip()
        if not iid or not action or iid in seen:
            continue
        rows.append(row | {"_action": action, "_label": suggestion.get("label_key") or row.get("label")})
        seen.add(iid)
    for row in package.get("interactions") or []:
        iid = str(row.get("interaction_id") or "")
        action = str(row.get("suggested_action_text") or "").strip()
        if not iid or not action or iid in seen:
            continue
        rows.append(row | {"_action": action, "_label": row.get("label")})
        seen.add(iid)
    if travel_only:
        travel_rows = [
            row for row in rows
            if str(row.get("category") or "").casefold() == "travel"
            or str(row.get("_action") or "").casefold().startswith(("travel ", "cestuj", "vydej se"))
        ]
        if travel_rows:
            rows = travel_rows
    options: list[dict[str, str]] = []
    for row in rows[:3]:
        iid = str(row["interaction_id"])
        label = str(row.get("_label") or row["_action"])
        options.append(
            {
                "interaction_id": iid,
                "label": display_ui_chip_label(label, language),
                "action": str(row["_action"]),
            }
        )
    return tuple(options)


def _orientation_clarification(
    text: str,
    package: dict[str, Any],
    *,
    language: str,
) -> StructuredActionProposal | None:
    if not _ORIENTATION_QUESTION_RE.match(text):
        return None
    travel_only = bool(re.search(
        r"^(?:where\s+(?:should\s+i\s+go|do\s+i\s+go)?|kam\s+(?:m[aá]m\s+j[ií]t|d[aá]l))",
        text.strip(),
        re.I,
    ))
    options = _orientation_options(package, language=language, travel_only=travel_only)
    if not options:
        return None
    labels = ", ".join(option["label"] for option in options)
    location = str(package.get("location_id") or "the current scene")
    from app.display_localization import display_location

    location = display_location(location, language)
    question = (
        f"Další krok je v {location}. Zvol jednu z živých možností: {labels}."
        if language == "cs"
        else f"Your next step is in {location}. Choose one of the live actions: {labels}."
    )
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        needs_clarification=True,
        clarification_question=question,
        confidence=0.95,
        clarify_options=options,
    )


def _hold_uncommitted_scene_action(
    text: str,
    proposal: StructuredActionProposal | None,
    *,
    language: str,
) -> StructuredActionProposal | None:
    """Keep capability questions from executing authored non-dialogue chips."""
    if (
        proposal is None
        or not proposal.interaction_id
        or not _is_uncommitted_capability_question(text)
    ):
        return proposal
    # Price questions are deliberately non-mutating engine actions. Keep the
    # authoritative quote chip bound even when the player writes a question
    # mark; turning it into a generic "do you want to do it?" loses the price
    # that the scene just offered and makes the pay path feel arbitrary.
    if proposal.interaction_id in {
        "landing.ask_toll_price",
        "brass_yard.ask_hush_price",
        "wharf.ask_crate_hush_price",
    }:
        return proposal
    question = _UNCOMMITTED_ACTION_CS if language == "cs" else _UNCOMMITTED_ACTION_EN
    return replace(
        proposal,
        interaction_id=None,
        normalized_action=text.strip(),
        needs_clarification=True,
        clarification_question=question,
        confidence=min(proposal.confidence, 0.6),
    )


def lite_interpret(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
    inventory: list[str] | None = None,
) -> StructuredActionProposal | None:
    interactions = package.get("interactions") or []
    exact = _exact_interaction_match(text, interactions)
    if exact:
        return exact

    intent_early = parse_action_intent(text)
    if intent_early.kind == REJECTED:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            narrative_only=True,
            confidence=0.9,
        )

    chip_label = match_live_ui_chip_label(text, interactions)
    if chip_label:
        return chip_label

    orientation = _orientation_clarification(text, package, language=language)
    if orientation:
        return orientation

    uncommitted_engine = (
        None
        if _is_scene_price_query(text, package)
        else _uncommitted_engine_action(
            text,
            intent_early.kind,
            confidence=intent_early.confidence,
            language=language,
        )
    )
    if uncommitted_engine:
        return uncommitted_engine

    uncommitted_inventory = _uncommitted_inventory_action(
        text,
        intent_early.kind,
        confidence=intent_early.confidence,
        language=language,
    )
    if uncommitted_inventory:
        return uncommitted_inventory

    spell_method = bind_scene_spell_method(text, package, language=language)
    if spell_method:
        return _hold_uncommitted_scene_action(text, spell_method, language=language)

    early_npc = npc_open_intent_early(text, package, language=language)
    if early_npc:
        return _hold_uncommitted_scene_action(text, early_npc, language=language)

    before_shop = dispatch_open_intent_before_engine_intent(
        text,
        package,
        language=language,
        inventory=inventory,
    )
    if before_shop:
        return _hold_uncommitted_scene_action(text, before_shop, language=language)

    if intent_early.kind in (SHOP, USE_ITEM, EQUIP, CRAFT, IMBUE) and not intent_early.needs_clarification:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind=intent_early.kind,
            confidence=intent_early.confidence,
        )

    after_shop = dispatch_open_intent_after_engine_intent(
        text,
        package,
        language=language,
        inventory=inventory,
    )
    if after_shop:
        return _hold_uncommitted_scene_action(text, after_shop, language=language)

    late_npc = npc_open_intent_late(text, package, language=language)
    if late_npc:
        return _hold_uncommitted_scene_action(text, late_npc, language=language)

    # Scene aliases before generic intent short-circuit — otherwise "talk to Caldus"
    # never reaches contextual matching when speak_caldus is intentionally hidden.
    allowed = [row["interaction_id"] for row in interactions]
    alias_hits = match_interaction_ids(text, allowed, interaction_rows=interactions)
    alias_proposal = _proposal_from_hits(text, interactions, alias_hits, language=language)
    if alias_proposal:
        return _hold_uncommitted_scene_action(text, alias_proposal, language=language)

    intent = parse_action_intent(text)
    npc_talk = _bind_generic_npc_talk(
        text,
        package,
        language=language,
        intent_kind=intent.kind,
    )
    if npc_talk:
        return npc_talk

    if intent.kind not in (UNKNOWN, AMBIGUOUS) and not intent.needs_clarification:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind=intent.kind,
            confidence=intent.confidence,
        )

    if intent.kind == AMBIGUOUS:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=_CLARIFY_AMBIGUOUS_CS if language == "cs" else _CLARIFY_AMBIGUOUS_EN,
            confidence=intent.confidence,
        )
    if intent.kind == TRAVEL and intent.needs_clarification:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind=TRAVEL,
            needs_clarification=True,
            clarification_question=_CLARIFY_TRAVEL_CS if language == "cs" else _CLARIFY_TRAVEL_EN,
            confidence=intent.confidence,
        )
    if is_clearly_impossible(text):
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            unsupported=True,
            unsupported_message=_UNSUPPORTED_WORLD_CS if language == "cs" else _UNSUPPORTED_WORLD_EN,
        )
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        narrative_only=True,
        confidence=0.35,
    )
