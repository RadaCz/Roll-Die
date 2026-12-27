"""Vertical-slice integrity glue: API interpret must use scene-bound Lite results.

Does not re-implement Lite/NPC binding (covered by test_lite_npc_talk_context.py) or
quest persistence (test_world_consistency_reload.py). Proves the missing wiring layer.
"""

from __future__ import annotations

import asyncio

from app.director.interpret import interpret_player_text
from app.engine.service import GameEngine
from app.settings import get_settings


def test_api_interpret_talk_to_caldus_normalizes_active_quest_interaction():
    game = GameEngine()
    hero = game.create_character(1, "Slice", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"

    interpreted = asyncio.run(
        interpret_player_text(
            "talk to Caldus",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="en",
        )
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "shrine.talk_caldus_bell"
    assert interpreted.action_text.casefold().endswith("talk to caldus")
    assert "about the shrine bell" not in interpreted.action_text.casefold()

    result, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert not result.state_changed
    assert not hero.quest_flags.get("bell_quest_accepted")
    assert result.action_rejected is False


def test_api_interpret_topical_caldus_bell_talk_still_accepts_quest():
    game = GameEngine()
    hero = game.create_character(2, "SliceBell", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"

    interpreted = asyncio.run(
        interpret_player_text(
            "talk to Caldus about the shrine bell",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="en",
        )
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "shrine.talk_caldus_bell"
    assert "bell" in interpreted.action_text.casefold()

    result, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert result.state_changed
    assert hero.quest_flags.get("bell_quest_accepted")
    assert result.action_rejected is False
