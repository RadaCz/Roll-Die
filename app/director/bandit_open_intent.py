"""Bandit Camp open-intent: natural language → ScenePackage skill challenges.

Maps player phrasing onto existing ``bandit.sneak_sentries`` /
``bandit.bluff_captain`` interactions. Never rolls dice or mutates world state.

Social free text preserves Deception / Persuasion / Intimidation so the engine
rolls the skill the player actually attempted (not a forced Bluff rename).
"""

from __future__ import annotations

import re
from typing import Any

from app.engine.intent import CAST, SCENE_SURVEY_PATTERN, parse_action_intent
from app.engine.social_inquiry import skill_attempt_is_uncommitted

from .models import StructuredActionProposal
from .open_intent_engine import classify_social_skill
from .scene_interaction_match import bind_scene_skill_method

BANDIT_CAMP = "The Bandit Camp"

_SNEAK_ID = "bandit.sneak_sentries"
_BLUFF_ID = "bandit.bluff_captain"
_FALLOUT_DEAL_ID = "bandit.fallout_deal"
_FALLOUT_PAY_ID = "bandit.fallout_pay"
_FALLOUT_FIGHT_ID = "bandit.fallout_fight"
_READ_BOUNTY_ID = "bandit.read_bounty"
_SURVEY_ID = "explore.survey"

_ACTION_STEALTH = "sneak past the bandit sentries"
_ACTION_BLUFF = "bluff the bandit captain"
_ACTION_PERSUADE = "persuade the bandit captain"
_ACTION_INTIMIDATE = "intimidate the bandit captain"

# Stealth / slip past — verb layer (location context supplies the camp).
_STEALTH_VERB_RE = re.compile(
    r"(?:sneak|stealth|creep|slip|proklouzn|proplíž|propliz|plíž|pliz|"
    r"vyhnout|vyhn|avoid|tiše|tise|quietly|silent|"
    r"distract|draw.{0,18}(?:attention|eyes)|odved\w*\s+pozornost|"
    r"odl[aá]kat\w*|"
    r"počk|pock|wait.{0,24}(?:guard|stráž|straz|hlíd|hlid)|"
    r"odvrátí zrak|odvrati zrak|look away|"
    r"mezi stany|between (?:the )?tents|"
    r"slab(?:é|e)? místo|weak(?:ness)?|"
    r"obejít|obejit|go around)",
    re.I,
)
_STEALTH_TARGET_RE = re.compile(
    r"(?:sentr|guard|patrol|watcher|hlídk|hlidk|stráž|straz|"
    r"bandit|tábor|tabor|camp|tent|nich|them|kolem|"
    r"lupič|lupi)",
    re.I,
)

# Social approaches — deception / persuasion / intimidation toward camp authority.
_SOCIAL_VERB_RE = re.compile(
    r"(?:bluff|lie|deceiv|oklam|lž|zlh|persuad|convinc|talk (?:my|our) way|"
    r"přesvěd|presved|domluv|intimid|threaten|zastraš|zastras|"
    r"pustil|let (?:us|me) (?:pass|through)|"
    r"vyjedn|negotiat|sweet.?talk|rychle domluv)",
    re.I,
)
_SOCIAL_TARGET_RE = re.compile(
    r"(?:captain|velitel|bandit|lupič|lupi|stráž|straz|guard|nich|them|ho|him|"
    r"tábor|tabor|camp)",
    re.I,
)
_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:sneak|plíž|pliz|bluff|přesvěd|presved|attack|boj)",
    re.I,
)
_AMBIGUOUS_CAMP_RE = re.compile(
    r"(?:něco (?:s |se )?(?:nimi|stráž|straz|tábor|tabor|nim)|"
    r"zkusím s (?:nimi|nimi|ním|nim)|"
    r"(?:do|try|zkus).{0,24}something.{0,40}(?:camp|bandit|guard|stráž|straz)|"
    r"what should i do.{0,24}(?:camp|bandit|guard)|"
    r"co (?:mám|mam) (?:udělat|udelat))",
    re.I,
)

# Engine-owned class features — never rewrite or reject here; GameEngine resolves them.
_CLASS_POWER_CLAIM_RE = re.compile(
    r"(?:channel divinity|turn undead|preserve life|action surge|second wind|"
    r"arcane recovery|sneak attack|"
    r"kanál božství|obrátit nemrtvé|zachovat život|výpad akce|druhý dech)",
    re.I,
)

# Green Hand camp fallout — distinct from sentry sneak / captain bluff.
_FALLOUT_TOPIC_RE = re.compile(
    r"(?:green\s+hand|brass|mosaz|pier|wharf|camp\s+heat|runner\s+purse|"
    r"captain'?s?\s+second|heat\s+gold|fallout|tents?\s+quiet|tábor|tabor)",
    re.I,
)
_FALLOUT_DEAL_RE = re.compile(
    r"\b(deal|negotiate|persuade|bargain|cut\s+a\s+deal|"
    r"intimidat\w*|threaten\w*|bully\w*|menac\w*|"
    r"přesvědč|presvedc|přesvěd|presved|vyjedná|vyjedna|vyjedn|"
    r"zastraš\w*|zastras\w*)\w*\b",
    re.I,
)
_FALLOUT_PAY_RE = re.compile(
    r"\b(pay|bribe|buy\s+off|count\s+out|zapla\w*|uplác\w*|uplac\w*|heat\s+gold)\b",
    re.I,
)
_FALLOUT_FIGHT_RE = re.compile(
    r"\b(attack|fight|strike|challenge|draw\s+steel|draw\s+blade|"
    r"zaútoč|zautoc|bojuj|vytáh|vytah)\b",
    re.I,
)
_FALLOUT_FIGHT_SECOND_RE = re.compile(
    r"(?:captain'?s?\s+second|second\s+at\s+the\s+camp|camp\s+second|"
    r"velitel[aů]v?\s+druh[yý])",
    re.I,
)

_BOUNTY_READ_RE = re.compile(
    r"(?:read|inspect|study|examine|check|prohl[eé]d|přečt|prect|scout|hledej).{0,32}"
    r"(?:bounty|notice|plakát|plakat|reward|odměn|odmen|wanted)",
    re.I,
)

_CAMP_SURVEY_RE = re.compile(
    r"(?:survey|scout|search|look\s+around|prohl[eé]d|hledej|zkoum).{0,40}"
    r"(?:camp|tent|tábor|tabor|bandit|lupič|lupic|stan)",
    re.I,
)


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_fallout_approach(text: str) -> str | None:
    """Return ``deal``, ``pay``, ``fight``, ``ambiguous``, or None when not fallout-shaped."""
    folded = _fold(text)
    if not folded:
        return None

    deal = bool(_FALLOUT_DEAL_RE.search(folded))
    pay = bool(_FALLOUT_PAY_RE.search(folded))
    fight = bool(_FALLOUT_FIGHT_RE.search(folded))
    if deal and re.search(r"\b(pay|bribe|attack|fight|zapla[tť])\b", folded):
        deal = False
    if pay and re.search(r"\b(attack|fight|zaútoč|zautoc|bojuj)\b", folded):
        pay = False

    topic = bool(_FALLOUT_TOPIC_RE.search(folded))
    second_target = bool(_FALLOUT_FIGHT_SECOND_RE.search(folded))
    if fight and not (topic or second_target):
        fight = False
    if deal and not topic and not re.search(r"\b(camp|tent|tábor|tabor)\b", folded):
        deal = False
    if pay and not topic and not re.search(
        r"\b(camp|heat|tent|tábor|tabor|them|nich|heat\s+gold)\b", folded
    ):
        pay = False

    hits = [name for name, on in (("deal", deal), ("pay", pay), ("fight", fight)) if on]
    if len(hits) > 1:
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    return None


def classify_bandit_approach(text: str) -> str | None:
    """Return ``stealth``, ``social``, ``ambiguous``, or None outside camp skill intents."""
    folded = _fold(text)
    if not folded:
        return None

    if _NEGATE_RE.search(folded):
        return "ambiguous"

    stealth = bool(_STEALTH_VERB_RE.search(folded))
    # Pronoun-only stealth at camp: "proplížím se kolem nich" / "sneak past them"
    if stealth and not _STEALTH_TARGET_RE.search(folded):
        if any(tok in folded for tok in ("kolem", "past", "around", "mezi", "between")):
            stealth = True
        else:
            # Verb alone still binds in camp (ScenePackage location is Bandit Camp).
            stealth = True

    # Fallout negotiations use the dedicated deal chip, not captain bluff.
    if classify_fallout_approach(text) is not None:
        return None

    social = bool(_SOCIAL_VERB_RE.search(folded) and _SOCIAL_TARGET_RE.search(folded))
    # "přesvědčím ho" / "talk my way through" without naming captain — still social at camp.
    if not social and _SOCIAL_VERB_RE.search(folded):
        social = True

    if stealth and social:
        return "ambiguous"
    if stealth:
        return "stealth"
    if social:
        return "social"
    if _AMBIGUOUS_CAMP_RE.search(folded):
        return "ambiguous"
    return None


def _social_action_for_skill(skill: str) -> str:
    if skill == "Intimidation":
        return _ACTION_INTIMIDATE
    if skill == "Deception":
        return _ACTION_BLUFF
    return _ACTION_PERSUADE


def bandit_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != BANDIT_CAMP:
        return None

    cs = language == "cs"
    folded = _fold(text)

    # Class features belong to GameEngine (combat or exploration). Never mark them
    # unsupported here — that blocked Second Wind mid-fight at the Bandit Camp.
    if _CLASS_POWER_CLAIM_RE.search(folded):
        return None
    # Casting is an engine action, never an automatic social/stealth benefit.
    if parse_action_intent(text).kind == CAST:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    fallout_ids = (_FALLOUT_DEAL_ID, _FALLOUT_PAY_ID, _FALLOUT_FIGHT_ID)

    fallout_shape = classify_fallout_approach(text)
    if fallout_shape is not None and not any(iid in interactions for iid in fallout_ids):
        question = (
            "Camp fallout ještě není na stole — přečti odměnu, prohlédni tábor, "
            "proplíž se kolem hlídek, nebo domluv s velitelem."
            if cs
            else "Camp fallout is not on the table yet — read the bounty, survey the camp, "
            "sneak past sentries, or talk to the captain."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )

    if _BOUNTY_READ_RE.search(folded):
        row = interactions.get(_READ_BOUNTY_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_READ_BOUNTY_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="inspect",
                confidence=0.88,
            )

    if _CAMP_SURVEY_RE.search(folded) or SCENE_SURVEY_PATTERN.search(folded):
        row = interactions.get(_SURVEY_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_SURVEY_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="explore",
                confidence=0.86,
            )

    if any(iid in interactions for iid in fallout_ids):
        fallout = classify_fallout_approach(text)
        if fallout == "ambiguous":
            options: list[str] = []
            if _FALLOUT_DEAL_ID in interactions:
                options.append("vyjednat podíl na mosazné cestě" if cs else "negotiate a brass share deal")
            if _FALLOUT_PAY_ID in interactions:
                options.append("zaplatit camp heat zlato" if cs else "pay camp heat gold")
            if _FALLOUT_FIGHT_ID in interactions:
                options.append("zaútočit na kapitánova zástupce" if cs else "attack the captain's second")
            if options:
                question = (
                    "Jak chceš uzavřít camp fallout: " + ", nebo ".join(options) + "?"
                    if cs
                    else "How do you want to settle the camp fallout: " + ", or ".join(options) + "?"
                )
                return StructuredActionProposal(
                    interaction_id=None,
                    normalized_action=text.strip(),
                    needs_clarification=True,
                    clarification_question=question,
                    confidence=0.45,
                    approach="ambiguous",
                )
        if fallout in ("deal", "pay", "fight"):
            id_by_fallout = {
                "deal": _FALLOUT_DEAL_ID,
                "pay": _FALLOUT_PAY_ID,
                "fight": _FALLOUT_FIGHT_ID,
            }
            interaction_id = id_by_fallout[fallout]
            row = interactions.get(interaction_id)
            if row:
                kind = "attack" if fallout == "fight" else "talk"
                deal_skill = None
                if fallout == "deal":
                    deal_skill = (
                        "Intimidation"
                        if re.search(
                            r"\b(intimidat\w*|threaten\w*|bully\w*|menac\w*|"
                            r"zastraš\w*|zastras\w*)\b",
                            folded,
                        )
                        else "Persuasion"
                    )
                return StructuredActionProposal(
                    interaction_id=interaction_id,
                    normalized_action=text.strip(),
                    intent_kind=kind,
                    confidence=0.9,
                    target_refs=(),
                    approach="observe",
                    ability=deal_skill,
                )
            unavailable = {
                "deal": (
                    "Vyjednávání o mosazné cestě tu už není — zaplať nebo bojuj."
                    if cs
                    else "A brass deal is no longer on the table — pay camp heat or fight."
                ),
                "pay": (
                    "Platba camp heat tu už není k dispozici."
                    if cs
                    else "Paying camp heat is no longer available here."
                ),
                "fight": (
                    "Souboj se zástupcem tu už nelze znovu otevřít."
                    if cs
                    else "Fighting the captain's second is no longer available."
                ),
            }
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=unavailable[fallout],
                confidence=0.5,
            )

    creative = bind_scene_skill_method(text, package, language=language)
    if creative is not None:
        return creative

    approach = classify_bandit_approach(text)
    if approach is None:
        return None
    if skill_attempt_is_uncommitted(text):
        approach = "ambiguous"

    if approach == "ambiguous":
        options: list[str] = []
        if _SNEAK_ID in interactions:
            options.append("proplížit se kolem hlídek" if cs else "sneak past the sentries")
        if _BLUFF_ID in interactions:
            options.append("přesvědčit / oklamat / zastrašit velitele" if cs else "persuade, bluff, or intimidate the captain")
        if not options:
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                narrative_only=True,
                confidence=0.3,
            )
        question = (
            "Jak to chceš zkusit: " + ", nebo ".join(options) + "?"
            if cs
            else "How do you want to try: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    if approach == "stealth":
        row = interactions.get(_SNEAK_ID)
        if not row:
            question = (
                "Plížení už tady není k dispozici — zkus jiný přístup, nebo bojiště."
                if cs
                else "Sneaking past the sentries is no longer available — try another approach."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
                approach="observe",
            )
        return StructuredActionProposal(
            interaction_id=_SNEAK_ID,
            normalized_action=row.get("suggested_action_text") or _ACTION_STEALTH,
            intent_kind="skill",
            confidence=0.88,
            target_refs=(),
            approach="observe",
            ability="Stealth",
        )

    # social — explicit skill only; generic talk asks which approach
    row = interactions.get(_BLUFF_ID)
    if not row:
        question = (
            "Vyjednávání s velitelem už tady není k dispozici — zkus plížení nebo boj."
            if cs
            else "Talking to the captain is no longer available — try stealth or combat."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
            approach="observe",
        )
    skill = classify_social_skill(text, package)
    if skill is None:
        question = (
            "Chceš velitele přesvědčit, oklamat, nebo zastrašit?"
            if cs
            else "Do you want to persuade, bluff, or intimidate the captain?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
            approach="ambiguous",
        )
    return StructuredActionProposal(
        interaction_id=_BLUFF_ID,
        normalized_action=_social_action_for_skill(skill),
        intent_kind="skill",
        confidence=0.88,
        target_refs=(),
        approach="observe",
        ability=skill,
    )
