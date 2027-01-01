"""Shrine of the Forgotten open-intent: natural language → existing ScenePackage handlers.

Maps free-text onto bandit-ledger briefing for Caldus (and future shrine chips).
Never rolls dice or mutates world state — only proposes interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import matches_brass_invent_open_intent

SHRINE = "The Shrine of the Forgotten"
_INVENT_BRASS = "shrine.invent_brass_scheme"
_PRESENT_BANDIT_LEDGER = "shrine.present_bandit_ledger"
_REPORT_SILT_STILLED = "shrine.report_silt_heart_stilled"
_SEAL_WATERWAY_GOSSIP = "shrine.seal_waterway_gossip"

_CALDUS_RE = re.compile(r"caldus", re.I)
_LEDGER_TOPIC_RE = re.compile(
    r"(?:ledger|doklad|důkaz|dukaz|účetní|ucetni|accounting|"
    r"shrine goods|bandit.{0,16}ledger|lupič.{0,16}doklad)",
    re.I,
)
# Noun-phrase / telegraphic briefing (shorter than UI chip wording).
_PRESENT_LEDGER_NOUN_RE = re.compile(
    r"(?:brief|briefing|brífing|brifing|update|talk|promluv|mluv|zept|řekn|rekn|explain)|"
    r"(?:show|present|hand|give|dej|dám|dam|předlož|predloz|předám|predam|ukaz|ukaž|ukáž)",
    re.I,
)
_REPORT_SILT_TOPIC_RE = re.compile(
    r"\b(silt[-\s]*heart|heart\s+pulse|river\s+pulse|river\s+ledger|pulse\s+in\s+the\s+silt|"
    r"siltov\w+\s+srdc\w+|srdc\w+\s+(?:v\s+)?silt\w*|"
    r"pulz\w*\s+(?:v\s+)?(?:vod\w*|řek\w*)|underground\s+river)\b",
    re.I,
)
_REPORT_SILT_STATE_RE = re.compile(
    r"\b(still(?:ed)?|quiet(?:ed)?|settled|went\s+still|matches?\s+your|echo\s+ward|"
    r"ztiš\w*|ztis\w*|utich\w*|spal\w*|uklidn\w*)\b",
    re.I,
)
_REPORT_SILT_VERB_RE = re.compile(
    r"\b(tell\w*|report\w*|brief\w*|update\w*|explain\w*|close\w*|"
    r"sděl\w*|sdel\w*|řekn\w*|rekn\w*|řekl\w*|rekl\w*|promluv\w*|mluv\w*|talk\w*)\b",
    re.I,
)
_SEAL_GOSSIP_RE = re.compile(
    r"(?:caldus|němu|nemu).{0,72}"
    r"(?:seal|burn|close|utech|uťeh|zapečet|zapecet|utech|uhas).{0,48}"
    r"(?:gossip|rumou?r|fence|market|chalk|scrap)|"
    r"(?:seal|burn|close).{0,48}(?:market|fence).{0,40}(?:gossip|rumou?r|chalk).{0,48}"
    r"(?:caldus|him|němu|nemu)|"
    r"(?:wet\s+)?brass\s+chalk.{0,56}(?:gossip|rumou?r|seal|ledger).{0,40}(?:caldus|him)|"
    r"(?:tell|ask|řekn|rekn).{0,32}caldus.{0,72}(?:seal|gossip|rumou?r|chalk|fence\s+board)|"
    r"caldus\w*.{0,100}(?:zapečet\w*|zapecet\w*|uzavř\w*|uzavr\w*|vypal\w*|spal\w*)"
    r".{0,100}(?:drb\w*|pověst\w*|povest\w*|trh\w*|trž\w*|trz\w*|kříd\w*|krid\w*)|"
    r"(?:zapečet\w*|zapecet\w*|uzavř\w*|uzavr\w*|vypal\w*|spal\w*).{0,100}"
    r"caldus\w*.{0,100}(?:drb\w*|pověst\w*|povest\w*|trh\w*|trž\w*|trz\w*|kříd\w*|krid\w*)",
    re.I,
)
_GREEN_HAND_CLOSE_RE = re.compile(
    r"(?:konec|uzavř\w*|uzavr\w*|ukonč\w*|ukonc\w*|skonč\w*|skonc\w*|"
    r"válk\w*|valk\w*|mosaz\w*|green\s*hand|brass\s+war|racket|toll\w*)",
    re.I,
)
_ECHO_TOPIC_RE = re.compile(r"(?:echo\s*ward|echo|ozvěn\w*|ozven\w*)", re.I)
_ECHO_TRAVEL_RE = re.compile(
    r"(?:echo\s*ward|echo|ozvěn\w*|ozven\w*).{0,56}"
    r"(?:travel|go|head|set\s+out|return|jdi|jd\w*|cest\w*|vyraz\w*|vyd\w*|přejd\w*|prejd\w*)|"
    r"(?:travel|go|head|set\s+out|return|jdi|jd\w*|cest\w*|vyraz\w*|vyd\w*|přejd\w*|prejd\w*).{0,56}"
    r"(?:echo\s*ward|echo|ozvěn\w*|ozven\w*|potopen\w*|krypt\w*)",
    re.I,
)


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_shrine_approach(text: str) -> str | None:
    """Return shrine Caldus talk targets: silt report, gossip seal, or bandit ledger."""
    folded = _fold(text)
    if not _CALDUS_RE.search(folded):
        return None
    if _SEAL_GOSSIP_RE.search(folded):
        return "seal_gossip"
    if _REPORT_SILT_TOPIC_RE.search(folded) and (
        _REPORT_SILT_STATE_RE.search(folded) or _REPORT_SILT_VERB_RE.search(folded)
    ):
        return "report_silt_stilled"
    if not _LEDGER_TOPIC_RE.search(folded):
        return None
    # Chip: "talk to Caldus about the bandit ledger" — accept telegraphic Caldus+ledger combos.
    if _PRESENT_LEDGER_NOUN_RE.search(folded):
        return "present_ledger"
    # "Caldus … ledger …" or "ledger … Caldus" without an explicit verb still counts.
    if re.search(r"caldus.{0,48}(?:bandit\s+)?ledger", folded):
        return "present_ledger"
    if re.search(r"(?:ledger|doklad|důkaz|dukaz).{0,48}caldus", folded):
        return "present_ledger"
    if re.search(r"(?:brief|briefing|brífing|brifing).{0,32}caldus.{0,48}(?:ledger|doklad)", folded):
        return "present_ledger"
    return None


def shrine_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != SHRINE:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    if _INVENT_BRASS in interactions and matches_brass_invent_open_intent(text):
        row = interactions[_INVENT_BRASS]
        return StructuredActionProposal(
            interaction_id=_INVENT_BRASS,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="skill",
            confidence=0.9,
            target_refs=(),
        )

    folded = _fold(text)
    authored_approach = classify_shrine_approach(text)
    echo_topic = bool(_ECHO_TOPIC_RE.search(folded))
    if echo_topic and authored_approach is None:
        if _ECHO_TRAVEL_RE.search(folded):
            row = interactions.get("shrine.travel_echo_ward_corridor")
            if row:
                return StructuredActionProposal(
                    interaction_id="shrine.travel_echo_ward_corridor",
                    normalized_action=row.get("suggested_action_text") or text.strip(),
                    intent_kind="travel",
                    confidence=0.92,
                )
        row = interactions.get("shrine.ask_echo_ward")
        if row:
            return StructuredActionProposal(
                interaction_id="shrine.ask_echo_ward",
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="talk",
                confidence=0.92,
            )
        if interactions.get("shrine.close_green_hand_war"):
            cs = language == "cs"
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=(
                    "Nejdřív s Caldusem uzavři válku Green Hand; pak se zeptej na Echo Ward."
                    if cs
                    else "Close the Green Hand war with Caldus first; then ask about the Echo Ward."
                ),
                confidence=0.8,
            )
        cs = language == "cs"
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=(
                "Echo Ward už máš otevřený — vydej se po cestě do Potopené chodby."
                if cs
                else "The Echo Ward is already open — take the route to the Sunken Corridor."
            ),
            confidence=0.8,
        )

    if _CALDUS_RE.search(folded) and _GREEN_HAND_CLOSE_RE.search(folded):
        row = interactions.get("shrine.close_green_hand_war")
        if row:
            return StructuredActionProposal(
                interaction_id="shrine.close_green_hand_war",
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="talk",
                confidence=0.92,
            )

    approach = classify_shrine_approach(text)
    if approach is None:
        return None

    if approach == "report_silt_stilled":
        if _REPORT_SILT_STILLED not in interactions:
            cs = language == "cs"
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=(
                    "Hlášení o utichlém siltovém srdci u Calduse teď není dostupné."
                    if cs
                    else "Reporting the stilled silt-heart to Caldus is not available right now."
                ),
                confidence=0.4,
            )
        row = interactions[_REPORT_SILT_STILLED]
        canonical = (row.get("suggested_action_text") or row.get("action") or text).strip()
        return StructuredActionProposal(
            interaction_id=_REPORT_SILT_STILLED,
            normalized_action=canonical,
            intent_kind="talk",
            confidence=0.93,
        )
    if approach == "seal_gossip":
        if _SEAL_WATERWAY_GOSSIP not in interactions:
            cs = language == "cs"
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=(
                    "Pečetění tržního drbu u Calduse teď není dostupné — nejdřív mosazná křída z plotu."
                    if cs
                    else "Sealing market gossip with Caldus is not available yet — recover the fence chalk first."
                ),
                confidence=0.4,
            )
        row = interactions[_SEAL_WATERWAY_GOSSIP]
        canonical = (row.get("suggested_action_text") or row.get("action") or text).strip()
        return StructuredActionProposal(
            interaction_id=_SEAL_WATERWAY_GOSSIP,
            normalized_action=canonical,
            intent_kind="talk",
            confidence=0.92,
        )
    if approach == "present_ledger":
        if _PRESENT_BANDIT_LEDGER not in interactions:
            cs = language == "cs"
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=(
                    "Předložení banditského dokladu Caldusovi teď není dostupné."
                    if cs
                    else "Presenting the bandit ledger to Caldus is not available right now."
                ),
                confidence=0.4,
            )
        row = interactions[_PRESENT_BANDIT_LEDGER]
        canonical = (row.get("action") or "talk to Caldus about the bandit ledger").strip()
        return StructuredActionProposal(
            interaction_id=_PRESENT_BANDIT_LEDGER,
            normalized_action=canonical,
            confidence=0.92,
        )

    return None
