"""North Brass Yard — Green Hand adventure climax.

Path residues from Moonbroken Landing / Soft Ledger / Chapter One change
DCs, gold costs, combat engagement, and rewards — not narrator text alone.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

from .chapter_one_progression import grant_idempotent_story_xp
from .models import CharacterState, TurnResult
from .srd_chapter_one_facts import FLAG_MC_HELPED_BANDIT

if TYPE_CHECKING:
    from .service import GameEngine

BRASS_YARD = "The North Brass Yard"
SOFT_LEDGER = "The Soft Ledger Cut"
MARKET = "The Goblin Market"
SHRINE = "The Shrine of the Forgotten"

FLAG_NORTH_YARD_KNOWN = "green_hand_north_yard_known"
FLAG_NAMED_FENCE = "green_hand_named_fence"
FLAG_CUSTOMER_RATE = "green_hand_customer_rate"
FLAG_SAFE_PASSAGE = "green_hand_safe_passage"
FLAG_PARTIAL_INTEL = "green_hand_partial_intel"
FLAG_YARD_ARRIVED = "green_hand_brass_yard_arrived"
FLAG_YARD_AMBUSH_DONE = "green_hand_brass_yard_ambush_done"
FLAG_YARD_FIGHT_ENGAGED = "green_hand_vex_fight_engaged"
FLAG_VEX_DEFEATED = "green_hand_vex_defeated"
FLAG_VEX_BOUGHT_OFF = "green_hand_vex_bought_off"
FLAG_VEX_PERSUADED = "green_hand_vex_persuaded"
FLAG_VEX_PERSUADE_FAILED = "green_hand_vex_persuade_failed"
FLAG_VEX_INVESTIGATE_FAILED = "green_hand_vex_investigate_failed"
FLAG_VEX_EXPOSED = "green_hand_vex_exposed"  # investigation → report path
FLAG_ADVENTURE_COMPLETE = "green_hand_adventure_complete"
FLAG_STORY_XP = "story_xp_green_hand_adventure_awarded"
FLAG_ALARM_DISABLED = "green_hand_yard_alarm_disabled"

VEX_TEMPLATE = "hobgoblin"
VEX_HUSH_GP_BASE = 20
VEX_HUSH_GP_CUSTOMER = 12
VEX_HUSH_GP_ALTAR_HEAT = 28
GREEN_HAND_ADVENTURE_XP = 75
BRASS_CACHE_GP = 18
CALDUS_BRASS_REWARD_GP = 15

PERSUADE_DC_BASE = 15
INVESTIGATE_DC_BASE = 13


def _folded(action: str) -> str:
    return re.sub(r"\s+", " ", (action or "").casefold()).strip()


def preferred_brass_yard_investigate_action(character: CharacterState) -> str:
    """Chip text for yard manifest investigation — class-shaped read without a second engine."""
    skills = {str(s) for s in (character.skill_proficiencies or [])}
    klass = (character.character_class or "").casefold()
    if klass == "rogue":
        return "pick through the brass manifests for hidden fence marks"
    if klass == "fighter":
        return "inspect the brass manifests for green-hand ambush positions"
    if klass == "cleric":
        if "Religion" in skills:
            return "read sacrilegious brass tallies on the manifests"
        return "read desecrated shrine marks on the brass manifests"
    if klass == "wizard":
        if "Arcana" in skills:
            return "study arcane fence marks on the brass manifests"
        return "study the brass manifests for stolen shrine resonance"
    return "investigate the brass manifests"


def _brass_yard_investigate_flavor_line(character: CharacterState, folded: str) -> str | None:
    preferred = _folded(preferred_brass_yard_investigate_action(character))
    if folded != preferred and not any(
        token in folded
        for token in (
            "pick",
            "hidden",
            "fence",
            "ambush",
            "desecrat",
            "sacr",
            "tallies",
            "arcane",
            "resonance",
            "manifest",
        )
    ):
        return None
    klass = (character.character_class or "").casefold()
    if klass == "rogue" or "pick" in folded or "hidden" in folded:
        return (
            "False crate tallies peel where the chalk alarm was skipped — Vex's fence marks are not pilgrim seals."
        )
    if klass == "fighter" or "ambush" in folded:
        return (
            "Stack gaps and roof lines mark where enforcers wait — you copy manifests with steel already in mind."
        )
    if klass == "cleric" or "desecrat" in folded or "sacr" in folded or "tallies" in folded:
        return (
            "Shrine brass weights are logged like scrap — Caldus will read the sacrilege in these numbers."
        )
    if klass == "wizard" or "arcane" in folded or "resonance" in folded:
        return (
            "Stolen shrine resonance repeats on every north route — fence magic hiding in freight ink."
        )
    return None


def green_hand_adventure_complete(flags: dict) -> bool:
    return bool(flags.get(FLAG_ADVENTURE_COMPLETE))


def vex_resolved(flags: dict) -> bool:
    return bool(
        flags.get(FLAG_VEX_DEFEATED)
        or flags.get(FLAG_VEX_BOUGHT_OFF)
        or flags.get(FLAG_VEX_PERSUADED)
        or flags.get(FLAG_VEX_EXPOSED)
    )


def persuade_vex_dc(flags: dict) -> int:
    dc = PERSUADE_DC_BASE
    if flags.get(FLAG_NAMED_FENCE):
        dc -= 3
    if flags.get(FLAG_SAFE_PASSAGE):
        dc -= 2
    if flags.get("mc_freed_prisoner") and not flags.get("mc_freed_prisoner_noisy"):
        dc -= 1
    if flags.get("mc_abandoned_prisoner"):
        dc += 2
    if flags.get(FLAG_PARTIAL_INTEL) or flags.get("soft_ledger_cut_heat"):
        dc += 2
    if flags.get("green_hand_toll_deceived") and not flags.get(FLAG_NAMED_FENCE):
        dc += 1
    if flags.get("green_hand_toll_intimidated"):
        dc += 1
    if flags.get("mc_took_altar_gold") and not flags.get("mc_altar_coins_washed"):
        dc += 1
    return max(8, dc)


def investigate_yard_dc(flags: dict) -> int:
    dc = INVESTIGATE_DC_BASE
    if flags.get("mc_freed_prisoner"):
        dc -= 2
    if flags.get("mc_abandoned_prisoner"):
        dc += 2
    if flags.get(FLAG_NAMED_FENCE):
        dc -= 1
    if flags.get(FLAG_PARTIAL_INTEL):
        dc += 1
    return max(8, dc)


def vex_hush_gp(flags: dict) -> int:
    if flags.get(FLAG_CUSTOMER_RATE):
        cost = VEX_HUSH_GP_CUSTOMER
    else:
        cost = VEX_HUSH_GP_BASE
    if flags.get("mc_took_altar_gold") and not flags.get("mc_altar_coins_washed"):
        cost = max(cost, VEX_HUSH_GP_ALTAR_HEAT)
    if flags.get(FLAG_SAFE_PASSAGE):
        cost = max(8, cost - 4)
    if flags.get("green_hand_toll_intimidated"):
        cost += 1
    return cost


def yard_should_ambush(flags: dict) -> bool:
    if flags.get(FLAG_YARD_AMBUSH_DONE) or flags.get(FLAG_ALARM_DISABLED):
        return False
    if flags.get("green_hand_toll_fought") or flags.get("soft_ledger_cut_heat"):
        return True
    if flags.get(FLAG_PARTIAL_INTEL) and not flags.get(FLAG_NAMED_FENCE):
        return True
    return False


def _spawn_vex(character: CharacterState, *, ambush: bool, engine) -> tuple[object, list[str]]:
    from .story_beat_common import begin_story_combat

    lead = (
        "Vex's hobgoblin enforcers spring from the brass stacks — Green Hand heat made this a trap!"
        if ambush
        else "Vex draws steel. The North Brass Yard becomes a fight."
    )
    monster, events = begin_story_combat(
        character,
        template=VEX_TEMPLATE,
        engaged_flag=FLAG_YARD_FIGHT_ENGAGED,
        lead=lead,
        engine=engine,
    )
    if character.quest_flags.get(FLAG_SAFE_PASSAGE) and not ambush:
        events.insert(
            1,
            "A camp debt-runner you helped once signals a gap in the stack — you keep distance easier.",
        )
    return monster, events


def try_arrive_brass_yard_ambush(
    character: CharacterState,
    engine=None,
) -> tuple[TurnResult, object | None] | None:
    """Call after travel into the yard when heat demands an ambush."""
    flags = character.quest_flags
    if character.location != BRASS_YARD or character.in_combat:
        return None
    if not flags.get(FLAG_NORTH_YARD_KNOWN):
        return None
    if not yard_should_ambush(flags):
        if not flags.get(FLAG_YARD_ARRIVED):
            flags[FLAG_YARD_ARRIVED] = True
        return None
    if engine is None:
        return None
    flags[FLAG_YARD_ARRIVED] = True
    flags[FLAG_YARD_AMBUSH_DONE] = True
    monster, events = _spawn_vex(character, ambush=True, engine=engine)
    return TurnResult("arrive at The North Brass Yard", events, True, costs_adventure_mana=False), monster


def note_vex_fight_fled(character: CharacterState) -> list[str]:
    flags = character.quest_flags
    if not flags.get(FLAG_YARD_FIGHT_ENGAGED):
        return []
    flags.pop(FLAG_YARD_FIGHT_ENGAGED, None)
    return [
        "You break from Vex's yard. The North Brass Yard still holds shrine brass — "
        "return to negotiate, buy hush, investigate, or fight again."
    ]


def note_vex_fight_defeated(character: CharacterState) -> list[str]:
    flags = character.quest_flags
    if not flags.get(FLAG_YARD_FIGHT_ENGAGED):
        return []
    flags.pop(FLAG_YARD_FIGHT_ENGAGED, None)
    return [
        "Vex's enforcers left you broken. The North Brass Yard still waits — "
        "recover, then return with coin, words, or steel."
    ]


def note_vex_fight_victory(
    character: CharacterState, defeated_key: str | None, level_up
) -> list[str]:
    flags = character.quest_flags
    if character.location != BRASS_YARD:
        return []
    if not flags.get(FLAG_YARD_FIGHT_ENGAGED):
        return []
    if defeated_key != VEX_TEMPLATE:
        return []
    flags.pop(FLAG_YARD_FIGHT_ENGAGED, None)
    flags[FLAG_VEX_DEFEATED] = True
    character.gold = int(getattr(character, "gold", 0) or 0) + BRASS_CACHE_GP
    events = [
        "Vex's hobgoblin falls among the brass stacks. You pry a shrine-cache purse free.",
        f"You gain {BRASS_CACHE_GP} gp from the Green Hand cache.",
    ]
    events.extend(_complete_adventure(character, level_up, path="fought"))
    return events


def _complete_adventure(character: CharacterState, level_up, *, path: str) -> list[str]:
    flags = character.quest_flags
    if flags.get(FLAG_ADVENTURE_COMPLETE):
        return []
    flags[FLAG_ADVENTURE_COMPLETE] = True
    from app.campaign_facts import record_fact_for_quest_flag

    record_fact_for_quest_flag(character, FLAG_ADVENTURE_COMPLETE)
    for path_flag in (
        FLAG_VEX_PERSUADED,
        FLAG_VEX_BOUGHT_OFF,
        FLAG_VEX_DEFEATED,
        FLAG_VEX_EXPOSED,
    ):
        if flags.get(path_flag):
            record_fact_for_quest_flag(character, path_flag)
    events, _, _ = grant_idempotent_story_xp(
        character,
        GREEN_HAND_ADVENTURE_XP,
        FLAG_STORY_XP,
        level_up,
        f"You gain {GREEN_HAND_ADVENTURE_XP} XP for ending the Green Hand brass racket ({path}).",
    )
    events.append(
        "The Green Hand's north brass road is broken for now — Caldus will want word at the shrine."
    )
    from .broken_moon_wharf import note_wharf_known_after_vex

    events.extend(note_wharf_known_after_vex(character))
    return events


def try_disable_yard_alarm(character: CharacterState, action: str) -> TurnResult | None:
    if character.location != BRASS_YARD or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_NORTH_YARD_KNOWN) or vex_resolved(flags):
        return None
    if flags.get(FLAG_ALARM_DISABLED):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(thieves['’]?\s*tools|disable\s+alarm|pick\s+the\s+lock|sabotage|"
        r"disarm|vyřa[dď]|vyra[dď]|zámk)\b",
        folded,
    ):
        return None
    cls = (character.character_class or "").casefold()
    has_tools = any("thieves" in i.casefold() and "tool" in i.casefold() for i in (character.inventory or []))
    if cls != "rogue" and not has_tools:
        return TurnResult(
            action,
            ["You lack thieves' tools — a rogue's kit or training would silence the chalk alarms."],
            False,
            costs_adventure_mana=False,
        )
    flags[FLAG_ALARM_DISABLED] = True
    flags[FLAG_YARD_AMBUSH_DONE] = True  # prevent later ambush
    return TurnResult(
        action,
        [
            "You mute the chalk-alarm wires on the brass stacks. Vex will not get a free ambush here.",
        ],
        True,
        costs_adventure_mana=False,
    )


def try_persuade_vex(
    engine: GameEngine, character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != BRASS_YARD or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_NORTH_YARD_KNOWN) or vex_resolved(flags):
        return None
    folded = _folded(action)
    from .social_inquiry import claimed_social_evidence, resolve_social_skill

    method_skill = resolve_social_skill(folded)
    showing_mark = claimed_social_evidence(folded) == "courier_mark" or bool(
        re.search(
            r"\b(show|present|wave|hold\s+up|uka[zž]|předlož|predloz).{0,40}"
            r"(mark|brand|znak)\b",
            folded,
        )
    )
    if showing_mark and not any(
        "green hand courier mark" in str(item).casefold()
        for item in (character.inventory or [])
    ):
        return TurnResult(
            action,
            [
                "You have no Green Hand courier mark to show Vex. "
                "An empty claim will not open the yard — deal, pay hush, investigate, or fight."
            ],
            False,
            costs_adventure_mana=False,
            action_rejected=True,
        )
    if not method_skill and not showing_mark and not re.search(
        r"\b(persuade|negotiate|talk\s+to\s+vex|convince|reason|"
        r"přesvědč|presvedc|bluff|intimid\w*|oklam|zastraš)\b",
        folded,
    ):
        return None

    from .story_beat_common import is_persuasion_inquiry

    if is_persuasion_inquiry(folded, subjects=("vex", "fence", "yard", "brass")):
        dc = persuade_vex_dc(flags)
        cost = vex_hush_gp(flags)
        skill_name = method_skill or "Persuasion"
        return TurnResult(
            action,
            [
                f"Vex runs the North Brass Yard fence — a real {skill_name} attempt is DC {dc}. "
                f"Name persuading him when you mean it, pay {cost} gp hush, or draw steel."
            ],
            False,
            costs_adventure_mana=False,
        )

    if yard_should_ambush(flags):
        return TurnResult(
            action,
            ["Heat is too high for words — the yard will meet steel first, or silence the alarm."],
            False,
            costs_adventure_mana=False,
        )
    if flags.get(FLAG_VEX_PERSUADE_FAILED):
        return TurnResult(
            action,
            [
                "Vex already refused your words once — hush gold, manifests, or steel remain.",
            ],
            False,
            costs_adventure_mana=False,
        )
    dc = persuade_vex_dc(flags)
    if showing_mark and flags.get(FLAG_NAMED_FENCE):
        dc = max(8, dc - 1)
    vex_skill = method_skill or (
        "Deception"
        if showing_mark and flags.get("green_hand_toll_deceived") and not flags.get(FLAG_NAMED_FENCE)
        else "Persuasion"
    )
    check, success, lucky = engine.skill_check(character, vex_skill, dc)
    skill_facts = {
        "skill": vex_skill,
        "dc": dc,
        "total": check.total,
        "success": success,
        "challenge_id": "green_hand_vex_persuade",
    }
    if not success:
        flags[FLAG_VEX_PERSUADE_FAILED] = True
        return TurnResult(
            action,
            [
                f"{vex_skill} check: {check.total} vs DC {dc} — failure.{lucky}",
                "Vex laughs. Coin or steel — not empty courtesy.",
            ],
            True,
            save_facts={"skill": skill_facts},
            costs_adventure_mana=False,
        )
    flags[FLAG_VEX_PERSUADED] = True
    events = [
        f"{vex_skill} check: {check.total} vs DC {dc} — success.{lucky}",
        "Vex lowers his blade. The named fence and your road debts buy a truce — "
        "shrine brass stops moving north under false bells.",
    ]
    if showing_mark:
        events.insert(
            1,
            "You show the Green Hand courier mark. Vex weighs the brand against the road you actually walked.",
        )
    if flags.get(FLAG_NAMED_FENCE):
        events.insert(1, "Rell's brand opens Vex's ear — a stranger would never have been heard.")
    if flags.get(FLAG_SAFE_PASSAGE):
        events.append("Camp mercy names you safe passage — Vex marks the debt paid.")
    events.extend(_complete_adventure(character, engine._level_up, path="persuaded"))
    return TurnResult(
        action, events, True, save_facts={"skill": skill_facts}, costs_adventure_mana=False
    )


def try_buy_vex_hush(character: CharacterState, action: str, level_up) -> TurnResult | None:
    from .story_beat_common import quote_or_pay_gold

    if character.location != BRASS_YARD or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_NORTH_YARD_KNOWN) or vex_resolved(flags):
        return None
    cost = vex_hush_gp(flags)
    paid = [
        f"You count out {cost} gp. Vex pockets the hush and orders the north brass wagons stopped.",
    ]
    if flags.get(FLAG_CUSTOMER_RATE):
        paid.append("Customer rates from the Soft Ledger kept the price honest.")
    if flags.get("mc_took_altar_gold") and not flags.get("mc_altar_coins_washed"):
        paid.append("Pilgrim-marked altar heat made Vex squeeze harder — the hush cost more.")
    result = quote_or_pay_gold(
        character,
        action,
        cost=cost,
        quote_line=f"Vex names hush gold: {cost} gp. Say you pay if you agree.",
        paid_events=paid,
        subjects=("vex", "hush", "brass", "yard"),
    )
    if result is None:
        return None
    if not result.state_changed:
        return result
    flags[FLAG_VEX_BOUGHT_OFF] = True
    events = list(result.events)
    events.extend(_complete_adventure(character, level_up, path="bought"))
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_investigate_brass_yard(
    engine: GameEngine, character: CharacterState, action: str
) -> TurnResult | None:
    if character.location != BRASS_YARD or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_NORTH_YARD_KNOWN) or vex_resolved(flags):
        return None
    if flags.get(FLAG_VEX_EXPOSED):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(investigate|inspect|search|study|examine|read|pick|prohledej|prozkoumej)\b",
        folded,
    ):
        return None

    from .story_beat_common import is_investigation_inquiry

    if is_investigation_inquiry(
        folded, subjects=("yard", "brass", "vex", "manifest", "stacks", "fence")
    ):
        dc = investigate_yard_dc(flags)
        return TurnResult(
            action,
            [
                f"The north brass manifests hide behind stacked bells — a real Investigation attempt is DC {dc}. "
                "Name investigating the yard when you mean it, pay Vex hush, persuade him, or draw steel."
            ],
            False,
            costs_adventure_mana=False,
        )

    from .story_beat_common import one_shot_skill_check

    dc = investigate_yard_dc(flags)
    result = one_shot_skill_check(
        engine,
        character,
        action,
        skill="Investigation",
        dc=dc,
        challenge_id="green_hand_yard_investigate",
        fail_flag=FLAG_VEX_INVESTIGATE_FAILED,
        already_failed_lines=[
            "The brass stacks already hid their manifests from you once — words, coin, or steel remain.",
        ],
        failure_lines=[
            "Brass stacks hide their manifests — try words, coin, or steel.",
        ],
        success_lines=[
            "You find the seam in the brass stacks and copy the north yard manifests.",
        ],
    )
    skill = (result.save_facts or {}).get("skill") or {}
    if not skill.get("success"):
        return result
    flags[FLAG_VEX_EXPOSED] = True
    events = list(result.events)
    events.extend([
        "The copied manifests are enough proof for Caldus to break the Green Hand's shrine racket.",
        "Take the proof to Caldus at the Shrine of the Forgotten to seal this adventure.",
        "The same habits will make pier crate seals and river silt marks easier to lift for him later.",
    ])
    flavor = _brass_yard_investigate_flavor_line(character, folded)
    if flavor:
        events.insert(2, flavor)
    if flags.get("mc_freed_prisoner"):
        events.insert(
            2,
            "The vault scribe's habits taught you how fences hide marks — the manifests unfold faster.",
        )
    return TurnResult(
        action, events, True, save_facts=result.save_facts, costs_adventure_mana=False
    )


def try_report_brass_to_caldus(
    character: CharacterState, action: str, level_up
) -> TurnResult | None:
    if character.location != SHRINE or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_VEX_EXPOSED) or flags.get(FLAG_ADVENTURE_COMPLETE):
        return None
    folded = _folded(action)
    if not (
        "caldus" in folded
        and re.search(r"\b(brass|manifest|green\s*hand|vex|proof|report|ledger)\b", folded)
    ):
        return None
    character.gold = int(getattr(character, "gold", 0) or 0) + CALDUS_BRASS_REWARD_GP
    events = [
        "Caldus reads the manifests. Relief and iron settle in his voice.",
        f"He pays {CALDUS_BRASS_REWARD_GP} gp from the shrine coffer for ending the north brass racket.",
    ]
    events.extend(_complete_adventure(character, level_up, path="exposed"))
    return TurnResult(action, events, True, costs_adventure_mana=False)


def try_fight_vex(character: CharacterState, action: str, engine):
    if character.location != BRASS_YARD or character.in_combat:
        return None
    flags = character.quest_flags
    if not flags.get(FLAG_NORTH_YARD_KNOWN) or vex_resolved(flags):
        return None
    folded = _folded(action)
    if not re.search(
        r"\b(attack|fight|strike|assault|challenge\s+vex|zaútoč|zautoc|bojuj)\b",
        folded,
    ):
        return None

    from .story_beat_common import is_fight_inquiry

    if is_fight_inquiry(folded, subjects=("vex", "yard", "brass", "fence", "hobgoblin")):
        cost = vex_hush_gp(flags)
        persuade_dc = persuade_vex_dc(flags)
        investigate_dc = investigate_yard_dc(flags)
        if yard_should_ambush(flags) and not flags.get(FLAG_ALARM_DISABLED):
            ambush_note = (
                " Heat may spring hobgoblins from the stacks before you reach Vex — "
                "silence the chalk alarm or expect an ambush."
            )
        elif flags.get(FLAG_ALARM_DISABLED):
            ambush_note = " The chalk alarm is muted — Vex meets you without a trap."
        else:
            ambush_note = ""
        cls = (character.character_class or "").casefold()
        if cls == "rogue":
            class_note = (
                " Rogues can sabotage the yard alarm first, then strike from the brass stacks."
            )
        elif cls == "fighter":
            class_note = (
                " Martial training favors a straight challenge once the yard is clear."
            )
        elif cls in {"cleric", "paladin"}:
            class_note = " Words or shrine proof may spare blood — steel still breaks the racket."
        else:
            class_note = ""
        return (
            TurnResult(
                action,
                [
                    "Vex's hobgoblin fence answers steel — a real fight means attacking or "
                    f"challenging him in the North Brass Yard.{ambush_note} "
                    f"Hush is {cost} gp; persuasion is DC {persuade_dc}; manifests need "
                    f"Investigation DC {investigate_dc}."
                    f"{class_note}"
                ],
                False,
                costs_adventure_mana=False,
            ),
            None,
        )

    monster, events = _spawn_vex(character, ambush=False, engine=engine)
    return TurnResult(action, events, True, costs_adventure_mana=False), monster


def try_brass_yard_arc(engine: GameEngine, character: CharacterState, action: str, monster):
    alarm = try_disable_yard_alarm(character, action)
    if alarm is not None:
        return alarm, monster

    report = try_report_brass_to_caldus(character, action, engine._level_up)
    if report is not None:
        return report, monster

    investigate = try_investigate_brass_yard(engine, character, action)
    if investigate is not None:
        return investigate, monster

    persuade = try_persuade_vex(engine, character, action)
    if persuade is not None:
        return persuade, monster

    buy = try_buy_vex_hush(character, action, engine._level_up)
    if buy is not None:
        return buy, monster

    fight = try_fight_vex(character, action, engine)
    if fight is not None:
        return fight

    return None


def _register_yard_combat_hook() -> None:
    from .story_beat_common import StoryCombatHook, register_story_combat_hook

    register_story_combat_hook(
        StoryCombatHook(
            engaged_flag=FLAG_YARD_FIGHT_ENGAGED,
            location=BRASS_YARD,
            monster_key=VEX_TEMPLATE,
            on_flee=note_vex_fight_fled,
            on_player_defeat=note_vex_fight_defeated,
            on_victory=lambda c, lu: note_vex_fight_victory(c, VEX_TEMPLATE, lu),
        )
    )


_register_yard_combat_hook()
