"""Shared player-text ↔ scene interaction matching (fold, stems, inspect verbs).

Derived from catalog labels and suggested_action_text — not per-sentence chip maps.
"""

from __future__ import annotations

import re
import unicodedata
from typing import TYPE_CHECKING, Any, Iterable

if TYPE_CHECKING:
    from .models import StructuredActionProposal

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
    r"(?:\bcast\b|kouzlem|sesl\w*|ses[ií]l\w*|zakl\w*|použij|pouzij|použív|pouziv|"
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
    from app.display_localization import display_spell

    folded = fold_text(text)
    if spell_en.casefold() == "mage hand":
        if _MAGE_HAND_SPELL_RE.search(folded):
            return True
    def unaccent(value: str) -> str:
        return "".join(c for c in unicodedata.normalize("NFKD", value) if not unicodedata.combining(c))

    # Each language is an alternative name, not a bag requiring EN + CS together.
    # EN needs whole words ("lightly" is not Light); CS also accepts instrumental -m.
    folded = unaccent(folded)
    for name, suffix in ((spell_en, ""), (display_spell(spell_en, "cs"), r"(?:m|em)?")):
        tokens = re.findall(r"\w+", unaccent(name.casefold()))
        if tokens and re.search(r"\b" + r"\s+".join(map(re.escape, tokens)) + suffix + r"\b", folded):
            return True
    return False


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


# Shared goal vocabulary; scene content declares the target and permitted method.
# No class default, rolls, or state writes belong in this binding step.
_METHOD_GOALS = {
    "open": re.compile(r"\b(?:open\w*|otev[řr]\w*|unlock\w*|odemk\w*|pohn\w*)", re.I),
    "free": re.compile(r"\b(?:free\w*|release\w*|rescue\w*|open\w*|unlock\w*|osvobod\w*|osvoboď\w*|pust\w*|otev[řr]\w*|odemk\w*)", re.I),
    "force": re.compile(r"\b(?:force\w*|break\w*|cut\w*|rozbij\w*|rozlom\w*|vyrv\w*|vytrh\w*|p[řr]esek\w*|vynut\w*)", re.I),
    "disarm": re.compile(r"\b(?:disarm\w*|disable\w*|lift\w*|raise\w*|zne[šs]kod\w*|zved\w*|nadzved\w*)", re.I),
}
_METHOD_USE_RE = re.compile(r"\b(?:cast\w*|use\w*|using|se[šs][lí]\w*|pou[žz]\w*)", re.I)
_METHOD_UNCOMMITTED_RE = re.compile(
    r"\b(?:not|never|don['’]?t|do not|won['’]?t|nechci|nebudu|maybe|perhaps|mo[žz]n[aá]|"
    r"nepou[žz]\w*|nese[šs]\w*|neotev\w*|neosvobod\w*|nezved\w*|"
    r"can i|could i|may i|should i|how|what if|m[ůu][žz]u|mohu|"
    r"[šs]lo by|jak|co kdyby)\b",
    re.I,
)


def player_text_has_goal(text: str, goal: str) -> bool:
    return bool(_METHOD_GOALS[goal].search(text))


def player_method_is_uncommitted(text: str) -> bool:
    from app.engine.intent import AMBIGUOUS, parse_action_intent
    from app.engine.social_inquiry import is_conditional_intent

    folded = fold_text(text)
    return bool("?" in text or _METHOD_UNCOMMITTED_RE.search(folded)
                or parse_action_intent(text).kind == AMBIGUOUS
                or is_conditional_intent(folded))


_PASS_WATCH_GOAL_RE = re.compile(
    r"\b(?:pass\w*|cross\w*|enter\w*|reach\w*|"
    r"(?:get|go|walk|move)\b.{0,32}\b(?:past|through|inside)|"
    r"\b(?:let|allow)\b.{0,24}\b(?:through|inside)|"
    r"proj[íid]\w*|pro[šs](?:el|la|li)\w*|pr[ůu]chod\w*|"
    r"dosta(?:t|nu)\w*.{0,24}(?:dovnit[řr]|kolem|p[řr]es)|"
    r"pust(?:it|[íi])\w*.{0,24}(?:dovnit[řr]|kolem|p[řr]es))", re.I,
)
_AVOID_NOTICE_METHOD_RE = re.compile(
    r"\b(?:cover\w*|shadow\w*|unseen|unnoticed|out of sight|blind spot\w*|"
    r"st[ií]n\w*|kryt\w*|nepozorovan\w*|nevid[eě]n\w*|"
    r"mimo\b.{0,16}(?:dohled|zorn)|"
    r"(?:time|watch)\w*.{0,32}(?:patrol|look away|turn)|"
    r"vyu[žz]ij\w*.{0,32}(?:st[řr][íi]d[aá]n|oto[čc]|obch[ůu]z))", re.I,
)


def bind_scene_skill_method(
    text: str, package: dict[str, Any], *, language: str = "en"
) -> StructuredActionProposal | None:
    """Goal + scene target + described method → existing catalog skill action.

    Both goal and method must be supplied by the player. The catalog supplies
    stable targets, available skills and canonical resolver commands, not prose
    aliases or class-selected defaults.
    """
    from app.engine.social_inquiry import skill_attempt_is_uncommitted, social_method_candidates
    from .models import StructuredActionProposal

    rows = [r for r in [*(package.get("interactions") or []), *(package.get("objects") or [])]
            if (r.get("intent_binding") or {}).get("goal") == "pass_watch"]
    if not rows or not _PASS_WATCH_GOAL_RE.search(text):
        return None
    folded = fold_text(text)
    target_rows = [r for r in rows if any(
        re.search(r"\b" + re.escape(term) + r"\w*", folded)
        for term in r["intent_binding"]["target_terms"]
    )]
    if not target_rows:
        return None
    skills = social_method_candidates(text)
    if _AVOID_NOTICE_METHOD_RE.search(text):
        skills.add("Stealth")
    cs = language == "cs"
    candidates = [(r, skill) for r in target_rows for skill in skills
                  if skill in r["intent_binding"]["skill_actions"]]
    if skill_attempt_is_uncommitted(text) or len(skills) != 1 or len(candidates) != 1:
        return StructuredActionProposal(
            interaction_id=None, normalized_action=text.strip(), needs_clarification=True,
            clarification_question=(
                "Chceš opravdu projít kolem hlídek? Zvol postup: využít kryt, přesvědčit, oklamat, nebo zastrašit. Zatím se nic nezměnilo."
                if cs else "Do you want to get past the sentries now? Choose a method: use cover, persuade, deceive, or intimidate. Nothing has changed yet."
            ), confidence=0.5,
        )
    row, skill = candidates[0]
    refs = {o.get("object_id") for o in package.get("objects") or []}
    target = row["intent_binding"]["target"]
    return StructuredActionProposal(
        interaction_id=row["interaction_id"],
        normalized_action=row["intent_binding"]["skill_actions"][skill],
        intent_kind="skill", ability=skill, target_refs=(target,) if target in refs else (),
        confidence=0.88,
    )


def bind_scene_spell_method(
    text: str, package: dict[str, Any], *, language: str = "en"
) -> StructuredActionProposal | None:
    """Bind an explicit goal + target + spell to a live catalog action.

    The catalog opts in through ``intent_binding``. Missing methods and uncertain
    requests clarify rather than falling through to an unassisted action. Both
    tiers use this before room hooks, so Normal cannot gain an extra mechanic.
    """
    from app.engine.reference import SPELLS
    from app.engine.cellar_passage import mentions_thieves_tools
    from .models import StructuredActionProposal

    rows = [r for r in package.get("interactions") or []
            if r.get("intent_binding") and not r["intent_binding"].get("skill_actions")]
    folded = fold_text(text)
    targets = [
        r for r in rows
        if any(re.search(r"\b" + re.escape(term) + r"\w*", folded)
               for term in r["intent_binding"]["target_terms"])
    ]
    if not targets:
        return None
    # Catalog spell names/localizations supply method vocabulary, not sentence aliases.
    scene_spells = {r["intent_binding"]["spell"] for r in rows if r["intent_binding"].get("spell")}
    # Recognize the requested method even when its interaction is absent (e.g.
    # a fighter naming Mage Hand must not free a prisoner by another method).
    names = scene_spells | {r["name"] for r in SPELLS}
    spells = {name for name in names if player_text_names_spell(name, text)}
    if not spells:
        return None

    def clarify(reason: str) -> StructuredActionProposal:
        return StructuredActionProposal(
            interaction_id=None, normalized_action=text.strip(),
            needs_clarification=True, clarification_question=reason, confidence=0.5,
        )

    cs = language == "cs"
    if player_method_is_uncommitted(text):
        return clarify(
            "Chceš tento postup teď opravdu zkusit? Zatím se nic nezměnilo."
            if cs else "Do you want to attempt that method now? Nothing has changed yet."
        )
    if len({r["intent_binding"]["target"] for r in targets}) != 1:
        return clarify("Na který cíl chceš působit jako první?" if cs else "Which target do you want to act on first?")
    if len(spells) != 1 or mentions_thieves_tools(text):
        return clarify("Který postup chceš použít jako první?" if cs else "Which method do you want to use first?")
    spell = next(iter(spells))
    goals = {goal for goal, pattern in _METHOD_GOALS.items() if pattern.search(folded)}
    if not goals and re.search(r"\b(?:inspect\w*|study\w*|look\w*|prohl[ée]d\w*|prozkoum\w*)", folded):
        return clarify("Chceš cíl jen prozkoumat, nebo na něj kouzlem působit?" if cs else "Do you want to inspect the target or act on it with the spell?")
    # Breaking chains to free someone remains the noisy force method.
    if "force" in goals:
        goals.discard("free")
    candidates = [
        r for r in targets
        if r["intent_binding"].get("spell") == spell
        and (r["intent_binding"]["goal"] in goals or not goals and _METHOD_USE_RE.search(folded))
    ]
    if len(candidates) != 1:
        return clarify(
            "Tímto kouzlem tu tento postup teď není dostupný nebo není jasný cíl. Upřesni, co chceš udělat; jiný postup jsem neprovedl."
            if cs else "That spell method is unavailable here or the goal is unclear. Specify what you want to do; no other method was attempted."
        )
    row = candidates[0]
    return StructuredActionProposal(
        interaction_id=row["interaction_id"],
        normalized_action=row["suggested_action_text"], intent_kind="cast",
        approach=spell.casefold().replace(" ", "_"), confidence=0.92,
    )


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
    # Do not let a shared adjective or the motion verb bind a different route.
    # For example, "travel to the Shrine of the Forgotten" used to match the
    # river's "Forgotten Crypt" row via the tokens ``travel`` + ``forgotten``.
    # A travel proposal must overlap on the destination words themselves.
    motion_tokens = {
        "travel",
        "go",
        "head",
        "move",
        "follow",
        "take",
        "bring",
        "carry",
        "cesta",
        "cestuj",
        "cestovat",
        "jdi",
        "jdu",
        "jit",
        "pujdu",
        "vyraz",
        "sleduj",
    }
    destination_tokens = pkg_tokens - motion_tokens
    hits = sum(1 for tok in destination_tokens if tok in folded)
    return hits >= 2 or (hits >= 1 and len(destination_tokens) <= 1)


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
