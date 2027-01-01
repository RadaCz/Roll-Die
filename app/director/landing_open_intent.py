"""Moonbroken Landing open-intent: natural language → Rell toll conflict handlers.

Maps free text onto survey, persuade, pay, price-inquire, and cut-rope fight chips.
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
    TOLL_SUBJECT_RE,
    claimed_social_evidence,
    is_conditional_intent,
    social_method_hint,
)

LANDING = "The Moonbroken Landing"

_SURVEY_ID = "landing.survey"
_TRAVEL_MARKET_ID = "landing.travel_market"
_TRAVEL_WHARF_ID = "landing.travel_broken_moon_wharf"
_INSPECT_ROPE_ID = "landing.inspect_toll_rope"
_PERSUADE_ID = "landing.persuade_rell"
_ASK_PRICE_ID = "landing.ask_toll_price"
_PAY_ID = "landing.pay_toll"
_FIGHT_ID = "landing.cut_toll_rope"

_ACTION_SURVEY = "survey the area"
_ACTION_PERSUADE = "persuade Rell to drop the toll"
_ACTION_ASK_PRICE = "ask about the toll price"
_ACTION_PAY = "pay the green hand toll"
_ACTION_FIGHT = "cut the toll rope"

_INSPECT_ROPE_RE = re.compile(
    r"(?:inspect|examine|study|look\s+at|prohléd|prohled|prozkoum).{0,40}"
    r"(?:rope|bells?|lano|zvony?)|"
    r"(?:rope|bells?|lano).{0,24}(?:inspect|examine|prohléd|prohled)",
    re.I,
)

_SURVEY_RE = re.compile(
    r"(?:survey|scout|search|look\s+around|inspect|study|examine|"
    r"prohléd|prohled|prohlédnu|prohlednu|hledej|hledám|hledam|zkoum).{0,48}"
    r"(?:landing|pier|dock|mooring|toll|rell|booth|rope|mýt|myt|přístav|pristav)|"
    r"(?:false\s+)?toll.{0,32}(?:survey|search|scout|trace|stop)",
    re.I,
)

_PAY_RE = re.compile(
    r"(?:pay|count\s+out|hand\s+over|slip|offer|buy|"
    r"zaplat|zaplatím|zaplatim|odměn|odmen|zlat|zlato|mince).{0,48}"
    r"(?:toll|mýt|myto|green\s*hand|rell|rope|silence|hush)|"
    r"(?:toll|mýt|myto|green\s*hand).{0,32}(?:pay|zaplat|gold|gp)",
    re.I,
)

_PRICE_RE = OPEN_INTENT_PRICE_RE

_TOLL_SIGN_RE = re.compile(
    r"(?:read|check|study|look\s+at|inspect|examine|"
    r"přečt|prect|kouk|prohl[eé]d|prohled).{0,40}"
    r"(?:toll\s+(?:sign|notice|board|plaque|tablet)|"
    r"sign|notice|board|cedul).{0,24}(?:toll|mýt|myt|fee)|"
    r"(?:toll|mýt|myto|fee).{0,32}(?:sign|notice|board|cedul|price|cena)",
    re.I,
)

_RELL_OBSERVE_RE = re.compile(
    r"(?:peek|look|watch|study|inspect|examine|check|"
    r"kouk|podívat|podivat|prohl[eé]d|prohled).{0,32}(?:at\s+)?rell\b|"
    r"\brell\b.{0,24}(?:peek|look|watch|inspect|examine|kouk|prohl[eé]d)",
    re.I,
)

_CS_TOLL_GLANCE_RE = re.compile(
    r"(?:kouk|podívat|podivat|prohl[eé]d|prohled).{0,24}(?:na\s+)?(?:mýt\w*|myt\w*)",
    re.I,
)

_LANDING_CONTEXT_RE = re.compile(
    r"\b(rell|toll|mýt|myto|green\s*hand|persuade|pay|rope|fight|dc)\b",
    re.I,
)

_SOCIAL_VERB_RE = re.compile(
    r"(?:persuade|negotiate|convince|reason|talk\s+to\s+rell|bluff|lie|intimid|threaten|"
    r"přesvědč|presved|přemluv|premluv|domluv|vyjedn|oklam|mluv|zastraš|zastras|"
    r"drop\s+the\s+toll|cut\s+a\s+deal)",
    re.I,
)

_SOCIAL_TARGET_RE = re.compile(
    r"(?:rell|toll|mýt|myto|green\s*hand|rope|collector|pier|landing|přístav|pristav)",
    re.I,
)

_FIGHT_RE = re.compile(
    r"(?:attack|fight|strike|assault|draw\s+steel|cut\s+the\s+(?:rope|toll)|challenge|"
    r"zaútoč|zautoc|bojuj|prořízni|prorizni|přeříz|preriz|přetn|pretn|přeť|pret|sekni).{0,32}(?:rell|rope|toll|blade|mýt|myto)|"
    r"(?:rell|rope|toll|hired\s+blade).{0,24}(?:attack|fight|strike|cut)",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not|refuse|refuses|won't|wont|odm[ií]t\w*).{0,40}"
    r"(?:attack|fight|pay|zaplat|persuade|survey|toll|mýt|myt|rell)",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:rell|toll|landing|pier)|"
    r"what should i do.{0,32}(?:landing|rell|toll)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,32}(?:landing|rell|mýt|myt))",
    re.I,
)

_MARKET_TRAVEL_RE = re.compile(
    r"(?:return|travel|go|head|back|zpět|zpet|jdi|jd\w*|cest\w*|vrát\w*|vrat\w*).{0,32}"
    r"(?:goblin\s+market|market|goblin[íi]\s+trh|trh)|"
    r"(?:trh|market).{0,24}(?:goblin|return|zpět|zpet|vrát|vrat|cest)",
    re.I,
)

_WHARF_TRAVEL_RE = re.compile(
    r"(?:travel|go|head|jdi|cest).{0,32}"
    r"broken\s*moon\s*wharf|"
    r"(?:wharf|nábřež|nabrez|pier|warehouse).{0,24}broken\s*moon",
    re.I,
)

_BOOTH_SURVEY_RE = re.compile(
    r"(?:check|look\s+at|inspect|examine|prohl[eé]d|kouk).{0,32}"
    r"(?:booth|budk|collector\s+booth)|"
    r"(?:false\s+)?toll\s+booth",
    re.I,
)

_SOFT_LEDGER_TRAVEL_RE = re.compile(
    r"(?:travel|go|head|jdi|cest).{0,32}(?:soft[-\s]*)?ledger|"
    r"(?:měkk|mekk).{0,24}(?:účetn|ucetn).{0,24}(?:knih|výřez|vyrez|cut)|"
    r"(?:ledger|knih).{0,24}(?:cut|výřez|vyrez)",
    re.I,
)

_LANDING_LOOK_AROUND_RE = re.compile(
    r"\b(?:look\s+around|prohl[eé]d(?:nout|nu)?(?:\s+si)?(?:\s+okol(?:í|i))?)\b",
    re.I,
)

_SOFT_LEDGER_TRAVEL_IDS = (
    "market.travel_soft_ledger_cut",
    "brass_yard.travel_soft_ledger",
)

def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_landing_approach(text: str) -> str | None:
    """Return inspect_rope|survey|social|pay|ask_price|fight|travel_*|ambiguous|None."""
    folded = _fold(text)
    if not folded:
        return None

    if _NEGATE_RE.search(folded):
        return "ambiguous"

    if _SOFT_LEDGER_TRAVEL_RE.search(folded):
        return "travel_soft_ledger"
    if _MARKET_TRAVEL_RE.search(folded):
        return "travel_market"
    if _WHARF_TRAVEL_RE.search(folded):
        return "travel_wharf"

    if _BOOTH_SURVEY_RE.search(folded):
        return "survey"

    if _RELL_OBSERVE_RE.search(folded) and not _SOCIAL_VERB_RE.search(folded):
        return "ambiguous"

    if _TOLL_SIGN_RE.search(folded) or _CS_TOLL_GLANCE_RE.search(folded):
        return "ask_price"

    hits: list[str] = []
    if _INSPECT_ROPE_RE.search(folded):
        hits.append("inspect_rope")
    elif _SURVEY_RE.search(folded):
        if re.search(r"\brell\b", folded) and not re.search(
            r"(?:pier|landing|dock|mooring|toll|rope|mýt|myt|přístav|pristav|booth)",
            folded,
        ):
            return "ambiguous"
        hits.append("survey")
    if _PAY_RE.search(folded) or (
        is_conditional_intent(folded)
        and re.search(r"\b(pay|bribe|zapla[tťí]\w*|podplat\w*)\b", folded)
    ):
        hits.append("pay")
    if _PRICE_RE.search(folded) and _SOCIAL_TARGET_RE.search(folded):
        hits.append("ask_price")
    method_hint = social_method_hint(folded)
    if (
        (_SOCIAL_VERB_RE.search(folded) or method_hint)
        and (_SOCIAL_TARGET_RE.search(folded) or re.search(r"\brell\b", folded))
    ):
        hits.append("social")
    if _FIGHT_RE.search(folded):
        hits.append("fight")

    if len(hits) > 1:
        if "pay" in hits and "social" in hits and len(hits) == 2:
            return "pay"
        if "fight" in hits and len(hits) == 2 and ("social" in hits or "survey" in hits):
            return "fight"
        if "ask_price" in hits and len(hits) == 2 and "social" in hits:
            return "ask_price"
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    if SCENE_SURVEY_PATTERN.search(folded) or _LANDING_LOOK_AROUND_RE.search(folded):
        return "survey"
    return None


def _clarify_options(interactions: dict[str, Any], *, cs: bool) -> list[str]:
    options: list[str] = []
    if _SURVEY_ID in interactions:
        options.append("prohlédnout přístaviště" if cs else "survey the landing")
    if _PERSUADE_ID in interactions:
        options.append("přesvědčit Rella" if cs else "persuade Rell")
    if _PAY_ID in interactions:
        options.append("zaplatit mýto" if cs else "pay the toll")
    if _FIGHT_ID in interactions:
        options.append("přeťát lano" if cs else "cut the rope")
    return options


def landing_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != LANDING:
        return None

    cs = language == "cs"
    folded = _fold(text)
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    approach = classify_landing_approach(text)

    if should_meta_inquire_clarification(
        approach,
        folded,
        subject_re=TOLL_SUBJECT_RE,
        context_keyword_re=_LANDING_CONTEXT_RE,
    ):
        question = meta_inquire_clarification_copy(
            cs=cs,
            en_options="pay the toll, negotiate with Rell, or cut the rope",
            cs_options="zaplatit, vyjednat, nebo přeťát lano",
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

    if approach == "travel_soft_ledger":
        for iid in _SOFT_LEDGER_TRAVEL_IDS:
            row = interactions.get(iid)
            if row:
                return StructuredActionProposal(
                    interaction_id=iid,
                    normalized_action=row.get("suggested_action_text") or text.strip(),
                    intent_kind="travel",
                    confidence=0.88,
                )
        row = interactions.get(_TRAVEL_MARKET_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_MARKET_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.85,
            )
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

    if approach == "travel_wharf":
        row = interactions.get(_TRAVEL_WHARF_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_WHARF_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )
        return None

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
            "Jak to chceš zkusit u Rella: " + ", nebo ".join(options) + "?"
            if cs
            else "How do you want to try with Rell: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    if approach == "inspect_rope":
        row = interactions.get(_INSPECT_ROPE_ID) or interactions.get(_SURVEY_ID)
        if not row:
            return None
        return StructuredActionProposal(
            interaction_id=row.get("interaction_id") or _INSPECT_ROPE_ID,
            normalized_action=text.strip() or "inspect the toll rope",
            intent_kind="inspect",
            confidence=0.88,
            target_refs=(),
        )

    if approach == "survey":
        row = interactions.get(_SURVEY_ID) or interactions.get("explore.survey")
        if not row:
            return None
        iid = row.get("interaction_id") or _SURVEY_ID
        return StructuredActionProposal(
            interaction_id=iid,
            normalized_action=row.get("suggested_action_text") or _ACTION_SURVEY,
            intent_kind="explore",
            confidence=0.88,
            target_refs=(),
        )

    if approach == "ask_price":
        row = interactions.get(_ASK_PRICE_ID)
        if not row:
            return None
        return StructuredActionProposal(
            interaction_id=_ASK_PRICE_ID,
            normalized_action=text.strip() or row.get("suggested_action_text") or _ACTION_ASK_PRICE,
            intent_kind="talk",
            confidence=0.86,
            target_refs=(),
        )

    if approach == "pay":
        if is_conditional_intent(folded):
            question = (
                "To zní jako podmínka — chceš teď zaplatit mýto, nebo nejdřív vyjednávat?"
                if cs
                else "That sounds conditional — do you want to pay the toll now, or negotiate first?"
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        row = interactions.get(_PAY_ID)
        if not row:
            question = (
                "Mýto už je zaplacené nebo vyřešené."
                if cs
                else "The toll is already paid or settled."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_PAY_ID,
            normalized_action=text.strip() or row.get("suggested_action_text") or _ACTION_PAY,
            intent_kind="talk",
            confidence=0.88,
            target_refs=(),
        )

    if approach == "fight":
        row = interactions.get(_FIGHT_ID)
        if not row:
            question = (
                "Rell už nemá co bránit — pokračuj po Green Hand stezce."
                if cs
                else "Rell has nothing left to guard — continue the Green Hand trail."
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

    # social — persuade chip; optional explicit skill
    row = interactions.get(_PERSUADE_ID)
    if not row:
        question = (
            "S Relle už nemluvíš — zaplať mýto nebo přeřež lano."
            if cs
            else "Talking to Rell is closed — pay the toll or cut the rope."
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
            "Chceš Rella přesvědčit, oklamat, nebo zastrašit?"
            if cs
            else "Do you want to persuade, bluff, or intimidate Rell?"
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
