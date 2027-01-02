"""Validated player intent — engine authority, not the LLM."""

from dataclasses import dataclass
import re
import unicodedata

ATTACK = "attack"
ENGAGE = "engage"
CAST = "cast_spell"
REST = "rest"
EXPLORE = "explore"
TRAVEL = "travel"
TALK = "talk"
FLEE = "flee"
DEFEND = "defend"
CHECK = "ability_check"
AMBIGUOUS = "ambiguous"
UNKNOWN = "unknown"
REJECTED = "rejected"
SHOP = "shop"
USE_ITEM = "use_item"
EQUIP = "equip"
CRAFT = "craft"
IMBUE = "imbue"
QUEST = "quest"
CLASS_FEATURE = "class_feature"
END_TURN = "end_turn"
COMBAT_MOVE = "combat_move"
DISENGAGE = "disengage"
DECLINE_REACTION = "decline_reaction"
ABILITY_SCORE_IMPROVEMENT = "ability_score_improvement"
EXPERTISE_CHOICE = "expertise_choice"
SPELL_CHOICE = "spell_choice"
PREPARE_SPELLS = "prepare_spells"

SECOND_WIND_PATTERN = re.compile(r"\b(?:second wind|druh[yý]\s+dech)\b", re.IGNORECASE)
END_TURN_PATTERN = re.compile(
    r"\b(?:end(?:\s+my)?\s+turn|finish\s+my\s+turn|konec\s+tahu|"
    r"ukonč\w*\s+tah|konč\w*\s+tah)\b",
    re.IGNORECASE,
)
ARCANE_RECOVERY_PATTERN = re.compile(r"\b(?:arcane recovery|arcan\w*\s+obnov)\b", re.IGNORECASE)
HIDE_COMBAT_PATTERN = re.compile(
    r"\b(?:hide|hiding|schov\w*|skr[yý]\w*|ukry\w*|ukrý\w*)\b",
    re.IGNORECASE,
)
DASH_COMBAT_PATTERN = re.compile(
    r"\b(?:dash|cunning action dash|poběž\w*|pobez\w*)\b",
    re.IGNORECASE,
)
SPRINT_COMBAT_PATTERN = re.compile(r"\b(?:sprint|výpad|vypad)\b", re.IGNORECASE)
PRESERVE_LIFE_PATTERN = re.compile(
    r"\b(?:preserve life|channel divinity preserve|channel divinity)\b",
    re.IGNORECASE,
)
TURN_UNDEAD_PATTERN = re.compile(r"\b(?:turn undead|zahnat nemrtv)\b", re.IGNORECASE)
SPARE_THE_DYING_PATTERN = re.compile(
    r"\b(?:spare\s+the\s+dying|ušetř\w*\s+umíraj\w*|usetr\w*\s+umiraj\w*)\b",
    re.IGNORECASE,
)
ACTION_SURGE_PATTERN = re.compile(
    r"\b(?:action surge|příval akce|prival akce|akčn[ií]\s+vln\w*|akcn[ií]\s+vln\w*)\b",
    re.IGNORECASE,
)
DIVINE_INTERVENTION_PATTERN = re.compile(
    r"\b(?:divine intervention|bo[zž]sk[yý]\s+z[aá]sah)\b",
    re.IGNORECASE,
)
DISENGAGE_PATTERN = re.compile(
    r"\b(?:disengage|disengaging|odpoj\w*|vykroč\s+bez\s+útoku|odstup\s+bez\s+útoku)\b",
    re.IGNORECASE,
)
DECLINE_REACTION_PATTERN = re.compile(
    r"\b(?:decline reaction|pass reaction|skip reaction|reject reaction|odmitnout reakci|nechci reakci)\b",
    re.IGNORECASE,
)

CAST_PATTERN = re.compile(
    # Include both infinitive ``seslat`` and the ordinary first-person form
    # ``sesílám``.  The latter is what players naturally type in free text;
    # matching only the unaccented stem silently routed the action to prose.
    # ``kouzlem`` is the Czech instrumental in phrases such as "očaruj meč
    # kouzlem ...", not a cast verb.  Keeping it out prevents imbue from
    # becoming an artificial cast+imbue conflict.
    r"\b(?:cast|kouzl(?!em\b)\w*|sesl\w*|ses[ií]l\w*|sešl\w*|zakl\w*|zakouz\w*)\b",
    re.IGNORECASE,
)
ATTACK_PATTERN = re.compile(
    r"\b(?:attack|attacks|attacking|strike|hit|útok\w*|utok\w*|útoč\w*|utoc\w*|"
    r"zaútoč\w*|zautoc\w*|udeř\w*|uder\w*|bodn\w*|sekn\w*|"
    r"střel(?!u)\w*|strel(?!u)\w*|stříl\w*|stril\w*|rozsek\w*|napad\w*)\b",
    re.IGNORECASE,
)
# Combat entry uses "confront the <foe>" — not social chips like "confront Nib with the …".
ENGAGE_PATTERN = re.compile(
    r"\b(?:"
    r"(?:confront|face|engage|challenge|fight)\s+the\b"
    r"|(?:bojuj|vyzvi|postav\s+se)\b"
    r")",
    re.IGNORECASE,
)
# Social Market NPCs must not steal confront/bojuj/postav se routing from Nib resolvers.
_SOCIAL_NPC_ENGAGE_BLOCK = re.compile(
    r"\b(?:nib\w*|mara\w*|caldus\w*)\b",
    re.IGNORECASE,
)
REST_PATTERN = re.compile(
    r"\b(?:short\s+rest|brief\s+rest|take\s+a\s+breather|rest|sleep|"
    r"odpočin\w*|odpocin\w*|odpočí\w*|odpocí\w*|odpočinek|odpocinek|"
    r"krátk[ýy]\s+odpočinek|kratky\s+odpocinek|"
    r"krátk[ýy]\s+oddech|kratky\s+oddech|"
    r"hit\s+die|hit\s+dice|kostka\s+zivotu|kostka\s+životů)\b",
    re.IGNORECASE,
)
FLEE_PATTERN = re.compile(
    r"\b(?:flee|retreat|run away|utek\w*|útěk\w*|ut[eéě]c\w*|ut[eě]č\w*|ut[ií]k\w*|"
    r"prch\w*|unik\w*|zdrh\w*)\b",
    re.IGNORECASE,
)
EXPLORE_PATTERN = re.compile(
    r"\b(?:look around|explore|search|investigate|prozkoum\w*|prohled\w*|prohl[eé]d\w*|hled\w*|rozhl[eé]d\w*)\b",
    re.IGNORECASE,
)
# Scene-survey questions are look-arounds, not NPC talk or price asks.
SCENE_SURVEY_PATTERN = re.compile(
    r"(?:"
    r"\bwhat(?:'s| is| do i see| can i see)\s+(?:here|around(?: me)?|in (?:this|the) [\w'-]+)"
    r"|\bwhat do i see\b"
    r"|\bwhat can i see\b"
    r"|\bco (?:tu|tady|zde) vid[ií]m\b"
    r"|\bco vid[ií]m(?: tu| tady| zde)?\b"
    r"|\bco je (?:tu|tady|zde)\b"
    r"|\bco je v (?:tomhle|této|tomto|téhle|teto|tomhle) [\wáčďéěíňóřšťúůýž'-]+"
    r")",
    re.IGNORECASE,
)
BARE_TRAVEL_PATTERN = re.compile(
    r"^\s*(?:travel|cesta|cestovat|cestuji|cestuju|cestuj)\s*[.!?]*\s*$",
    re.IGNORECASE,
)
# Movement with a continuation but without a destination is an exploration
# request (for example, ``travel deeper``).  Keep this deliberately narrow:
# generic Czech ``jdi dál`` is often a narrative/moral phrase, not permission
# to roll exploration.  Destination travel remains authoritative graph travel.
TRAVEL_EXPLORE_PATTERN = re.compile(
    r"\btravel\s+"
    r"(?!(?:to|do|k|na)\b)\S+",
    re.IGNORECASE,
)
_TRAVEL_VERB_PREFIX = (
    r"(?:travel(?:ing)?|go(?:ing)?|head(?:ing)?|move|cesta|cestuj\w*|cestov\w*|"
    r"jdi|jdu|j[ií]t|p[ůu]jdu|vydej\s+se|vyd[aá]m\s+se|vydat\s+se|se\s+vydat|"
    r"vyraz[ií]m(?:\s+se)?|vyrazit|zam[ií](?:ř|r)[ií]m(?:\s+se)?|zam[ií](?:ř|r)it)"
)
TRAVEL_PATTERN = re.compile(
    rf"\b(?:{_TRAVEL_VERB_PREFIX}\s+(?:to|do|k|ke|na)|leave\s+for)\s+",
    re.IGNORECASE,
)
TALK_PATTERN = re.compile(
    r"\b(talk|speak|ask|show|explain|tell|present|mluv\w*|zeptej|zeptám|zeptam|zeptat|"
    r"ptám|ptam|ptát|ptat|promluv\w*|předlož|predloz)\b",
    re.IGNORECASE,
)
UNCANNY_DODGE_PATTERN = re.compile(r"\buncanny\s+dodge\b", re.IGNORECASE)
DEFEND_PATTERN = re.compile(
    r"\b(?:(?<!uncanny\s)dodge|defend|brace|on guard|guard up|uhn\w*|uhýb\w*|uhyb\w*|"
    r"obran\w*|br[aá]n(?:[íi]\w*|(?=\b))|kry(?:j|t)\w*)\b",
    re.IGNORECASE,
)

# Keyword-handler families for fallthrough negation / contradiction checks (DM-4.3.1).
KEYWORD_INTENT_FAMILIES: dict[str, tuple[str, ...]] = {
    "secure": ("secure", "lash", "tie", "zajist", "připev", "pripev"),
    "balance": ("balance", "acrobatic", "balanc", "přehoup", "prehoup"),
    "shard": ("shard", "úlomek", "ulomek", "ozvěn", "ozven", "střep", "strep"),
    "stalker": ("stalker", "pronásledovatel", "pronasledovatel", "disturbance"),
    "panel": ("panel", "force", "mechanism", "desku", "otevřít", "otevrit"),
    "inspect": ("inspect", "study", "examine", "zkoum", "prozkoum"),
    "help": ("help the bandit", "help bandit", "pomoz"),
    "sneak": ("sneak", "stealth", "plíž", "pliz"),
    "bluff": ("bluff", "persuade", "intimidate", "přesvědč", "presvedc"),
}
SHOP_PATTERN = re.compile(
    r"\b(?:buy|buys|buying|purchase|purchases|purchasing|"
    r"kup(?:uju|uji|uješ|ujes|ujeme|ujete|me|te)?|"
    r"nakup\w*|koup(?:it|ím|im|íš|is|í|i|íme|ime|íte|ite)?|"
    r"sell|sells|selling|prodej\w*|prodat|odprodat)\b",
    re.IGNORECASE,
)
USE_ITEM_PATTERN = re.compile(
    r"\b(?:use|drink|pouzij|použij|pouzit|použít|vypij|present)\w*\s+(?:(?:the|a|an|my|our)\s+)?(?:"
    r"(?:(?:healing|léčiv\w*|leciv\w*)\s+)?(?:potion|item|lektvar)|"
    r"echo\s+warning\s+charm|warning\s+charm|"
    r"muted\s+brass\s+dust|brass\s+dust"
    r")\b",
    re.IGNORECASE,
)
_CRAFT_VERB = (
    r"(?:fuse|recombine|combine|smelt|craft|"
    r"slou[cč]\w*|slo[zž]\w*|spoj\w*|p[rř]ekov\w*|p[rř]ekuj\w*)"
)
_SHARD_WORD = r"(?:green\s+shards?|shards?|st[rř]ep\w*|[uú]lom\w*)"
CRAFT_PATTERN = re.compile(
    rf"\b{_CRAFT_VERB}\b.{{0,48}}\b{_SHARD_WORD}\b|\b{_SHARD_WORD}\b.{{0,48}}\b{_CRAFT_VERB}\b",
    re.IGNORECASE,
)
DISMANTLE_PATTERN = re.compile(
    r"\b(?:dismantle|break down|rozeber\w*|rozeb\w*|rozlo[zž]\w*)\b",
    re.IGNORECASE,
)
IMBUE_PATTERN = re.compile(
    r"\b(?:imbue\w*|enchant\w*|o[cč]ar\w*|napus[tť]\w*|zaklej\w*|zakli\w*|zakl[ií]t\w*)\b",
    re.IGNORECASE,
)
EQUIP_PATTERN = re.compile(
    r"\b(?:equip|wield|draw|ready|wear|don|vybav\w*|vzít do ruky|obleč|oblec)\s+(?:the\s+|a\s+|my\s+)?(.+)",
    re.IGNORECASE,
)
UNEQUIP_PATTERN = re.compile(
    r"\b(?:unequip|remove|take off|put away|holster|stow|sheathe|sundat|sejmout|odlož|odloz|zasun)\s+(?:the\s+|a\s+|my\s+)?(.+)",
    re.IGNORECASE,
)
QUEST_RETURN_PATTERN = re.compile(
    r"\b(?:return|give|deliver|vrat\w*|vrát\w*|odevz\w*|pred\w*|před\w*)\b.{0,48}\b(?:shrine\s+bell|bell|zvon)\b",
    re.IGNORECASE,
)
_QUEST_ADDRESS_VERB = (
    r"(?:talk|speak|ask|accept|help|mluv\w*|zeptej|zeptám|zeptam|zeptat|"
    r"ptám|ptam|ptát|ptat|promluv\w*)"
)
_CALDUS_NAME = r"caldus(?:e|em|a|ovi)?"
_NIB_NAME = r"nib(?:a|em|ovi|e)?"
QUEST_CALDUS_PATTERN = re.compile(
    rf"\b{_QUEST_ADDRESS_VERB}\s+(?:to\s+|with\s+|s\s+|se\s+)?{_CALDUS_NAME}\b"
    rf".+?\b(?:about\s+|na\s+)?(?:the\s+)?"
    rf"(?:shrine\s+bell|stolen\s+bell|ukraden\w*\s+zvon\w*|zvon\w*|market\s+brass\s+rumor|brass\s+rumor|"
    rf"sanction(?:\s+the\s+market)?|mosazn\w*\s+klep)\b",
    re.IGNORECASE,
)
QUEST_NIB_PATTERN = re.compile(
    rf"\b{_QUEST_ADDRESS_VERB}\s+(?:to\s+|with\s+|s\s+|se\s+)?{_NIB_NAME}\b"
    rf".+?\b(?:about\s+|na\s+)?(?:the\s+)?(?:shrine\s+bell|stolen\s+bell|ukraden\w*\s+zvon\w*|bell|zvon\w*)\b",
    re.IGNORECASE,
)
QUEST_CALDUS_VAULT_PATTERN = re.compile(
    rf"\b{_QUEST_ADDRESS_VERB}\s+(?:to\s+|with\s+|s\s+|se\s+)?{_CALDUS_NAME}\b"
    rf".+\b(?:vault of echoes|vault|treasury|temple crypt)\b",
    re.IGNORECASE,
)

_KIND_ORDER = (
    QUEST,
    DECLINE_REACTION,
    SHOP,
    USE_ITEM,
    CRAFT,
    IMBUE,
    EQUIP,
    END_TURN,
    COMBAT_MOVE,
    DISENGAGE,
    CAST,
    FLEE,
    DEFEND,
    CLASS_FEATURE,
    REST,
    TRAVEL,
    EXPLORE,
    TALK,
    ENGAGE,
    ATTACK,
)

_PATTERNS: dict[str, re.Pattern[str]] = {
    CAST: CAST_PATTERN,
    ENGAGE: ENGAGE_PATTERN,
    ATTACK: ATTACK_PATTERN,
    FLEE: FLEE_PATTERN,
    REST: REST_PATTERN,
    DEFEND: DEFEND_PATTERN,
    TRAVEL: TRAVEL_PATTERN,
    EXPLORE: EXPLORE_PATTERN,
    TALK: TALK_PATTERN,
    SHOP: SHOP_PATTERN,
    USE_ITEM: USE_ITEM_PATTERN,
    EQUIP: EQUIP_PATTERN,
    CRAFT: CRAFT_PATTERN,
    IMBUE: IMBUE_PATTERN,
}

_NEGATION_BY_KIND: dict[str, tuple[str, ...]] = {
    ENGAGE: ("confront", "face", "engage", "challenge", "fight", "bojuj", "vyzvi", "postav se"),
    ATTACK: (
        "attack",
        "strike",
        "hit",
        "útok",
        "utok",
        "zaútoč",
        "zautoc",
        "zaútočit",
        "zaútočím",
        "zautocim",
        "útočit",
        "utocit",
        "útočím",
        "utocim",
        "udeřit",
        "uderit",
        "udeřím",
        "uderim",
        "bodnout",
        "bodnu",
        "seknout",
        "seknu",
        "střelit",
        "strelit",
        "střelím",
        "strelim",
        "střílet",
        "strilet",
        "rozsekat",
        "rozsekám",
        "rozsekam",
        "napadnout",
        "napadnu",
    ),
    CAST: (
        "cast",
        "kouzl",
        "kouzlit",
        "kouzlím",
        "kouzlim",
        "sesl",
        "seslat",
        "sesíl",
        "sesil",
        "sesílat",
        "sesilat",
        "sesílám",
        "sesilam",
        "sešl",
        "sešlu",
        "sešlat",
        "zakl",
        "zakouzlit",
        "zakouz",
    ),
    FLEE: (
        "flee",
        "retreat",
        "utek",
        "útěk",
        "uteč",
        "utec",
        "utéct",
        "utect",
        "utík",
        "utik",
        "utíkat",
        "utikat",
        "uteču",
        "utecu",
        "prch",
        "unik",
        "zdrh",
    ),
    REST: (
        "rest",
        "sleep",
        "odpočí",
        "odpocin",
        "odpočin",
        "odpočinek",
        "odpocinek",
        "odpočívat",
        "odpocivat",
        "odpočinu",
        "odpocinu",
        "breather",
        "brief rest",
        "short rest",
        "kratky odpocinek",
        "krátký odpočinek",
        "kratky oddech",
        "krátký oddech",
    ),
    DEFEND: (
        "dodge",
        "defend",
        "brace",
        "uhni",
        "uhnu",
        "uhnout",
        "uhýbám",
        "uhybam",
        "bran",
        "brán",
        "bránit",
        "branit",
        "bráním",
        "branim",
        "kryj",
        "kryt",
        "obrana",
        "obranu",
        "obrany",
    ),
    CLASS_FEATURE: (
        "hide",
        "hiding",
        "schovat",
        "schovám",
        "schovej",
        "schovam",
        "skrýt",
        "skryt",
        "ukryju",
        "ukryj",
        "dash",
        "sprint",
        "poběžím",
        "pobezim",
        "second wind",
        "druhý dech",
        "druhy dech",
        "action surge",
        "příval akce",
        "prival akce",
        "akční vlna",
        "akcni vlna",
        "akční vlnu",
        "akcni vlnu",
    ),
    DISENGAGE: ("disengage", "odpojit", "odpojím", "odpojim"),
    TRAVEL: (
        "travel", "cesta", "cestuj", "cestuji", "cestuju", "cestovat", "jdi", "jdu", "jít", "jit",
        "půjdu", "pujdu", "vydej", "vydám", "vydam", "vydat", "vyrazím", "vyrazim", "vyrazit",
        "zamířím", "zamirim", "zamířit", "zamirit",
    ),
    TALK: (
        "talk",
        "speak",
        "ask",
        "show",
        "tell",
        "present",
        "mluv",
        "mluvit",
        "mluvím",
        "mluvim",
        "zeptej",
        "zeptám",
        "zeptam",
        "zeptat",
        "ptám",
        "ptam",
        "ptát",
        "ptat",
        "promluv",
        "promluvit",
        "promluvím",
        "promluvim",
    ),
    SHOP: ("buy", "purchase", "kup", "nakup", "koupit", "koup", "sell", "prodej", "prodat", "odprodat"),
    USE_ITEM: ("use", "drink", "pouzij", "pouzit", "použít", "použiju", "pouziju", "vypij", "potion", "lektvar"),
    EQUIP: ("equip", "wield", "draw", "wear", "don", "vybav", "vzít", "obleč", "oblec", "unequip", "remove", "sundat", "sejmout"),
    CRAFT: ("fuse", "recombine", "combine", "smelt", "craft", "dismantle", "break down", "rozeber", "rozloz", "rozlož", "sloučit", "sloucit", "slož", "sloz", "spojit", "překov", "prekov", "shards", "střepy", "strepy"),
    IMBUE: ("imbue", "enchant", "očar", "ocar", "napusť", "napust", "zaklej", "zakli"),
    EXPLORE: (
        "explore",
        "search",
        "investigate",
        "prozkoumej",
        "prozkoumat",
        "prozkoumám",
        "prozkoumam",
        "prohledej",
        "prohledat",
        "prohledám",
        "prohledam",
        "hledat",
        "hledej",
        "hledám",
        "hledam",
        "rozhlédnout",
        "rozhlednout",
    ),
}

_QUEST_NEGATION: dict[str, tuple[str, ...]] = {
    "return_bell": ("return", "give", "deliver", "vratit", "vrátit", "vrat", "vrát", "odevzdat", "predat", "předat", "zvon", "bell"),
    "accept_caldus": (
        "talk",
        "speak",
        "ask",
        "mluv",
        "mluvit",
        "mluvím",
        "mluvim",
        "zeptej",
        "zeptám",
        "ptám",
        "ptat",
        "promluv",
        "promluvit",
        "promluvím",
        "promluvim",
        "accept",
        "caldus",
    ),
    "ask_nib": (
        "ask",
        "talk",
        "speak",
        "mluv",
        "mluvit",
        "mluvím",
        "mluvim",
        "zeptej",
        "zeptám",
        "ptám",
        "ptat",
        "promluv",
        "promluvit",
        "promluvím",
        "promluvim",
        "nib",
    ),
}


@dataclass(frozen=True)
class ActionIntent:
    kind: str
    raw_text: str
    confidence: float = 1.0
    needs_clarification: bool = False
    skill_hint: str = ""
    target_hint: str = ""
    quest_step: str = ""
    class_feature: str = ""
    move_delta_ft: int = 0
    ability_changes: tuple[tuple[str, int], ...] = ()
    expertise_skills: tuple[str, ...] = ()
    spell_choices: tuple[str, ...] = ()


_ABILITY_NAME_ALIASES = {
    "strength": "strength",
    "sila": "strength",
    "silu": "strength",
    "dexterity": "dexterity",
    "obratnost": "dexterity",
    "constitution": "constitution",
    "odolnost": "constitution",
    "intelligence": "intelligence",
    "inteligence": "intelligence",
    "wisdom": "wisdom",
    "moudrost": "wisdom",
    "charisma": "charisma",
}
_ABILITY_SCORE_IMPROVEMENT_PATTERN = re.compile(
    r"^(?:improve|increase|raise|boost|zvys\w*|zleps\w*)\s+"
    r"([a-z]+)(?:\s+(?:and|a)\s+([a-z]+))?\s+(?:by|o)\s+([12])$"
)


_EXPERTISE_CHOICE_PATTERN = re.compile(
    r"^(?:gain expertise in|ziskej odbornost v|ziskej odbornost ve)\s+"
    r"(.+?)\s+(?:and|a)\s+(.+)$"
)

_SPELL_CHOICE_PATTERN = re.compile(
    r"^(?:learn spells|choose spells|nauc se kouzla|vyber kouzla)\s*[:\-]?\s*(.+?)(?:\s+(?:and|a)\s+(.+))?$",
    re.IGNORECASE,
)

_PREPARE_SPELLS_PATTERN = re.compile(
    r"^(?:prepare|select|set|priprav|vyber)\s+(?:(?:your|sva|sve)\s+)?"
    r"(?:(?:prepared|pripravena)\s+)?(?:spells?|kouzla)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)


def _parse_expertise_choice(text: str) -> tuple[str, ...] | None:
    """Parse the bounded English/Czech action strings emitted by the rogue 6 choice UI."""
    normalized = unicodedata.normalize("NFKD", text).casefold()
    folded = "".join(char for char in normalized if not unicodedata.combining(char))
    folded = re.sub(r"\s+", " ", folded.strip())
    match = _EXPERTISE_CHOICE_PATTERN.fullmatch(folded)
    if not match:
        return None
    skills = tuple(part.strip() for part in match.groups() if part and part.strip())
    if len(skills) != 2 or skills[0] == skills[1]:
        return None
    return skills


def _parse_spell_choice(text: str) -> tuple[str, ...] | None:
    """Parse the bounded English/Czech action emitted by the level-up modal."""
    normalized = unicodedata.normalize("NFKD", text).casefold()
    folded = "".join(char for char in normalized if not unicodedata.combining(char))
    folded = re.sub(r"\s+", " ", folded.strip())
    match = _SPELL_CHOICE_PATTERN.fullmatch(folded)
    if not match:
        return None
    spells = tuple(part.strip() for part in match.groups() if part and part.strip())
    if len(spells) not in {1, 2} or (len(spells) == 2 and spells[0] == spells[1]):
        return None
    return spells


def _parse_prepare_spells(text: str) -> tuple[str, ...] | None:
    """Parse an explicit prepared-spell loadout chosen at a safe refuge."""
    normalized = unicodedata.normalize("NFKD", text).casefold()
    folded = "".join(char for char in normalized if not unicodedata.combining(char))
    folded = re.sub(r"\s+", " ", folded.strip())
    match = _PREPARE_SPELLS_PATTERN.fullmatch(folded)
    if not match:
        return None
    spells = tuple(
        part.strip()
        for part in re.split(r"\s+(?:and|a)\s+|,\s*", match.group(1))
        if part.strip()
    )
    if not spells or len(spells) != len(set(spells)):
        return None
    return spells


def _parse_ability_score_improvements(text: str) -> tuple[tuple[str, int], ...] | None:
    """Parse the bounded English/Czech action strings emitted by the L4 choice UI."""
    normalized = unicodedata.normalize("NFKD", text).casefold()
    folded = "".join(char for char in normalized if not unicodedata.combining(char))
    folded = re.sub(r"\s+", " ", folded.strip())
    match = _ABILITY_SCORE_IMPROVEMENT_PATTERN.fullmatch(folded)
    if not match:
        return None
    first, second, amount_text = match.groups()
    abilities = [first, second] if second else [first]
    if any(ability not in _ABILITY_NAME_ALIASES for ability in abilities):
        return None
    amount = int(amount_text)
    return tuple((_ABILITY_NAME_ALIASES[ability], amount) for ability in abilities)


_CLAUSE_SPLIT = re.compile(
    r"[,;]|\bbut\b|\bale\b|\bhowever\b|\bnicméně\b|\bnicmene\b",
    re.IGNORECASE,
)
# Positive anaphora after a refused family ("ale chci ho použít" / "but I want to use it").
_ANAPHORIC_POSITIVE = re.compile(
    r"(?:"
    r"\b(?:i\s+)?(?:do\s+)?want\s+to\s+(?:use|do|secure)\b"
    r"|\bchci\b.{0,24}\b(?:použ|pouzij|použit|pouzit|zajist|otev)"
    r"|\b(?:use|použij|použít|pouzit|secure)\s+(?:it|ho|jej|ji|that)\b"
    r")",
    re.IGNORECASE,
)


_REFUSAL_CUE = (
    r"(?:no|not|never|don't|dont|refuse|refuses|refused|refusing|won't|wont|"
    r"nechci|nechce|nebud|nesmi|nemam|nemůžu|nemuzu|odm[ií]t\w*)"
)


def _clause_negates(clause: str, escaped_term: str) -> bool:
    if re.search(rf"\b{_REFUSAL_CUE}\b.{{0,32}}{escaped_term}\b", clause):
        return True
    if re.search(rf"\bne\s+\w+(?:\s+\w+){{0,4}}\s+{escaped_term}\b", clause):
        return True
    if re.search(rf"{escaped_term}\b.{{0,16}}\b(?:ne|not)\b", clause):
        return True
    return False


def _split_intent_clauses(folded: str) -> list[str]:
    return [part.strip() for part in _CLAUSE_SPLIT.split(folded) if part and part.strip()]


def _negated(folded: str, terms: tuple[str, ...]) -> bool:
    """True if any clause refuses a matching term (quest/kind guards; whole-utterance style)."""
    for term in terms:
        escaped = re.escape(term)
        for clause in _split_intent_clauses(folded):
            if not re.search(rf"{escaped}", clause):
                continue
            if _clause_negates(clause, escaped):
                return True
    return False


def _clause_refuses_terms(clause: str, terms: tuple[str, ...]) -> bool:
    for term in terms:
        if term in clause and _clause_negates(clause, re.escape(term)):
            return True
    return False


def _clause_requests_terms(clause: str, terms: tuple[str, ...]) -> bool:
    """Positive mention of a family term in this clause (ignores other clauses)."""
    if _clause_refuses_terms(clause, terms):
        return False
    return any(term in clause for term in terms)


def keyword_family_requested(folded: str, family: str) -> bool:
    """True if any clause positively requests the family (refusal elsewhere does not suppress)."""
    terms = KEYWORD_INTENT_FAMILIES.get(family, ())
    if not terms:
        return False
    return any(_clause_requests_terms(clause, terms) for clause in _split_intent_clauses(folded))


def keyword_family_refused(folded: str, family: str) -> bool:
    """True if any clause refuses the family (positive clauses elsewhere do not clear it)."""
    terms = KEYWORD_INTENT_FAMILIES.get(family, ())
    if not terms:
        return False
    return any(_clause_refuses_terms(clause, terms) for clause in _split_intent_clauses(folded))


def _clause_has_refusal_cue(clause: str) -> bool:
    return bool(re.search(rf"\b{_REFUSAL_CUE}\b", clause))


def utterance_has_refusal_cue(text: str) -> bool:
    folded = re.sub(r"\s+", " ", (text or "").casefold()).strip()
    if not folded:
        return False
    return any(_clause_has_refusal_cue(clause) for clause in _split_intent_clauses(folded))


def classify_keyword_handler_intents(
    action: str,
) -> tuple[set[str], set[str], dict[str, int], dict[str, int]]:
    """Return refused/requested families plus earliest clause index per family."""
    folded = re.sub(r"\s+", " ", action.casefold())
    clauses = _split_intent_clauses(folded)
    refused: set[str] = set()
    requested: set[str] = set()
    earliest_refuse: dict[str, int] = {}
    earliest_request: dict[str, int] = {}

    for index, clause in enumerate(clauses):
        for family, terms in KEYWORD_INTENT_FAMILIES.items():
            if _clause_refuses_terms(clause, terms):
                refused.add(family)
                earliest_refuse.setdefault(family, index)
            elif _clause_requests_terms(clause, terms):
                requested.add(family)
                earliest_request.setdefault(family, index)

        # Anaphora: positive "use it / chci ho použít" after an earlier refusal.
        if _ANAPHORIC_POSITIVE.search(clause) and not _clause_has_refusal_cue(clause):
            for family in list(refused):
                if family not in requested and earliest_refuse.get(family, 10**9) < index:
                    requested.add(family)
                    earliest_request.setdefault(family, index)

    return refused, requested, earliest_refuse, earliest_request


def keyword_handler_gate(action: str) -> ActionIntent | None:
    """Reject pure refusals; clarify same-family or refusal-then-alternate contradictions."""
    refused, requested, earliest_refuse, earliest_request = classify_keyword_handler_intents(action)

    if refused & requested:
        return ActionIntent(
            AMBIGUOUS,
            action,
            confidence=0.5,
            needs_clarification=True,
        )

    if refused and requested:
        # Refusal-then-alternate ("don't X, but Y") → clarify.
        # Request-then-constraint ("Y, but don't X") → allow Y; handlers block X.
        first_refuse = min(earliest_refuse[f] for f in refused)
        first_request = min(earliest_request[f] for f in requested)
        if first_refuse <= first_request:
            return ActionIntent(
                AMBIGUOUS,
                action,
                confidence=0.5,
                needs_clarification=True,
            )
        return None

    if refused and not requested:
        return ActionIntent(REJECTED, action, confidence=0.9, needs_clarification=True)
    return None


def _detect_quest_step(text: str, folded: str) -> tuple[str | None, bool]:
    """Return (quest_step, was_negated)."""
    if QUEST_RETURN_PATTERN.search(text):
        if _negated(folded, _QUEST_NEGATION["return_bell"]):
            return None, True
        return "return_bell", False
    if QUEST_CALDUS_VAULT_PATTERN.search(text):
        if _negated(folded, _QUEST_NEGATION["accept_caldus"]):
            return None, True
        return "accept_caldus", False
    if QUEST_NIB_PATTERN.search(text):
        if _negated(folded, _QUEST_NEGATION["ask_nib"]):
            return None, True
        return "ask_nib", False
    if QUEST_CALDUS_PATTERN.search(text):
        if _negated(folded, _QUEST_NEGATION["accept_caldus"]):
            return None, True
        return "accept_caldus", False
    return None, False


def _matched_kinds(text: str) -> set[str]:
    found: set[str] = set()
    for kind, pattern in _PATTERNS.items():
        if pattern.search(text):
            found.add(kind)
    if ENGAGE in found and _SOCIAL_NPC_ENGAGE_BLOCK.search(text):
        found.discard(ENGAGE)
    # Open Intent may preserve the player's approach wording after a canonical
    # ``talk to <npc>`` prefix.  Do not let an embedded travel phrase (e.g.
    # Czech ``jít k Maře``) steal the already-bound NPC conversation.
    if TRAVEL in found and TALK in found and _SOCIAL_NPC_ENGAGE_BLOCK.search(text):
        found.discard(TRAVEL)
    if UNEQUIP_PATTERN.search(text):
        found.add(EQUIP)
    if SCENE_SURVEY_PATTERN.search(text):
        found.add(EXPLORE)
    if TRAVEL_EXPLORE_PATTERN.search(text):
        found.add(EXPLORE)
    if BARE_TRAVEL_PATTERN.search(text):
        found.add(TRAVEL)
    if (
        SECOND_WIND_PATTERN.search(text)
        or ARCANE_RECOVERY_PATTERN.search(text)
        or HIDE_COMBAT_PATTERN.search(text)
        or DASH_COMBAT_PATTERN.search(text)
        or SPRINT_COMBAT_PATTERN.search(text)
        or PRESERVE_LIFE_PATTERN.search(text)
        or TURN_UNDEAD_PATTERN.search(text)
        or ACTION_SURGE_PATTERN.search(text)
        or UNCANNY_DODGE_PATTERN.search(text)
        or DIVINE_INTERVENTION_PATTERN.search(text)
    ):
        found.add(CLASS_FEATURE)
    if END_TURN_PATTERN.search(text):
        found.add(END_TURN)
    from .combat_move import is_combat_move_command

    if is_combat_move_command(text):
        found.add(COMBAT_MOVE)
    if DISENGAGE_PATTERN.search(text):
        found.add(DISENGAGE)
    if SPARE_THE_DYING_PATTERN.search(text):
        found.add(CAST)
    if DISMANTLE_PATTERN.search(text):
        found.add(CRAFT)
    if DECLINE_REACTION_PATTERN.search(text):
        found.add(DECLINE_REACTION)
    return found


def is_spare_the_dying_action(action: str) -> bool:
    """Whether raw input names the modeled Spare the Dying cantrip."""
    return bool(SPARE_THE_DYING_PATTERN.search(action or ""))


def _apply_negation(kinds: set[str], folded: str) -> set[str]:
    filtered = set(kinds)
    for kind in list(filtered):
        terms = _NEGATION_BY_KIND.get(kind)
        if terms and _negated(folded, terms):
            filtered.discard(kind)
    return filtered


def parse_action_intent(action: str) -> ActionIntent:
    text = action.strip()
    folded = re.sub(r"\s+", " ", text.casefold())
    if not text:
        return ActionIntent(UNKNOWN, text, confidence=0.0, needs_clarification=True)

    ability_changes = _parse_ability_score_improvements(text)
    if ability_changes is not None:
        return ActionIntent(
            ABILITY_SCORE_IMPROVEMENT,
            text,
            confidence=1.0,
            ability_changes=ability_changes,
        )

    expertise_skills = _parse_expertise_choice(text)
    if expertise_skills is not None:
        return ActionIntent(
            EXPERTISE_CHOICE,
            text,
            confidence=1.0,
            expertise_skills=expertise_skills,
        )

    spell_choices = _parse_spell_choice(text)
    if spell_choices is not None:
        return ActionIntent(
            SPELL_CHOICE,
            text,
            confidence=1.0,
            spell_choices=spell_choices,
        )

    prepared_spells = _parse_prepare_spells(text)
    if prepared_spells is not None:
        return ActionIntent(
            PREPARE_SPELLS,
            text,
            confidence=1.0,
            spell_choices=prepared_spells,
        )

    raw_kinds = _matched_kinds(text)
    quest_step, quest_negated = _detect_quest_step(text, folded)
    if quest_step:
        raw_kinds.add(QUEST)

    kinds = _apply_negation(raw_kinds, folded)
    if CAST in kinds and REST in kinds and re.search(r"\bcast\s+sleep\b", folded):
        # Spell name "Sleep" must not collide with the rest verb "sleep".
        kinds.discard(REST)
    if CAST in kinds and ATTACK in kinds and re.search(r"\bcast\s+true\s+strike\b", folded):
        # Spell name "True Strike" must not collide with the attack verb "strike".
        kinds.discard(ATTACK)
    if ATTACK in kinds and re.search(r"\bhit\s+die\b|\bhit\s+dice\b", folded):
        # "Hit Die" is a rest spend, not an attack.
        kinds.discard(ATTACK)
    if quest_step:
        kinds.add(QUEST)

    if quest_negated and not kinds:
        return ActionIntent(REJECTED, text, confidence=0.9, needs_clarification=True)

    if raw_kinds - kinds and not kinds:
        return ActionIntent(REJECTED, text, confidence=0.85, needs_clarification=True)

    if ENGAGE in kinds and ATTACK in kinds:
        return ActionIntent(AMBIGUOUS, text, confidence=0.45, needs_clarification=True)
    if ENGAGE in kinds and CAST in kinds:
        return ActionIntent(AMBIGUOUS, text, confidence=0.45, needs_clarification=True)
    if ATTACK in kinds and TALK in kinds:
        return ActionIntent(AMBIGUOUS, text, confidence=0.45, needs_clarification=True)
    if CAST in kinds and TALK in kinds:
        return ActionIntent(AMBIGUOUS, text, confidence=0.45, needs_clarification=True)

    conflict_pairs = (
        {ENGAGE, CAST},
        {ENGAGE, FLEE},
        {ATTACK, CAST},
        {ATTACK, FLEE},
        {CAST, FLEE},
        {ATTACK, DEFEND},
        {REST, ATTACK},
        {TRAVEL, CAST},
        {REST, CAST},
        {SHOP, USE_ITEM},
        {CRAFT, IMBUE},
        {CRAFT, ATTACK},
        {CRAFT, CAST},
        {CRAFT, SHOP},
        {IMBUE, ATTACK},
        {IMBUE, CAST},
        {IMBUE, SHOP},
    )
    if len(kinds) >= 2 and any(pair <= kinds for pair in conflict_pairs):
        return ActionIntent(AMBIGUOUS, text, confidence=0.4, needs_clarification=True)

    for kind in _KIND_ORDER:
        if kind in kinds:
            confidence = 0.9 if kind in (CAST, ATTACK, ENGAGE, TRAVEL, QUEST) else 0.8
            step = quest_step if kind == QUEST else ""
            feature = ""
            move_delta = 0
            if kind == CLASS_FEATURE:
                if SECOND_WIND_PATTERN.search(text):
                    feature = "second_wind"
                elif ARCANE_RECOVERY_PATTERN.search(text):
                    feature = "arcane_recovery"
                elif ACTION_SURGE_PATTERN.search(text):
                    feature = "action_surge"
                elif SPRINT_COMBAT_PATTERN.search(text):
                    feature = "dash_action"
                elif DASH_COMBAT_PATTERN.search(text):
                    feature = "cunning_dash"
                elif TURN_UNDEAD_PATTERN.search(text):
                    feature = "turn_undead"
                elif PRESERVE_LIFE_PATTERN.search(text):
                    feature = "preserve_life"
                elif UNCANNY_DODGE_PATTERN.search(text):
                    feature = "uncanny_dodge"
                elif DIVINE_INTERVENTION_PATTERN.search(text):
                    feature = "divine_intervention"
                else:
                    feature = "hide"
            if kind == COMBAT_MOVE:
                from .combat_move import combat_move_delta_ft

                parsed = combat_move_delta_ft(text)
                if parsed is None:
                    continue
                if parsed == 0:
                    return ActionIntent(REJECTED, text, confidence=0.9, needs_clarification=True)
                move_delta = parsed
            clarify = kind == TRAVEL and not TRAVEL_PATTERN.search(text)
            return ActionIntent(
                kind,
                text,
                confidence=confidence,
                needs_clarification=clarify,
                quest_step=step,
                class_feature=feature,
                move_delta_ft=move_delta,
            )

    if quest_negated:
        return ActionIntent(REJECTED, text, confidence=0.85, needs_clarification=True)

    return ActionIntent(UNKNOWN, text, confidence=0.0, needs_clarification=True)
