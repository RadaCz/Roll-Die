"""Heuristics for clearly impossible player requests (not blanket unknowns)."""

from __future__ import annotations

import re

_IMPOSSIBLE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"summon\s+(?:a\s+)?dragon", re.I),
    re.compile(r"(?:vyčar\w*|vyvol\w*|přivol\w*|privol\w*)\s+(?:a\s+)?drak\w*", re.I),
    re.compile(r"(?:grant|give)\s+me\s+(?:infinite|unlimited|max)\s+(?:gold|xp|level)", re.I),
    re.compile(
        r"(?:dej|přidej|pridej)\s+mi\s+(?:nekonečn\w*|neomezen\w*|maxim[aá]ln\w*)\s+"
        r"(?:zlato|zlat\w*|zkušenost\w*|zkusenost\w*|xp|úroveň|uroveň|uroven)",
        re.I,
    ),
    re.compile(r"set\s+my\s+level\s+to\s+\d+", re.I),
    re.compile(r"(?:nastav|zvyš|zvys)\s+(?:mi\s+)?(?:úroveň|uroveň|uroven|level)\s+(?:na\s+)?\d+", re.I),
    re.compile(r"kill\s+everyone\s+instantly", re.I),
    re.compile(
        r"(?:zabij\w*|zlikviduj\w*)\s+(?:všechny|vsechny|každého|kazdeho)\s+"
        r"(?:okamžitě|okamzite|hned|najednou)",
        re.I,
    ),
    re.compile(r"destroy\s+the\s+(?:world|universe|game)", re.I),
    re.compile(r"(?:znič\w*|znic\w*)\s+(?:celý\s+|cely\s+)?(?:svět|svet|vesmír|vesmir|hru)", re.I),
)


def is_clearly_impossible(text: str) -> bool:
    stripped = text.strip()
    if not stripped:
        return False
    return any(pattern.search(stripped) for pattern in _IMPOSSIBLE_PATTERNS)
