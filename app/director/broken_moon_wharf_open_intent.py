"""Broken Moon Wharf open-intent: natural language → Sera conflict handlers.

Maps free text onto persuade/bribe/investigate/fight chips (and Caldus travel after expose).
Never rolls dice or mutates world state — only proposes ScenePackage interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import classify_social_skill

WHARF = "The Broken Moon Wharf"

_PERSUADE_ID = "wharf.persuade_sera"
_ASK_PRICE_ID = "wharf.ask_crate_hush_price"
_HUSH_ID = "wharf.buy_hush"
_INVESTIGATE_ID = "wharf.investigate"
_FIGHT_ID = "wharf.fight_sera"
_REPORT_ID = "wharf.report_caldus"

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
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:attack|fight|pay|bribe|persuade|investigate|sera|crate)",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:sera|crate|wharf|pier)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,32}(?:wharf|sera|crate)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,32}(?:wharf|sera|nábřež|nabrez))",
    re.I,
)

_INQUIRE_RE = re.compile(
    r"\b(?:"
    r"what\s+(?:is|are|about|much)|how\s+(?:much|can|do|does|should|would|could)\b|"
    r"can\s+i\b|could\s+i\b|may\s+i\b|should\s+i\b|"
    r"co\s+(?:je|to|stojí|stoji)|jak\s+(?:to|funguje|můžu|muzu|mám|mam|mnoho)\b|"
    r"můžu\b|muzu\b"
    r")\b",
    re.I,
)

_PRICE_RE = re.compile(
    r"\b(?:"
    r"how\s+(?:much|many)|what\s+(?:is|are)\s+the\s+price|what\s+.*\bcost|"
    r"kolik|jak\s+(?:mnoho|moc|stojí|stoji)|cena|price"
    r")\b",
    re.I,
)


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_wharf_approach(text: str) -> str | None:
    """Return social|bribe|ask_price|investigate|fight|report|ambiguous|None."""
    folded = _fold(text)
    if not folded:
        return None

    if _NEGATE_RE.search(folded):
        return "ambiguous"

    hits: list[str] = []
    if _PRICE_RE.search(folded) and _SOCIAL_TARGET_RE.search(folded):
        hits.append("ask_price")
    if _BRIBE_RE.search(folded):
        hits.append("bribe")
    if _INVESTIGATE_RE.search(folded):
        hits.append("investigate")
    if _REPORT_RE.search(folded):
        hits.append("report")
    if _SOCIAL_VERB_RE.search(folded) and (
        _SOCIAL_TARGET_RE.search(folded) or re.search(r"\bsera\b", folded)
    ):
        hits.append("social")
    elif _SOCIAL_VERB_RE.search(folded) and re.search(r"\bsera\b", folded):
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

    if approach != "ask_price" and _INQUIRE_RE.search(folded) and re.search(
        r"\b(sera|crate|wharf|hush|seal|fight|persuade)\b", folded
    ):
        question = (
            "Zeptej se na cenu nebo DC — to nic nezmění. Chceš zaplatit, vyjednat, "
            "prozkoumat pečeti, nebo bojovat?"
            if cs
            else "Asking price or DC changes nothing by itself. "
            "Do you pay crate hush, negotiate, investigate seals, or fight?"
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
            normalized_action=row.get("suggested_action_text") or _ACTION_ASK_PRICE,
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
            normalized_action=row.get("suggested_action_text") or _ACTION_HUSH,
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
    normalized = row.get("suggested_action_text") or _ACTION_PERSUADE
    if skill == "Deception":
        normalized = "bluff Sera about the crate ledger" if not cs else "oklamat Seru ohledně knihy"
    elif skill == "Intimidation":
        normalized = "intimidate Sera to release the crate"
    return StructuredActionProposal(
        interaction_id=_PERSUADE_ID,
        normalized_action=normalized,
        intent_kind="talk",
        confidence=0.88,
        target_refs=(),
        ability=skill,
    )