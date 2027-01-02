"""Parse combat movement commands (Sprint 27.1) — advance / step back with explicit feet."""

from __future__ import annotations

import re

_ADVANCE = re.compile(
    r"\b(?:advance|move\s+closer|"
    # Czech free text is normally inflected ("přiblížím se"), not the
    # imperative used by the action chip ("přibliž se"). Keep both forms in
    # the shared engine so the combat composer does not require command-speak.
    r"p(?:ři|ri)bl(?:i|í)ž(?:ím|íš|í|íme|íte|ují|uji|uju|uj)?(?:\s+se)?|"
    r"přistoup(?:ím|íš|í|íme|íte|ují|uji|uju|uj)?(?:\s+blíž)?|"
    r"pribliz(?:im|is|i|ime|ite|uji|uju|uj)?(?:\s+se)?|"
    r"j(?:du|deme)\s+blíž|j(?:du|deme)\s+bliz)"
    r"(?:\s+(?:o\s+)?(\d+)\s*(?:ft|feet|stop(?:y|a)?))?\b",
    re.IGNORECASE,
)
_STEP_BACK = re.compile(
    r"\b(?:step\s+back|move\s+back|"
    # Match both the terse chip verb ("ustup") and natural first-person /
    # conversational forms ("ustoupím", "couvám", "jdu zpět").
    r"ustup(?:u|uješ|uje|ujeme|ujete|ují|uji|uju|uj)?|"
    r"ustoup(?:ím|íš|í|íme|íte|ují|uji|uju|uj)?|"
    r"couv(?:ám|áš|á|áme|áte|ají|aji|ej)?|"
    r"j(?:du|deme)\s+zpět|j(?:du|deme)\s+zpet)"
    r"(?:\s+zpět|\s+zpet)?"
    r"(?:\s+(?:o\s+)?(\d+)\s*(?:ft|feet|stop(?:y|a)?))?\b",
    re.IGNORECASE,
)
_NUMERIC_RETREAT = re.compile(
    r"\bretreat\s+(\d+)\s*(?:ft|feet|stop(?:y|a)?)\b",
    re.IGNORECASE,
)

DEFAULT_MOVE_FT = 15


def is_combat_move_command(text: str) -> bool:
    return combat_move_delta_ft(text) is not None


def combat_move_delta_ft(text: str) -> int | None:
    """Return delta for apply_player_movement: negative = advance, positive = retreat."""
    if not text.strip():
        return None
    adv = _ADVANCE.search(text)
    if adv:
        raw = adv.group(1)
        feet = int(raw) if raw else DEFAULT_MOVE_FT
        if feet <= 0:
            return 0  # caller treats 0 as invalid
        return -feet
    back = _STEP_BACK.search(text) or _NUMERIC_RETREAT.search(text)
    if back:
        raw = back.group(1)
        feet = int(raw) if raw else DEFAULT_MOVE_FT
        if feet <= 0:
            return 0
        return feet
    return None
