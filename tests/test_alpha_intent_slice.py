"""Representative closed-alpha contract: intent, truth, economy, and recall."""

from __future__ import annotations

import asyncio
import random
from dataclasses import asdict
import json

import pytest

from app.director.interpret import interpret_player_text
from app.engine.location_atmosphere import location_arrival_atmosphere
from app.engine.service import GameEngine
from app.engine.equipment import load_character_state
from app.engine.rng_state import bind_engine_rng, capture_engine_rng
from app.settings import get_settings


def _landing_hero() -> tuple[GameEngine, object]:
    game = GameEngine(random.Random(7))
    hero = game.create_character(5, "Alpha", "human", "rogue")
    hero.location = "The Moonbroken Landing"
    hero.quest_flags.update(
        {
            "caldus_warden_victory_reported": True,
            "green_hand_quest_accepted": True,
            "moonbroken_landing_surveyed": True,
        }
    )
    return game, hero


@pytest.mark.parametrize("language, phrase", [
    ("en", "I fix Rell with a cold stare until he drops the false toll"),
    ("cs", "Zastavím Rella chladným pohledem, aby vzdal falešné mýto"),
])
@pytest.mark.parametrize("tier", ["lite", "normal"])
def test_alpha_free_intent_reaches_same_mechanical_landing_contract(language, phrase, tier):
    game, hero = _landing_hero()
    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier=tier,
            settings=get_settings(),
            language=language,
        )
    )

    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "landing.persuade_rell"
    result, _ = game.resolve_action(hero, interpreted.action_text, None)

    assert result.state_changed is True
    assert result.action_rejected is False
    assert any("Intimidation" in line for line in result.events)


@pytest.mark.parametrize("tier", ["lite", "normal"])
def test_alpha_question_is_not_a_command_and_keeps_state(tier):
    game = GameEngine(random.Random(8))
    hero = game.create_character(1, "Alpha", "human", "fighter")
    hero.location = "The Whispering Cellar"
    before_flags = dict(hero.quest_flags)

    interpreted = asyncio.run(
        interpret_player_text(
            "Do I open the panel?",
            hero,
            narration_tier=tier,
            settings=get_settings(),
            language="en",
        )
    )

    assert interpreted.kind == "clarification"
    assert interpreted.proposal is not None
    assert interpreted.proposal.needs_clarification is True
    assert hero.quest_flags == before_flags


def test_alpha_free_intent_leaves_a_later_truthful_consequence():
    game, hero = _landing_hero()
    interpreted = asyncio.run(
        interpret_player_text(
            "Zastavím Rella chladným pohledem, aby vzdal falešné mýto",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs",
        )
    )
    result, _ = game.resolve_action(hero, interpreted.action_text, None)

    assert result.state_changed is True
    assert hero.quest_flags["green_hand_toll_persuade_failed"] is True
    atmosphere = location_arrival_atmosphere(hero).casefold()
    assert "persuasion failed" in atmosphere
    assert "gold" in atmosphere or "steel" in atmosphere


def test_natural_brass_mark_intent_routes_and_reappears_as_market_consequence():
    """Fresh hero: inspect evidence, follow it, then use the same evidence at Nib."""
    game = GameEngine(random.Random(4))
    hero = game.create_character(1, "Natural", "human", "rogue")
    hero.quest_flags["cellar_panel_opened"] = True

    travel, _ = game.resolve_action(hero, "travel to The Sunken Corridor", None)
    assert travel.state_changed is True
    inspect, _ = game.resolve_action(hero, "inspect the brass token in the silt", None)
    assert inspect.state_changed is True
    assert hero.quest_flags.get("disc_clue_sunken_corridor") is True

    before_question = (hero.location, dict(hero.quest_flags))
    question = asyncio.run(
        interpret_player_text(
            "Mohu sledovat značku zlomeného měsíce k tržišti?",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs",
        )
    )
    assert question.kind == "clarification"
    assert (hero.location, hero.quest_flags) == before_question

    follow = asyncio.run(
        interpret_player_text(
            "Sleduju značku zlomeného měsíce k tržišti",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs",
        )
    )
    assert follow.kind == "normalized"
    assert follow.proposal is not None
    assert follow.proposal.interaction_id == "corridor.follow_brass_token_to_market"
    routed, _ = game.resolve_action(hero, follow.action_text, None)
    assert routed.state_changed is True
    assert hero.location == "The Shrine of the Forgotten"

    onward, _ = game.resolve_action(hero, "travel to The Goblin Market", None)
    assert onward.state_changed is True
    press = asyncio.run(
        interpret_player_text(
            "Předložím Nibovi mosazný žeton s měsícem",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs",
        )
    )
    assert press.kind == "normalized"
    assert press.proposal is not None
    assert press.proposal.interaction_id == "market.press_brass_moon_token"
    pressed, _ = game.resolve_action(hero, press.action_text, None)
    assert pressed.state_changed is True
    assert hero.quest_flags.get("corridor_brass_moon_pressed_on_nib") is True
    assert any("fence" in line.casefold() or "překup" in line.casefold() for line in pressed.events)

    capture_engine_rng(hero, game)
    reloaded = load_character_state(json.loads(json.dumps(asdict(hero))))
    reloaded_game = GameEngine()
    bind_engine_rng(reloaded, reloaded_game)
    assert reloaded.quest_flags.get("corridor_brass_moon_pressed_on_nib") is True

