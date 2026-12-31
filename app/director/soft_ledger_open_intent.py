"""Soft Ledger Cut open-intent: natural language → Green Hand ledger handlers."""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import fold_open_intent_text, propose_explore_survey

SOFT_LEDGER = "The Soft Ledger Cut"

_READ = "soft_ledger.read"
_TRAVEL_BRASS = "soft_ledger.travel_brass_yard"
_TRAVEL_MARKET = "soft_ledger.travel_market"

_READ_RE = re.compile(
    r"(?:read|study|open|inspect|examine|look\s+at|browse|peek|"
    r"prohl[eé]d|přečt|prect|otevř|otevr|kouk|podívat|podivat).{0,40}"
    r"(?:soft[-\s]*)?ledger|"
    r"(?:přečt|prect|read|prohl[eé]d|kouk).{0,32}(?:měkk|mekk|soft).{0,32}(?:účetn|ucetn|knih|ledger)|"
    r"(?:měkk|mekk).{0,24}(?:účetn|ucetn).{0,24}(?:knih|ledger)|"
    r"(?:ledger|knih).{0,24}(?:soft|měkk|mekk)|"
    r"(?:browse|read|study|inspect|prohl[eé]d).{0,32}"
    r"(?:manifest|manifesty|shipping\s+record|zápis|zapis)|"
    r"(?:kouk|podívat|podivat|prohl[eé]d|přečt|prect).{0,24}(?:na\s+)?knih\w*",
    re.I,
)

_BRASS_RE = re.compile(
    r"(?:travel|go|head|jdi|cest).{0,32}"
    r"(?:north\s+)?brass\s+yard|"
    r"(?:mosaz|brass).{0,32}(?:yard|dvůr|dvur|stacks|sklad)",
    re.I,
)

_MARKET_RE = re.compile(
    r"(?:return|travel|go|back|zpět|zpet|jdi|head).{0,32}"
    r"(?:goblin\s+)?market|"
    r"(?:trh|market).{0,24}(?:goblin|nib|return|zpět|zpet|wharf|pier)|"
    r"(?:return|back|zpět|zpet|jdi).{0,24}(?:wharf|pier|nábřež|nabrez|broken\s*moon)|"
    r"(?:wharf|pier|nábřež|nabrez).{0,24}(?:return|market|trh|zpět|zpet)",
    re.I,
)


def soft_ledger_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != SOFT_LEDGER:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    folded = fold_open_intent_text(text)

    if _READ_RE.search(folded):
        row = interactions.get(_READ)
        if row:
            return StructuredActionProposal(
                interaction_id=_READ,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="explore",
                confidence=0.88,
            )

    if _BRASS_RE.search(folded):
        row = interactions.get(_TRAVEL_BRASS)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_BRASS,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.88,
            )

    if _MARKET_RE.search(folded):
        row = interactions.get(_TRAVEL_MARKET)
        if row:
            return StructuredActionProposal(
                interaction_id=_TRAVEL_MARKET,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel",
                confidence=0.85,
            )

    survey = propose_explore_survey(text, interactions)
    if survey:
        return survey
    return None