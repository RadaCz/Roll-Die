"""Broken Moon Wharf open-intent: natural language → Sera conflict handlers.

Maps free text onto persuade/bribe/investigate/fight chips (and Caldus travel after expose).
Never rolls dice or mutates world state — only proposes ScenePackage interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import (
    OPEN_INTENT_PRICE_RE,
    classify_social_skill,
    meta_inquire_clarification_copy,
    should_meta_inquire_clarification,
)
from app.engine.intent import SCENE_SURVEY_PATTERN
from app.engine.social_inquiry import (
    CRATE_HUSH_SUBJECT_RE,
    claimed_social_evidence,
    social_method_hint,
)

WHARF = "The Broken Moon Wharf"

_PERSUADE_ID = "wharf.persuade_sera"
_ASK_PRICE_ID = "wharf.ask_crate_hush_price"
_HUSH_ID = "wharf.buy_hush"
_INVESTIGATE_ID = "wharf.investigate"
_FIGHT_ID = "wharf.fight_sera"
_REPORT_ID = "wharf.report_caldus"
_TRAVEL_LANDING_ID = "wharf.travel_landing"
_TRAVEL_MARKET_ID = "wharf.travel_market"
_TRAVEL_CAMP_ID = "wharf.travel_bandit_camp_fallout"

_ACTION_PERSUADE = "persuade Sera to release the crate"
_ACTION_ASK_PRICE = "ask about crate hush price"
_ACTION_HUSH = "pay Sera crate hush gold"
_ACTION_INVESTIGATE = "investigate the crate seals"
_ACTION_FIGHT = "attack Sera"

_BRIBE_RE = re.compile(
    r"(?:pay|bribe|slip|count\s+out|hand\s+over|offer|"
    r"zaplat|zaplatím|zaplatim|podplat|výkup|vykup|ukecat|zlat|zlato|mince).{0,48}"
    r"(?:sera|seru|sere|sery|crate|bedn|hush|wharf|pier|dock|broken\s*moon|nábřež|nabrez|nabrezi)|"
    r"(?:hush\s*gold|výkupné|vykupne|crate\s+hush).{0,32}(?:sera|pay|zaplat)",
    re.I,
)

_INVESTIGATE_RE = re.compile(
    r"(?:investigate|inspect|search|study|examine|copy|read|"
    r"prohledej|prohléd|prohled|prohlédnu|prohlednu|prozkoum|prozkoumám|prozkoumam|zkoum|zkopíruj|zkopiruj).{0,48}"
    r"(?:seal|pečet|pecet|pece|wax|crate|bedn|broken\s*moon|wharf|pier|dock|sera|seru|ledger|proof|důkaz|dukaz)|"
    r"(?:crate\s+seals?|broken[- ]moon\s+seals?|wax\s+seals?).{0,32}"
    r"(?:investigate|inspect|search|copy|prohledej|prozkoum)",
    re.I,
)

_SOCIAL_VERB_RE = re.compile(
    r"(?:persuade|negotiate|convince|reason|talk\s+to\s+sera|bluff|lie|intimid|threaten|"
    r"přesvědč|přesvědčím|presved|presvedc|domluv|vyjedn|oklam|oklamu|lž|zlh|mluv|zastraš|zastras|"
    r"release\s+the\s+crate|pustí|pusti|pusť|pust)",
    re.I,
)

_SOCIAL_TARGET_RE = re.compile(
    r"(?:sera|seru|sere|sery|crate|bedn|wharf|pier|dock|broken\s*moon|nábřež|nabrez|nabrezi|tough|výkup|vykup)",
    re.I,
)

_FIGHT_RE = re.compile(
    r"(?:attack|fight|strike|assault|draw\s+steel|charge|challenge|"
    r"zaútoč|zaútočím|zautoc|zautocim|bojuj|sekni|seknout).{0,32}(?:sera|seru|wharf|pier|dock|tough|crate|bedn|nábřež|nabrez)|"
    r"(?:sera|dock\s+tough).{0,24}(?:attack|fight|strike|challenge)",
    re.I,
)

_REPORT_RE = re.compile(
    r"(?:report|bring|take|deliver|show|present|"
    r"donést|donest|odnést|odnest|vezmu|vezu|předlož|predloz|nahlás|nahlas|ukaž|ukaz).{0,40}"
    r"(?:caldus|shrine|seal|crate|proof|wharf|broken\s*moon)",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not|refuse|refuses|won't|wont|odm[ií]t\w*).{0,40}"
    r"(?:attack|fight|pay|zaplat|bribe|persuade|investigate|sera|crate)",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:sera|crate|wharf|pier)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,32}(?:wharf|sera|crate)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,32}(?:wharf|sera|nábřež|nabrez))",
    re.I,
)

_PRICE_RE = OPEN_INTENT_PRICE_RE

_WHARF_CONTEXT_RE = re.compile(
    r"\b(sera|crate|wharf|hush|seal|fight|persuade)\b",
    re.I,
)

_SERA_OBSERVE_RE = re.compile(
    r"(?:peek|look|watch|study|inspect|examine|check|"
    r"kouk|podívat|podivat|prohl[eé]d|prohled).{0,32}(?:at\s+)?sera\b|"
    r"\bsera\b.{0,24}(?:peek|look|watch|inspect|examine|kouk|prohl[eé]d)",
    re.I,
)

_LOOK_CRATE_RE = re.compile(
    r"(?:look|peek|check|examine|inspect|study|prohl[eé]d|kouk).{0,32}"
    r"(?:at\s+)?(?:the\s+)?(?:crate|bedn|broken\s*moon\s+crate)|"
    r"(?:crate|bedn).{0,24}(?:look|inspect|examine|check|seal|pečet|pecet)",
    re.I,
)

_MARKET_TRAVEL_RE = re.compile(
    r"(?:return|travel|go|head|back|zpět|zpet|jdi|jd\w*|cest\w*|vrát\w*|vrat\w*).{0,32}"
    r"(?:goblin\s+market|market|goblin[íi]\s+trh|trh)|"
    r"(?:trh|market).{0,24}(?:goblin|return|zpět|zpet|vrát|vrat|cest)",
    re.I,
)

_LANDING_TRAVEL_RE = re.compile(
    r"(?:return|travel|go|head|back|zpět|zpet|jdi|jd\w*|cest\w*|vyd\w*|vyraz\w*|vrát\w*|vrat\w*).{0,32}"
    r"(?:moonbroken\s+landing|landing|přístav\w*\s+zlomen\w*|pristav\w*\s+zlomen\w*)|"
    r"(?:landing|přístav\w*|pristav\w*).{0,24}(?:return|zpět|zpet|moonbroken|vyd\w*|vyraz\w*|cest\w*)",
    re.I,
)

_CAMP_TRAVEL_RE = re.compile(
    r"(?:travel|go|head|return|move|jdi|cestuj|vydej\s+se|vyraz).{0,40}"
    r"(?:bandit\s+camp|camp|tábor|tabor)|"
    r"(?:bandit\s+camp|camp|tábor|tabor).{0,24}"
    r"(?:travel|go|head|jdi|cestuj|vydej|vyraz)",
    re.I,
)

_WHARF_SURVEY_RE = re.compile(
    r"(?:survey|scout|search|look\s+around|prohl[eé]d|hledej|zkoum).{0,40}"
    r"(?:wharf|pier|dock|nábřež|nabrez|warehouse|broken\s*moon)",
    re.I,
)

_SURVEY_ID = "explore.survey"


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_wharf_approach(text: str) -> str | None:
    """Return social|bribe|ask_price|investigate|fight|report|survey|travel_*|ambiguous|None."""
    folded = _fold(text)
    if not folded:
        return None

    if _NEGATE_RE.search(folded):
        return "ambiguous"

    if _MARKET_TRAVEL_RE.search(folded):
        return "travel_market"
    if _LANDING_TRAVEL_RE.search(folded):
        return "travel_landing"
    if _CAMP_TRAVEL_RE.search(folded):
        return "travel_bandit_camp"

    if _SERA_OBSERVE_RE.search(folded) and not _SOCIAL_VERB_RE.search(folded):
        return "ambiguous"

    if _LOOK_CRATE_RE.search(folded):
        return "investigate"

    hits: list[str] = []
    if _PRICE_RE.search(folded) and (
        _SOCIAL_TARGET_RE.search(folded)
        or re.search(r"\b(hush|vykup|vykupn|crate\s+hush)\b", folded)
    ):
        hits.append("ask_price")
    if _BRIBE_RE.search(folded):
        hits.append("bribe")
    if _INVESTIGATE_RE.search(folded):
        hits.append("investigate")
    if _REPORT_RE.search(folded):
        hits.append("report")
    method_hint = social_method_hint(folded)
    if (_SOCIAL_VERB_RE.search(folded) or method_hint) and (
        _SOCIAL_TARGET_RE.search(folded) or re.search(r"\bsera\b", folded)
    ):
        hits.append("social")
    if _FIGHT_RE.search(folded):
        hits.append("fight")

    if len(hits) > 1:
        if "ask_price" in hits and "bribe" in hits and not re.search(
            r"\b(pay|zaplat|hand\s+over|count\s+out|podplat)\b", folded
        ):
            return "ask_price"
        if "bribe" in hits and len(hits) == 2 and "social" in hits:
            return "bribe"
        if "fight" in hits and len(hits) == 2 and ("social" in hits or "investigate" in hits):
            return "fight"
        if "report" in hits and "investigate" not in hits:
            return "report"
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    if SCENE_SURVEY_PATTERN.search(folded) or _WHARF_SURVEY_RE.search(folded):
        return "survey"
    return None


def _clarify_options(interactions: dict[str, Any], *, cs: bool) -> list[str]:
    options: list[str] = []
    if _PERSUADE_ID in interactions:
        options.append("vyjednat se Serou" if cs else "negotiate with Sera")
    if _HUSH_ID in interactions:
        options.append("zaplatit výkupné za bednu" if cs else "pay crate hush gold")
    if _INVESTIGATE_ID in interactions:
        options.append("prozkoumat pečeti" if cs else "investigate the crate seals")
    if _FIGHT_ID in interactions:
        options.append("zaútočit" if cs else "attack")
    if _REPORT_ID in interactions:
        options.append("vzít pečeti k Caldusovi" if cs else "take seals to Caldus")
    return options


def broken_moon_wharf_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != WHARF:
        return None

    cs = language == "cs"
    folded = _fold(text)
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    approach = classify_wharf_approach(text)

    if approach == "travel_bandit_camp":
        row = interactions.get(_TRAVEL_CAMP_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_CAMP_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )
        return None

    if should_meta_inquire_clarification(
        approach,
        folded,
        subject_re=CRATE_HUSH_SUBJECT_RE,
        context_keyword_re=_WHARF_CONTEXT_RE,
    ):
        question = meta_inquire_clarification_copy(
            cs=cs,
            en_options="pay crate hush, negotiate, investigate seals, or fight",
            cs_options="zaplatit, vyjednat, prozkoumat pečeti, nebo bojovat",
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.4,
        )

    if approach is None:
        return None

    if approach == "travel_market":
        row = interactions.get(_TRAVEL_MARKET_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_MARKET_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )
        return None

    if approach == "travel_landing":
        row = interactions.get(_TRAVEL_LANDING_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_LANDING_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )
        return None

    if approach == "survey":
        row = interactions.get(_SURVEY_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_SURVEY_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="explore",
                confidence=0.86,
            )
        return None

    if approach == "ask_price":
        row = interactions.get(_ASK_PRICE_ID)
        if not row:
            question = (
                "U Sery už není co vyjednávat — pečeti nebo návrat."
                if cs
                else "Sera has nothing left to quote — take seals or move on."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_ASK_PRICE_ID,
            normalized_action=text.strip() or row.get("suggested_action_text") or _ACTION_ASK_PRICE,
            intent_kind="talk",
            confidence=0.88,
            target_refs=(),
        )

    if approach == "ambiguous":
        options = _clarify_options(interactions, cs=cs)
        if not options:
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                narrative_only=True,
                confidence=0.3,
            )
        question = (
            "Jak to chceš zkusit u Sery: " + ", nebo ".join(options) + "?"
            if cs
            else "How do you want to try with Sera: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    if approach == "report":
        row = interactions.get(_REPORT_ID)
        if not row:
            question = (
                "Nejdřív musíš zkopírovat pečete — nebo zaplať, vyjednej, nebo bojuj."
                if cs
                else "Copy the crate seals first — or pay, negotiate, or fight."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_REPORT_ID,
            normalized_action=row.get("suggested_action_text") or row.get("label") or "",
            intent_kind="travel",
            confidence=0.86,
            target_refs=(),
        )

    if approach == "bribe":
        row = interactions.get(_HUSH_ID)
        if not row:
            question = (
                "Sera už nebere výkupné — vezmi pečete Caldusovi nebo jdi dál po řece."
                if cs
                else "Sera no longer takes crate hush — take seals to Caldus or continue the river spine."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_HUSH_ID,
            normalized_action=text.strip() or row.get("suggested_action_text") or _ACTION_HUSH,
            intent_kind="talk",
            confidence=0.9,
            target_refs=(),
        )

    if approach == "investigate":
        row = interactions.get(_INVESTIGATE_ID)
        if not row:
            question = (
                "Pečete už máš — vezmi je Caldusovi, nebo zaplať Sere."
                if cs
                else "You already have the seals — bring them to Caldus, or pay Sera."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_INVESTIGATE_ID,
            normalized_action=row.get("suggested_action_text") or _ACTION_INVESTIGATE,
            intent_kind="explore",
            confidence=0.88,
            target_refs=(),
            ability="Investigation",
        )

    if approach == "fight":
        row = interactions.get(_FIGHT_ID)
        if not row:
            question = (
                "Sera už padla — pokračuj po řece nebo na trh."
                if cs
                else "Sera already fell — continue the river spine or return to market."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_FIGHT_ID,
            normalized_action=row.get("suggested_action_text") or _ACTION_FIGHT,
            intent_kind="attack",
            confidence=0.88,
            target_refs=(),
        )

    row = interactions.get(_PERSUADE_ID)
    if not row:
        question = (
            "S Serou už nemluvíš — zaplať, prozkoumej pečete, nebo bojuj."
            if cs
            else "Talking to Sera is closed — pay, investigate seals, or fight."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )
    skill = classify_social_skill(text, package)
    if skill is None:
        question = (
            "Chceš Seru přesvědčit, oklamat, nebo zastrašit?"
            if cs
            else "Do you want to persuade, bluff, or intimidate Sera?"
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
        interaction_id=_PERSUADE_ID,
        normalized_action=text.strip() or row.get("suggested_action_text") or _ACTION_PERSUADE,
        intent_kind="talk",
        confidence=0.88,
        target_refs=(),
        ability=skill,
        item_reference=claimed_social_evidence(text),
    )
