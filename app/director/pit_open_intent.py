"""Bell Warden's Pit open-intent: natural language → pit prep and fight handlers."""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import fold_open_intent_text

PIT = "The Bell Warden's Pit"

_TOLL = "pit.inspect_toll_carving"
_CALDUS = "pit.ask_caldus_after_toll"
_VAULT_PREP = "pit.return_vault_after_toll_lore"
_CHALK_RIM = "pit.inspect_scribe_chalk_rim"
_ANSWERING = "pit.inspect_answering_chains"
_VAULT_CHALK = "pit.return_vault_chalk_prep"
_ATTACK = "pit.attack_warden"

_WARDEN_RE = re.compile(
    r"(?:bell\s+)?warden|str[aá]žce\s+zvon|strazce\s+zvon|strážce\s+zvonů",
    re.I,
)

_TOLL_RE = re.compile(
    r"(?:study|read|inspect|examine|prohl[eé]d|zkoum).{0,40}"
    r"(?:toll|carving|vyřez|vyrez|poplatek|řezb|rezb).{0,40}"
    r"(?:wall|pit|j[aá]m|jam)|"
    r"(?:toll|carving|poplatek).{0,32}(?:pit|wall|warden|zvon)",
    re.I,
)

_CHALK_RIM_RE = re.compile(
    r"(?:study|inspect|examine|read|look\s+at|prohl[eé]d|kouk).{0,40}"
    r"(?:chalk|kříd|krid)|"
    r"(?:chalk|kříd|krid).{0,32}(?:rim|okraj|pit|j[aá]m|scrap|stop)|"
    r"(?:scribe|písa[rř]|pisar).{0,32}(?:chalk|kříd|trail|stop)",
    re.I,
)

_ANSWERING_RE = re.compile(
    r"(?:study|inspect|listen|look\s+at|examine|prohl[eé]d|poslouchej|kouk).{0,40}"
    r"(?:answer|chain|chains|řet[eě]z|retez)|"
    r"(?:answer|chain|chains|řet[eě]z|retez).{0,40}(?:vault|pit|j[aá]m)|"
    r"(?:abandon|left|zanech).{0,32}(?:prisoner|captive|v[eě]zn|zajatec)",
    re.I,
)

_ATTACK_RE = re.compile(
    r"(?:attack|fight|strike|challenge|face|confront|za[uú]to\w*|zautoc\w*|boj\w*|postav\s+se).{0,48}"
    r"(?:bell\s+)?warden|"
    r"za[uú]to\w*.{0,32}str[aá]ž\w*.{0,24}(?:zvon|zvonu|zvonů)|"
    r"(?:warden|str[aá]ž\w*).{0,32}(?:attack|fight|face|za[uú]to|boj)|"
    r"(?:enter|descend|go\s+down|sestup|jdi).{0,32}(?:pit|j[aá]m).{0,32}(?:fight|attack|warden)|"
    r"(?:go\s+down|descend|sestup).{0,24}(?:and\s+)?(?:fight|attack)",
    re.I,
)

_VAULT_RE = re.compile(
    r"(?:return|travel|go\s+back|zpět|zpet|jdi|head).{0,32}"
    r"(?:vault|trezor|echo)",
    re.I,
)

_VAULT_TRAVEL_IDS = (
    "travel.to_vault_of_echoes",
    _VAULT_PREP,
    _VAULT_CHALK,
)

_CALDUS_RE = re.compile(
    r"(?:ask|tell|talk|zept|promluv|řekn|rekn).{0,40}"
    r"caldus.{0,40}(?:toll|chorus|warden|zvon|poplatek)|"
    r"caldus.{0,32}(?:pit|carving)",
    re.I,
)


def pit_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != PIT:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    folded = fold_open_intent_text(text)

    bindings: list[tuple[re.Pattern[str], str, str]] = [
        (_TOLL_RE, _TOLL, "explore"),
        (_CALDUS_RE, _CALDUS, "travel"),
        (_CHALK_RIM_RE, _CHALK_RIM, "explore"),
        (_ANSWERING_RE, _ANSWERING, "explore"),
    ]

    if _VAULT_RE.search(folded):
        for iid in _VAULT_TRAVEL_IDS:
            row = interactions.get(iid)
            if row:
                return StructuredActionProposal(
                    interaction_id=iid,
                    normalized_action=row.get("suggested_action_text") or text.strip(),
                    intent_kind="travel",
                    confidence=0.85,
                )

    for pattern, iid, kind in bindings:
        if pattern.search(folded):
            row = interactions.get(iid)
            if row:
                return StructuredActionProposal(
                    interaction_id=iid,
                    normalized_action=row.get("suggested_action_text") or text.strip(),
                    intent_kind=kind,
                    confidence=0.88,
                )

    if _ATTACK_RE.search(folded) or (
        _WARDEN_RE.search(folded)
        and re.search(r"\b(attack|fight|strike|face|za[uú]to|boj)\b", folded, re.I)
    ):
        row = interactions.get(_ATTACK)
        if row:
            return StructuredActionProposal(
                interaction_id=_ATTACK,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="attack",
                confidence=0.9,
            )

    return None