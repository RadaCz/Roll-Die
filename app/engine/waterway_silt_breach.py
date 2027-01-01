"""Underground River — kobold silt breach after market gossip is sealed.

Burning the wet brass chalk wakes a nest under the ferry stones. Multiple beats:
Caldus names the threat, Mara briefs the ferry run, the river offers deal / pay / hush / fight.
Echo silence and pilgrim watch change DCs; quelling the breach softens later river heat.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

from .chapter_one_progression import grant_idempotent_story_xp
from .models import CharacterState, TurnResult
from .waterway_silt_coda import FLAG_GOSSIP_SEALED

if TYPE_CHECKING:
    from .service import GameEngine

RIVER = "The Underground River"
SHRINE = "The Shrine of the Forgotten"
CORRIDOR = "The Sunken Corridor"
MARKET = "The Goblin Market"

FLAG_BREACH_KNOWN = "waterway_silt_breach_known"
FLAG_MARA_BRIEFED = "waterway_silt_breach_mara_briefed"
FLAG_BREACH_SCOUTED = "waterway_silt_breach_scouted"
FLAG_BREACH_COMPLETE = "waterway_silt_breach_complete"
FLAG_BREACH_DEAL = "waterway_silt_breach_deal"
FLAG_BREACH_PAID = "waterway_silt_breach_paid"
FLAG_BREACH_HUSHED = "waterway_silt_breach_hushed"
FLAG_BREACH_FOUGHT = "waterway_silt_breach_fought"
FLAG_BREACH_FIGHT_ENGAGED = "waterway_silt_breach_fight_engaged"
FLAG_BREACH_DEAL_FAILED = "waterway_silt_breach_deal_failed"
FLAG_STORY_XP = "story_xp_waterway_silt_breach_awarded"
FLAG_BREACH_REPORTED = "waterway_silt_breach_reported_caldus"
FLAG_STORY_XP_REPORT = "story_xp_waterway_silt_breach_report_awarded"
FLAG_FERRY_STANDING = "waterway_ferry_quiet_standing_acknowledged"
FLAG_RUMORMONGER_STUNG = "waterway_ferry_rumormonger_stung"
FLAG_STORY_XP_STING = "story_xp_waterway_ferry_rumormonger_awarded"
FLAG_INVENT_SCHEME_DONE = "waterway_brass_invent_scheme_done"
FLAG_STORY_XP_INVENT = "story_xp_waterway_brass_invent_scheme_awarded"
FLAG_PILGRIM_FEAR_NAMED = "waterway_pilgrim_fear_named"
FLAG_POST_BRASS_FENCE_CASED = "waterway_post_brass_fence_cased"
FLAG_POST_BRASS_BUYERS_READ = "waterway_post_brass_buyers_read"
FLAG_FERRY_LANTERN_ASKED = "waterway_ferry_lantern_asked"
FLAG_FERRY_LANTERN_BOUGHT = "waterway_ferry_lantern_bought"
FLAG_FERRY_LANTERN_HUNG = "waterway_ferry_lantern_hung"
FLAG_FERRY_LANTERN_REFUSED = "waterway_ferry_lantern_refused"
FLAG_STORY_XP_LANTERN = "story_xp_waterway_ferry_lantern_awarded"
FLAG_FERRY_HEAT_SOFTENED = "waterway_ferry_breach_heat_softened"
FLAG_BREACH_WARDED = "waterway_silt_breach_warded"

KOBOID_TEMPLATE = "kobold"
BREACH_XP = 55
REPORT_XP = 30
PAYOFF_BASE = 14
PAYOFF_QUIET = 8
PAYOFF_STEEL = 20
CACHE_GP = 15
STING_XP = 45
STING_GP = 18
INVENT_SCHEME_XP = 20
INVENT_SCHEME_GP = 12
LANTERN_GP = 6
LANTERN_XP = 25
LANTERN_ITEM = "ferry lantern"


def _folded(action: str) -> str:
    return " ".join((action or "").casefold().split())


def silt_breach_eligible(flags: dict) -> bool:
    return bool(
        flags.get("green_hand_campaign_complete")
        and flags.get("echo_ward_complete")
        and flags.get("silt_heart_echo_settled")
        and flags.get(FLAG_GOSSIP_SEALED)
        and not flags.get(FLAG_BREACH_COMPLETE)
    )


def breach_resolved(flags: dict) -> bool:
    return bool(
        flags.get(FLAG_BREACH_DEAL)
        or flags.get(FLAG_BREACH_PAID)
        or flags.get(FLAG_BREACH_HUSHED)
        or flags.get(FLAG_BREACH_FOUGHT)
        or flags.get(FLAG_BREACH_WARDED)
        or flags.get(FLAG_BREACH_COMPLETE)
    )


def breach_needs_caldus_naming(flags: dict) -> bool:
    return silt_breach_eligible(flags) and not flags.get(FLAG_BREACH_KNOWN)


def breach_needs_scout(flags: dict) -> bool:
    return (
        silt_breach_eligible(flags)
        and flags.get(FLAG_BREACH_KNOWN)
        and not flags.get(FLAG_BREACH_SCOUTED)
    )


def breach_needs_river_resolution(flags: dict) -> bool:
    return (
        silt_breach_eligible(flags)
        and flags.get(FLAG_BREACH_SCOUTED)
        and not breach_resolved(flags)
    )


def breach_bargain_available(flags: dict) -> bool:
    """Crypt silence leaves the nest deaf to parley — coin, hush, ward, or steel remain."""
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        return False
    return True


def breach_hush_available(flags: dict) -> bool:
    """Steel at the Echo Ward or silt-heart agitates the tunnel — stealth hush is off the table."""
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        return False
    return True


def breach_ward_available(flags: dict) -> bool:
    """Bound memory from the silt-heart opens a Religion ward that sleeps the nest without coin."""
    return bool(flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"))


def breach_resolution_hint(flags: dict) -> str:
    parts = ["Deal, buy them off, or fight"]
    if breach_ward_available(flags):
        parts.insert(0, "Bind the tunnel with your echo ward")
    if breach_hush_available(flags):
        parts.insert(1 if breach_ward_available(flags) else 0, "hush the nest with stealth")
    if not breach_bargain_available(flags):
        parts = [p for p in parts if not p.startswith("Deal")]
    if not breach_hush_available(flags):
        parts = [p for p in parts if "hush" not in p.casefold()]
    return ", ".join(parts) + " before pilgrims cross."


def persuade_breach_dc(flags: dict) -> int:
    dc = 13
    if flags.get(FLAG_MARA_BRIEFED) or flags.get("waterway_pilgrim_watch_complete"):
        dc -= 2
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        dc -= 1
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        dc += 2
    if flags.get("soft_ledger_cut_heat"):
        dc += 1
    return max(8, dc)


def scout_breach_dc(flags: dict) -> int:
    """Scout check under the ferry chain — Echo Ward outcome shifts DC like river brass."""
    dc = 12
    if flags.get(FLAG_MARA_BRIEFED):
        dc -= 2
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        dc -= 1
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        dc -= 2
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        dc += 1
    return max(8, dc)


_ARCANE_CASTER_CLASSES = frozenset({"wizard", "sorcerer", "warlock"})


def scout_breach_skill(
    flags: dict,
    folded: str,
    *,
    character_class: str | None = None,
) -> str:
    # The approach text is authoritative. character_class remains in the
    # signature for save/API compatibility, but must never override a method
    # the player actually named.
    if re.search(
        r"\b(stealth|hide|sneak|creep|shadow|plíž|pliz|náhle|nahle|schovat)\b",
        folded,
    ):
        return "Stealth"
    if re.search(
        r"\b(arcana|arkan|arcane|rune|glyph|resonance|magical|magic|čarov|carov)\b",
        folded,
    ):
        return "Arcana"
    if re.search(
        r"\b(athletics|force|pull|wrench|brace|pry|lift|hold|secure|lash|síla|sila)\b",
        folded,
    ):
        return "Athletics"
    if re.search(
        r"\b(investigation|investigate|prozkoum\w*|prohlédn\w*|prohledn\w*|zkoum\w*)\b",
        folded,
    ):
        return "Investigation"
    if re.search(r"\b(study|examine|inspect)\b", folded):
        return "Investigation"
    if (flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory")) and re.search(
        r"\b(listen\w*|hear\w*|pulse\w*|commune\w*|heartbeat\w*|naslouch\w*|poslouch\w*|srdce\w*|siltu)\b",
        folded,
    ):
        return "Religion"
    return "Survival"


def preferred_scout_silt_breach_action(character: CharacterState, flags: dict) -> str:
    cls = (character.character_class or "").casefold()
    if cls == "rogue":
        return "hide in the chain shadow and listen at the ferry silt breach"
    if cls in _ARCANE_CASTER_CLASSES:
        return "study the arcane resonance at the ferry silt breach"
    if cls == "fighter":
        return "pull the ferry chain aside and inspect the silt breach"
    echo_bound = flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory")
    if echo_bound:
        return "listen to the heartbeat under the ferry silt breach"
    return "scout the ferry silt breach under the chain"


def hush_breach_dc(flags: dict) -> int:
    dc = 14
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        dc -= 3
    if flags.get(FLAG_MARA_BRIEFED):
        dc -= 2
    if flags.get("waterway_pilgrim_watch_complete"):
        dc -= 1
    return max(9, dc)


def breach_report_pending(flags: dict) -> bool:
    return bool(
        flags.get(FLAG_BREACH_COMPLETE)
        and flags.get(FLAG_GOSSIP_SEALED)
        and flags.get("green_hand_campaign_complete")
        and flags.get("echo_ward_complete")
        and flags.get("silt_heart_echo_settled")
        and not flags.get(FLAG_BREACH_REPORTED)
    )


def ferry_standing_pending(flags: dict) -> bool:
    return bool(flags.get(FLAG_BREACH_REPORTED) and not flags.get(FLAG_FERRY_STANDING))


def ferry_rumormonger_pending(flags: dict) -> bool:
    return bool(
        flags.get(FLAG_GOSSIP_SEALED)
        and flags.get(FLAG_BREACH_COMPLETE)
        and flags.get(FLAG_FERRY_STANDING)
        and not flags.get(FLAG_RUMORMONGER_STUNG)
    )


def waterway_brass_road_closed(flags: dict) -> bool:
    """Post-coda retention — gossip sealed, breach slept, watch held, rumormonger caught."""
    return bool(
        flags.get("green_hand_campaign_complete")
        and flags.get("echo_ward_complete")
        and flags.get("silt_heart_echo_settled")
        and flags.get(FLAG_GOSSIP_SEALED)
        and flags.get(FLAG_BREACH_COMPLETE)
        and flags.get(FLAG_FERRY_STANDING)
        and flags.get(FLAG_RUMORMONGER_STUNG)
    )


def preferred_ferry_rumormonger_action(character: CharacterState) -> str:
    cls = (character.character_class or "").casefold()
    if cls == "rogue":
        return "sneak past the rumormonger and use the claw grease scrape from the ferry chain"
    if cls == "fighter":
        return "intimidate the claw rumor hawker behind Nib's fence"
    if cls == "cleric":
        return "expose the claw rumor hawker to pilgrims at Nib's stall"
    if cls == "wizard":
        return "prove the claw rumor hawker faked the ferry grease marks"
    return "confront the claw rumor hawker at the market fence"


def brass_invent_scheme_pending(flags: dict) -> bool:
    """One-shot casing beat after the rumormonger sting — before brass-road closure overlay."""
    return bool(waterway_brass_road_closed(flags) and not flags.get(FLAG_INVENT_SCHEME_DONE))


def preferred_brass_invent_scheme_action(character: CharacterState) -> str:
    cls = (character.character_class or "").casefold()
    if cls == "rogue":
        return (
            "invent a stealth scheme to trace the brass chalk smugglers at Nib's fence board"
        )
    if cls == "fighter":
        return (
            "invent a scheme to intimidate the brass chalk smugglers at Nib's fence board"
        )
    if cls == "cleric":
        return (
            "read the ferry grease trail and trace the brass chalk smugglers at Nib fence"
        )
    if cls == "wizard":
        return (
            "trace the brass chalk smugglers at Nib's fence with arcane study"
        )
    return "invent a scheme against the brass chalk smugglers at Nib's fence"


def _rumormonger_skill_dc(character: CharacterState, flags: dict, folded: str) -> tuple[str, int]:
    level = int(character.level or 1)
    if re.search(r"\b(bluff|deceive|deception|lie|klam|lži|lzi)\b", folded):
        skill, dc = "Deception", 12 if level >= 5 else 14
    elif re.search(
        r"\b(sneak\w*|stealth\w*|shadow\w*|plíž\w*|pliz\w*|proplíž\w*|propliz\w*|schovat\w*)\b",
        folded,
    ):
        skill, dc = "Stealth", 12 if level >= 5 else 14
    elif re.search(
        r"\b(persuade\w*|bless\w*|pilgrims?\w*|expose\w*|odhal\w*|pojmenu\w*|přesvědč\w*|"
        r"presvedc\w*|poutník\w*|poutnik\w*)\b",
        folded,
    ):
        skill, dc = "Persuasion", 13
    elif re.search(r"\b(insight|notice|read|vním|pozor|odhad)\b", folded):
        skill, dc = "Insight", 13
    elif re.search(r"\b(intimidat\w*|threat\w*|press\w*|zastraš\w*|zastras\w*)\b", folded):
        skill, dc = "Intimidation", 13
    else:
        skill, dc = "Investigation", 14
    if flags.get(FLAG_BREACH_HUSHED) or flags.get("echo_ward_silenced"):
        dc = max(10, dc - 1)
    return skill, dc


def _is_rumormonger_action(folded: str) -> bool:
    if re.search(
        r"\b(rumormonger\w*|rumor seller|rumor hawker|claw rumor|fence hawker|fake claw|"
        r"šiřitel\w*|siritel\w*|překupník\w*|prekupnik\w*|pomlouva\w*)\b",
        folded,
    ):
        return True
    if re.search(
        r"\b(sting\w*|expose\w*|confront\w*|catch\w*|unmask\w*|odhal\w*|chyt\w*|chyť\w*|"
        r"zastraš\w*|zastras\w*|prokáž\w*|prokaz\w*|dokáž\w*|dokaz\w*|přistih\w*|"
        r"pristih\w*|proplíž\w*|propliz\w*)\b",
        folded,
    ) and re.search(
        r"\b(rumor\w*|gossip\w*|chalk\w*|claw\w*|ferry\w*|grease\w*|hawker\w*|fence\w*|nib\w*|"
        r"drb\w*|dráp\w*|drap\w*|přívoz\w*|privoz\w*|mast\w*|řetěz\w*|retez\w*|plot\w*|"
        r"pověst\w*|povest\w*|falešn\w*|falesn\w*)\b",
        folded,
    ):
        return True
    return bool(
        re.search(r"\b(grease|chain scrape|third link|claw grease|mast\w*|řetěz\w*|retez\w*)\b", folded)
        and re.search(r"\b(rumor\w*|hawker\w*|seller\w*|fence\w*|nib\w*|market\w*|drb\w*|plot\w*)\b", folded)
    )


def _breach_path_tail(flags: dict) -> str:
    if flags.get(FLAG_BREACH_WARDED):
        return (
            "You show him the bound echo ward still humming on the chain link — he marks the tunnel "
            "sealed without sermon or shouted steel."
        )
    if flags.get(FLAG_BREACH_HUSHED):
        return (
            "You describe hushing the nest without a claw finding stone — he bows because "
            "pilgrims cross without hearing a fight."
        )
    if flags.get(FLAG_BREACH_PAID):
        return (
            "You admit the kobolds took coin to drag chalk deeper — he sighs but accepts a quiet chain."
        )
    if flags.get(FLAG_BREACH_DEAL):
        return "You bargained the nest into silence — he marks the deal in the shrine book without sermon."
    if flags.get(FLAG_BREACH_FOUGHT):
        return (
            "You name the steel that broke the nest — he thanks you while remarking how loud claws echoed."
        )
    return "You tell him the tunnel sleeps — he closes the claw rumor in the pilgrim ferry ledger."


def _class_ferry_standing_line(character: CharacterState, flags: dict) -> str:
    cls = (character.character_class or "").casefold()
    if cls == "rogue":
        tail = (
            "Your Expertise reads claw grease on the third chain link — pilgrims never see the scrape "
            "you memorized for the next rumormonger."
        )
        if flags.get(FLAG_BREACH_HUSHED) or flags.get("echo_ward_silenced"):
            tail += " Prepared chips stay available; you can also describe a quieter scheme in free text."
        return tail
    if cls == "fighter":
        return (
            "You lean on the warmed stone where steel already rang — pilgrims trust the crossing because "
            "your guard is visible, not hidden."
        )
    if cls == "cleric":
        return (
            "You murmur a pilgrim blessing over the wet chalk — duty steadies the chain more than another sermon."
        )
    if cls == "wizard":
        return (
            "You chalk three runes under the ferry lip — proof for yourself that the nest's echo stayed asleep."
        )
    return (
        "You pace the stones once — the crossing holds because someone living still cares to watch it."
    )


def try_report_silt_breach_at_caldus(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != SHRINE or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_report_pending(flags):
        return None
    folded = _folded(action)
    if "caldus" not in folded:
        return None
    if not re.search(
        r"\b(?:breach\w*|ferry\w*|kobold\w*|silt\w*|quell\w*|quiet\w*|hush\w*|tunnel\w*|"
        r"report\w*|crossing\w*|chain\w*|nest\w*|claw\w*|utich\w*|ztiš\w*|ztis\w*|"
        r"utiš\w*|utis\w*|ohlás\w*|ohlas\w*|hlás\w*|hlas\w*|bezpeč\w*|bezpec\w*|"
        r"klid\w*|tich\w*|průlom\w*|prulom\w*|přívoz\w*|privoz\w*|řetěz\w*|retez\w*|"
        r"dráp\w*|drap\w*)\b",
        folded,
    ):
        return None

    flags[FLAG_BREACH_REPORTED] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_BREACH_REPORTED)
    events = [
        "Caldus writes how the real claws under the ferry stones slept after the gossip chalk burned.",
        _breach_path_tail(flags),
        "He asks you to stand one honest watch at the crossing — pilgrims read fear in empty chains.",
    ]
    xp_events, _, _ = grant_idempotent_story_xp(
        character,
        REPORT_XP,
        FLAG_STORY_XP_REPORT,
        engine._level_up,
        f"You gain {REPORT_XP} XP for telling Caldus the ferry is quiet.",
    )
    events.extend(xp_events)
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_quiet_ferry_standing(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not ferry_standing_pending(flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(watch\w*|guard\w*|stand\w*|patrol\w*|keep\w*|vigil\w*|hlíd\w*|hlid\w*|"
        r"střež\w*|strez\w*|ohlíd\w*|ohlid\w*|pohlíd\w*|pohlid\w*|drž\w*|drz\w*|"
        r"crossing\w*|ferry\w*|chain\w*|přechod\w*|prechod\w*|poutník\w*|poutnik\w*)\b",
        folded,
    ):
        return None
    flags[FLAG_FERRY_STANDING] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_FERRY_STANDING)
    events = [
        "You hold the ferry stones until a pilgrim bell passes without clutching the rail.",
        _class_ferry_standing_line(character, flags),
    ]
    if (character.level or 1) >= 4:
        events.append(
            "The campaign stays open — keep using prepared chips or describe a class-shaped approach "
            "in free text; the engine will resolve it."
        )
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_sting_ferry_rumormonger(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    """L5 class-shaped beat — rogues weaponize the ferry grease read; skill check moves coin and rumor heat."""
    if character.location != MARKET or character.in_combat:
        return None
    flags = character.quest_flags
    if not ferry_rumormonger_pending(flags):
        return None
    folded = _folded(action)
    if not _is_rumormonger_action(folded):
        return None

    skill, dc = _rumormonger_skill_dc(character, flags, folded)
    roll, success, detail = engine.skill_check(character, skill, dc)
    skill_facts = {
        "skill": skill,
        "dc": dc,
        "total": roll.total,
        "success": success,
        "challenge_id": "waterway_ferry_rumormonger_sting",
    }
    events = [
        f"{skill} check: {roll.total} vs DC {dc} — {'success' if success else 'failure'}.{detail}",
    ]
    if not success:
        events.append(
            "The hawker ducks behind Nib's boards — you still know the grease scrape from the ferry watch; try again."
        )
        return TurnResult(
            action,
            events,
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )

    flags[FLAG_RUMORMONGER_STUNG] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_RUMORMONGER_STUNG)
    character.gold = int(getattr(character, "gold", 0) or 0) + STING_GP

    cls = (character.character_class or "").casefold()
    level = int(character.level or 1)
    if cls == "rogue" and level >= 5:
        events.append(
            "Your Expertise doubles the tell — wet chalk on his cuff matches the third ferry link you memorized. "
            f"Nib confiscates the rumor coin ({STING_GP} gp) and runners stop selling fake claw fright."
        )
    elif cls == "fighter":
        events.append(
            f"Steel in your voice empties his chalk tray — Nib pays you the confiscated rumor coin ({STING_GP} gp) "
            "and the fence goes cold on claw talk."
        )
    elif cls == "cleric":
        events.append(
            f"Pilgrims hear you name the lie aloud — Nib slides you {STING_GP} gp of seized rumor tax "
            "and the hawker vanishes from the fence line."
        )
    elif cls == "wizard":
        events.append(
            f"You chalk the false grease pattern beside his real smear — Nib hands you {STING_GP} gp "
            "and the fake claw stories die on the board."
        )
    else:
        events.append(
            f"The hawker folds when caught — Nib gives you {STING_GP} gp of rumor coin and the market stops "
            "taxing pilgrims with ferry claw fiction."
        )

    xp_events, _, _ = grant_idempotent_story_xp(
        character,
        STING_XP,
        FLAG_STORY_XP_STING,
        engine._level_up,
        f"You gain {STING_XP} XP for stinging the ferry rumormonger.",
    )
    events.extend(xp_events)
    events.append(
        "The brass road is closed — Lite and Normal both resolve free text through the engine."
    )
    return TurnResult(
        action,
        events,
        True,
        save_facts={"skill": skill_facts},
        costs_adventure_mana=False,
    )


def _is_invent_scheme_action(folded: str) -> bool:
    """Free-text schemes after the brass coda — not travel/rest, not bell-era chips."""
    if re.search(r"^\s*(?:travel to|rest|take a short rest|attack |cast )", folded):
        return False
    has_verb = bool(
        re.search(
            r"\b(invent|scheme|trace|track|case|tail|follow|map|sniff|read|study|"
            r"vymysl\w*|plán|plan|vystop\w*|sleduj)\b",
            folded,
        )
    )
    has_topic = bool(
        re.search(
            r"\b(brass|chalk|smuggl|fence|grease|rumor|runner|ferry|hawker|board|"
            r"mosaz\w*|kříd\w*|krid\w*|pašer\w*|paser\w*|plot\w*|nibov\w*)\b",
            folded,
        )
    )
    return has_topic and (
        has_verb
        or re.search(
            r"\b(smuggl|runner|hawker|fence board|pašer\w*|paser\w*)\b",
            folded,
        )
    )


def _pilgrim_fear_skill_dc(character: CharacterState, flags: dict, folded: str) -> tuple[str, int]:
    """Read the player's chosen approach, independent of character class."""
    if re.search(r"\b(bluff|lie|pretend|fake|deceit|oklam)\b", folded):
        skill, dc = "Deception", 12
    elif re.search(r"\b(press|intimid|threat|demand|zastras)\w*\b", folded):
        skill, dc = "Intimidation", 13
    elif re.search(r"\b(magic|arcane|ward|echo|kouz|myst)\w*\b", folded):
        skill, dc = "Arcana", 13
    elif re.search(r"\b(religion|sacred|prayer|pilgrim|nábožen|nabozen)\w*\b", folded):
        skill, dc = "Religion", 12
    elif re.search(r"\b(persuade|reason|ask|talk|přesvědč|presvedc)\w*\b", folded):
        skill, dc = "Persuasion", 13
    else:
        skill, dc = "Insight", 14
    if flags.get(FLAG_BREACH_HUSHED) or flags.get("echo_ward_silenced"):
        dc = max(10, dc - 1)
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        dc = max(10, dc - 1)
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        dc += 1
    return skill, dc


def _invent_scheme_skill_dc(character: CharacterState, flags: dict, folded: str) -> tuple[str, int]:
    level = int(character.level or 1)
    if re.search(r"\b(stealth|tail|shadow|sneak|stalk|hide|plíž|pliz)\b", folded):
        skill, dc = "Stealth", 12 if level >= 5 else 14
    elif re.search(r"\b(intimidat|threat|press|demand|zastras)\w*\b", folded):
        skill, dc = "Intimidation", 13
    elif re.search(r"\b(insight|read|notice|understand|vním|odhad)\w*\b", folded):
        skill, dc = "Insight", 13
    elif re.search(r"\b(arcana|arcane|magic|rune|glyph|kouz|myst)\w*\b", folded):
        skill, dc = "Arcana", 14
    elif re.search(r"\b(investigation|investigat|trace|case|study|map|track|prozkoum)\w*\b", folded):
        skill, dc = "Investigation", 14
    else:
        skill, dc = "Investigation", 14
    if flags.get(FLAG_BREACH_HUSHED) or flags.get("echo_ward_silenced"):
        dc = max(10, dc - 1)
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        dc = max(10, dc - 1)
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        dc += 1
    if flags.get("waterway_market_fence_line_heard"):
        dc = max(10, dc - 1)
    if flags.get(FLAG_PILGRIM_FEAR_NAMED):
        dc = max(10, dc - 1)
    return skill, dc


def try_invent_post_brass_scheme(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    """One-shot post-coda invent — free text maps to a class skill in the existing market world."""
    if character.in_combat:
        return None
    flags = character.quest_flags
    if not waterway_brass_road_closed(flags) or flags.get(FLAG_INVENT_SCHEME_DONE):
        return None
    if character.location not in {MARKET, SHRINE}:
        return None
    folded = _folded(action)
    if not _is_invent_scheme_action(folded):
        return None

    skill, dc = _invent_scheme_skill_dc(character, flags, folded)
    roll, success, detail = engine.skill_check(character, skill, dc)
    skill_facts = {
        "skill": skill,
        "dc": dc,
        "total": roll.total,
        "success": success,
        "challenge_id": "waterway_brass_invent_scheme",
    }
    events = [
        f"{skill} check: {roll.total} vs DC {dc} — {'success' if success else 'failure'}.{detail}",
    ]
    if not success:
        events.append(
            "The wet chalk trail frays behind Nib's boards — your ferry read still matters; try another angle."
        )
        return TurnResult(
            action,
            events,
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )

    flags[FLAG_INVENT_SCHEME_DONE] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_INVENT_SCHEME_DONE)
    character.gold = int(getattr(character, "gold", 0) or 0) + INVENT_SCHEME_GP
    cls = (character.character_class or "").casefold()
    if cls == "rogue":
        events.append(
            "Your grease read maps the runner cache under the third fence nail — Nib slides you "
            f"{INVENT_SCHEME_GP} gp hush coin and names which lantern path they use after dark."
        )
    else:
        events.append(
            f"You tie the brass chalk smear to a repeat runner — Nib pays {INVENT_SCHEME_GP} gp to keep "
            "the fence quiet and points you at the lantern path they use after dark."
        )
    xp_events, _, _ = grant_idempotent_story_xp(
        character,
        INVENT_SCHEME_XP,
        FLAG_STORY_XP_INVENT,
        engine._level_up,
        f"You gain {INVENT_SCHEME_XP} XP for casing the brass chalk trail.",
    )
    events.extend(xp_events)
    events.append(
        "Invent your next move still holds — travel chips stay honest, or keep describing schemes in free text."
    )
    return TurnResult(
        action,
        events,
        True,
        save_facts={"skill": skill_facts},
        costs_adventure_mana=False,
    )


def _is_post_brass_creative_market(folded: str) -> bool:
    if _is_invent_scheme_action(folded):
        return True
    if re.search(
        r"\b(listen|overhear|eavesdrop|gossip|rumor|whisper|naslouch\w*|poslouch\w*)\b",
        folded,
    ) and re.search(
        r"\b(nib|niba|fence|stall|market|runner|chalk|brass|board|plot\w*|kříd\w*|krid\w*|mosaz\w*)\b",
        folded,
    ):
        return True
    return bool(
        re.search(r"\b(case|tail|watch|shadow|lean|press|prohled\w*|prohléd\w*)\b", folded)
        and re.search(r"\b(nib|niba|fence|runner|stall|board|plot\w*)\b", folded)
    )


def _is_post_brass_creative_river(folded: str) -> bool:
    if not re.search(
        r"\b(search|scout|listen|track|watch|study|investigate|probe|scan|"
        r"prohled\w*|prohléd\w*|prozkoum\w*|naslouch\w*|poslouch\w*|sleduj)\b",
        folded,
    ):
        return False
    return bool(
        re.search(
            r"\b(river|water|ferry|chain|silt|brass|buyer|runner|fence|smuggl|chalk|gossip|hawker|"
            r"řek\w*|rek\w*|přívoz\w*|privoz\w*|kup(?:ec|ci|ců|cu|cům|cum|ce)|mosaz\w*|běžc\w*|bezc\w*)\b",
            folded,
        )
    )


def _is_post_brass_creative_mara(folded: str) -> bool:
    if not re.search(r"\b(mara|mary|pilgrim|poutník\w*|poutnik\w*|shrine|svatyn\w*|ferry|přívoz\w*|privoz\w*)\b", folded):
        return False
    return bool(re.search(
        r"\b(ask|what|fear|fright|dread|still|whisper|worry|zeptej\w*|pt\w*|strach\w*|boj\w*|obav\w*|děs\w*|des\w*|pořád|porad)\b",
        folded,
    ))


def post_brass_market_read_matches(text: str) -> bool:
    """Repeatable fence read phrasing after the invent one-shot — open-intent gate."""
    folded = _folded(text)
    if _is_invent_scheme_action(folded):
        return False
    return _is_post_brass_creative_market(folded)


def post_brass_river_read_matches(text: str) -> bool:
    """Repeatable river read phrasing after brass-road closure — open-intent gate."""
    return _is_post_brass_creative_river(_folded(text))


def try_post_brass_creative_intent(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    """Repeatable free text after the brass coda — skill checks, not one-shot flags."""
    if character.in_combat:
        return None
    flags = character.quest_flags
    if breach_needs_scout(flags):
        return None
    if not waterway_brass_road_closed(flags):
        return None
    folded = _folded(action)
    if re.search(r"^\s*(?:travel to|take a short rest|attack |cast )", folded):
        return None

    if character.location == RIVER and _is_post_brass_creative_river(folded):
        skill = "Investigation"
        if re.search(
            r"\b(listen|watch|track|scout|naslouch\w*|poslouch\w*|sleduj)\b",
            folded,
        ):
            skill = (
                "Perception"
                if re.search(r"\b(listen|watch|naslouch\w*|poslouch\w*)\b", folded)
                else "Survival"
            )
        dc = 12
        if flags.get(FLAG_INVENT_SCHEME_DONE):
            dc -= 1
        if flags.get(FLAG_PILGRIM_FEAR_NAMED):
            dc -= 1
        if flags.get(FLAG_POST_BRASS_FENCE_CASED):
            dc -= 1
        if flags.get(FLAG_BREACH_HUSHED) or flags.get("echo_ward_silenced"):
            dc = max(10, dc - 1)
        roll, success, detail = engine.skill_check(character, skill, dc)
        skill_facts = {
            "skill": skill,
            "dc": dc,
            "total": roll.total,
            "success": success,
            "challenge_id": "waterway_post_brass_river_read",
        }
        if not success:
            if flags.get(FLAG_POST_BRASS_BUYERS_READ):
                if flags.get(FLAG_FERRY_LANTERN_HUNG):
                    fail_line = (
                        "Black water stays quiet — leftover buyers already quit, "
                        "and the hung ferry lantern still holds."
                    )
                elif flags.get(FLAG_FERRY_LANTERN_REFUSED):
                    fail_line = (
                        "Black water stays quiet — leftover buyers already quit, "
                        "and the snapped ferry hook stays dark."
                    )
                else:
                    fail_line = (
                        "Black water stays quiet — leftover buyers already quit; "
                        "the snapped lantern hook still marks where runners left."
                    )
            elif flags.get(FLAG_PILGRIM_FEAR_NAMED):
                fail_line = (
                    "Black water hides who still trades brass — try another angle at the crossing."
                )
            else:
                fail_line = (
                    "Black water hides who still trades brass — try another angle or ask Mara what pilgrims fear."
                )
            return TurnResult(
                action,
                [
                    f"{skill} check: {roll.total} vs DC {dc} — failure.{detail}",
                    fail_line,
                ],
                True,
                save_facts={"skill": skill_facts},
                costs_adventure_mana=False,
            )
        events = [
            f"{skill} check: {roll.total} vs DC {dc} — success.{detail}",
            "No fresh buyers — only silted hoof-prints and a snapped ferry lantern hook where runners quit after "
            "Caldus burned the gossip chalk.",
            "The brass road stays closed; you still own travel chips and every honest scheme in free text.",
        ]
        if flags.get(FLAG_FERRY_LANTERN_HUNG):
            events[1] = (
                "No fresh buyers — a quiet lantern already hangs on the snapped ferry hook, "
                "and empty chains read as empty."
            )
        elif flags.get(FLAG_FERRY_LANTERN_REFUSED):
            events[1] = (
                "No fresh buyers — the snapped ferry hook stays dark after you left the lantern unlit."
            )
        if not flags.get(FLAG_POST_BRASS_BUYERS_READ):
            flags[FLAG_POST_BRASS_BUYERS_READ] = True
            from app.campaign_facts import record_fact_for_quest_flag

            record_fact_for_quest_flag(character, FLAG_POST_BRASS_BUYERS_READ)
            events.append(
                "You already searched the quiet ferry chain — leftover buyers quit, and the snapped lantern "
                "hook still marks where runners left."
            )
        return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)

    if character.location in {MARKET, SHRINE} and _is_post_brass_creative_market(folded):
        # One-shot invent scheme owns the first brass-coda casing beat; repeatable reads come after.
        if not flags.get(FLAG_INVENT_SCHEME_DONE) and _is_invent_scheme_action(folded):
            return None
        skill, dc = _invent_scheme_skill_dc(character, flags, folded)
        if re.search(r"\b(listen|overhear|eavesdrop|gossip|rumor|whisper)\b", folded):
            skill = "Insight" if skill == "Investigation" else skill
        roll, success, detail = engine.skill_check(character, skill, dc)
        skill_facts = {
            "skill": skill,
            "dc": dc,
            "total": roll.total,
            "success": success,
            "challenge_id": "waterway_post_brass_market_read",
        }
        if not success:
            return TurnResult(
                action,
                [
                    f"{skill} check: {roll.total} vs DC {dc} — failure.{detail}",
                    "Runners still duck when you lean too obvious — invent a quieter read on Nib's fence.",
                ],
                True,
                save_facts={"skill": skill_facts},
                costs_adventure_mana=False,
            )
        events = [
            f"{skill} check: {roll.total} vs DC {dc} — success.{detail}",
            "Nib's board only carries pilgrim fear now — no brass moving, just wet chalk ghosts and honest ferry watch.",
        ]
        if not flags.get(FLAG_POST_BRASS_FENCE_CASED):
            flags[FLAG_POST_BRASS_FENCE_CASED] = True
            from app.campaign_facts import record_fact_for_quest_flag

            record_fact_for_quest_flag(character, FLAG_POST_BRASS_FENCE_CASED)
            events.append(
                "You pin the lantern hook and hoof-scrape Nib still bills — stand at the Underground River "
                "and scout or listen; that read eases by one step while runners remember you cased the fence."
            )
        elif flags.get(FLAG_INVENT_SCHEME_DONE):
            events.append(
                "You already cased the runner cache; today's read still lands — travel chips stay honest, "
                "or keep inventing in free text."
            )
        else:
            events.append("Trace a tighter scheme if you want Nib's hush coin to name a lantern path.")
        return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)

    if character.location == CORRIDOR and _is_post_brass_creative_mara(folded):
        if flags.get(FLAG_PILGRIM_FEAR_NAMED):
            return TurnResult(
                action,
                [
                    "Mara already named the pilgrim fear — empty ferry chains and fence chalk pretending claws remain.",
                    "Stand at the Underground River and scout or listen; her worry eases those reads by one step.",
                ],
                False,
                costs_adventure_mana=False,
            )

        skill, dc = _pilgrim_fear_skill_dc(character, flags, folded)
        roll, success, detail = engine.skill_check(character, skill, dc)
        skill_facts = {
            "skill": skill,
            "dc": dc,
            "total": roll.total,
            "success": success,
            "challenge_id": "waterway_post_brass_mara_read",
        }
        if not success:
            return TurnResult(
                action,
                [
                    f"{skill} check: {roll.total} vs DC {dc} — failure.{detail}",
                    "Mara withholds the pilgrim worry — try asking what still frightens them on the shrine road.",
                ],
                True,
                save_facts={"skill": skill_facts},
                costs_adventure_mana=False,
            )
        flags[FLAG_PILGRIM_FEAR_NAMED] = True
        from app.campaign_facts import record_fact_for_quest_flag

        record_fact_for_quest_flag(character, FLAG_PILGRIM_FEAR_NAMED)
        events = [
            f"{skill} check: {roll.total} vs DC {dc} — success.{detail}",
            "Mara names what pilgrims still fear: empty ferry chains and fence chalk that pretends claws remain.",
            "She says Caldus sealed the real threat — at the ferry chain, scout and listen checks ease by one "
            "while pilgrims still trust empty hooks.",
        ]
        return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)

    if _is_post_brass_creative_river(folded) and character.location != RIVER:
        where = character.location or "here"
        return TurnResult(
            action,
            [
                f"Leftover brass buyers trade under the ferry chain at the Underground River — not at {where}.",
                "Travel to the Underground River on the map or chip row, then search or listen for buyers in free text.",
                "Invent your next move still holds; Lite and Normal both resolve the skill check once you stand at the crossing.",
            ],
            False,
            costs_adventure_mana=False,
        )

    return None


def post_brass_leftover_objective(flags: dict) -> dict[str, str]:
    """Keep the closed-road overlay honest to leftover reads that already landed."""
    remaining: list[str] = []
    next_location: str | None = None
    next_label: str | None = None
    if not flags.get(FLAG_PILGRIM_FEAR_NAMED):
        remaining.append("ask Mara what pilgrims still fear")
        next_location = CORRIDOR
        next_label = "Ask Mara what pilgrims still fear"
    if not flags.get(FLAG_POST_BRASS_BUYERS_READ):
        remaining.append("search the river for leftover brass buyers")
        next_location = next_location or RIVER
        next_label = next_label or "Search for leftover brass buyers"
    if not flags.get(FLAG_POST_BRASS_FENCE_CASED):
        remaining.append("case Nib's fence for leftover runner gossip")
        next_location = next_location or MARKET
        next_label = next_label or "Case Nib's fence for runner gossip"
    if remaining:
        if len(remaining) == 1:
            joined = remaining[0]
        else:
            joined = ", ".join(remaining[:-1]) + ", or " + remaining[-1]
        hint = (
            f"The brass smuggler arc is done — {joined} in free text. "
            "Lite and Normal both resolve free text through the engine."
        )
    elif ferry_lantern_pending(flags):
        return ferry_lantern_objective(flags)
    elif flags.get(FLAG_FERRY_LANTERN_REFUSED):
        hint = (
            "Empty ferry chains still worry pilgrims after you left the lantern unlit. "
            "Travel chips stay honest; Lite and Normal both resolve free text through the engine."
        )
    else:
        hint = (
            "The ferry lantern holds. Travel chips stay honest; Lite and Normal both "
            "resolve free text through the engine."
        )
    objective = {
        "objective_label": next_label or "The brass road is closed",
        "objective_hint": hint,
    }
    if next_location:
        objective["objective_location"] = next_location
    return objective


def leftover_post_brass_complete(flags: dict) -> bool:
    return bool(
        flags.get(FLAG_INVENT_SCHEME_DONE)
        and flags.get(FLAG_PILGRIM_FEAR_NAMED)
        and flags.get(FLAG_POST_BRASS_FENCE_CASED)
        and flags.get(FLAG_POST_BRASS_BUYERS_READ)
    )


def ferry_lantern_pending(flags: dict) -> bool:
    return bool(
        leftover_post_brass_complete(flags)
        and not flags.get(FLAG_FERRY_LANTERN_HUNG)
        and not flags.get(FLAG_FERRY_LANTERN_REFUSED)
    )


def ferry_lantern_objective(flags: dict) -> dict[str, str]:
    if not flags.get(FLAG_FERRY_LANTERN_ASKED):
        hint = (
            "At the Shrine of the Forgotten, ask Caldus about the snapped ferry lantern. "
            "Then buy a lantern from Nib, or repair the hook with scrap at the river."
        )
        location = SHRINE
    elif flags.get(FLAG_FERRY_LANTERN_BOUGHT):
        hint = (
            "At the Underground River, hang Nib's ferry lantern on the snapped hook. "
            "Survival or Athletics can still repair scrap if the bought lamp is lost."
        )
        location = RIVER
    else:
        hint = (
            "Buy a ferry lantern from Nib at the Goblin Market, or repair the snapped hook "
            "with scrap at the Underground River. Refusing leaves pilgrims fearing empty chains."
        )
        location = MARKET
    return {
        "objective_label": "Hang a lantern on the quiet ferry",
        "objective_hint": hint,
        "objective_location": location,
    }


def breach_payoff_gp(flags: dict) -> int:
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        return PAYOFF_QUIET
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        return PAYOFF_STEEL
    return PAYOFF_BASE


def note_breach_after_gossip_seal(character: CharacterState) -> list[str]:
    if not silt_breach_eligible(character.quest_flags):
        return []
    if character.quest_flags.get(FLAG_BREACH_KNOWN):
        return []
    character.quest_flags[FLAG_BREACH_KNOWN] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_BREACH_KNOWN)
    return [
        "Ash from the burned chalk drifts toward the ferry stones — Caldus hears kobold claws "
        "scratching silt under the crossing where rumor tax hid their nest.",
        "Objective: travel to the Underground River and scout the breach before pilgrims cross blind.",
    ]


def try_name_silt_breach_at_caldus(
    character: CharacterState,
    action: str,
    *,
    engine: "GameEngine | None" = None,
) -> TurnResult | None:
    """Retroactive naming for saves that sealed gossip before breach shipped."""
    if character.location != SHRINE or character.in_combat:
        return None
    if not breach_needs_caldus_naming(character.quest_flags):
        return None
    folded = _folded(action)
    if "caldus" not in folded:
        return None
    if not re.search(
        r"\b(?:breach\w*|ferry\w*|kobold\w*|silt\w*|claw\w*|threat\w*|danger\w*|"
        r"scratch\w*|nest\w*|crossing\w*|real\w*|hrozb\w*|nebezpeč\w*|nebezpec\w*|"
        r"probud\w*|přívoz\w*|privoz\w*|řetěz\w*|retez\w*|drápk?\w*|drapk?\w*|"
        r"průlom\w*|prulom\w*)\b",
        folded,
    ):
        return None
    character.quest_flags[FLAG_BREACH_KNOWN] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_BREACH_KNOWN)
    events = [
        "Caldus admits the burned chalk stirred a kobold nest under the ferry stones — "
        "pilgrims still cross while claws rake the silt.",
        "Scout the breach at the Underground River before the crossing claims another rumor victim.",
    ]
    if character.quest_flags.get("echo_ward_silenced"):
        events.append(
            "He notes your crypt silence — hush may work where steel would flood the tunnels."
        )
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_mara_brief_silt_breach(character: CharacterState, action: str) -> TurnResult | None:
    if character.location != CORRIDOR or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_BREACH_KNOWN) or flags.get(FLAG_MARA_BRIEFED):
        return None
    if flags.get(FLAG_BREACH_COMPLETE):
        return None
    folded = _folded(action)
    if not re.search(r"\b(mara|ferry|breach|kobold|silt|claw|crossing)\b", folded):
        return None
    flags[FLAG_MARA_BRIEFED] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_MARA_BRIEFED)
    events = [
        "Mara traces wet claw marks along the chain stones — kobolds dug behind the gossip board "
        "while Nib sold fence chalk.",
        "She marks which ferry link still hides their tunnel mouth; your next river scout should read easier.",
    ]
    if flags.get("waterway_pilgrim_watch_complete"):
        events.append("Your pilgrim watch already logged runner gossip — she folds that into her chalk map.")
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_scout_silt_breach(engine: "GameEngine", character: CharacterState, action: str) -> TurnResult | None:
    if character.location != RIVER or character.in_combat:
        return None
    if not breach_needs_scout(character.quest_flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(scout\w*|listen\w*|search\w*|inspect\w*|study\w*|examine\w*|"
        r"prohledej\w*|prohlédn\w*|prohledn\w*|prozkoum\w*|poslouch\w*|naslouch\w*|"
        r"zkoum\w*|hled\w*)\b",
        folded,
    ):
        return None
    if not re.search(
        r"\b(?:breach\w*|ferry\w*|chain\w*|kobold\w*|silt\w*|claw\w*|nest\w*|"
        r"tunnel\w*|crossing\w*|přívoz\w*|privoz\w*|řetěz\w*|retez\w*|tunel\w*)\b",
        folded,
    ):
        return None
    flags = character.quest_flags
    dc = scout_breach_dc(flags)
    skill = scout_breach_skill(flags, folded, character_class=character.character_class)
    check, success, lucky = engine.skill_check(character, skill, dc)
    skill_facts = {
        "skill": skill,
        "dc": dc,
        "total": check.total,
        "success": success,
        "challenge_id": "waterway_silt_breach_scout",
    }
    if not success:
        return TurnResult(
            action,
            [
                f"{skill} check: {check.total} vs DC {dc} — failure.{lucky}",
                "Silt clouds the tunnel mouth — try again when Mara or Caldus briefed you better.",
            ],
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )
    flags[FLAG_BREACH_SCOUTED] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_BREACH_SCOUTED)
    events = [
        f"{skill} check: {check.total} vs DC {dc} — success.{lucky}",
        "Under the ferry chain you find a silt tunnel — kobolds hiss over shrine chalk they stole "
        "when market gossip masked their digging.",
        breach_resolution_hint(flags),
    ]
    if not breach_bargain_available(flags):
        events.append(
            "The nest will not bargain — your crypt silence still rings in their chalk-scratched ears."
        )
    if not breach_hush_available(flags):
        events.append(
            "Steel already woke this silt once — claws stay restless; stealth alone will not sleep them."
        )
    if breach_ward_available(flags):
        events.append(
            "Your bound echo warning can ward the mouth if Religion still answers at the ferry stones."
        )
    return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)


def _spawn_kobolds(character: CharacterState, *, ambush: bool, engine) -> tuple[object, list[str]]:
    from .story_beat_common import begin_story_combat

    lead = (
        "Kobolds burst from the silt tunnel under the ferry chain — the burned chalk woke their nest!"
        if ambush
        else "Kobolds rake the tunnel mouth with rusted picks over stolen shrine chalk."
    )
    return begin_story_combat(
        character,
        template=KOBOID_TEMPLATE,
        engaged_flag=FLAG_BREACH_FIGHT_ENGAGED,
        lead=lead,
        engine=engine,
    )


def try_reject_blocked_breach_resolution(
    character: CharacterState, action: str
) -> TurnResult | None:
    """Typed bargain/hush must clarify when Echo outcomes removed those paths."""
    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags):
        return None
    folded = _folded(action)
    bargain = re.search(
        r"\b(deal|negotiate|persuade|bargain|přesvědč|presvedc)\b",
        folded,
    )
    if bargain and not re.search(r"\b(pay|attack|fight|hush|stealth|hide)\b", folded):
        if not breach_bargain_available(flags):
            return TurnResult(
                action,
                [
                    "The nest will not bargain — your crypt silence still rings in their chalk-scratched ears.",
                    breach_resolution_hint(flags),
                ],
                False,
                costs_adventure_mana=False,
            )
    hush = re.search(
        r"\b(hush|quiet|stealth|hide|sneak|mute|tiše|tise|plíž|pliz)\b",
        folded,
    )
    if hush and not breach_hush_available(flags):
        return TurnResult(
            action,
            [
                "Steel already woke this silt once — claws stay restless; stealth alone will not sleep them.",
                breach_resolution_hint(flags),
            ],
            False,
            costs_adventure_mana=False,
        )
    return None


def try_fight_silt_breach(character: CharacterState, action: str, engine) -> tuple[TurnResult, object | None] | None:
    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags):
        return None
    folded = _folded(action)
    if not re.search(r"\b(attack\w*|fight\w*|strike\w*|stab\w*|kill\w*|zaútoč\w*|zautoc\w*|boju\w*|udeř\w*|uder\w*)\b", folded):
        return None
    if "kobold" not in folded and "breach" not in folded and "tunnel" not in folded and "scavenger" not in folded:
        folded = _folded(action + " kobold breach")
    monster, events = _spawn_kobolds(character, ambush=False, engine=engine)
    return TurnResult(action, events, True, costs_adventure_mana=False), monster


def try_deal_silt_breach(engine: "GameEngine", character: CharacterState, action: str) -> TurnResult | None:
    from .story_beat_common import one_shot_skill_check

    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags) or not breach_bargain_available(flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(deal\w*|negotiate\w*|persuade\w*|bargain\w*|vyjedn\w*|domluv\w*|dohodn\w*|"
        r"usmlouv\w*|přesvědč\w*|presvedc\w*|přemluv\w*|premluv\w*)\b",
        folded,
    ):
        return None
    if re.search(
        r"\b(pay\w*|zapla\w*|attack\w*|fight\w*|zaútoč\w*|zautoc\w*|boju\w*|hush\w*|"
        r"quiet\w*|stealth\w*|hide\w*|usp\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*|plíž\w*|pliz\w*)\b",
        folded,
    ):
        return None
    dc = persuade_breach_dc(flags)
    share = CACHE_GP // 2
    result = one_shot_skill_check(
        engine,
        character,
        action,
        skill="Persuasion",
        dc=dc,
        challenge_id="waterway_silt_breach_deal",
        fail_flag=FLAG_BREACH_DEAL_FAILED,
        already_failed_lines=[
            "The kobolds already refused your words — coin, hush, or steel remain.",
        ],
        failure_lines=[
            "Claws tighten on the stolen chalk. Coin, stealth, or steel may still move them.",
        ],
        success_lines=[
            "You trade quiet crossing rights for scrap brass — the kobolds melt deeper under the ferry.",
            f"You gain {share} gp from their silt hoard.",
        ],
    )
    skill = (result.save_facts or {}).get("skill") or {}
    if skill.get("success"):
        flags[FLAG_BREACH_DEAL] = True
        character.gold = int(getattr(character, "gold", 0) or 0) + share
        events = list(result.events)
        events.extend(_complete_breach(character, engine._level_up, path="deal"))
        return TurnResult(action, events, True, save_facts=result.save_facts, costs_adventure_mana=False)
    return result


def try_pay_silt_breach(character: CharacterState, action: str, level_up) -> TurnResult | None:
    from .story_beat_common import quote_or_pay_gold

    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags):
        return None
    cost = breach_payoff_gp(flags)
    result = quote_or_pay_gold(
        character,
        action,
        cost=cost,
        quote_line=f"The kobolds want {cost} gp to abandon the tunnel. Say you pay if you agree.",
        paid_events=[
            f"You count out {cost} gp. The kobolds drag stolen chalk deeper — the ferry chain stops rattling.",
        ],
        subjects=("kobold", "breach", "ferry", "silt", "tunnel"),
    )
    if result is None:
        return None
    if not result.state_changed:
        return result
    flags[FLAG_BREACH_PAID] = True
    events = list(result.events)
    events.extend(_complete_breach(character, level_up, path="paid"))
    return TurnResult(action, events, True, costs_adventure_mana=False)


def _has_echo_warning_charm(character: CharacterState) -> bool:
    inv = {str(i).casefold() for i in (character.inventory or [])}
    return "echo warning charm" in inv


def ward_breach_dc(character: CharacterState, flags: dict) -> int:
    dc = 12
    if _has_echo_warning_charm(character):
        dc -= 2
    if flags.get(FLAG_MARA_BRIEFED):
        dc -= 1
    return max(9, dc)


def try_ward_silt_breach(engine: "GameEngine", character: CharacterState, action: str) -> TurnResult | None:
    """Echo-bound memory — Religion ward completes the breach without coin or kobold parley."""
    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags) or not breach_ward_available(flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(bind\w*|ward\w*|seal\w*|commune\w*|lay\w*|hallow\w*|zavěs\w*|zaves\w*|"
        r"sváz\w*|svaz\w*|přiváž\w*|privaz\w*|zapečet\w*|zapecet\w*|ochran\w*)\b",
        folded,
    ):
        return None
    if not re.search(
        r"\b(?:breach\w*|ferry\w*|kobold\w*|silt\w*|tunnel\w*|chain\w*|nest\w*|crossing\w*|"
        r"ward\w*|echo\w*|ozvě\w*|ozve\w*|průlom\w*|tunel\w*|přívoz\w*|privoz\w*)\b",
        folded,
    ):
        return None
    if re.search(
        r"\b(attack\w*|fight\w*|pay\w*|zapla\w*|bribe\w*|negotiate\w*|vyjedn\w*|"
        r"domluv\w*|dohodn\w*|hush\w*|quiet\w*|stealth\w*|hide\w*|usp\w*|ztiš\w*|"
        r"ztis\w*|utiš\w*|utis\w*|plíž\w*|pliz\w*)\b",
        folded,
    ):
        return None
    dc = ward_breach_dc(character, flags)
    check, success, lucky = engine.skill_check(character, "Religion", dc)
    skill_facts = {
        "skill": "Religion",
        "dc": dc,
        "total": check.total,
        "success": success,
        "challenge_id": "waterway_silt_breach_ward",
    }
    if not success:
        return TurnResult(
            action,
            [
                f"Religion check: {check.total} vs DC {dc} — failure.{lucky}",
                "The bound warning slips on wet chalk — coin, stealth, or steel must still move the nest.",
            ],
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )
    flags[FLAG_BREACH_WARDED] = True
    flags[FLAG_BREACH_HUSHED] = True
    flags[FLAG_FERRY_HEAT_SOFTENED] = True
    ward_gp = CACHE_GP // 2
    character.gold = int(getattr(character, "gold", 0) or 0) + ward_gp
    events = [
        f"Religion check: {check.total} vs DC {dc} — success.{lucky}",
        "You lash the echo ward onto the chain link — kobolds drag stolen chalk deeper without a claw finding stone.",
        f"Warded brass flakes yield {ward_gp} gp from the settling silt.",
    ]
    events.extend(_complete_breach(character, engine._level_up, path="warded"))
    return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)


def try_hush_silt_breach(engine: "GameEngine", character: CharacterState, action: str) -> TurnResult | None:
    if character.location != RIVER or character.in_combat:
        return None
    flags = character.quest_flags
    if not breach_needs_river_resolution(flags) or not breach_hush_available(flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(hush\w*|quiet\w*|stealth\w*|hide\w*|sneak\w*|mute\w*|tiš\w*|tise\w*|"
        r"plíž\w*|pliz\w*|usp\w*|ztiš\w*|ztis\w*|utiš\w*|utis\w*)\b",
        folded,
    ):
        return None
    dc = hush_breach_dc(flags)
    check, success, lucky = engine.skill_check(character, "Stealth", dc)
    skill_facts = {
        "skill": "Stealth",
        "dc": dc,
        "total": check.total,
        "success": success,
        "challenge_id": "waterway_silt_breach_hush",
    }
    if not success:
        return TurnResult(
            action,
            [
                f"Stealth check: {check.total} vs DC {dc} — failure.{lucky}",
                "A chain link squeals — kobolds stir. Deal, pay, or fight before pilgrims arrive.",
            ],
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )
    flags[FLAG_BREACH_HUSHED] = True
    flags[FLAG_FERRY_HEAT_SOFTENED] = True
    events = [
        f"Stealth check: {check.total} vs DC {dc} — success.{lucky}",
        "You drag chalk dust over the tunnel mouth and lash the chain — kobolds nest in silence again.",
        "Ferry crossings run cooler until another brass rumor stirs the silt.",
    ]
    if flags.get("echo_ward_silenced"):
        events.append("Crypt-quiet steps let you hush the nest without a single claw finding your heel.")
    events.extend(_complete_breach(character, engine._level_up, path="hushed"))
    return TurnResult(action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False)


def note_breach_fight_victory(
    character: CharacterState, defeated_key: str | None, level_up
) -> list[str]:
    flags = character.quest_flags
    if character.location != RIVER or not flags.get(FLAG_BREACH_FIGHT_ENGAGED):
        return []
    if defeated_key != KOBOID_TEMPLATE:
        return []
    flags.pop(FLAG_BREACH_FIGHT_ENGAGED, None)
    flags[FLAG_BREACH_FOUGHT] = True
    character.gold = int(getattr(character, "gold", 0) or 0) + CACHE_GP
    events = [
        "The kobold nest breaks — stolen shrine chalk spills into the black water.",
        f"You gain {CACHE_GP} gp from their silt cache.",
    ]
    events.extend(_complete_breach(character, level_up, path="fought"))
    return events


def note_breach_fight_fled(character: CharacterState) -> list[str]:
    if not character.quest_flags.get(FLAG_BREACH_FIGHT_ENGAGED):
        return []
    character.quest_flags.pop(FLAG_BREACH_FIGHT_ENGAGED, None)
    return [
        (
            "You break from the ferry chain. The silt tunnel still breathes — return with words, coin, or steel."
            if not breach_hush_available(character.quest_flags)
            else "You break from the ferry chain. The silt tunnel still breathes — return with words, coin, hush, or steel."
        )
    ]


def _complete_breach(character: CharacterState, level_up, *, path: str) -> list[str]:
    flags = character.quest_flags
    if flags.get(FLAG_BREACH_COMPLETE):
        return []
    flags[FLAG_BREACH_COMPLETE] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_BREACH_COMPLETE)
    for path_flag in (
        FLAG_BREACH_DEAL,
        FLAG_BREACH_PAID,
        FLAG_BREACH_HUSHED,
        FLAG_BREACH_FOUGHT,
        FLAG_BREACH_WARDED,
    ):
        if flags.get(path_flag):
            record_fact_for_quest_flag(character, path_flag)
    if flags.get(FLAG_BREACH_HUSHED):
        flags[FLAG_FERRY_HEAT_SOFTENED] = True
    events, _, _ = grant_idempotent_story_xp(
        character,
        BREACH_XP,
        FLAG_STORY_XP,
        level_up,
        f"You gain {BREACH_XP} XP for quelling the ferry silt breach ({path}).",
    )
    events.append(
        "The Underground River ferry stones go still — Caldus can tell pilgrims the real threat slept."
    )
    return events


_LANTERN_OBJECT = re.compile(
    r"\b(lantern|lamp|lucern\w*|ferry hook|snapped hook|hák|hak)\b"
)
_LANTERN_BUY_VERBS = ("buy", "purchase", "pay", "koupit", "koup", "kup")
_LANTERN_HANG_VERBS = (
    "hang",
    "lash",
    "repair",
    "fix",
    "light",
    "zavesit",
    "zavěsit",
    "zaves",
    "zavěs",
    "opravit",
)
_LANTERN_ASK_VERBS = (
    "ask",
    "tell",
    "speak",
    "talk",
    "zeptat",
    "zeptej",
    "ptát",
    "ptat",
    "říct",
    "rict",
    "řeknu",
    "reknu",
    "řekni",
    "rekni",
)


def _mentions_lantern(folded: str) -> bool:
    return bool(_LANTERN_OBJECT.search(folded))


def _has_any_verb(folded: str, verbs: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(verb)}\w*\b", folded) for verb in verbs)


def _lantern_hop_refused(folded: str) -> bool:
    """True when the player refuses the lantern hop, not a single buy/hang verb."""
    from .intent import _negated

    if re.search(r"\b(without a lantern|walk without|leave the hook|bez lucerny)\b", folded):
        return True
    if not _mentions_lantern(folded):
        return False
    if _has_any_verb(folded, _LANTERN_BUY_VERBS) or _has_any_verb(folded, _LANTERN_HANG_VERBS):
        return False
    if re.search(r"\b(refuse|refuses|refused|refusing|odm[ií]t\w*)\b", folded):
        return True
    if _has_any_verb(folded, _LANTERN_ASK_VERBS):
        return False
    if re.search(r"\b(nechci|nechce|don't want|dont want|do not want)\b", folded):
        return True
    return _negated(folded, ("lantern", "lamp", "lucerna", "lucernu", "lucerny"))


def try_ferry_lantern_arc(
    engine: "GameEngine", character: CharacterState, action: str
) -> TurnResult | None:
    """After leftover reads, pilgrims still fear empty chains until a lantern hangs."""
    if character.in_combat:
        return None
    flags = character.quest_flags
    if not ferry_lantern_pending(flags):
        return None
    folded = _folded(action)
    if re.search(r"^\s*(?:travel to|take a short rest|attack |cast )", folded):
        return None

    from .intent import _negated

    if _lantern_hop_refused(folded):
        flags[FLAG_FERRY_LANTERN_REFUSED] = True
        from app.campaign_facts import record_fact_for_quest_flag

        record_fact_for_quest_flag(character, FLAG_FERRY_LANTERN_REFUSED)
        return TurnResult(
            action,
            [
                "You tell Caldus pilgrims can walk the ferry without a lantern. He nods, "
                "but empty chains still make them hesitate after dark.",
            ],
            True,
            costs_adventure_mana=False,
        )

    if character.location == SHRINE and re.search(
        r"\b(caldus\w*|shrine)\b", folded
    ) and re.search(r"\b(lantern|hook|snapped|empty chains|lucern\w*|hak|hák)\b", folded):
        if _negated(folded, _LANTERN_ASK_VERBS) or _negated(
            folded, ("lantern", "lamp", "lucerna", "lucernu", "lucerny")
        ):
            return TurnResult(
                action,
                ["You hold back and do nothing — the game state is unchanged."],
                False,
                costs_adventure_mana=False,
            )
        if flags.get(FLAG_FERRY_LANTERN_ASKED):
            return TurnResult(
                action,
                [
                    "Caldus already named the snapped lantern — Nib can sell a lamp, "
                    "or you can repair scrap on the ferry hook.",
                ],
                False,
                costs_adventure_mana=False,
            )
        flags[FLAG_FERRY_LANTERN_ASKED] = True
        from app.campaign_facts import record_fact_for_quest_flag

        record_fact_for_quest_flag(character, FLAG_FERRY_LANTERN_ASKED)
        return TurnResult(
            action,
            [
                "Caldus names what leftover fear still is: empty ferry chains and a snapped "
                "lantern hook. Buy a lamp from Nib, repair scrap at the river, or tell him "
                "pilgrims can walk without it.",
            ],
            True,
            costs_adventure_mana=False,
        )

    if character.location == MARKET and re.search(
        r"\b(buy|purchase|pay|koup\w*|kup\w*)\b", folded
    ) and re.search(r"\b(lantern|lamp|lucern\w*)\b", folded):
        if _negated(folded, _LANTERN_BUY_VERBS) or _negated(
            folded, ("lantern", "lamp", "lucerna", "lucernu", "lucerny")
        ):
            return TurnResult(
                action,
                ["You hold back and do nothing — the game state is unchanged."],
                False,
                costs_adventure_mana=False,
            )
        if flags.get(FLAG_FERRY_LANTERN_BOUGHT):
            return TurnResult(
                action,
                ["Nib already sold you a ferry lantern — hang it on the river hook."],
                False,
                costs_adventure_mana=False,
            )
        gold = int(getattr(character, "gold", 0) or 0)
        if gold < LANTERN_GP:
            return TurnResult(
                action,
                [
                    f"Nib wants {LANTERN_GP} gp for a ferry lantern. Repair the snapped hook "
                    "with scrap at the river if you cannot pay.",
                ],
                False,
                costs_adventure_mana=False,
            )
        character.gold = gold - LANTERN_GP
        from .equipment import add_carried_item

        add_carried_item(character, LANTERN_ITEM)
        flags[FLAG_FERRY_LANTERN_BOUGHT] = True
        flags[FLAG_FERRY_LANTERN_ASKED] = True
        from app.campaign_facts import record_fact_for_quest_flag

        record_fact_for_quest_flag(character, FLAG_FERRY_LANTERN_BOUGHT)
        return TurnResult(
            action,
            [
                f"Nib wraps a squat ferry lantern and takes {LANTERN_GP} gp. "
                "Hang it on the snapped hook at the Underground River.",
            ],
            True,
            costs_adventure_mana=False,
        )

    if character.location == RIVER and re.search(
        r"\b(hang|lash|repair|fix|light|zaves\w*|zavěs\w*|opravit)\b", folded
    ) and re.search(r"\b(lantern|lamp|hook|lucern\w*|hak|hák)\b", folded):
        if _negated(folded, _LANTERN_HANG_VERBS) or _negated(
            folded, ("lantern", "lamp", "lucerna", "lucernu", "lucerny")
        ):
            return TurnResult(
                action,
                ["You hold back and do nothing — the game state is unchanged."],
                False,
                costs_adventure_mana=False,
            )
        bought = bool(flags.get(FLAG_FERRY_LANTERN_BOUGHT))
        skill = "Survival" if not bought or re.search(r"\b(scrap|repair|fix)\b", folded) else "Athletics"
        dc = 12 if bought and skill == "Athletics" else 14
        if flags.get(FLAG_PILGRIM_FEAR_NAMED):
            dc = max(10, dc - 1)
        roll, success, detail = engine.skill_check(character, skill, dc)
        skill_facts = {
            "skill": skill,
            "dc": dc,
            "total": roll.total,
            "success": success,
            "challenge_id": "waterway_ferry_lantern_hang",
        }
        if not success:
            return TurnResult(
                action,
                [
                    f"{skill} check: {roll.total} vs DC {dc} — failure.{detail}",
                    "The snapped hook slips — try another angle, or buy Nib's lantern first.",
                ],
                True,
                save_facts={"skill": skill_facts},
                costs_adventure_mana=False,
            )
        flags[FLAG_FERRY_LANTERN_HUNG] = True
        flags[FLAG_FERRY_LANTERN_ASKED] = True
        from app.campaign_facts import record_fact_for_quest_flag
        from .chapter_one_progression import grant_idempotent_story_xp
        from .equipment import remove_carried_item

        record_fact_for_quest_flag(character, FLAG_FERRY_LANTERN_HUNG)
        if bought:
            remove_carried_item(character, LANTERN_ITEM)
        events = [
            f"{skill} check: {roll.total} vs DC {dc} — success.{detail}",
            "A quiet lantern hangs on the snapped ferry hook — pilgrims can see the empty "
            "chains are empty, not hiding claws.",
        ]
        xp_events, _, _ = grant_idempotent_story_xp(
            character,
            LANTERN_XP,
            FLAG_STORY_XP_LANTERN,
            engine._level_up,
            f"You gain {LANTERN_XP} XP for hanging the quiet ferry lantern.",
        )
        events.extend(xp_events)
        return TurnResult(
            action,
            events,
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )

    return None


def try_waterway_silt_breach_arc(
    engine: "GameEngine", character: CharacterState, action: str, monster
):
    lantern = try_ferry_lantern_arc(engine, character, action)
    if lantern is not None:
        return lantern, monster
    invent = try_invent_post_brass_scheme(engine, character, action)
    if invent is not None:
        return invent, monster
    sting = try_sting_ferry_rumormonger(engine, character, action)
    if sting is not None:
        return sting, monster
    report = try_report_silt_breach_at_caldus(engine, character, action)
    if report is not None:
        return report, monster
    standing = try_quiet_ferry_standing(engine, character, action)
    if standing is not None:
        return standing, monster
    named = try_name_silt_breach_at_caldus(character, action, engine=engine)
    if named is not None:
        return named, monster
    mara = try_mara_brief_silt_breach(character, action)
    if mara is not None:
        return mara, monster
    scout = try_scout_silt_breach(engine, character, action)
    if scout is not None:
        return scout, monster
    ward = try_ward_silt_breach(engine, character, action)
    if ward is not None:
        return ward, monster
    deal = try_deal_silt_breach(engine, character, action)
    if deal is not None:
        return deal, monster
    hush = try_hush_silt_breach(engine, character, action)
    if hush is not None:
        return hush, monster
    pay = try_pay_silt_breach(character, action, engine._level_up)
    if pay is not None:
        return pay, monster
    fight = try_fight_silt_breach(character, action, engine)
    if fight is not None:
        return fight
    blocked = try_reject_blocked_breach_resolution(character, action)
    if blocked is not None:
        return blocked, monster
    return None


def _register_breach_combat_hook() -> None:
    from .story_beat_common import StoryCombatHook, register_story_combat_hook

    register_story_combat_hook(
        StoryCombatHook(
            engaged_flag=FLAG_BREACH_FIGHT_ENGAGED,
            location=RIVER,
            monster_key=KOBOID_TEMPLATE,
            on_flee=note_breach_fight_fled,
            on_player_defeat=lambda c: [
                "Kobolds leave you bleeding on the ferry stones. Recover, then try words, coin, hush, or steel."
            ],
            on_victory=lambda c, lu: note_breach_fight_victory(c, KOBOID_TEMPLATE, lu),
        )
    )


_register_breach_combat_hook()
