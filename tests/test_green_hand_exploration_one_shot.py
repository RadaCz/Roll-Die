"""Green Hand exploration checks are consequential, single-attempt choices.

Each failure still leaves a truthful pay-or-fight route; none of these probes
are allowed to become a free retry loop or a stale UI chip.
"""

from __future__ import annotations

from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.director.green_hand_catalog import (
    brass_yard_interactions,
    river_brass_interactions,
    wharf_interactions,
)
from app.engine.broken_moon_wharf import (
    FLAG_SERA_INVESTIGATE_FAILED,
    FLAG_SERA_PERSUADE_FAILED,
    FLAG_WHARF_KNOWN,
    WHARF,
)
from app.engine.equipment import load_character_state
from app.engine.green_hand_brass_yard import (
    BRASS_YARD,
    FLAG_NORTH_YARD_KNOWN,
    FLAG_VEX_INVESTIGATE_FAILED,
)
from app.engine.models import RollResult
from app.engine.river_brass_scavenge import (
    FLAG_RIVER_KNOWN,
    FLAG_RIVER_RECOVER_FAILED,
    RIVER,
)
from app.engine.quests import chapter_one_objective_overlay
from app.engine.service import GameEngine


def _survey_ix(location: str, exhausted: bool = False) -> dict:
    return {
        "interaction_id": f"explore.survey.{location}",
        "label": "Survey the area",
        "category": "explore_survey",
        "suggested_action_text": f"search {location}",
    }


def _fail_checks(game: GameEngine, rolls: list[str]) -> None:
    def fail(_character, skill, _dc):
        rolls.append(skill)
        return RollResult("1d20", (1,), 0, 1), False, ""

    game.skill_check = fail


def _ids(rows: list[dict]) -> set[str]:
    return {row["interaction_id"] for row in rows}


def test_yard_investigation_failure_is_one_shot_with_fallbacks():
    game = GameEngine()
    hero = game.create_character(1, "Yard", "human", "fighter")
    hero.location = BRASS_YARD
    hero.quest_flags = {FLAG_NORTH_YARD_KNOWN: True}
    rolls: list[str] = []
    _fail_checks(game, rolls)

    first, _ = game.resolve_action(hero, "investigate the brass manifests", None)
    second, _ = game.resolve_action(hero, "investigate the brass manifests", None)

    assert first.state_changed
    assert hero.quest_flags[FLAG_VEX_INVESTIGATE_FAILED] is True
    assert rolls == ["Investigation"]
    assert not second.state_changed
    ids = _ids(brass_yard_interactions(hero, survey_ix=_survey_ix))
    assert "brass_yard.investigate" not in ids
    assert {"brass_yard.buy_hush", "brass_yard.fight_vex"} <= ids


def test_wharf_investigation_failure_is_one_shot_and_persuasion_failure_hides_chip():
    game = GameEngine()
    hero = game.create_character(2, "Wharf", "human", "rogue")
    hero.location = WHARF
    hero.quest_flags = {FLAG_WHARF_KNOWN: True}
    rolls: list[str] = []
    _fail_checks(game, rolls)

    first, _ = game.resolve_action(hero, "investigate the crate seals", None)
    second, _ = game.resolve_action(hero, "investigate the crate seals", None)
    assert first.state_changed
    assert hero.quest_flags[FLAG_SERA_INVESTIGATE_FAILED] is True
    assert rolls == ["Investigation"]
    assert not second.state_changed
    ids = _ids(wharf_interactions(hero, survey_ix=_survey_ix))
    assert "wharf.investigate" not in ids
    assert {"wharf.buy_hush", "wharf.fight_sera"} <= ids

    hero.quest_flags[FLAG_SERA_PERSUADE_FAILED] = True
    ids = _ids(wharf_interactions(hero, survey_ix=_survey_ix))
    assert "wharf.persuade_sera" not in ids


def test_river_recovery_failure_is_one_shot_with_fallbacks_and_survives_reload():
    game = GameEngine()
    hero = game.create_character(3, "River", "human", "cleric")
    hero.location = RIVER
    hero.quest_flags = {FLAG_RIVER_KNOWN: True}
    rolls: list[str] = []
    _fail_checks(game, rolls)

    first, _ = game.resolve_action(hero, "recover the river seals", None)
    second, _ = game.resolve_action(hero, "recover the river seals", None)
    assert first.state_changed
    assert hero.quest_flags[FLAG_RIVER_RECOVER_FAILED] is True
    assert rolls == ["Investigation"]
    assert not second.state_changed
    ids = _ids(river_brass_interactions(hero, survey_ix=_survey_ix))
    assert "river.recover_seals" not in ids
    assert {"river.pay_scavengers", "river.fight_scavengers"} <= ids

    restored = load_character_state(
        decode_character_state(encode_character_state(asdict(hero)))
    )
    assert restored.quest_flags[FLAG_RIVER_RECOVER_FAILED] is True


def test_objective_hints_stop_advertising_spent_green_hand_approaches():
    base = {
        "chapter_one_complete": True,
        "caldus_warden_victory_reported": True,
        "green_hand_quest_accepted": True,
        "green_hand_quest_complete": True,
        "green_hand_courier_met": True,
        "green_hand_north_yard_known": True,
        "green_hand_adventure_complete": True,
        "broken_moon_wharf_known": True,
        "broken_moon_wharf_complete": True,
        "green_hand_camp_fallout_known": True,
        "green_hand_camp_fallout_complete": False,
        "river_brass_scavenge_known": True,
    }

    game = GameEngine()
    yard = game.create_character(4, "Yard hint", "human", "fighter")
    yard.location = BRASS_YARD
    yard.quest_flags = {**base, FLAG_VEX_INVESTIGATE_FAILED: True}
    assert "investigate" not in chapter_one_objective_overlay(yard)["objective_hint"].casefold()

    wharf = game.create_character(5, "Wharf hint", "human", "rogue")
    wharf.location = WHARF
    wharf.quest_flags = {
        **base,
        "broken_moon_wharf_complete": False,
        FLAG_SERA_PERSUADE_FAILED: True,
        FLAG_SERA_INVESTIGATE_FAILED: True,
    }
    assert "investigate" not in chapter_one_objective_overlay(wharf)["objective_hint"].casefold()

    camp = game.create_character(6, "Camp hint", "human", "cleric")
    camp.location = "The Bandit Camp"
    camp.quest_flags = {**base, "green_hand_camp_fallout_deal_failed": True}
    assert "cut a deal" not in chapter_one_objective_overlay(camp)["objective_hint"].casefold()

    river = game.create_character(7, "River hint", "human", "wizard")
    river.location = RIVER
    river.quest_flags = {
        **base,
        "green_hand_camp_fallout_complete": True,
        "river_brass_scavenge_deal_failed": True,
        FLAG_RIVER_RECOVER_FAILED: True,
    }
    assert ", bargain," not in chapter_one_objective_overlay(river)["objective_hint"].casefold()

