"""Representative closed-alpha contract: intent, truth, economy, and recall."""

from __future__ import annotations

import asyncio
import random

import pytest

from app.director.interpret import interpret_player_text
from app.engine.location_atmosphere import location_arrival_atmosphere
from app.engine.service import GameEngine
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

