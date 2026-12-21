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

_TALK_GENERIC_TOKENS = frozenset(
    {
        "talk",
        "ask",
        "speak",
        "tell",
        "show",
        "promluvit",
        "promluv",
        "zeptej",
        "zeptam",
        "zeptám",
        "požádat",
        "pozadat",
        "požádej",
        "pozadej",
    }
)

# Named-spell panel manipulate — catalog spell names, not per-sentence chip maps.
_SPELL_PANEL_OBJECT_RE = re.compile(
    r"(?:panel|desku|deska|desk\w*|kamen\w*|stone|slab)",
    re.I,
)
_SPELL_PANEL_USE_RE = re.compile(
    r"(?:\bcast\b|kouzlem|použij|pouzij|použív|pouziv|"
    r"\bopen\b|otevř|otevr|open the panel with|na desku|"
    r"on the (?:stone )?(?:slab|panel))",
    re.I,
)
_MAGE_HAND_SPELL_RE = re.compile(
    r"\bmage\s*hand\b|m[aá]gov\w*\s*ruk\w*|kouzeln\w*\s*ruk\w*",
    re.I,
)

_SPELL_EN_FROM_SUGGESTED_RE = re.compile(r"\bwith\s+(.+?)\s*$", re.I)


def spell_display_tokens(spell_en: str) -> set[str]:
    """Significant tokens from EN spell name plus catalog CS display (e.g. Mage Hand → mágova, ruka)."""
    from app.display_localization import _catalog

    tokens: set[str] = set()
    cs_name = str((_catalog().get("spells") or {}).get(spell_en) or "")
    for blob in (spell_en, cs_name):
        for word in re.findall(r"[a-záčďéěíňóřšťúůýž]{3,}", fold_text(blob)):
            if word in {"the", "and", "with", "hand"} and blob == spell_en:
                if word != "hand":
                    continue
            tokens.add(word)
    return tokens


def player_text_names_spell(spell_en: str, text: str) -> bool:
    folded = fold_text(text)
    if spell_en.casefold() == "mage hand":
        if _MAGE_HAND_SPELL_RE.search(folded):
            return True
    tokens = spell_display_tokens(spell_en)
    if not tokens:
        return False
    hits = sum(1 for tok in tokens if tok in folded)
    return hits >= 2 or (hits >= 1 and len(tokens) == 1)


def player_text_spell_manipulates_panel(text: str, *, spell_en: str) -> bool:
    """True when the player names a spell and directs it at the stone panel (CS/EN)."""
    folded = fold_text(text)
    if not player_text_names_spell(spell_en, text):
        return False
    if not _SPELL_PANEL_OBJECT_RE.search(folded):
        return False
    return bool(_SPELL_PANEL_USE_RE.search(folded))


def interaction_row_named_spell_en(row: dict[str, Any]) -> str | None:
    suggested = str(row.get("suggested_action_text") or "").strip()
    match = _SPELL_EN_FROM_SUGGESTED_RE.search(suggested)
    if not match:
        return None
    return match.group(1).strip()


def interaction_row_is_named_spell_manipulate(row: dict[str, Any]) -> bool:
    if str(row.get("category") or "").casefold() != "manipulate":
        return False
    return interaction_row_named_spell_en(row) is not None


def match_named_spell_manipulate_interaction_ids(
    text: str,
    allowed_ids: set[str],
    interaction_rows: Iterable[dict[str, Any]],
) -> list[tuple[str, float]]:
    """Bind spell-named panel phrasing to live manipulate rows (catalog spell + chip label)."""
    from app.display_localization import display_ui_chip_label

    hits: list[tuple[str, float]] = []
    for row in interaction_rows:
        iid = str(row.get("interaction_id") or "")
        if iid not in allowed_ids:
            continue
        if not interaction_row_is_named_spell_manipulate(row):
            continue
        spell_en = interaction_row_named_spell_en(row)
        if not spell_en:
            continue
        en_label = str(row.get("label") or "")
        extra = (display_ui_chip_label(en_label, "cs"),) if en_label else ()
        pkg_tokens = package_inspect_tokens(row, extra_labels=extra)
        spell_tokens = spell_display_tokens(spell_en)
        if not player_text_spell_manipulates_panel(text, spell_en=spell_en):
            continue
        folded = fold_text(text)
        row_hits = sum(1 for tok in pkg_tokens if tok in folded)
        spell_hits = sum(1 for tok in spell_tokens if tok in folded)
        if row_hits >= 1 or spell_hits >= 2:
            hits.append((iid, 0.88))
    return hits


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


def _collapsed_token_hits(tokens: set[str], folded: str) -> list[str]:
    """Count overlapping name/inflection variants as one hit (caldus/calduse)."""
    hits = sorted((tok for tok in tokens if tok in folded), key=len, reverse=True)
    kept: list[str] = []
    for tok in hits:
        if any(tok in prev or prev in tok for prev in kept):
            continue
        kept.append(tok)
    return kept


def player_text_matches_talk_row(
    text: str,
    row: dict[str, Any],
    *,
    extra_labels: tuple[str, ...] = (),
) -> bool:
    """Social ask verb + enough topic overlap with a scene talk interaction row."""
    folded = fold_text(text)
    if not _TALK_ASK_MOTION_RE.search(folded):
        return False
    pkg_tokens = {
        tok
        for tok in package_inspect_tokens(row, extra_labels=extra_labels)
        if tok not in _TALK_GENERIC_TOKENS
    }
    if not pkg_tokens:
        return False
    hits = _collapsed_token_hits(pkg_tokens, folded)
    return len(hits) >= 2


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