"""Green Hand / Moonbroken Landing — first post–Chapter One adventure beat.

Player label: **Green Hand** (`green_hand_*` persistence keys unchanged — see `app.campaign_display_names`).
Reuses existing travel, skill checks, combat spawn, quest flags, and campaign facts.
Chapter One moral residue changes DCs and copy; no parallel engine.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

from .models import CharacterState, TurnResult
from .social_inquiry import (
    TOLL_SUBJECT_RE,
    is_ask_price_inquiry,
    is_conditional_intent,
    is_explicit_pay_consent,
)
from .srd_chapter_one_facts import FLAG_MC_HELPED_BANDIT

if TYPE_CHECKING:
    from .service import GameEngine

LANDING = "The Moonbroken Landing"
MARKET = "The Goblin Market"
SHRINE = "The Shrine of the Forgotten"
SOFT_LEDGER = "The Soft Ledger Cut"

FLAG_QUEST_ACCEPTED = "green_hand_quest_accepted"
FLAG_QUEST_COMPLETE = "green_hand_quest_complete"
FLAG_LANDING_SURVEYED = "moonbroken_landing_surveyed"
FLAG_TOLL_PERSUADED = "green_hand_toll_persuaded"
FLAG_TOLL_INTIMIDATED = "green_hand_toll_intimidated"
FLAG_TOLL_DECEIVED = "green_hand_toll_deceived"
FLAG_TOLL_PAID = "green_hand_toll_paid"
# Victory over Rell's hired blade only — never set on fight start.
FLAG_TOLL_FOUGHT = "green_hand_toll_fought"
# Active encounter marker for the hired blade (cleared on flee/defeat without win).
FLAG_TOLL_FIGHT_ENGAGED = "green_hand_toll_fight_engaged"
FLAG_TOLL_FLED = "green_hand_toll_fled"
FLAG_TOLL_PERSUADE_FAILED = "green_hand_toll_persuade_failed"
FLAG_TOLL_BRIBE_OFFERED = "green_hand_toll_bribe_seen"
# Aftermath contact at the market (path-dependent).
FLAG_COURIER_MET = "green_hand_courier_met"
FLAG_SOFT_LEDGER_READ = "soft_ledger_cut_read"
FLAG_SOFT_LEDGER_HEAT = "soft_ledger_cut_heat"
# Soft Ledger → North Brass Yard intel (mechanical, not narrator-only).
FLAG_NORTH_YARD_KNOWN = "green_hand_north_yard_known"
FLAG_NAMED_FENCE = "green_hand_named_fence"
FLAG_CUSTOMER_RATE = "green_hand_customer_rate"
FLAG_SAFE_PASSAGE = "green_hand_safe_passage"
FLAG_PARTIAL_INTEL = "green_hand_partial_intel"
COURIER_MARK_ITEM = "Green Hand courier mark"

TOLL_GOLD_GP = 8
PERSUASION_DC_BASE = 14
PERSUASION_DC_MERCY = 11  # helped bandit at camp (FLAG_MC_HELPED_BANDIT)
PERSUASION_DC_HARD = 16  # abandoned vault prisoner
TOLL_BLADE_TEMPLATE = "bandit"


def green_hand_quest_active(flags: dict) -> bool:
    return bool(flags.get(FLAG_QUEST_ACCEPTED) and not flags.get(FLAG_QUEST_COMPLETE))


def green_hand_toll_cleared(flags: dict) -> bool:
    """True only when a resolution path finished — not merely that a fight started."""
    return bool(
        flags.get(FLAG_TOLL_PERSUADED)
        or flags.get(FLAG_TOLL_PAID)
        or flags.get(FLAG_TOLL_FOUGHT)
    )


def persuasion_dc(flags: dict) -> int:
    if flags.get(FLAG_MC_HELPED_BANDIT):
        dc = PERSUASION_DC_MERCY
    elif flags.get("mc_abandoned_prisoner"):
        dc = PERSUASION_DC_HARD
    else:
        dc = PERSUASION_DC_BASE
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        dc = max(8, dc - 2)
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        dc = max(8, dc - 1)
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        dc += 1
    return dc


def toll_gold_gp(flags: dict) -> int:
    """Gold to buy the false toll — Echo rite residue changes the quote, not narrator-only."""
    cost = TOLL_GOLD_GP
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        cost = max(5, cost - 2)
    elif flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        cost = max(6, cost - 1)
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        cost += 1
    return cost


def persuasion_dc_hint(flags: dict) -> str:
    """Short player-facing note for toll Persuasion inquire lines."""
    notes: list[str] = []
    if flags.get(FLAG_MC_HELPED_BANDIT):
        notes.append("camp mercy softens Rell")
    if flags.get("mc_abandoned_prisoner"):
        notes.append("abandoned prisoner hardens him")
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        notes.append("echo silence eases the pier")
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        notes.append("bound ward memory opens his ear")
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        notes.append("steel at the Echo Ward hardens his price")
    if not notes:
        return ""
    # Callers add the sentence-ending period after this optional parenthetical.
    # Keeping punctuation in one place prevents player-facing lines such as
    # ``(camp mercy softens Rell).. Say`` when the hint is present.
    return " (" + "; ".join(notes) + ")"


def landing_travel_unlocked(flags: dict) -> bool:
    """Landing opens after the Chapter One coda report to Caldus."""
    return bool(flags.get("caldus_warden_victory_reported"))


def _folded(action: str) -> str:
    return re.sub(r"\s+", " ", (action or "").casefold()).strip()


def _toll_social_skill(folded: str) -> str:
    from .social_inquiry import resolve_social_skill
    from .skill_challenges import social_skill_from_intent

    return resolve_social_skill(folded) or social_skill_from_intent(folded) or "Persuasion"


def preferred_landing_survey_action(character: CharacterState) -> str:
    """Chip text for the first Moonbroken survey — class-appropriate read without a second engine."""
    skills = {str(s) for s in (character.skill_proficiencies or [])}
    klass = (character.character_class or "").casefold()
    if klass == "rogue":
        if "Stealth" in skills:
            return "scout the landing from shadow for green-hand chalk"
        return "spot the green-hand chalk trail along the pier"
    if klass == "fighter":
        return "scan the pier for ambush positions"
    if klass == "cleric":
        if "Religion" in skills:
            return "read the desecrated shrine bells on the false toll"
        return "survey the landing for sacrilegious toll marks"
    if klass == "wizard":
        if "Arcana" in skills:
            return "study the arcane chalk brand on the toll booth"
        return "study the ferry chalk for stolen shrine resonance"
    if "Investigation" in skills:
        return "survey the landing for false toll marks"
    return "survey the area"


def preferred_soft_ledger_read_action(character: CharacterState) -> str:
    """Chip text for reading the Soft Ledger — class-appropriate without a second engine."""
    skills = {str(s) for s in (character.skill_proficiencies or [])}
    klass = (character.character_class or "").casefold()
    if klass == "rogue":
        if "Investigation" in skills:
            return "trace forged courier routes in the soft ledger"
        return "pick out green-hand chalk routes in the soft ledger"
    if klass == "fighter":
        return "inspect the soft ledger for ambush tells"
    if klass == "cleric":
        if "Religion" in skills:
            return "read desecrated shrine brass tallies in the soft ledger"
        return "read sacrilegious tallies in the soft ledger"
    if klass == "wizard":
        if "Arcana" in skills:
            return "study the arcane cipher in the soft ledger"
        return "study stolen shrine resonance in the soft ledger"
    return "read the soft ledger"


def preferred_landing_persuade_rell_action(character: CharacterState) -> str:
    """Default social chip at Rell — explicit intimidate/bluff/persuade in free text still wins."""
    klass = (character.character_class or "").casefold()
    if klass == "fighter":
        return "intimidate Rell to drop the false toll"
    if klass == "rogue":
        return "bluff Rell to drop the false toll"
    if klass == "cleric":
        return "persuade Rell to drop the false toll"
    if klass == "wizard":
        skills = {str(s) for s in (character.skill_proficiencies or [])}
        if "Deception" in skills:
            return "bluff Rell to drop the false toll"
        return "persuade Rell to drop the false toll"
    skills = {str(s) for s in (character.skill_proficiencies or [])}
    if "Intimidation" in skills:
        return "intimidate Rell to drop the false toll"
    if "Deception" in skills:
        return "bluff Rell to drop the false toll"
    if "Persuasion" in skills:
        return "persuade Rell to drop the false toll"
    return "persuade Rell to drop the toll"


def _soft_ledger_read_flavor_line(character: CharacterState, folded: str) -> str | None:
    preferred = _folded(preferred_soft_ledger_read_action(character))
    if folded != preferred and not any(
        token in folded
        for token in (
            "trace",
            "forged",
            "chalk",
            "ambush",
            "desecrat",
            "sacr",
            "tallies",
            "arcane",
            "cipher",
            "resonance",
            "ledger",
        )
    ):
        return None
    klass = (character.character_class or "").casefold()
    if klass == "rogue" or "trace" in folded or "forged" in folded or "chalk" in folded:
        return (
            "Forged courier entries peel first — the north brass routes were never pilgrim law."
        )
    if klass == "fighter" or "ambush" in folded:
        return (
            "Stack depth and culvert echo say three blades could rise from the ledger nook — "
            "you read with your back covered."
        )
    if klass == "cleric" or "desecrat" in folded or "sacr" in folded or "tallies" in folded:
        return (
            "Shrine brass is logged like scrap metal — the sacrilege is in the ink, not the margins."
        )
    if klass == "wizard" or "arcane" in folded or "cipher" in folded or "resonance" in folded:
        return (
            "The same chalk cipher repeats on every north route — fence magic dressed as pilgrim accounting."
        )
    return None


def _landing_survey_flavor_line(character: CharacterState, folded: str) -> str | None:
    preferred = _folded(preferred_landing_survey_action(character))
    if folded != preferred and not any(
        token in folded
        for token in (
            "scout",
            "shadow",
            "scan",
            "ambush",
            "chalk",
            "arcane",
            "desecrat",
            "sacr",
            "posvát",
            "posvat",
            "resonance",
            "brand",
        )
    ):
        return None
    klass = (character.character_class or "").casefold()
    if klass == "rogue" or "scout" in folded or "shadow" in folded:
        return (
            "From the shadows you count two hired blades behind the booth before Rell speaks."
        )
    if klass == "fighter" or "ambush" in folded or "scan" in folded:
        return (
            "You mark the booth exit and the blade in the stacks — a straight fight favors steel at the rope."
        )
    if klass == "cleric" or "desecrat" in folded or "sacr" in folded or "posvát" in folded or "posvat" in folded:
        return (
            "The cracked bells were shrine ward-seals — ringing them for coin is sacrilege Rell cannot defend in daylight."
        )
    if klass == "wizard" or "arcane" in folded or "resonance" in folded or "brand" in folded:
        return (
            "The green-hand chalk hums with stolen resonance — the toll is a fence ritual, not pilgrim law."
        )
    return None


def _echo_toll_success_tail(flags: dict) -> list[str]:
    if flags.get("echo_ward_bound") or flags.get("silt_heart_echo_memory"):
        return [
            "Rell recognizes the bound ward hum from your Echo rite — shrine quiet buys one pier without steel."
        ]
    if flags.get("echo_ward_silenced") or flags.get("silt_heart_echo_quiet"):
        return ["Crypt silence follows you — Rell will not ring false bells twice tonight."]
    if flags.get("echo_ward_fought") or flags.get("silt_heart_echo_steel"):
        return [
            "He still flinches at your steel-scarred voice — the toll breaks, but Green Hand ledgers mark you loud."
        ]
    return []


def has_courier_mark(character: CharacterState) -> bool:
    """Inventory string remains the save-compatible identity; instances stay in sync."""
    needle = COURIER_MARK_ITEM.casefold()
    if any(needle in str(item).casefold() for item in (character.inventory or [])):
        return True
    return any(
        needle in str(entry.get("name", "")).casefold()
        for entry in (character.item_instances or [])
        if isinstance(entry, dict)
    )


def _has_courier_mark(character: CharacterState) -> bool:
    return has_courier_mark(character)


def _grant_courier_mark(character: CharacterState) -> None:
    if not _has_courier_mark(character):
        character.inventory.append(COURIER_MARK_ITEM)
        from .equipment import sync_item_instances

        sync_item_instances(character)


def _is_price_inquiry(folded: str) -> bool:
    return is_ask_price_inquiry(folded, subject_re=TOLL_SUBJECT_RE)


def _is_pay_toll_consent(folded: str) -> bool:
    """True only for explicit payment consent — not bare 'gold' or price questions."""
    return is_explicit_pay_consent(folded, subject_re=TOLL_SUBJECT_RE)


def try_accept_green_hand_quest(
    character: CharacterState, action: str
) -> TurnResult | None:
    """Caldus at the shrine names the Green Hand toll after the Warden report."""
    flags = character.quest_flags
    if character.location != SHRINE or character.in_combat:
        return None
    if not flags.get("caldus_warden_victory_reported"):
        return None
    if flags.get(FLAG_QUEST_ACCEPTED) or flags.get(FLAG_QUEST_COMPLETE):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(green\s*hand|moonbroken|false\s*toll|toll\s*road|landing)\b",
        folded,
    ):
        if not (
            "caldus" in folded
            and re.search(r"\b(ask|talk|speak|what\s+next|another|quest)\b", folded)
        ):
            return None
        if not re.search(
            r"\b(stir|green|hand|moon|toll|next|continue|landing)\b", folded
        ):
            return None

    flags[FLAG_QUEST_ACCEPTED] = True
    events = [
        "Caldus lowers his voice: the Green Hand's fence road still rings false tolls "
        "at the Moonbroken Landing beyond the Goblin Market.",
        "He asks you to end that racket — persuade the collector, pay him off, or break his hold — "
        "before pilgrims mistake those bells for the shrine's again.",
        "Quest accepted: silence the false tolls at the Moonbroken Landing.",
    ]
    if flags.get("green_hand_lore") or flags.get(FLAG_MC_HELPED_BANDIT):
        events.append(
            "He adds that your earlier path through the underworld already brushes the Green Hand's brand — "
            "use what you learned."
        )
    return TurnResult(action, events, True, costs_adventure_mana=False)


def _landing_rope_state_line(flags: dict) -> str:
    if flags.get(FLAG_TOLL_INTIMIDATED):
        return (
            "The cracked bells hang slack. Rell cut them because he feared you, "
            "not because the pier trusts you."
        )
    if flags.get(FLAG_TOLL_DECEIVED):
        return (
            "The cracked bells hang slack on a courier lie. The brand in your pack "
            "still has to survive Vex's eye."
        )
    if flags.get(FLAG_TOLL_PERSUADED):
        return "The cracked bells hang slack. Rell cut the false toll after honest words."
    if flags.get(FLAG_TOLL_PAID):
        return "The cracked bells hang slack. Gold bought the quiet; the Green Hand still counts you a customer."
    if flags.get(FLAG_TOLL_FOUGHT):
        return "The cracked bells lie in the mud where you cut the rope in a fight."
    if flags.get(FLAG_TOLL_PERSUADE_FAILED):
        return "The rope still bars the pier. Rell already refused your words — gold or steel remain."
    return (
        "A rope of cracked shrine bells bars the pier — a false toll for the Green Hand, "
        "not the shrine. Rell watches from the shuttered booth."
    )


def try_inspect_landing_toll_rope(
    character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != LANDING or character.in_combat:
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(inspect|examine|study|look\s+at|prohlédni|prohledni|prozkoumej)\b",
        folded,
    ):
        return None
    if not re.search(r"\b(rope|bells?|lano|zvony?)\b", folded):
        return None
    flags = character.quest_flags
    first_look = not flags.get(FLAG_LANDING_SURVEYED)
    if first_look:
        flags[FLAG_LANDING_SURVEYED] = True
        from app.engine.persisted_save_flags import mirror_active_save_flags

        mirror_active_save_flags(character, (FLAG_LANDING_SURVEYED,))
    events = [_landing_rope_state_line(flags)]
    if first_look:
        events.append(
            "A fence named Rell watches from a shuttered booth, weighing whether you are buyer or blade."
        )
        flavor = _landing_survey_flavor_line(character, folded)
        if flavor:
            events.append(flavor)
    return TurnResult(action, events, first_look, costs_adventure_mana=False)


def try_survey_moonbroken_landing(
    character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != LANDING or character.in_combat:
        return None
    folded = _folded(action)
    if re.search(r"\b(rope|bells?|lano|zvony?)\b", folded) and re.search(
        r"\b(inspect|examine|study|look\s+at|prohlédni|prohledni)\b",
        folded,
    ):
        return None
    if not re.search(
        r"\b(survey|look\s+around|inspect|search|examine|scout|scan|spot|read|study|"
        r"prohlédni|prozkoumej|hledej|hledám|hledam)\b",
        folded,
    ):
        return None
    flags = character.quest_flags
    if flags.get(FLAG_LANDING_SURVEYED):
        return TurnResult(
            action,
            [
                "You already mapped the landing: a crooked pier, green-hand chalk, "
                "and a toll rope strung with cracked shrine bells."
            ],
            False,
            costs_adventure_mana=False,
        )
    flags[FLAG_LANDING_SURVEYED] = True
    from app.engine.persisted_save_flags import mirror_active_save_flags

    mirror_active_save_flags(character, (FLAG_LANDING_SURVEYED,))
    events = [
        "Broken moon tokens glitter in the silt. A rope of cracked bells bars the pier — "
        "a false toll, ringing for the Green Hand, not the shrine.",
        "A fence named Rell watches from a shuttered booth, weighing whether you are buyer or blade.",
    ]
    if flags.get(FLAG_TOLL_FLED):
        events.append(
            "The toll rope is still strung — Rell remembers you fled his hired blade."
        )
    if flags.get("mc_took_altar_gold") and not flags.get("mc_altar_coins_washed"):
        events.append(
            "Rell's eyes flick to your purse — pilgrim-marked heat still clings to altar gold."
        )
    flavor = _landing_survey_flavor_line(character, folded)
    if flavor:
        events.append(flavor)
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_persuade_green_hand_toll(
    engine: GameEngine, character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != LANDING or character.in_combat:
        return None
    if not green_hand_quest_active(character.quest_flags):
        return None
    if green_hand_toll_cleared(character.quest_flags):
        return None
    if character.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED):
        return None
    folded = _folded(action)
    from .social_inquiry import claimed_social_evidence, resolve_social_skill

    method_skill = resolve_social_skill(folded)
    if not method_skill and not re.search(
        r"\b(persuade|convince|negotiate|reason|bluff|intimid\w*|threaten\w*|"
        r"přesvědč|presvedc|přemluv\w*|premluv\w*|oklam|zastraš\w*|zastras\w*)\b",
        folded,
    ):
        # Bare "mluv" / talk without persuade intent — leave for other talk handlers.
        if re.search(r"\btalk\s+to\s+rell\b", folded):
            return TurnResult(
                action,
                [
                    "Rell waits on the method. "
                    "Persuade him, bluff with real proof, intimidate him, ask the price, pay, or cut the rope."
                ],
                False,
                costs_adventure_mana=False,
            )
        return None

    from .story_beat_common import is_persuasion_inquiry

    flags = character.quest_flags
    toll_skill = _toll_social_skill(folded)
    if is_persuasion_inquiry(folded, subjects=("rell", "toll", "collector")):
        dc = persuasion_dc(flags)
        cost = toll_gold_gp(flags)
        hint = persuasion_dc_hint(flags)
        return TurnResult(
            action,
            [
                f"Rell's false toll is a Green Hand shakedown — a real {toll_skill} attempt is DC {dc}"
                f"{hint}. "
                f"Name persuading him to drop the rope when you mean it, pay {cost} gp, or cut the rope with steel."
            ],
            False,
            costs_adventure_mana=False,
        )

    if flags.get(FLAG_TOLL_PERSUADE_FAILED):
        return TurnResult(
            action,
            [
                "Rell already refused your words. Persuasion will not work again — "
                "pay the toll gold, or cut the rope with steel."
            ],
            False,
            costs_adventure_mana=False,
        )

    evidence = claimed_social_evidence(folded)
    if evidence == "courier_mark" and not _has_courier_mark(character):
        return TurnResult(
            action,
            [
                "You have no Green Hand courier mark to show. "
                "Rell wants the toll in gold, steel, or a real argument — not an empty claim."
            ],
            False,
            costs_adventure_mana=False,
            action_rejected=True,
        )

    guidance_prelude: list[str] = []
    spell_facts: dict = {}
    if re.search(r"\bguidance\b", folded):
        from .cellar_passage import knows_guidance
        from .concentration import EFFECT_GUIDANCE

        if not knows_guidance(character):
            return TurnResult(
                action,
                ["You do not know Guidance — deal with Rell using a skill you actually have."],
                False,
                costs_adventure_mana=False,
                action_rejected=True,
            )
        # Shared cast path: pending Guidance is spent by skill_check, not recast.
        if character.concentration_effect != EFFECT_GUIDANCE:
            cast_result, _ = engine._cast_spell(character, "cast Guidance", None)
            if not cast_result.state_changed:
                return cast_result
            guidance_prelude.extend(cast_result.events)
            spell_facts = dict(cast_result.spell_facts or {})

    dc = persuasion_dc(flags)
    toll_skill = _toll_social_skill(folded)
    check, success, lucky = engine.skill_check(character, toll_skill, dc)
    skill_facts = {
        "skill": toll_skill,
        "dc": dc,
        "total": check.total,
        "success": success,
        "challenge_id": "green_hand_toll_persuade",
    }
    if success:
        flags[FLAG_TOLL_PERSUADED] = True
        flags[FLAG_QUEST_COMPLETE] = True
        _grant_courier_mark(character)
        if toll_skill == "Intimidation":
            flags[FLAG_TOLL_INTIMIDATED] = True
        elif toll_skill == "Deception":
            flags[FLAG_TOLL_DECEIVED] = True
        from app.campaign_facts import record_fact_for_quest_flag

        record_fact_for_quest_flag(character, FLAG_TOLL_PERSUADED)
        if flags.get(FLAG_TOLL_INTIMIDATED):
            record_fact_for_quest_flag(character, FLAG_TOLL_INTIMIDATED)
        if flags.get(FLAG_TOLL_DECEIVED):
            record_fact_for_quest_flag(character, FLAG_TOLL_DECEIVED)
        if toll_skill == "Intimidation":
            method_lines = [
                "Rell cuts the toll rope because he fears you, not because he trusts you.",
                "He shoves a smudged courier mark at you — a frightened brand, not a welcome.",
                "Green Hand ears will hear that this pier was threatened. Quest complete.",
            ]
        elif toll_skill == "Deception":
            method_lines = [
                "Rell buys the courier story and cuts the toll rope.",
                "He presses a smudged courier mark into your palm — useful while the lie holds.",
                "If the Soft Ledger tests that brand, Vex will not treat you as a named fence. Quest complete.",
            ]
        else:
            method_lines = [
                "Rell cuts the toll rope. The cracked bells fall silent.",
                "He presses a smudged courier mark into your palm — a Green Hand contact at the Goblin Market "
                "will answer that brand once.",
                "The Green Hand will hear that this road answers to the shrine's quiet now — quest complete.",
            ]
        events = [
            *guidance_prelude,
            f"{toll_skill} check: {check.total} vs DC {dc} — success.{lucky}",
            *method_lines,
        ]
        if flags.get(FLAG_MC_HELPED_BANDIT):
            events.insert(
                1 if not guidance_prelude else len(guidance_prelude) + 1,
                "Your mercy at the bandit camp opens Rell's ear — the collector stands down without a fight.",
            )
        events.extend(_echo_toll_success_tail(flags))
        return TurnResult(
            action,
            events,
            True,
            save_facts={"skill": skill_facts},
            spell_facts=spell_facts,
            costs_adventure_mana=False,
        )
    flags[FLAG_TOLL_PERSUADE_FAILED] = True
    flags[FLAG_TOLL_BRIBE_OFFERED] = True
    cost = toll_gold_gp(flags)
    events = [
        *guidance_prelude,
        f"{toll_skill} check: {check.total} vs DC {dc} — failure.{lucky}",
        f"Rell sneers: pay {cost} gp for the toll, or cut the rope with steel. Words will not work twice.",
    ]
    return TurnResult(
        action,
        events,
        True,
        save_facts={"skill": skill_facts},
        spell_facts=spell_facts,
        costs_adventure_mana=False,
    )


def try_inquire_or_pay_green_hand_toll(
    character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != LANDING or character.in_combat:
        return None
    if not green_hand_quest_active(character.quest_flags):
        return None
    if green_hand_toll_cleared(character.quest_flags):
        return None
    if character.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED):
        return None
    folded = _folded(action)

    if _is_price_inquiry(folded) or (
        re.search(r"\b(toll|mýt|myto)\b", folded)
        and re.search(r"\b(gold|gp|zl)\b", folded)
        and not _is_pay_toll_consent(folded)
    ):
        cost = toll_gold_gp(character.quest_flags)
        hint = persuasion_dc_hint(character.quest_flags)
        return TurnResult(
            action,
            [
                f"Rell names the price without warmth: {cost} gp buys silence"
                f"{hint}. "
                "Say you pay the toll if you agree — or walk away."
            ],
            False,
            costs_adventure_mana=False,
        )

    if is_conditional_intent(folded) and re.search(
        r"\b(pay|bribe|zapla[tťí]\w*|podplat\w*)\b", folded
    ):
        cost = toll_gold_gp(character.quest_flags)
        return TurnResult(
            action,
            [
                "That is not yet a payment. "
                f"Say you pay the {cost} gp toll if you agree now, or negotiate first — "
                "Rell will not drop the rope on a condition."
            ],
            False,
            costs_adventure_mana=False,
        )

    if not _is_pay_toll_consent(folded):
        return None

    flags = character.quest_flags
    cost = toll_gold_gp(flags)
    gold = int(getattr(character, "gold", 0) or 0)
    if gold < cost:
        return TurnResult(
            action,
            [f"You need {cost} gp to buy the toll silence — you have {gold} gp."],
            False,
            costs_adventure_mana=False,
        )
    character.gold = gold - cost
    flags[FLAG_TOLL_PAID] = True
    flags[FLAG_QUEST_COMPLETE] = True
    events = [
        f"You count out {cost} gp. Rell pockets the coin and drops the bell rope.",
        "The false toll ends in quiet — bought, not broken. The Green Hand now marks you as a paying customer.",
        "Quest complete.",
    ]
    events.extend(_echo_toll_success_tail(flags))
    return TurnResult(
        action,
        events,
        True,
        costs_adventure_mana=False,
    )


def try_fight_green_hand_toll(
    character: CharacterState, action: str, engine
) -> tuple[TurnResult, object | None] | None:
    if character.location != LANDING or character.in_combat:
        return None
    if not green_hand_quest_active(character.quest_flags):
        return None
    if green_hand_toll_cleared(character.quest_flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(attack|fight|cut\s+the\s+(?:rope|toll)|strike|assault|"
        r"zaútoč|zautoc|bojuj|prořízni|prorizni|přeříz\w*|preriz\w*|přetn\w*|pretn\w*|přeť\w*|pret\w*)\b",
        folded,
    ):
        return None

    from .story_beat_common import begin_story_combat

    monster, events = begin_story_combat(
        character,
        template=TOLL_BLADE_TEMPLATE,
        engaged_flag=FLAG_TOLL_FIGHT_ENGAGED,
        lead="You cut for the toll rope — Rell's hired blade steps in!",
        engine=engine,
    )
    return (
        TurnResult(action, events, True, costs_adventure_mana=False),
        monster,
    )


def note_green_hand_toll_fight_fled(character: CharacterState) -> list[str]:
    """Flee from Rell's blade — quest stays open; other resolutions remain available."""
    flags = character.quest_flags
    if not flags.get(FLAG_TOLL_FIGHT_ENGAGED):
        return []
    flags.pop(FLAG_TOLL_FIGHT_ENGAGED, None)
    flags[FLAG_TOLL_FLED] = True
    if flags.get(FLAG_TOLL_PERSUADE_FAILED):
        return [
            "You leave Rell's hired blade behind. The false toll rope still bars the pier — "
            f"pay {TOLL_GOLD_GP} gp if you have it, or return to cut the rope with steel."
        ]
    return [
        "You leave Rell's hired blade behind. The false toll rope still bars the pier — "
        "persuade him, pay the toll, or return to cut the rope."
    ]


def note_green_hand_toll_fight_defeated(character: CharacterState) -> list[str]:
    """Hero defeated while fighting the blade — clear engaged; quest remains open."""
    flags = character.quest_flags
    if not flags.get(FLAG_TOLL_FIGHT_ENGAGED):
        return []
    flags.pop(FLAG_TOLL_FIGHT_ENGAGED, None)
    flags[FLAG_TOLL_FLED] = True
    if flags.get(FLAG_TOLL_PERSUADE_FAILED):
        return [
            "Rell's blade left you broken. The Moonbroken Landing toll still stands — "
            f"return when you can pay {TOLL_GOLD_GP} gp or cut the rope again."
        ]
    return [
        "Rell's blade left you broken. The Moonbroken Landing toll still stands — "
        "return when you can pay, persuade, or fight again."
    ]


def note_green_hand_toll_fight_victory(
    character: CharacterState, defeated_key: str | None
) -> list[str]:
    """Complete only when the engaged hired blade is the one defeated."""
    flags = character.quest_flags
    if character.location != LANDING:
        return []
    if not flags.get(FLAG_TOLL_FIGHT_ENGAGED):
        return []
    if flags.get(FLAG_QUEST_COMPLETE):
        flags.pop(FLAG_TOLL_FIGHT_ENGAGED, None)
        return []
    if defeated_key != TOLL_BLADE_TEMPLATE:
        # Wrong encounter while engaged — keep engaged only if somehow still true;
        # do not complete the toll quest on an unrelated kill.
        return []
    flags.pop(FLAG_TOLL_FIGHT_ENGAGED, None)
    flags[FLAG_TOLL_FOUGHT] = True
    flags[FLAG_QUEST_COMPLETE] = True
    return [
        "The hired blade falls. You sever the false toll rope — the cracked bells go quiet.",
        "The Green Hand will brand you a threat on this road — quest complete.",
    ]


def try_green_hand_courier_aftermath(
    character: CharacterState, action: str
) -> TurnResult | None:
    """Path-dependent market beat after the toll is resolved — reuses Nib/market location."""
    flags = character.quest_flags
    if character.location != MARKET or character.in_combat:
        return None
    if not flags.get(FLAG_QUEST_COMPLETE) or flags.get(FLAG_COURIER_MET):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(courier|contact|rell|smuggler|green\s*hand|mark|brand|"
        r"pašer|kurýr|kuryr)\b",
        folded,
    ):
        return None

    if flags.get(FLAG_TOLL_PERSUADED) and not _has_courier_mark(character):
        _grant_courier_mark(character)
    flags[FLAG_COURIER_MET] = True
    if flags.get(FLAG_TOLL_INTIMIDATED):
        return TurnResult(
            action,
            [
                "A thin courier at Nib's alley sees Rell's mark and keeps a knife close.",
                "They still name Soft Ledger Cut — fear opens the drop, not courtesy.",
                "Expect colder pages and a harder fence at the North Brass Yard.",
            ],
            True,
            costs_adventure_mana=False,
        )
    if flags.get(FLAG_TOLL_DECEIVED):
        return TurnResult(
            action,
            [
                "A thin courier studies Rell's mark, then your face, and lets the lie stand for now.",
                "They name Soft Ledger Cut — the brand works once, but Vex will not hear a named fence.",
            ],
            True,
            costs_adventure_mana=False,
        )
    if flags.get(FLAG_TOLL_PERSUADED):
        events = [
            "A thin courier at Nib's alley reads Rell's mark and nods once.",
            "They name a night drop beyond the market — Soft Ledger Cut — where Green Hand fences "
            "still move shrine brass without ringing false bells.",
        ]
        if flags.get(FLAG_MC_HELPED_BANDIT):
            events.append(
                "They add that camp mercy made you known as safe passage — an extra name on the Soft Ledger."
            )
        return TurnResult(action, events, True, costs_adventure_mana=False)
    if flags.get(FLAG_TOLL_PAID):
        return TurnResult(
            action,
            [
                "A Green Hand runner recognizes a paying customer. They offer a sealed tip for 2 gp later — "
                "customer, not enemy — and say the Soft Ledger Cut opens for coin, not steel.",
            ],
            True,
            costs_adventure_mana=False,
        )
    if flags.get(FLAG_TOLL_FOUGHT):
        return TurnResult(
            action,
            [
                "Nib hisses that Rell's blade fell by your hand. Green Hand heat is up — "
                "the Soft Ledger Cut will meet you with drawn knives, not courtesy.",
            ],
            True,
            costs_adventure_mana=False,
        )
    return TurnResult(
        action,
        ["No Green Hand courier answers — finish the Moonbroken Landing toll first."],
        False,
        costs_adventure_mana=False,
    )


def try_soft_ledger_cut(character: CharacterState, action: str) -> TurnResult | None:
    """Second Green Hand situation — outcome depends on how the Moonbroken toll ended."""
    if character.location != SOFT_LEDGER or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_COURIER_MET):
        return None
    folded = _folded(action)
    from .social_inquiry import claimed_social_evidence

    showing_mark = claimed_social_evidence(folded) == "courier_mark" or bool(
        re.search(
            r"\b(show|present|wave|hold\s+up|uka[zž]|předlož|predloz).{0,40}"
            r"(mark|brand|znak)\b",
            folded,
        )
    )
    if showing_mark and not _has_courier_mark(character):
        return TurnResult(
            action,
            [
                "You have no Green Hand courier mark to show. "
                "The Soft Ledger keepers want a real brand, gold, or steel — not an empty claim."
            ],
            False,
            costs_adventure_mana=False,
            action_rejected=True,
        )
    if not showing_mark and not re.search(
        r"\b(read|inspect|study|open|trace|pick|ledger|soft\s*ledger|"
        r"threaten|draw|steel|negotiate|přečti|preceti|vyhrož)\b",
        folded,
    ):
        return None

    if flags.get(FLAG_SOFT_LEDGER_READ) or flags.get(FLAG_SOFT_LEDGER_HEAT):
        return TurnResult(
            action,
            ["You already pressed the Soft Ledger Cut — chalk dust and old brass smell remain."],
            False,
            costs_adventure_mana=False,
        )

    hostile = bool(flags.get(FLAG_TOLL_FOUGHT))
    steel = bool(re.search(r"\b(threaten|draw|steel|vyhrož)\b", folded))
    if hostile or steel:
        flags[FLAG_SOFT_LEDGER_HEAT] = True
        flags[FLAG_PARTIAL_INTEL] = True
        flags[FLAG_NORTH_YARD_KNOWN] = True
        from app.engine.persisted_save_flags import green_hand_intel_flags_mirror

        green_hand_intel_flags_mirror(character)
        return TurnResult(
            action,
            [
                "Knives flash in the culvert. The Soft Ledger snaps shut — Green Hand heat answers steel.",
                "You still catch a north mark: The North Brass Yard — incomplete, but enough to find the fence.",
                "Expect an ambush there; courtesy is spent.",
            ],
            True,
            costs_adventure_mana=False,
        )

    flags[FLAG_SOFT_LEDGER_READ] = True
    flags[FLAG_NORTH_YARD_KNOWN] = True
    events = [
        "You open the soft-bound ledger under chalk light. Shrine brass routes crawl north without false bells.",
        "The pages name The North Brass Yard — Vex's fence stacks the stolen shrine metal there.",
    ]
    if flags.get(FLAG_TOLL_INTIMIDATED):
        flags[FLAG_PARTIAL_INTEL] = True
        events.append(
            "Fear opened the rope, not trust — the ledger names the North Brass Yard, but not a friendly fence."
        )
    elif flags.get(FLAG_TOLL_DECEIVED):
        events.append(
            "The courier brand got you this far. Without a true introduction, Vex will test the lie."
        )
    elif flags.get(FLAG_TOLL_PERSUADED):
        flags[FLAG_NAMED_FENCE] = True
        events.append(
            "Rell's contact brand opens a named fence line — Vex will hear you as more than a stranger."
        )
    elif flags.get(FLAG_TOLL_PAID):
        flags[FLAG_CUSTOMER_RATE] = True
        events.append(
            "Customer rates list hush gold for Vex — coin still buys a quieter deal than steel."
        )
    if flags.get(FLAG_MC_HELPED_BANDIT):
        flags[FLAG_SAFE_PASSAGE] = True
        events.append(
            "A side note marks camp mercy as safe passage — an old bandit debt softens the yard."
        )
    flavor = _soft_ledger_read_flavor_line(character, folded)
    if flavor:
        events.append(flavor)
    events.append(
        "Objective: travel to The North Brass Yard and end Vex's brass racket — "
        "negotiate, buy hush, investigate for Caldus, or fight."
    )
    from app.engine.persisted_save_flags import green_hand_intel_flags_mirror

    green_hand_intel_flags_mirror(character)
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_green_hand_arc(
    engine: GameEngine, character: CharacterState, action: str, monster
):
    """Router entry — returns (TurnResult, monster) or None."""
    from .bandit_camp_fallout import try_bandit_camp_fallout_arc
    from .broken_moon_wharf import try_broken_moon_wharf_arc
    from .green_hand_brass_yard import try_brass_yard_arc
    from .echo_ward import try_echo_ward_arc
    from .green_hand_coda import try_green_hand_coda
    from .river_brass_scavenge import try_river_brass_scavenge_arc
    from .silt_heart_echo import try_silt_heart_echo

    accept = try_accept_green_hand_quest(character, action)
    if accept is not None:
        return accept, monster

    echo = try_echo_ward_arc(engine, character, action, monster)
    if echo is not None:
        return echo

    coda = try_green_hand_coda(engine, character, action)
    if coda is not None:
        return coda

    from .waterway_silt_coda import (
        try_close_waterway_ledger_at_caldus,
        try_pilgrim_watch_patrol,
        try_search_waterway_fence_chalk,
        try_seal_waterway_gossip_at_caldus,
    )

    ledger_close = try_close_waterway_ledger_at_caldus(engine, character, action)
    if ledger_close is not None:
        return ledger_close

    gossip_seal = try_seal_waterway_gossip_at_caldus(
        character, action, engine=engine
    )
    if gossip_seal is not None:
        return gossip_seal, monster

    pilgrim_watch = try_pilgrim_watch_patrol(engine, character, action)
    if pilgrim_watch is not None:
        return pilgrim_watch, monster

    fence_chalk = try_search_waterway_fence_chalk(engine, character, action)
    if fence_chalk is not None:
        return fence_chalk, monster

    from .waterway_silt_breach import try_waterway_silt_breach_arc

    breach = try_waterway_silt_breach_arc(engine, character, action, monster)
    if breach is not None:
        return breach

    silt_echo = try_silt_heart_echo(engine, character, action, monster)
    if silt_echo is not None:
        return silt_echo

    river = try_river_brass_scavenge_arc(engine, character, action, monster)
    if river is not None:
        return river

    fallout = try_bandit_camp_fallout_arc(engine, character, action, monster)
    if fallout is not None:
        return fallout

    wharf = try_broken_moon_wharf_arc(engine, character, action, monster)
    if wharf is not None:
        return wharf

    brass = try_brass_yard_arc(engine, character, action, monster)
    if brass is not None:
        return brass

    courier = try_green_hand_courier_aftermath(character, action)
    if courier is not None:
        return courier, monster

    soft = try_soft_ledger_cut(character, action)
    if soft is not None:
        return soft, monster

    rope = try_inspect_landing_toll_rope(character, action)
    if rope is not None:
        return rope, monster

    survey = try_survey_moonbroken_landing(character, action)
    if survey is not None:
        return survey, monster

    persuade = try_persuade_green_hand_toll(engine, character, action)
    if persuade is not None:
        return persuade, monster

    pay = try_inquire_or_pay_green_hand_toll(character, action)
    if pay is not None:
        return pay, monster

    fight = try_fight_green_hand_toll(character, action, engine)
    if fight is not None:
        return fight

    return None


def _register_toll_combat_hook() -> None:
    from .story_beat_common import StoryCombatHook, register_story_combat_hook

    register_story_combat_hook(
        StoryCombatHook(
            engaged_flag=FLAG_TOLL_FIGHT_ENGAGED,
            location=LANDING,
            monster_key=TOLL_BLADE_TEMPLATE,
            on_flee=note_green_hand_toll_fight_fled,
            on_player_defeat=note_green_hand_toll_fight_defeated,
            on_victory=lambda c, _lu: note_green_hand_toll_fight_victory(c, TOLL_BLADE_TEMPLATE),
        )
    )


_register_toll_combat_hook()
