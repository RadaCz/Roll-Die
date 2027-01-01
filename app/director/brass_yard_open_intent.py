"""North Brass Yard open-intent: natural language → Green Hand Vex conflict handlers.

Maps free text onto disable-alarm (tools), persuade/bribe/investigate/fight chips.
Never rolls dice or mutates world state — only proposes ScenePackage interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import classify_social_skill, propose_explore_survey
from app.engine.social_inquiry import is_ask_price_inquiry

BRASS_YARD = "The North Brass Yard"

_ALARM_ID = "brass_yard.disable_alarm"
_PERSUADE_ID = "brass_yard.persuade_vex"
_ASK_PRICE_ID = "brass_yard.ask_hush_price"
_HUSH_ID = "brass_yard.buy_hush"
_INVESTIGATE_ID = "brass_yard.investigate"
_FIGHT_ID = "brass_yard.fight_vex"

_ACTION_ALARM = "disable the chalk alarm with thieves' tools"
_ACTION_PERSUADE = "persuade Vex to stop the brass wagons"
_ACTION_ASK_PRICE = "ask Vex the hush price"
_ACTION_HUSH = "pay Vex hush gold"
_ACTION_INVESTIGATE = "investigate the brass manifests"
_ACTION_FIGHT = "attack Vex"
_TRAVEL_SOFT_LEDGER_ID = "brass_yard.travel_soft_ledger"
_TRAVEL_WHARF_ID = "brass_yard.travel_broken_moon_wharf"
_REPORT_ID = "brass_yard.report_caldus"
_TRAVEL_MARKET_ID = "travel.to_goblin_market"

_VEX_HUSH_SUBJECT_RE = re.compile(
    r"\b(vex|hush|brass|yard|gold|gp|zl|mlčen|mlcen|výkup|vykup)\b",
    re.I,
)

_BROKEN_MOON_WHARF_TRAVEL_RE = re.compile(
    r"(?:travel|go|head|return|move|jdi|jd\w*|cestuj|cest\w*|vydej\s+se|vyd\w*|vyraz).{0,40}"
    r"(?:broken\s+moon\s+wharf|wharf|molo\s+zlomen\w*|nábřež|nabrez|nabrezi)|"
    r"(?:broken\s+moon\s+wharf|wharf|molo\s+zlomen\w*|nábřež|nabrez|nabrezi).{0,24}"
    r"(?:travel|go|head|jdi|jd\w*|cestuj|cest\w*|vydej|vyd\w*|vyraz)",
    re.I,
)

_MARKET_TRAVEL_RE = re.compile(
    r"(?:return|travel|go|head|back|zpět|zpet|jdi|jd\w*|cest\w*|vrát\w*|vrat\w*).{0,32}"
    r"(?:goblin\s+market|market|goblin[íi]\s+trh|trh)|"
    r"(?:trh|market).{0,24}(?:goblin|return|zpět|zpet|vrát|vrat|cest)",
    re.I,
)

_SOFT_LEDGER_TRAVEL_RE = re.compile(
    r"(?:travel|go|return|head|back|jdi|zpět|zpet).{0,32}(?:soft[-\s]*)?ledger|"
    r"(?:měkk|mekk).{0,24}(?:účetn|ucetn).{0,24}(?:knih|výřez|vyrez|cut)",
    re.I,
)

_ALARM_RE = re.compile(
    r"(?:disable|disarm|sabotage|mute|silence|ztlum|ztlumím|ztlumim|"
    r"vyřa[dď]|vyra[dď]|zneškod|zneskod|"
    r"od[jJ]ist|od[jJ]eb|hasni|uhaš|uhas|zhas|zhasni|"
    r"douse|snuff|extinguish|put\s+out).{0,40}"
    r"(?:alarm|chalk|trip|wire|lantern|lamp|sví[ct]|svic|luc|signál|signal|kříd|krid)|"
    r"(?:thieves['’]?\s*tools|lockpick|šperhák|sperhak|zámk|zamk|"
    r"zlodějsk|zlodejsk|nářad|narad).{0,32}"
    r"(?:alarm|chalk|trip|yard|stacks|kříd|krid)|"
    r"(?:křídov|kridov|chalk|alarm|trip.?line).{0,40}"
    r"(?:alarm|dráty|draty|wires).{0,24}"
    r"(?:zlodějsk|zlodejsk|nářad|narad|tools)|"
    r"(?:chalk|alarm|trip.?line).{0,32}(?:disable|disarm|mute|pick|sabotage|ztlum)",
    re.I,
)

_BRIBE_RE = re.compile(
    r"(?:pay|bribe|slip|count\s+out|hand\s+over|offer|"
    r"zaplat|zaplatím|zaplatim|podplat|výkup|vykup|ukecat|zlat|zlato|mince).{0,48}"
    r"(?:vex|hush|silence|fence|yard|brass|výkupné|vykupne|hush\s*gold)|"
    r"(?:hush\s*gold|výkupné|vykupne).{0,32}(?:vex|pay|zaplat)",
    re.I,
)

_INVESTIGATE_RE = re.compile(
    r"(?:investigate|inspect|search|study|examine|copy|read|"
    r"prohledej|prohléd|prohled|prozkoum|zkoum|zkopíruj|zkopiruj).{0,48}"
    r"(?:manifest|ledger|proof|důkaz|dukaz|paper|stack|bell|brass|yard|wagon|"
    r"shipping|náklad|naklad)|"
    r"(?:manifest|ledger|stacks|brass\s+stacks).{0,32}"
    r"(?:investigate|inspect|search|copy|prohledej|prozkoum)",
    re.I,
)

_PRESENT_PROOF_RE = re.compile(
    r"(?:present|show|wave|flaunt|hold\s+up|předlož|predloz|ukaž|ukaz).{0,40}"
    r"(?:ledger|manifest|proof|důkaz|dukaz|scrap|document|soft\s+ledger|rell|"
    r"courier\s+mark|green\s*hand\s+mark|brand|znak)",
    re.I,
)

_REPORT_RE = re.compile(
    r"(?:report|bring|take|show|present|deliver|don[eé]st|odn[eé]st|vezm\w*|nahl[aá]s\w*|"
    r"předlož\w*|predloz\w*|ukaž\w*|ukaz\w*).{0,56}"
    r"(?:caldus|svatyn\w*|shrine).{0,56}(?:manifest\w*|ledger|proof|důkaz\w*|dukaz\w*|"
    r"doklad\w*|náklad\w*|naklad\w*)|"
    r"(?:manifest\w*|ledger|proof|důkaz\w*|dukaz\w*|doklad\w*|náklad\w*|naklad\w*).{0,56}"
    r"(?:caldus|svatyn\w*|shrine)",
    re.I,
)

_SOCIAL_VERB_RE = re.compile(
    r"(?:persuade|negotiate|convince|reason|talk\s+to\s+vex|bluff|lie|pretend|"
    r"pose\s+as|pass\s+(?:as|for)|play\s+the\s+part|"
    r"přesvědč|presved|domluv|vyjedn|oklam|lž|zlh|mluv|vydávám\s+se|vydavam\s+se|"
    r"posel|courier|messenger|intimid|threaten|zastraš|zastras)",
    re.I,
)

_SOCIAL_TARGET_RE = re.compile(
    r"(?:vex|fence|yard|brass|hobgoblin|enforcer|stacks|wagon|wagons|lupič|lupic)",
    re.I,
)

_FIGHT_RE = re.compile(
    r"(?:attack|fight|strike|assault|draw\s+steel|charge|challenge|"
    r"zaútoč|zautoc|bojuj|sekni|seknout).{0,32}(?:vex|yard|brass|fence|hobgoblin|enforcer)|"
    r"(?:vex|fence).{0,24}(?:attack|fight|strike|challenge)",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not|refuse|refuses|won't|wont|odm[ií]t\w*).{0,40}"
    r"(?:attack|fight|pay|zaplat|bribe|persuade|sabotage|investigate|vex)",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:vex|yard|brass)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,32}(?:yard|vex|brass)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,32}(?:yard|vex|brass))",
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


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_brass_yard_approach(text: str) -> str | None:
    """Return alarm|social|ask_price|bribe|investigate|fight|travel_*|ambiguous|None."""
    folded = _fold(text)
    if not folded:
        return None

    if _NEGATE_RE.search(folded):
        return "ambiguous"
    if _BROKEN_MOON_WHARF_TRAVEL_RE.search(folded):
        return "travel_wharf"
    if _MARKET_TRAVEL_RE.search(folded):
        return "travel_market"

    hits: list[str] = []
    if is_ask_price_inquiry(folded, subject_re=_VEX_HUSH_SUBJECT_RE):
        hits.append("ask_price")
    if _ALARM_RE.search(folded):
        hits.append("alarm")
    if _BRIBE_RE.search(folded):
        hits.append("bribe")
    if _INVESTIGATE_RE.search(folded):
        hits.append("investigate")
    if _PRESENT_PROOF_RE.search(folded) or (
        _SOCIAL_VERB_RE.search(folded) and _SOCIAL_TARGET_RE.search(folded)
    ):
        hits.append("social")
    elif _SOCIAL_VERB_RE.search(folded) and re.search(r"\bvex\b", folded):
        hits.append("social")
    if _FIGHT_RE.search(folded):
        hits.append("fight")

    if len(hits) > 1:
        if "ask_price" in hits and "bribe" in hits and not re.search(
            r"\b(pay|zaplat|hand\s+over|count\s+out|podplat)\b", folded
        ):
            return "ask_price"
        # Paying is explicit; fighting is explicit; else clarify.
        if "bribe" in hits and len(hits) == 2 and "social" in hits:
            return "bribe"
        if "fight" in hits and len(hits) == 2 and ("social" in hits or "investigate" in hits):
            return "fight"
        if "alarm" in hits and len(hits) == 2 and "investigate" in hits:
            return "alarm"
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    return None


def _clarify_options(interactions: dict[str, Any], *, cs: bool) -> list[str]:
    options: list[str] = []
    if _ALARM_ID in interactions:
        options.append("ztlumit křídový alarm nářadím" if cs else "mute the chalk alarm with thieves' tools")
    if _PERSUADE_ID in interactions:
        options.append("vyjednat s Vexem" if cs else "negotiate with Vex")
    if _HUSH_ID in interactions:
        options.append("zaplatit výkupné" if cs else "pay hush gold")
    if _INVESTIGATE_ID in interactions:
        options.append("prozkoumat manifesty" if cs else "investigate the manifests")
    if _FIGHT_ID in interactions:
        options.append("zaútočit" if cs else "attack")
    return options


def brass_yard_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != BRASS_YARD:
        return None

    cs = language == "cs"
    folded = _fold(text)
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}

    if _REPORT_RE.search(folded):
        row = interactions.get(_REPORT_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_REPORT_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )

    if _BROKEN_MOON_WHARF_TRAVEL_RE.search(folded):
        row = interactions.get(_TRAVEL_WHARF_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_WHARF_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )

    if _MARKET_TRAVEL_RE.search(folded):
        row = interactions.get(_TRAVEL_MARKET_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_MARKET_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )

    approach = classify_brass_yard_approach(text)

    if approach == "ask_price":
        row = interactions.get(_ASK_PRICE_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_ASK_PRICE_ID,
                normalized_action=row.get("suggested_action_text") or _ACTION_ASK_PRICE,
                intent_kind="talk",
                confidence=0.9,
                target_refs=(),
            )

    if _SOFT_LEDGER_TRAVEL_RE.search(folded):
        row = interactions.get(_TRAVEL_SOFT_LEDGER_ID)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_SOFT_LEDGER_ID,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )

    if _INQUIRE_RE.search(folded) and re.search(r"\b(vex|yard|brass|hush|alarm|fight)\b", folded):
        question = (
            "Zeptej se na cenu nebo DC — to nic nezmění. Chceš zaplatit, vyjednat, "
            "prozkoumat manifesty, ztlumit alarm, nebo bojovat?"
            if cs
            else "Asking price or DC changes nothing by itself. "
            "Do you pay hush, negotiate, investigate manifests, mute the alarm, or fight?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.4,
        )

    if approach is None:
        survey = propose_explore_survey(text, interactions)
        if survey:
            return survey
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
            "Jak to chceš zkusit u Vexe: " + ", nebo ".join(options) + "?"
            if cs
            else "How do you want to try with Vex: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
            approach="ambiguous",
        )

    if approach == "alarm":
        row = interactions.get(_ALARM_ID)
        if not row:
            question = (
                "Alarm už je ztlumený nebo Vex je vyřešený — zkus slova, mince, nebo ocel."
                if cs
                else "The alarm is already muted or Vex is settled — try words, coin, or steel."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
        return StructuredActionProposal(
            interaction_id=_ALARM_ID,
            normalized_action=row.get("suggested_action_text") or _ACTION_ALARM,
            intent_kind="explore",
            confidence=0.9,
            target_refs=(),
            approach="thieves_tools",
        )

    if approach == "bribe":
        row = interactions.get(_HUSH_ID)
        if not row:
            question = (
                "Vex už nebere výkupné — jdi dál na nábřeží nebo k Caldusovi."
                if cs
                else "Vex no longer takes hush gold — move on to the wharf or Caldus."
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
                "Manifesty už máš v rukou — vezmi je Caldusovi, nebo zaplať Vexe."
                if cs
                else "You already have the manifests — bring them to Caldus, or pay Vex."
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
                "Vex už padl — nábřeží čeká na tebe."
                if cs
                else "Vex already fell — the wharf waits."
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
            "S Vexem už nemluvíš — zaplať, prozkoumej, nebo bojuj."
            if cs
            else "Talking to Vex is closed — pay, investigate, or fight."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.5,
        )
    skill = classify_social_skill(text, package)
    if skill is None and _PRESENT_PROOF_RE.search(folded):
        skill = "Persuasion"
    if skill is None:
        question = (
            "Chceš Vexe přesvědčit, oklamat (třeba jako posel), nebo zastrašit?"
            if cs
            else "Do you want to persuade, bluff (e.g. as a messenger), or intimidate Vex?"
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
        item_reference="courier_mark" if _PRESENT_PROOF_RE.search(folded) and re.search(
            r"\b(mark|brand|znak)\b", folded
        ) else None,
    )
