"""Shared player-text ↔ scene interaction matching (fold, stems, inspect verbs).

Derived from catalog labels and suggested_action_text — not per-sentence chip maps.
"""

from __future__ import annotations

import re
from typing import Any, Iterable

_INSPECT_VERB_RE = re.compile(
    r"(?:prohl[eé]d|prozkoum|inspect|examine|study|stud|podív|podivat|"
    r"look(?:\s+at|\s+for)?|\bsee\b|zkoum|nahl[eé]d|peek|"
    r"sklon|klek|bend|kneel)",
    re.I,
)

_WET_TRACK_OBJECT_RE = re.compile(
    r"(?:foot\s*prints?|footprints?|wet\s+prints?|\bwet\b.{0,12}\btracks?\b|"
    r"tracks?.{0,12}\bshrine\b|šlépěj\w*|slepej\w*|otisk\w*|"
    r"mokr\w*\s+stop\w*|\bstop\w*)",
    re.I,
)

_FOLLOW_VERB_RE = re.compile(
    r"(?:follow|následuj|nasleduj|sleduj|track.{0,16}to|jdi.{0,24}ke\s+svatyn)",
    re.I,
)

_BROKEN_MOON_MARK_RE = re.compile(
    r"(?:broken[\s-]*moon|zlomen\w*\s+m[eě]s\w*|"
    r"pečet\w*|pecet\w*|mosazn\w*\s+žeton\w*|mosazn\w*\s+zeton\w*|"
    r"brass\s+token|fence\s+mark)",
    re.I,
)

_MARKET_DEST_RE = re.compile(
    r"(?:\bgoblin\s+market\b|\bmarket\b|trh\w*|tržišt\w*|trzist\w*|\bnib\b)",
    re.I,
)

_TRAVEL_FOLLOW_MOTION_RE = re.compile(
    r"(?:follow|sleduj|sledovat|následuj|nasleduj|"
    r"půjdu|pujdu|jdu|jít|jit|vyraz|head|go\b|travel|"
    r"\bpodle\b|\balong\b|toward|towards|"
    r"k\s+trh|"
    r"vezmu|beru|vzn[eé]st|vznes|vz[ií]t|vzit|take|bring|carry|dones|odnes)",
    re.I,
)

_BRASS_RUMOR_OBJECT_RE = re.compile(
    r"(?:rumor|gossip|klep\w*|mosaz\w*|brass)",
    re.I,
)

_SOCIAL_ASK_RE = re.compile(
    r"(?:zept|ask|mluv|talk|promluv|co znamen|what does|mean|vysvět|vysvet)",
    re.I,
)

_TALK_ASK_MOTION_RE = re.compile(
    r"(?:zept|ask|mluv|talk|promluv|speak|sanction|bless|request|"
    r"požád|pozad|požehn|pozehn|požádat|pozadat)",
    re.I,
)


def fold_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def player_inspects_wet_tracks(text: str) -> bool:
    """True when the player wants to study corridor wet footprints (CS/EN, incl. cases)."""
    folded = fold_text(text)
    if not folded or not _WET_TRACK_OBJECT_RE.search(folded):
        return False
    if _FOLLOW_VERB_RE.search(folded) and not _INSPECT_VERB_RE.search(folded):
        return False
    return bool(_INSPECT_VERB_RE.search(folded))


def package_inspect_tokens(row: dict[str, Any], *, extra_labels: tuple[str, ...] = ()) -> set[str]:
    """Significant tokens from an interaction row for fuzzy overlap checks."""
    blobs: list[str] = [
        str(row.get("label") or ""),
        str(row.get("label_key") or ""),
        str(row.get("suggested_action_text") or ""),
        *extra_labels,
    ]
    tokens: set[str] = set()
    for blob in blobs:
        for word in re.findall(r"[a-záčďéěíňóřšťúůýž]{3,}", fold_text(blob)):
            if word in {"the", "and", "for", "with", "about", "ask", "pro", "ke", "k", "na", "v", "ve"}:
                continue
            tokens.add(word)
    return tokens


def player_text_matches_inspect_row(
    text: str,
    row: dict[str, Any],
    *,
    extra_labels: tuple[str, ...] = (),
) -> bool:
    """Inspect verb + enough token overlap with a scene inspect interaction."""
    folded = fold_text(text)
    if not _INSPECT_VERB_RE.search(folded):
        return False
    pkg_tokens = package_inspect_tokens(row, extra_labels=extra_labels)
    if not pkg_tokens:
        return False
    hits = sum(1 for tok in pkg_tokens if tok in folded)
    return hits >= 2 or (hits >= 1 and len(pkg_tokens) <= 2)


def player_follows_broken_moon_mark_to_market(text: str) -> bool:
    """Travel/follow phrasing toward market using the logged broken-moon fence mark (CS/EN)."""
    folded = fold_text(text)
    if not folded or not _BROKEN_MOON_MARK_RE.search(folded):
        return False
    if not _TRAVEL_FOLLOW_MOTION_RE.search(folded):
        return False
    if _INSPECT_VERB_RE.search(folded) and not _MARKET_DEST_RE.search(folded):
        if not re.search(r"(?:podle|along|toward|sleduj|follow|půjdu|pujdu|jdu)", folded):
            return False
    if _SOCIAL_ASK_RE.search(folded) and not _MARKET_DEST_RE.search(folded):
        return False
    if _MARKET_DEST_RE.search(folded):
        return True
    if re.search(r"(?:toward|mark).{0,24}(?:market|trh)|mark.{0,32}market", folded):
        return True
    return bool(
        re.search(r"(?:sleduj|sledovat|follow).{0,40}(?:pečet|pecet|mark|moon|měs|mes)", folded)
    )


def interaction_row_is_travel(row: dict[str, Any]) -> bool:
    category = str(row.get("category") or "").casefold()
    if category == "travel":
        return True
    suggested = str(row.get("suggested_action_text") or "").casefold().strip()
    return suggested.startswith("travel ")


def player_text_matches_travel_row(
    text: str,
    row: dict[str, Any],
    *,
    extra_labels: tuple[str, ...] = (),
    require_brass_rumor_object: bool = False,
) -> bool:
    """Follow/travel verb + enough token overlap with a scene travel interaction row."""
    folded = fold_text(text)
    if not _TRAVEL_FOLLOW_MOTION_RE.search(folded):
        return False
    if require_brass_rumor_object and not _BRASS_RUMOR_OBJECT_RE.search(folded):
        return False
    pkg_tokens = package_inspect_tokens(row, extra_labels=extra_labels)
    if not pkg_tokens:
        return False
    hits = sum(1 for tok in pkg_tokens if tok in folded)
    return hits >= 2 or (hits >= 1 and len(pkg_tokens) <= 3)


def interaction_row_is_talk(row: dict[str, Any]) -> bool:
    if interaction_row_is_travel(row):
        return False
    category = str(row.get("category") or "").casefold()
    if category == "talk":
        return True
    suggested = str(row.get("suggested_action_text") or "").casefold().strip()
    return suggested.startswith(("ask ", "talk ", "speak "))


def player_text_matches_talk_row(
    text: str,
    row: dict[str, Any],
    *,
    extra_labels: tuple[str, ...] = (),
) -> bool:
    """Social ask verb + enough token overlap with a scene talk interaction row."""
    folded = fold_text(text)
    if not _TALK_ASK_MOTION_RE.search(folded):
        return False
    pkg_tokens = package_inspect_tokens(row, extra_labels=extra_labels)
    if not pkg_tokens:
        return False
    hits = sum(1 for tok in pkg_tokens if tok in folded)
    return hits >= 2 or (hits >= 1 and len(pkg_tokens) <= 3)


def match_talk_interaction_ids(
    text: str,
    allowed_ids: set[str],
    interaction_rows: Iterable[dict[str, Any]],
) -> list[tuple[str, float]]:
    """Bind natural ask/talk phrasing to live catalog talk rows (CS chip labels included)."""
    from app.display_localization import display_ui_chip_label

    hits: list[tuple[str, float]] = []
    for row in interaction_rows:
        iid = str(row.get("interaction_id") or "")
        if iid not in allowed_ids:
            continue
        if not interaction_row_is_talk(row):
            continue
        en_label = str(row.get("label") or "")
        extra = (display_ui_chip_label(en_label, "cs"),) if en_label else ()
        if player_text_matches_talk_row(text, row, extra_labels=extra):
            hits.append((iid, 0.85))
    return hits


def match_travel_interaction_ids(
    text: str,
    allowed_ids: set[str],
    interaction_rows: Iterable[dict[str, Any]],
) -> list[tuple[str, float]]:
    """Bind natural travel phrasing to live catalog travel rows (CS chip labels included)."""
    from app.display_localization import display_ui_chip_label

    hits: list[tuple[str, float]] = []
    for row in interaction_rows:
        iid = str(row.get("interaction_id") or "")
        if iid not in allowed_ids:
            continue
        if not interaction_row_is_travel(row):
            continue
        en_label = str(row.get("label") or "")
        extra = (display_ui_chip_label(en_label, "cs"),) if en_label else ()
        require_rumor = iid == "market.take_rumor_to_caldus"
        if player_text_matches_travel_row(
            text,
            row,
            extra_labels=extra,
            require_brass_rumor_object=require_rumor,
        ):
            hits.append((iid, 0.85))
    return hits