"""Closed verb sets and explore/attack phrase helpers for intent routing."""

from __future__ import annotations

import re

ATTACK_VERBS = (
    "attack",
    "strike",
    "hit",
    "útok",
    "zaútoč",
    "udeř",
    "uder",
    "bodn",
    "sekn",
    "střel",
    "strel",
    "stříl",
    "stril",
    "rozsek",
    "napad",
)
ATTACK_TARGET_PATTERN = re.compile(
    r"\b(?:attack|strike|hit|útok|zaútoč\w*|udeř\w*|uder\w*|bodn\w*|sekn\w*|"
    r"střel(?!u)\w*|strel(?!u)\w*|stříl\w*|stril\w*|rozsek\w*|napad\w*)\b\s*(?:the\s+)?(.+)$",
    re.IGNORECASE,
)
ENGAGE_VERBS = (
    "confront",
    "face",
    "engage",
    "challenge",
    "fight",
    "bojuj",
    "vyzvi",
    "postav se",
)
ENGAGE_TARGET_PATTERN = re.compile(
    r"\b(?:confront|face|engage|challenge|fight)\s+the\s+(.+)$"
    r"|(?:bojuj|vyzvi|postav\s+se)\b\s*(?:the\s+)?(.+)$",
    re.IGNORECASE,
)
CAST_VERBS = ("cast", "kouzl", "sesl", "sesíl", "sesil", "sešl", "zakl", "zakouz")
REST_VERBS = ("rest", "sleep", "odpočiň", "odpočívat")
SHORT_REST_VERBS = (
    "short rest",
    "take a short rest",
    "take a breather",
    "brief rest",
    "kratky odpocinek",
    "kratky oddech",
    "krátký odpočinek",
    "krátký oddech",
)
HIT_DIE_VERBS = (
    "spend another hit die",
    "spend a hit die",
    "spend another hit dice",
    "spend hit die",
    "dalsi kostka zivotu",
    "další kostka životů",
)
DEFEND_VERBS = ("dodge", "defend", "brace", "uhni", "bran", "on guard", "guard up")
ITEM_VERBS = ("use potion", "drink potion", "use item", "pouzij lektvar", "vypij lektvar")
SHOP_VERBS = ("buy", "purchase", "kup", "nakup")
FLEE_VERBS = ("flee", "retreat", "run away", "utek", "útěk")
EXPLORE_PHRASES = (
    "look around",
    "look for",
    "explore",
    "search",
    "investigate",
    "scout",
    "travel",
    "go to",
    "head to",
    "move to",
    "journey",
    "prowl",
    "jdi do",
    "vydej se",
    "průzkum",
    "prozkoumej",
    "rozhléd",
    "hledej",
    "prohledej",
    "cestuj",
    "putuj",
)
FLEE_DC = 10
ENCOUNTER_TRIGGER = 1

ACTION_ABILITIES = (
    ("strength", ("lift", "push", "pull", "break", "force", "shove", "climb", "grapple", "zved", "zatlac", "rozbij", "rozlom", "vypac")),
    ("dexterity", ("sneak", "hide", "dodge", "pick lock", "lockpick", "steal", "balance", "jump", "pliz", "schovej", "uhni", "zamek", "skoc")),
    ("constitution", ("endure", "resist", "hold breath", "withstand", "survive", "vydrz", "prezij", "odol")),
    ("intelligence", ("inspect", "investigate", "recall", "remember", "decipher", "solve", "analyze", "study", "examine", "prozkoumej", "prohliz", "prohled", "zanalyz")),
    ("wisdom", ("notice", "listen", "spot", "perceive", "track", "sense", "watch", "observe", "vsim", "poslouch", "naslouchej", "sleduj", "pozor")),
    ("charisma", ("talk", "persuade", "convince", "deceive", "lie", "intimidate", "perform", "negotiate", "mluv", "presved", "domluv", "lzi", "zastras", "vyjedn", "zazpivej")),
)


def attack_target_phrase(action: str) -> str | None:
    match = ATTACK_TARGET_PATTERN.search(action.strip())
    if not match:
        return None
    phrase = match.group(1).strip().rstrip(".!?")
    if not phrase:
        return None
    return phrase


def engage_target_phrase(action: str) -> str | None:
    """Target foe for combat entry without spending the main action on an attack roll."""
    match = ENGAGE_TARGET_PATTERN.search(action.strip())
    if not match:
        return None
    raw = match.group(1) if match.group(1) is not None else match.group(2)
    phrase = raw.strip().rstrip(".!?")
    if not phrase:
        return None
    return phrase
