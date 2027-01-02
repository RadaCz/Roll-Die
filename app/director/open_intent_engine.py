"""Open Intent shared engine helpers and hook allowlist (no location hook imports)."""

from __future__ import annotations

import re
from typing import Any

from app.engine.intent import SCENE_SURVEY_PATTERN
from app.engine.skill_challenges import social_skill_from_intent
from app.engine.social_inquiry import fold_social_text, is_ask_price_inquiry

_EXPLORE_SURVEY_ID = "explore.survey"

_LOOK_AROUND_RE = re.compile(
    r"\b(?:look\s+around|prohl[eé]d(?:nout|nu)?(?:\s+si)?(?:\s+okol(?:í|i))?)\b",
    re.I,
)

_LOCATION_SCENE_SURVEY_RE = re.compile(
    r"(?:\bsurvey\b|\bscout\b).{0,40}"
    r"(?:market|trh|yard|dv[uů]r|brass|mosaz|ledger|knih|cut|výřez|vyrez|"
    r"wharf|nábřež|nabrez|landing|přístav|pristav|pier|dock|"
    r"cellar|sklep|room|mistnost|okol[ií]|area|oblast)|"
    r"(?:market|trh|yard|brass|ledger|cut|wharf|landing|dv[uů]r|"
    r"cellar|sklep|room|mistnost|okol[ií]|area|oblast).{0,32}(?:survey|scout)|"
    r"prohl[eé]d.{0,24}(?:dv[uů]r|okol)",
    re.I,
)

# Mechanical allowlist — must match files under app/director/*_open_intent.py
OPEN_INTENT_HOOK_ALLOWLIST = frozenset(
    {
        "npc_open_intent.py",
        "cellar_open_intent.py",
        "bandit_open_intent.py",
        "brass_yard_open_intent.py",
        "broken_moon_wharf_open_intent.py",
        "landing_open_intent.py",
        "corridor_open_intent.py",
        "market_open_intent.py",
        "shrine_open_intent.py",
        "crypt_open_intent.py",
        "river_open_intent.py",
        "vault_open_intent.py",
        "soft_ledger_open_intent.py",
        "pit_open_intent.py",
        "combat_open_intent.py",
    }
)

OPEN_INTENT_HOOK_SUFFIX = "_open_intent.py"


def fold_open_intent_text(text: str) -> str:
    return fold_social_text(text)


def propose_explore_survey(
    text: str,
    interactions: dict[str, Any],
):
    """Bind survey / look-around phrasing when explore.survey is on the scene."""
    from .models import StructuredActionProposal

    row = interactions.get(_EXPLORE_SURVEY_ID)
    if not row:
        return None
    folded = fold_open_intent_text(text)
    if not folded:
        return None
    if not (
        SCENE_SURVEY_PATTERN.search(folded)
        or _LOOK_AROUND_RE.search(folded)
        or _LOCATION_SCENE_SURVEY_RE.search(folded)
    ):
        return None
    return StructuredActionProposal(
        interaction_id=_EXPLORE_SURVEY_ID,
        normalized_action=row.get("suggested_action_text") or text.strip(),
        intent_kind="explore",
        confidence=0.86,
    )


OPEN_INTENT_PRICE_RE = re.compile(
    r"\b(?:"
    r"how\s+(?:much|many)|what\s+(?:is|are)\s+the\s+price|what\s+.*\bcost|"
    r"kolik|jak\s+(?:mnoho|moc|stojí|stoji)|cena|price"
    r")\b",
    re.I,
)

OPEN_INTENT_META_INQUIRE_RE = re.compile(
    r"\b(?:"
    r"what\s+(?:is|are|about|much)|how\s+(?:much|can|do|does|should|would|could)\b|"
    r"can\s+i\b|could\s+i\b|may\s+i\b|should\s+i\b|"
    r"co\s+(?:je|to|stojí|stoji)|jak\s+(?:to|funguje|můžu|muzu|mám|mam|mnoho)\b|"
    r"můžu\b|muzu\b"
    r")\b",
    re.I,
)


def should_meta_inquire_clarification(
    approach: str | None,
    folded: str,
    *,
    subject_re: re.Pattern[str],
    context_keyword_re: re.Pattern[str],
) -> bool:
    """Block vague 'how much / can I' asks — but not real price inquiries."""
    if approach == "ask_price":
        return False
    if is_ask_price_inquiry(folded, subject_re=subject_re):
        return False
    if not OPEN_INTENT_META_INQUIRE_RE.search(folded):
        return False
    return bool(context_keyword_re.search(folded))


def meta_inquire_clarification_copy(*, cs: bool, en_options: str, cs_options: str) -> str:
    if cs:
        return (
            "Zeptej se na cenu nebo DC — to nic nezmění. "
            f"Chceš {cs_options}?"
        )
    return (
        "Asking price or DC changes nothing by itself. "
        f"Do you {en_options}?"
    )


def classify_social_skill(text: str, package: dict[str, Any] | None = None) -> str | None:
    """Engine-owned social skills — do not duplicate verb vocab in location hooks."""
    if package:
        from app.engine.social_inquiry import resolve_social_skill

        resolved = resolve_social_skill(text, package)
        if resolved:
            return resolved
    return social_skill_from_intent(text)


_BRASS_INVENT_RE = re.compile(
    r"\b(invent|vymysl\w*).{0,48}(?:next\s+move|scheme|pl[aá]n|plan).{0,72}"
    r"(?:smuggl|runner|chalk|brass|fence|plot|překup|prekup|pašer|paser|mosaz|kříd|krid)|"
    r"\b(invent|vymysl\w*).{0,40}(?:scheme|brass|chalk|smuggl|pl[aá]n|plan).{0,48}"
    r"(?:nib|fence|board|plot)|"
    r"\b(trace|case|track|sled|vysled|vystop).{0,40}(?:brass|chalk|mosaz).{0,32}"
    r"(?:smuggl|runner|trail|překup|prekup|stop|pašer|paser).{0,24}(?:nib|fence|board|plot)|"
    r"\b(case|track).{0,32}(?:brass|chalk).{0,32}trail.{0,24}(?:nib|fence|board)|"
    r"\b(read|trace|sled).{0,32}(?:ferry\s+)?grease.{0,40}(?:brass|chalk|smuggl|fence)|"
    r"\b(intimidate|stealth|arcane|study|insight|persuasion).{0,32}"
    r"(?:brass|chalk|smuggl|runner).{0,32}(?:nib|fence|board|plot)",
    re.I,
)


def matches_brass_invent_open_intent(text: str) -> bool:
    """Post–rumormonger one-shot invent beat — natural phrasing including overlay copy."""
    return bool(_BRASS_INVENT_RE.search(fold_open_intent_text(text)))
