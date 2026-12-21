"""Shared player-text ↔ scene interaction matching (fold, stems, inspect verbs).

Derived from catalog labels and suggested_action_text — not per-sentence chip maps.
"""

from __future__ import annotations

import re
from typing import Any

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