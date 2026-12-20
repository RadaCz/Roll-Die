"""Open Intent shared engine helpers and hook allowlist (no location hook imports)."""

from __future__ import annotations

import re
from typing import Any

from app.engine.skill_challenges import social_skill_from_intent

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
    }
)

OPEN_INTENT_HOOK_SUFFIX = "_open_intent.py"


def fold_open_intent_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def classify_social_skill(text: str, package: dict[str, Any] | None = None) -> str | None:
    """Engine-owned social skills — do not duplicate verb vocab in location hooks."""
    del package
    return social_skill_from_intent(text)


_BRASS_INVENT_RE = re.compile(
    r"\b(invent|vymysl\w*).{0,48}(?:next\s+move|scheme|pl[aá]n|plan).{0,48}"
    r"(?:smuggl|runner|chalk|brass|fence|plot|překup|prekup)|"
    r"\b(invent|vymysl\w*).{0,40}(?:scheme|brass|chalk|smuggl).{0,40}(?:nib|fence|board|plot)|"
    r"\b(trace|case|track|sled|vysled).{0,40}(?:brass|chalk|mosaz).{0,32}"
    r"(?:smuggl|runner|trail|překup|prekup|stop).{0,24}(?:nib|fence|board|plot)|"
    r"\b(case|track).{0,32}(?:brass|chalk).{0,32}trail.{0,24}(?:nib|fence|board)|"
    r"\b(read|trace|sled).{0,32}(?:ferry\s+)?grease.{0,40}(?:brass|chalk|smuggl|fence)|"
    r"\b(intimidate|stealth|arcane|study|insight|persuasion).{0,32}"
    r"(?:brass|chalk|smuggl|runner).{0,32}(?:nib|fence|board|plot)",
    re.I,
)


def matches_brass_invent_open_intent(text: str) -> bool:
    """Post–rumormonger one-shot invent beat — natural phrasing including overlay copy."""
    return bool(_BRASS_INVENT_RE.search(fold_open_intent_text(text)))