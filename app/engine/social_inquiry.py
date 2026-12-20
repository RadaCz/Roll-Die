"""Shared player phrasing for price quotes and pay consent (engine + director)."""

from __future__ import annotations

import re

_PRICE_PHRASE_RE = re.compile(
    r"\b("
    r"how\s+(?:much|many)|"
    r"what\s+(?:is|are)\s+the\s+price|what\s+.*\bcost|"
    r"price\s+(?:of|for)|cost\s+of|"
    r"kolik|cena|"
    r"ask\s+(?:about\s+)?(?:the\s+)?(?:\w+\s+)*price"
    r")\b",
)

_PAY_VERB_RE = re.compile(
    r"\b(pay|bribe|buy\s+off|zapla[tťí]\w*|podplat\w*|hand\s+over|count\s+out|slip)\b",
    re.I,
)

_REFUSE_PAY_RE = re.compile(
    r"\b(do\s+not|don't|dont|refuse|won't|wont|nechci|nezapla)\b",
    re.I,
)

# Landing false-toll conflict
TOLL_SUBJECT_RE = re.compile(
    r"\b(toll|rell\w*|collector|green\s*hand|mýt\w*|myt\w*|rope|landing|pier|přístav\w*|pristav\w*)\b",
    re.I,
)

# Broken Moon Wharf crate hush
CRATE_HUSH_SUBJECT_RE = re.compile(
    r"\b(sera|seru|sere|sery|crate|bedn|hush|wharf|pier|dock|broken\s*moon|"
    r"nábřež|nabrez|nabrezi|vykup|výkup)\b",
    re.I,
)

# Bandit camp fallout heat payment
FALLOUT_PAY_SUBJECT_RE = re.compile(
    r"\b(fallout|camp\s+heat|captain|second|green\s*hand|bandit\s+camp|tábor|tabor)\b",
    re.I,
)


def fold_social_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").casefold()).strip()


def is_ask_price_inquiry(folded: str, *, subject_re: re.Pattern[str]) -> bool:
    """True when the player asks cost without committing to pay."""
    if _REFUSE_PAY_RE.search(folded):
        return False
    if _PRICE_PHRASE_RE.search(folded) and subject_re.search(folded):
        if _PAY_VERB_RE.search(folded) and not re.search(
            r"\b(pay|zapla).{0,8}(?:if|když|kdyz)\b", folded
        ):
            return False
        return True
    if subject_re.search(folded) and re.search(r"\b(price|cost|gold|gp|zl)\b", folded):
        return not _PAY_VERB_RE.search(folded)
    return False


def is_explicit_pay_consent(folded: str, *, subject_re: re.Pattern[str]) -> bool:
    if is_ask_price_inquiry(folded, subject_re=subject_re):
        return False
    if _REFUSE_PAY_RE.search(folded):
        return False
    return bool(_PAY_VERB_RE.search(folded) and subject_re.search(folded))