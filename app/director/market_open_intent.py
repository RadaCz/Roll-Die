"""Goblin Market open-intent: natural language → existing ScenePackage handlers.

Maps free-text onto ask-bell, stall inspect, ledger confront/bargains,
moral-aftermath chips (pilgrim favor / coin wash / refuse IOU),
and mercy-runner tip chips (fence-board search / packing-slip press).
Never rolls dice or mutates world state — only proposes interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from app.engine.skill_challenges import social_skill_from_intent
from app.engine.waterway_silt_breach import post_brass_market_read_matches

from .models import StructuredActionProposal
from .open_intent_engine import matches_brass_invent_open_intent, propose_explore_survey

MARKET = "The Goblin Market"

_ASK_BELL = "market.ask_nib_bell"
_BLUFF_BELL = "market.bluff_nib_bell"
_INTIMIDATE_BELL = "market.intimidate_nib_bell"
_INSPECT_STALL = "market.inspect_stall"
_CONFRONT_LEDGER = "market.confront_ledger"
_LEDGER_TRADE_BELL = "market.ledger_trade_bell"
_DEMAND_GOLD = "market.ledger_demand_gold"
_POTION_DISCOUNT = "market.ledger_potion_discount"
_CLAIM_FAVOR = "market.claim_pilgrim_favor"
_WASH_COINS = "market.wash_pilgrim_coins"
_PRESS_REFUSE_IOU = "market.press_refuse_iou"
_SEARCH_RUNNER = "market.search_runner_cache"
_PRESS_RUNNER_SLIP = "market.press_runner_slip"
_SPEAK_NIB = "market.speak_nib"
_COLLECT_SILT_HUSH = "market.collect_silt_ledger_hush"
_FENCE_LINE = "market.waterway_fence_line"
_SEARCH_FENCE_CHALK = "market.search_waterway_fence_chalk"
_STING_RUMORMONGER = "market.sting_ferry_rumormonger"
_INVENT_BRASS = "market.invent_brass_scheme"
_POST_BRASS_FENCE_READ = "market.post_brass_fence_read"
_PRESS_BRASS_MOON_TOKEN = "market.press_brass_moon_token"

# Live UI chip labels (scene label_key + i18n) — players type the chip they see, not suggested_action_text.
_NIB_BROKEN_MOON_TOKEN_CHIP_FOLDED = frozenset(
    {
        "show nib the broken-moon token",
        "ukaž nibovi žeton s rozlomeným měsícem",
        "confront nib with the broken-moon token",
        "konfrontovat niba žetonem zlomeného měsíce",
    }
)

_NIB_HONOR_PROOF_CHIP_FOLDED = frozenset(
    {
        "ask nib to honor the proof",
        "požádat niba, aby uznal důkaz",
    }
)

_RUMORMONGER_RE = re.compile(
    r"\b(rumormonger\w*|rumor seller|rumor hawker|claw rumor|fence hawker|fake claw|"
    r"šiřitel\w*|siritel\w*|překupník\w*|prekupnik\w*|pomlouva\w*)\b|"
    r"\b(sting\w*|expose\w*|confront\w*|catch\w*|unmask\w*|intimidat\w*|prove\w*|odhal\w*|"
    r"chyt\w*|zastraš\w*|zastras\w*|prokáž\w*|prokaz\w*|dokáž\w*|dokaz\w*|přistih\w*|"
    r"pristih\w*|proplíž\w*|propliz\w*)\b.{0,80}"
    r"\b(rumor\w*|gossip\w*|claw\w*|ferry\w*|grease\w*|hawker\w*|pomlouva\w*|drb\w*|"
    r"dráp\w*|drap\w*|přívoz\w*|privoz\w*|mast\w*|řetěz\w*|retez\w*|plot\w*|pověst\w*|"
    r"povest\w*|falešn\w*|falesn\w*|poutnick\w*|poutnik\w*)\b|"
    r"\b(grease|chain scrape|third link|claw grease|mast\w*|řetěz\w*|retez\w*)\b.{0,48}"
    r"\b(rumor\w*|hawker\w*|seller\w*|fence\w*|market\w*|drb\w*|plot\w*)\b",
    re.I,
)

# Exact quest-chip labels (EN/CS) — players often type the chip text, not full suggested_action_text.
_NIB_SOCIAL_CHIP_RE = re.compile(
    r"^(?:"
    r"persuade|bluff|threaten|"
    r"přesvědč\w*|presvedc\w*|oklamat|obelh\w*|zastraš\w*|zastras\w*"
    r")\s+nib\w*\.?$",
    re.I,
)

_ASK_BELL_RE = re.compile(
    r"(?:ask|press|demand|zept|vypt|vyzvídej|vyzvidej|dopt).{0,40}"
    r"(?:nib|him|ho|něj|nej)?.{0,24}"
    r"(?:bell|zvon|shrine brass|chrámov|chramov)|"
    r"(?:bell|zvon).{0,32}(?:nib|stall|stánek|stanek)|"
    r"(?:where|kde).{0,24}(?:bell|zvon)|"
    r"(?:nib).{0,32}(?:bell|zvon)|"
    r"(?:get|bring|want|need|recover|return|vrátit|vratit|chci|získat|ziskat).{0,40}"
    r"(?:bell|zvon|shrine bell).{0,32}(?:back|zpět|zpet)?.{0,24}(?:from|od)?\s*nib|"
    r"(?:talk|speak|mluv|promluv).{0,24}nib.{0,40}(?:stolen|ukraden).{0,24}(?:bell|zvon)",
    re.I,
)

_INSPECT_STALL_RE = re.compile(
    r"(?:inspect|examine|search|browse|prohléd|prohled|prozkoum|zkoum).{0,40}"
    r"(?:stall|stánek|stanek|booth|wares|zboží|zbozi|counter|pult)|"
    r"(?:look|kouk|podívat|podivat|podív\w*|podiv\w*).{0,24}"
    r"(?:over|at|na|se\s+na).{0,24}"
    r"(?:nib\w*.{0,16})?(?:stall|stánek|stanek|wares|zboží|zbozi)",
    re.I,
)

_CONFRONT_LEDGER_RE = re.compile(
    r"(?:confront|show|present|wave|press|force|"
    r"předlož|predloz|ukaz|konfront|donut|donutím|donutim|přinut|prinut|prinutím|přinutím)."
    r"{0,40}(?:ledger|doklad|evidence|důkaz|dukaz)|"
    r"(?:ledger|doklad).{0,32}(?:nib|him|ho)|"
    r"(?:nib|him|ho).{0,32}(?:ledger|doklad|evidence)|"
    r"(?:bandit).{0,24}(?:ledger|doklad)",
    re.I,
)

_DEMAND_GOLD_RE = re.compile(
    # Ledger 5 gp buyout only — do not steal refuse-IOU "hush gold" phrasing.
    r"(?:demand|want|vyžad|vyzad|chtěj|chtej|chci).{0,40}"
    r"(?:5|five|pět|pet).{0,16}(?:gp|gold|zlato|zlaťák|zlatak)|"
    r"(?:compensation|odškod|odskod).{0,24}(?:5|five|pět|pet|gp|gold|zlato)?",
    re.I,
)

_DISCOUNT_RE = re.compile(
    r"(?:discount|markdown|slev|cheaper|levněj|levnej)|"
    r"(?:negotiat|vyjedn|domluv).{0,40}(?:potion|lektvar|healing|léčen|lecen)|"
    r"(?:potion|lektvar).{0,32}(?:discount|slev|cheaper)",
    re.I,
)

_CLAIM_FAVOR_RE = re.compile(
    # CS first-person vezmu/beru is natural for taking the charity chip.
    r"(?:claim|ask|remind|collect|take|vyžádej|vyzadej|získa|ziska|získej|ziskej|chci|"
    r"vezmu|vezmi|vem|beru).{0,48}"
    r"(?:pilgrim|poutnick|shrine favor|charity|milodar|charitu)|"
    r"(?:pilgrim|poutnick|milodar).{0,40}"
    r"(?:nib|favor|charity|gold|zlato|respekt|obětin|obetin|oltá[rř]|oltar)|"
    r"(?:ask|zept).{0,24}nib.{0,40}(?:pilgrim|poutnick|charity|milodar|favor)",
    re.I,
)

_WASH_COINS_RE = re.compile(
    # scrub/smyju/očistím are natural EN/CS for removing pilgrim marks.
    r"(?:wash|launder|clean|scrub|vyper|vyčist|vycist|očist|ocist|"
    r"smaž|smaz|smyj|smýt|smyt|smyju|"
    r"umyj|umýt|umyt|umyju|umýv|umyv|omyj|omyju).{0,40}"
    r"(?:pilgrim|altar|coin|minc|zlato|poutnick|marks|mark|stopy|značk\w*|znack\w*)|"
    r"(?:pay|zapla).{0,32}(?:nib)?.{0,24}"
    r"(?:wash|scrub|vypr|clean|vyčist|očist|umyj|umýt|umyt|smyj)",
    re.I,
)

_PRESS_REFUSE_IOU_RE = re.compile(
    r"(?:press|show|collect|confront|ukaz|vymáh|vymah|předlož|predloz).{0,40}"
    r"(?:nib)?.{0,24}(?:iou|úpis|upis|bloodstained|zakrvác|zakrvac|dluhopis)|"
    r"(?:hush\s*gold|výkupné|vykupne).{0,40}(?:iou|úpis|upis|nib)|"
    r"(?:iou|úpis|upis|dluhopis).{0,40}(?:nib|hush|collect|press)|"
    r"(?:pay|vymáh|vymah).{0,32}(?:nib|him).{0,40}"
    r"(?:bloody|bloodstained|debt|scrap|iou|úpis|upis|dluh)|"
    r"(?:nib|him).{0,32}(?:pay|vymáh|vymah).{0,40}"
    r"(?:bloody|bloodstained|debt|scrap|iou|úpis|upis|dluh)|"
    r"(?:bloody|bloodstained).{0,24}(?:debt|scrap|iou|úpis)",
    re.I,
)

_SOFT_LEDGER_HUSH_RE = re.compile(
    r"(?:nib|him|ho).{0,56}(?:soft\s+ledger|silt).{0,40}hush|"
    r"hush.{0,40}(?:soft\s+ledger|silt).{0,40}(?:nib|market)|"
    r"collect.{0,32}(?:soft\s+ledger|silt).{0,32}hush",
    re.I,
)

_FENCE_LINE_RE = re.compile(
    r"(?:nib|him|ho).{0,56}(?:fence\s*line|market\s*fence|fence\s*gossip|runner\s*gossip)|"
    r"(?:fence\s*line|market\s*fence|runner\s*gossip).{0,48}(?:nib|gossip|rumou?r)|"
    r"talk to nib about the market fence line|"
    r"(?:nib\w*|niba|nibovi|nibem).{0,80}(?:plot\w*|drb\w*|šept\w*|sept\w*)|"
    r"(?:plot\w*|drb\w*|šept\w*|sept\w*|pověst\w*|povest\w*|zvěst\w*|zvest\w*)"
    r".{0,80}(?:nib\w*|niba|nibovi|nibem)|"
    r"(?:nib\w*|niba|nibovi|nibem).{0,80}"
    r"(?:pověst\w*|povest\w*|zvěst\w*|zvest\w*)",
    re.I,
)

_SEARCH_FENCE_CHALK_RE = re.compile(
    r"(?:wet\s+)?brass\s+chalk|fence\s+chalk|post-war\s+chalk|mosaz\w*\s+kř\w*d\w*|"
    r"(?:pick|pry|search|inspect|examine|prohledej|prohléd|prohled\w*|prozkoum\w*|"
    r"hled\w*|vypáč|vypac).{0,48}"
    r"(?:chalk|kř\w*d\w*|krid\w*).{0,40}(?:fence|board|plank|prkno|plot|deska)|"
    r"(?:fence|board|plank|prkno|plot|deska|stánek|stanek).{0,40}"
    r"(?:chalk|kř\w*d\w*|krid\w*)|"
    r"(?:prohled\w*|prozkoum\w*|hled\w*|vypáč\w*|vypac\w*).{0,32}"
    r"(?:plot\w*|desk\w*|stánk\w*|stanek\w*).{0,32}(?:nib\w*|niba|nibovi|nibem|fence|board|plank|"
    r"stánk\w*|stanek\w*)|"
    r"(?:prohled\w*|prozkoum\w*).{0,32}(?:desk\w*|plot\w*).{0,24}u\s+stánk\w*|"
    r"(?:search|pry|pick).{0,40}(?:loose\s+)?fence\s+board.{0,40}chalk",
    re.I,
)

_LEFTOVER_MARKET_CONTEXT_RE = re.compile(
    r"\b(?:brass|mosaz\w*|chalk|kř[ií]d\w*|krid\w*|gossip|rumou?r|drb\w*|"
    r"buyer|kup(?:ec|ci|ců|cu|cům|cum|ce)|smuggl\w*|pašer\w*|paser\w*|"
    r"invent|scheme|pl[aá]n)\b",
    re.I,
)

_SEARCH_RUNNER_RE = re.compile(
    r"(?:search|look|check|prohled|prohléd|prohledám|prohledam|hledej|hledám|hledam)"
    r".{0,56}(?:fence|board|plank|prkno|desk[aouye]|plot|skrýš|skrys|cache|runner|packing)|"
    r"(?:loose|voln[éa]|volne).{0,24}(?:fence|board|plank|prkno|desk[aouye]|plot)|"
    r"(?:fence|board|plank|prkno|desk[aouye]|plot).{0,40}(?:behind|za).{0,24}"
    r"(?:nib|stall|stánk\w*|stanek)|"
    r"(?:behind|za).{0,24}(?:nib).{0,32}(?:fence|board|prkno|desk[aouye]|plot)|"
    r"search the loose fence board behind nib",
    re.I,
)

_PRESS_RUNNER_SLIP_RE = re.compile(
    r"(?:show|press|ukaz|ukaž|ukáž|předlož|predloz).{0,40}(?:nib)?.{0,24}"
    r"(?:packing\s*slip|runner'?s?\s*(?:packing\s*)?slip|balic[ií]\s*lí?ste?k\w*|"
    r"balici\s*listek\w*|lí?ste?k\w*|listek\w*)|"
    r"(?:admit|přizn|prizn|donu\w*).{0,48}(?:green\s*hand|zelen).{0,40}"
    r"(?:slip|lí?ste?k\w*|listek\w*)|"
    r"(?:green\s*hand|zelen).{0,40}(?:slip|lí?ste?k\w*|listek\w*).{0,24}nib|"
    r"show nib the runner'?s packing slip",
    re.I,
)

_TALK_NIB_RE = re.compile(
    r"(?:talk|speak|mluv|promluv|pozdrav).{0,24}nib|"
    r"(?:ask|zept).{0,24}nib(?!.{0,48}"
    r"(?:bell|zvon|ledger|doklad|pilgrim|poutnick|charity|milodar|favor|"
    r"iou|úpis|upis|wash|vypr|coin|minc|slip|lístek|listek|fence|prkno|plot|"
    r"drb|dráp|drap|šiř|sir|rumor|gossip|pomlouva|přívoz|privoz|řetěz|retez|"
    r"zastraš|zastras|odhal|chyť|chyt))",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:nib|trh|stán|stan)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,24}(?:market|nib|stall)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,24}(?:trh|nib|stán))",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:ask|zept|inspect|prohléd|confront|předlož|talk|mluv)",
    re.I,
)

_SHOP_TRANSACTION_RE = re.compile(
    r"\b(?:buy|purchase|kup|nakup|koupit|sell|prodej|prodat)\b",
    re.I,
)
_SHOP_WARE_RE = re.compile(
    r"\b(?:healing\s+potion|potion|lektvar|shortsword|meč)\b",
    re.I,
)

_LEDGER_NOUN_RE = re.compile(
    r"(?:ledger|doklad|evidence|shrine goods|bandit.{0,16}ledger)",
    re.I,
)
_BELL_NOUN_RE = re.compile(
    r"(?:bell|zvon|shrine brass|chr[aá]mov\w*)",
    re.I,
)
_TRADE_VERB_RE = re.compile(
    r"\b(?:trade|trades|trading|swap|exchange|barter|"
    r"vyměn\w*|vymen\w*|směn\w*|smen\w*|výměn\w*)\b",
    re.I,
)


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def _matches_nib_broken_moon_token_chip(text: str) -> bool:
    return _fold(text) in _NIB_BROKEN_MOON_TOKEN_CHIP_FOLDED


_PRESS_BRASS_MOON_NATURAL_RE = re.compile(
    r"(?:confront|press|ukáž|ukaz|konfront|předlož|predloz|present|show|d[eé]j).{0,40}"
    r"(?:nib|překupník\w*|prekupnik\w*|him|ho|něj).{0,40}"
    r"(?:broken.?moon|brass\s+token|žeton|zeton)|"
    r"(?:broken.?moon|žeton|zeton).{0,40}(?:nib|překupník|prekupnik|něj)|"
    r"(?:brass\s+token|token.{0,20}brass).{0,40}(?:nib|překupník|prekupnik|něj)",
    re.I,
)


def _matches_press_brass_moon_token_natural(text: str) -> bool:
    return bool(_PRESS_BRASS_MOON_NATURAL_RE.search(_fold(text)))


def _proposal_press_brass_moon_token(
    text: str,
    interactions: dict[str, Any],
    *,
    language: str,
) -> StructuredActionProposal | None:
    row = interactions.get(_PRESS_BRASS_MOON_TOKEN)
    if row:
        return StructuredActionProposal(
            interaction_id=_PRESS_BRASS_MOON_TOKEN,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="talk",
            confidence=0.92,
            target_refs=(),
        )
    question = (
        "Žeton zlomeného měsíce teď nelze Nibovi předložit — možná ještě chybí důkaz z chodby."
        if language == "cs"
        else "Pressing the broken-moon token on Nib is not available right now — corridor proof may be missing."
    )
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        needs_clarification=True,
        clarification_question=question,
        confidence=0.55,
    )


def _matches_nib_honor_proof_chip(text: str) -> bool:
    return _fold(text) in _NIB_HONOR_PROOF_CHIP_FOLDED


def _nib_bell_social_clarification(
    text: str,
    interactions: dict[str, Any],
    *,
    language: str,
) -> StructuredActionProposal:
    cs = language == "cs"
    options: list[str] = []
    if _ASK_BELL in interactions:
        options.append("přesvědčit Niba" if cs else "persuade Nib")
    if _BLUFF_BELL in interactions:
        options.append("oklamat Niba" if cs else "bluff Nib")
    if _INTIMIDATE_BELL in interactions:
        options.append("zastrašit Niba" if cs else "threaten Nib")
    if _LEDGER_TRADE_BELL in interactions:
        options.append("vyměnit ledger za zvon" if cs else "trade the ledger for the bell")
    if not options:
        question = (
            "Otázka na zvon tu teď není nabízená — možná nejdřív přijmi úkol u Calduse."
            if cs
            else "Asking about the bell is not available right now — Caldus may need to sanction it first."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.55,
        )
    question = (
        "Nib nevrátí chrámový zvon jen na vágní formulaci — nazvi přístup: "
        + ", nebo ".join(options)
        + "?"
        if cs
        else "Nib will not return the shrine bell on vague wording — name your approach: "
        + ", or ".join(options)
        + "?"
    )
    return StructuredActionProposal(
        interaction_id=None,
        normalized_action=text.strip(),
        needs_clarification=True,
        clarification_question=question,
        confidence=0.72,
    )


def _ledger_trade_intent(folded: str) -> bool:
    """Ledger + bell barter without requiring confront verbs or Nib's exact chip wording."""
    has_ledger = bool(_LEDGER_NOUN_RE.search(folded) or _CONFRONT_LEDGER_RE.search(folded))
    has_bell = bool(_BELL_NOUN_RE.search(folded) or _ASK_BELL_RE.search(folded))
    if not (has_ledger and has_bell):
        return False
    if _TRADE_VERB_RE.search(folded):
        return True
    if re.search(r"\b(?:in exchange|výměn[aou]?|vymen[aou]?)\b", folded):
        return True
    # Demand the bell while wielding ledger evidence — not the 5 gp buyout path.
    if re.search(r"\bdemand\b", folded) and not _DEMAND_GOLD_RE.search(folded):
        return True
    if _CONFRONT_LEDGER_RE.search(folded) and re.search(
        r"\b(?:want|give|hand|want|chci|dej|dejte)\b", folded
    ):
        return True
    return False


def classify_market_approach(text: str) -> str | None:
    """Return market approach id or ambiguous/None for free-text binding."""
    folded = _fold(text)
    if not folded:
        return None
    if _NIB_SOCIAL_CHIP_RE.match(folded):
        return "ask_bell"
    # Junk behind the stalls is a spare find, not the stall-clue inspect.
    if re.search(r"\b(?:junk|copper\s+scales|harampád\w*|harampad\w*|veteš\w*|vetes\w*)\b", folded, re.I):
        return None
    if _NEGATE_RE.search(folded):
        return "ambiguous"
    # Engine-owned buy/sell — do not route to ledger bargains or stall inspect.
    if _SHOP_TRANSACTION_RE.search(folded) and _SHOP_WARE_RE.search(folded):
        return None

    if _ledger_trade_intent(folded):
        return "ledger_trade_bell"

    hits: list[str] = []
    if _ASK_BELL_RE.search(folded):
        hits.append("ask_bell")
    elif (
        social_skill_from_intent(folded)
        and re.search(r"\bnib\w*\b", folded)
        and re.search(r"\b(?:bell|zvon\w*|chr[aá]mov\w*)\b", folded)
    ):
        # Natural persuasion commonly names Nib before the bell. Reuse the
        # engine's skill parser instead of growing a second verb vocabulary here.
        hits.append("ask_bell")
    if _INSPECT_STALL_RE.search(folded):
        hits.append("inspect_stall")
    if _CONFRONT_LEDGER_RE.search(folded):
        hits.append("confront_ledger")
    if _DEMAND_GOLD_RE.search(folded):
        hits.append("demand_gold")
    if _DISCOUNT_RE.search(folded):
        hits.append("potion_discount")
    if _CLAIM_FAVOR_RE.search(folded):
        hits.append("claim_favor")
    if _WASH_COINS_RE.search(folded):
        hits.append("wash_coins")
    if _PRESS_REFUSE_IOU_RE.search(folded):
        hits.append("press_refuse_iou")
    if _SEARCH_RUNNER_RE.search(folded):
        hits.append("search_runner")
    if _PRESS_RUNNER_SLIP_RE.search(folded):
        hits.append("press_runner_slip")
    if _SOFT_LEDGER_HUSH_RE.search(folded):
        hits.append("collect_silt_hush")
    if _FENCE_LINE_RE.search(folded) and not post_brass_market_read_matches(text):
        hits.append("waterway_fence_line")
    if post_brass_market_read_matches(text):
        hits.append("post_brass_fence_read")
    if matches_brass_invent_open_intent(text):
        hits.append("invent_brass_scheme")
    if _SEARCH_FENCE_CHALK_RE.search(folded):
        hits.append("search_fence_chalk")
    if _RUMORMONGER_RE.search(folded):
        hits.append("sting_rumormonger")
    if _TALK_NIB_RE.search(folded):
        hits.append("talk_nib")

    # Prefer specific bargains over generic confront when both match.
    if "demand_gold" in hits and "confront_ledger" in hits:
        hits = [h for h in hits if h != "confront_ledger"]
    if "potion_discount" in hits and "confront_ledger" in hits:
        hits = [h for h in hits if h != "confront_ledger"]
    # Prefer aftermath chips over bare talk / ledger 5gp demand.
    aftermath = {
        "claim_favor",
        "wash_coins",
        "press_refuse_iou",
        "search_runner",
        "press_runner_slip",
        "collect_silt_hush",
        "waterway_fence_line",
        "search_fence_chalk",
        "sting_rumormonger",
        "invent_brass_scheme",
        "post_brass_fence_read",
    }
    if "post_brass_fence_read" in hits and "waterway_fence_line" in hits:
        hits = [h for h in hits if h != "waterway_fence_line"]
    if "post_brass_fence_read" in hits and "invent_brass_scheme" in hits:
        hits = [h for h in hits if h != "invent_brass_scheme"]
    if "invent_brass_scheme" in hits and "search_fence_chalk" in hits:
        hits = [h for h in hits if h != "search_fence_chalk"]
    if "invent_brass_scheme" in hits and "sting_rumormonger" in hits:
        hits = [h for h in hits if h != "sting_rumormonger"]
    # A rumormonger sting may mention Nib's plot/fence; it is still the active
    # aftermath action, not a second fence-line report.
    if "sting_rumormonger" in hits and "waterway_fence_line" in hits:
        hits = [h for h in hits if h != "waterway_fence_line"]
    if aftermath & set(hits):
        hits = [h for h in hits if h not in {"talk_nib", "demand_gold"}]
    if "search_fence_chalk" in hits and "search_runner" in hits:
        hits = [h for h in hits if h != "search_runner"]
    if "search_fence_chalk" in hits and "waterway_fence_line" in hits:
        hits = [h for h in hits if h != "waterway_fence_line"]
    if "search_fence_chalk" in hits and "post_brass_fence_read" in hits:
        hits = [h for h in hits if h != "post_brass_fence_read"]
    if "waterway_fence_line" in hits and "talk_nib" in hits:
        hits = [h for h in hits if h != "talk_nib"]
    # Wash verbs + pilgrim/nib must not also claim pilgrim favor (mutual exclusive chips).
    if "wash_coins" in hits and "claim_favor" in hits:
        hits = [h for h in hits if h != "claim_favor"]
    # Fence-board / packing-slip / wash tip beats bare stall inspect.
    if "search_runner" in hits and "post_brass_fence_read" in hits:
        if _LEFTOVER_MARKET_CONTEXT_RE.search(folded):
            hits = [h for h in hits if h != "search_runner"]
        else:
            hits = [h for h in hits if h != "post_brass_fence_read"]
    if "search_runner" in hits and "inspect_stall" in hits:
        hits = [h for h in hits if h != "inspect_stall"]
    if "press_runner_slip" in hits and "inspect_stall" in hits:
        hits = [h for h in hits if h != "inspect_stall"]
    if "wash_coins" in hits and "inspect_stall" in hits:
        hits = [h for h in hits if h != "inspect_stall"]
    # Prefer bell ask over bare talk.
    if "ask_bell" in hits and "talk_nib" in hits:
        hits = [h for h in hits if h != "talk_nib"]
    # Prefer ledger confront over bare talk.
    if ("confront_ledger" in hits or "demand_gold" in hits or "potion_discount" in hits) and "talk_nib" in hits:
        hits = [h for h in hits if h != "talk_nib"]
    # Ferry sting must not steal ledger confront or refuse-IOU phrasing that names Nib.
    if "confront_ledger" in hits and "sting_rumormonger" in hits:
        hits = [h for h in hits if h != "sting_rumormonger"]
    if "press_refuse_iou" in hits and "sting_rumormonger" in hits:
        hits = [h for h in hits if h != "sting_rumormonger"]
    # Evidence confront chips beat generic post-brass "press Nib" casing reads.
    if "post_brass_fence_read" in hits and {
        "confront_ledger",
        "press_runner_slip",
        "press_refuse_iou",
    } & set(hits):
        hits = [h for h in hits if h != "post_brass_fence_read"]

    if len(hits) > 1:
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    return None


def market_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != MARKET:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    if _matches_nib_broken_moon_token_chip(text):
        row = interactions.get(_PRESS_BRASS_MOON_TOKEN)
        if row:
            return StructuredActionProposal(
                interaction_id=_PRESS_BRASS_MOON_TOKEN,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="talk",
                confidence=1.0,
                target_refs=(),
            )
        question = (
            "Žeton zlomeného měsíce teď nelze Nibovi předložit — možná ještě chybí důkaz z chodby."
            if language == "cs"
            else "Pressing the broken-moon token on Nib is not available right now — corridor proof may be missing."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.55,
        )
    if _matches_press_brass_moon_token_natural(text):
        return _proposal_press_brass_moon_token(text, interactions, language=language)
    if _matches_nib_honor_proof_chip(text):
        row = interactions.get(_ASK_BELL)
        honor_canonical = "ask Nib about the shrine bell"
        if row and (row.get("suggested_action_text") or "").strip() == honor_canonical:
            return StructuredActionProposal(
                interaction_id=_ASK_BELL,
                normalized_action=honor_canonical,
                intent_kind="talk",
                confidence=1.0,
                target_refs=(),
            )
        if _PRESS_BRASS_MOON_TOKEN in interactions:
            question = (
                "Důkaz u Niba teď nejde uplatnit — nejdřív mu předlož žeton zlomeného měsíce."
                if language == "cs"
                else "Honoring proof with Nib is not available yet — press the broken-moon token on him first."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.55,
            )
        if _ASK_BELL in interactions or _BLUFF_BELL in interactions or _INTIMIDATE_BELL in interactions:
            return _nib_bell_social_clarification(text, interactions, language=language)
        question = (
            "Důkaz u Niba teď nejde uplatnit — nejdřív mu předlož žeton zlomeného měsíce."
            if language == "cs"
            else "Honoring proof with Nib is not available yet — press the broken-moon token on him first."
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.55,
        )
    if _INVENT_BRASS in interactions and matches_brass_invent_open_intent(text):
        row = interactions[_INVENT_BRASS]
        return StructuredActionProposal(
            interaction_id=_INVENT_BRASS,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="skill",
            confidence=0.9,
            target_refs=(),
        )
    runner_search_without_leftover_context = (
        _SEARCH_RUNNER in interactions
        and bool(_SEARCH_RUNNER_RE.search(_fold(text)))
        and not _LEFTOVER_MARKET_CONTEXT_RE.search(_fold(text))
    )
    if (
        _POST_BRASS_FENCE_READ in interactions
        and post_brass_market_read_matches(text)
        and not runner_search_without_leftover_context
    ):
        row = interactions[_POST_BRASS_FENCE_READ]
        return StructuredActionProposal(
            interaction_id=_POST_BRASS_FENCE_READ,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="skill",
            confidence=0.88,
            target_refs=(),
        )

    approach = classify_market_approach(text)
    # The runner-tip phrase "search the loose board" is intentionally shared.
    # When that older chip is absent but the post-watch chalk chip is live,
    # keep the player's concrete search instead of asking for a clarification.
    if (
        approach == "search_runner"
        and _SEARCH_RUNNER not in interactions
        and _SEARCH_FENCE_CHALK in interactions
    ):
        approach = "search_fence_chalk"
    if approach is None:
        survey = propose_explore_survey(text, interactions)
        if survey:
            return survey
        return None

    cs = language == "cs"
    id_by_approach = {
        "ask_bell": _ASK_BELL,
        "ledger_trade_bell": _LEDGER_TRADE_BELL,
        "inspect_stall": _INSPECT_STALL,
        "confront_ledger": _CONFRONT_LEDGER,
        "demand_gold": _DEMAND_GOLD,
        "potion_discount": _POTION_DISCOUNT,
        "claim_favor": _CLAIM_FAVOR,
        "wash_coins": _WASH_COINS,
        "press_refuse_iou": _PRESS_REFUSE_IOU,
        "search_runner": _SEARCH_RUNNER,
        "press_runner_slip": _PRESS_RUNNER_SLIP,
        "collect_silt_hush": _COLLECT_SILT_HUSH,
        "waterway_fence_line": _FENCE_LINE,
        "search_fence_chalk": _SEARCH_FENCE_CHALK,
        "sting_rumormonger": _STING_RUMORMONGER,
        "invent_brass_scheme": _INVENT_BRASS,
        "post_brass_fence_read": _POST_BRASS_FENCE_READ,
        "talk_nib": _SPEAK_NIB,
    }

    if approach == "ambiguous":
        options: list[str] = []
        if _ASK_BELL in interactions:
            options.append("zeptat se Niba na zvon" if cs else "ask Nib about the shrine bell")
        if _BLUFF_BELL in interactions:
            options.append("oklamat Niba" if cs else "bluff Nib")
        if _INTIMIDATE_BELL in interactions:
            options.append("zastrašit Niba" if cs else "threaten Nib")
        if _LEDGER_TRADE_BELL in interactions:
            options.append("vyměnit ledger za zvon" if cs else "trade the ledger for the bell")
        if _INSPECT_STALL in interactions:
            options.append("prohlédnout stánek" if cs else "inspect Nib's stall")
        if _CONFRONT_LEDGER in interactions:
            options.append("předložit doklad Nibovi" if cs else "confront Nib with the ledger")
        if _DEMAND_GOLD in interactions:
            options.append("vyžadovat 5 gp" if cs else "demand 5 gp compensation")
        if _POTION_DISCOUNT in interactions:
            options.append("vyjednat slevu na lektvar" if cs else "negotiate a potion discount")
        if _CLAIM_FAVOR in interactions:
            options.append("vyžádat poutnický milodar" if cs else "claim the shrine pilgrim favor")
        if _WASH_COINS in interactions:
            options.append("vyprat poutnické mince" if cs else "wash the pilgrim-marked coins")
        if _PRESS_REFUSE_IOU in interactions:
            options.append("předložit zakrvácený úpis" if cs else "press Nib with the bloodstained IOU")
        if _SEARCH_RUNNER in interactions:
            options.append(
                "prohledat volné prkno za Nibem" if cs else "search the loose fence board behind Nib"
            )
        if _PRESS_RUNNER_SLIP in interactions:
            options.append(
                "ukázat Nibovi balicí lístek" if cs else "show Nib the runner's packing slip"
            )
        if _COLLECT_SILT_HUSH in interactions:
            options.append("zeptat se Niba na Soft Ledger hush" if cs else "talk to Nib about the Soft Ledger hush")
        if _FENCE_LINE in interactions:
            options.append("zeptat se Niba na plot gossip" if cs else "talk to Nib about the market fence line")
        if _SEARCH_FENCE_CHALK in interactions:
            options.append("hledat mokrou mosazovou křídu" if cs else "search the fence board for wet brass chalk")
        if _STING_RUMORMONGER in interactions:
            options.append("chytit pomlouvače u přívozu" if cs else "sting the ferry rumormonger")
        if _INVENT_BRASS in interactions:
            options.append(
                "vymyslet plán pro mosazové překupníky" if cs else "invent a scheme against the brass smugglers"
            )
        if _SPEAK_NIB in interactions:
            options.append("promluvit s Nibem" if cs else "talk to Nib")
        if not options:
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                narrative_only=True,
                confidence=0.3,
            )
        question = (
            "Co přesně chceš na trhu zkusit: " + ", nebo ".join(options) + "?"
            if cs
            else "What exactly do you want to try at the market: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
        )

    skill = social_skill_from_intent(text) if approach == "ask_bell" else None
    if skill:
        interaction_id = {
            "Persuasion": _ASK_BELL,
            "Deception": _BLUFF_BELL,
            "Intimidation": _INTIMIDATE_BELL,
        }[skill]
        skill_row = interactions.get(interaction_id)
        if not skill_row:
            question = (
                "Tenhle přístup už je vyčerpaný. Předlož Nibovi důkaz nebo zvol jiný dostupný způsob."
                if cs
                else "That approach is spent. Show Nib proof or choose another available method."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.7,
                ability=skill,
            )
        verb = {"Persuasion": "persuade", "Deception": "bluff", "Intimidation": "threaten"}[skill]
        return StructuredActionProposal(
            interaction_id=interaction_id,
            normalized_action=f"ask Nib about the shrine bell; {verb}",
            intent_kind="skill",
            confidence=0.9,
            ability=skill,
        )

    if approach == "ask_bell":
        ask_row = interactions.get(_ASK_BELL)
        outcomes = str(ask_row.get("outcomes_summary") or "") if ask_row else ""
        if ask_row and "No roll" in outcomes:
            canonical = (ask_row.get("suggested_action_text") or "").strip() or "ask Nib about the shrine bell"
            return StructuredActionProposal(
                interaction_id=_ASK_BELL,
                normalized_action=canonical,
                intent_kind="talk",
                confidence=0.9,
            )
        return _nib_bell_social_clarification(text, interactions, language=language)

    interaction_id = id_by_approach[approach]
    row = interactions.get(interaction_id)
    if not row:
        labels = {
            "ask_bell": (
                "Otázka na zvon tu teď není nabízená — možná nejdřív přijmi úkol u Calduse."
                if cs
                else "Asking about the bell is not available right now — Caldus may need to sanction it first."
            ),
            "ledger_trade_bell": (
                "Výměna ledgeru za zvon tu teď není dostupná."
                if cs
                else "Trading the ledger for the shrine bell is not available right now."
            ),
            "inspect_stall": (
                "Stánek už jsi prozkoumal."
                if cs
                else "You've already inspected Nib's stall."
            ),
            "confront_ledger": (
                "Předložení dokladu tu teď není k dispozici."
                if cs
                else "Confronting Nib with the ledger is not available right now."
            ),
            "demand_gold": (
                "Požadavek na zlato z dokladu tu teď není k dispozici."
                if cs
                else "Demanding ledger compensation is not available right now."
            ),
            "potion_discount": (
                "Sleva na lektvar tu teď není k dispozici."
                if cs
                else "Negotiating a potion discount is not available right now."
            ),
            "claim_favor": (
                "Poutnický milodar tu teď není k dispozici."
                if cs
                else "Claiming pilgrim charity is not available right now."
            ),
            "wash_coins": (
                "Vyprání poutnických mincí tu teď není k dispozici."
                if cs
                else "Washing pilgrim-marked coins is not available right now."
            ),
            "press_refuse_iou": (
                "Zakrvácený úpis tu teď nelze předložit."
                if cs
                else "Pressing Nib with the bloodstained IOU is not available right now."
            ),
            "search_runner": (
                "Volné prkno za stánkem teď není k prohledání."
                if cs
                else "Searching the loose fence board is not available right now."
            ),
            "press_runner_slip": (
                "Balicí lístek běžce tu teď nelze Nibovi ukázat."
                if cs
                else "Showing Nib the runner's packing slip is not available right now."
            ),
            "talk_nib": (
                "Nib tu teď není k hovoru."
                if cs
                else "Nib is not available to talk right now."
            ),
            "collect_silt_hush": (
                "Soft Ledger hush u Niba teď není k sebrání."
                if cs
                else "Collecting the Soft Ledger hush at Nib is not available right now."
            ),
            "waterway_fence_line": (
                "Plot gossip u Niba teď není k vyslechnutí."
                if cs
                else "Hearing Nib's market fence line is not available right now."
            ),
            "search_fence_chalk": (
                "Mokrá mosazová křída za plotem teď není k hledání."
                if cs
                else "Searching for wet brass chalk behind the fence board is not available right now."
            ),
            "sting_rumormonger": (
                "Pomoc pomlouvače u přívozu teď není — nejdřív drž hlídku u tichého řetězu."
                if cs
                else "Stinging the ferry rumormonger is not available yet — stand watch at the quiet ferry first."
            ),
            "invent_brass_scheme": (
                "Plán pro mosazové překupníky tu teď není — nejdřív chyť pomlouvače u plotu."
                if cs
                else "Inventing a brass smuggler scheme is not available yet — sting the ferry rumormonger first."
            ),
            "post_brass_fence_read": (
                "Pressing Nib on brass smuggler gossip is not available right now."
                if not cs
                else "Vyžadovat od Niba mosazné drby teď nejde."
            ),
        }
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=labels[approach],
            confidence=0.5,
        )

    intent_kind = (
        "inspect"
        if approach in {"inspect_stall", "search_runner", "search_fence_chalk"}
        else "talk"
    )
    if approach in (
        "demand_gold",
        "potion_discount",
        "confront_ledger",
        "ledger_trade_bell",
        "claim_favor",
        "wash_coins",
        "press_refuse_iou",
        "press_runner_slip",
        "sting_rumormonger",
        "invent_brass_scheme",
        "post_brass_fence_read",
    ):
        intent_kind = "talk" if approach not in {"invent_brass_scheme", "post_brass_fence_read"} else "skill"
    action_text = row.get("suggested_action_text") or text.strip()
    if approach == "search_fence_chalk" and text.strip():
        # Keep mark, Guidance, tools, and pry wording so the engine can check them.
        action_text = text.strip()
    if approach == "sting_rumormonger" and text.strip():
        # The class-shaped chip is a suggestion; preserve a typed approach so
        # the engine can resolve the player's actual skill and consequence.
        action_text = text.strip()
    return StructuredActionProposal(
        interaction_id=interaction_id,
        normalized_action=action_text,
        intent_kind=intent_kind,
        confidence=0.88,
        target_refs=(),
    )
