"""Combat open intent — mechanical passthrough and scene attack binding."""

from __future__ import annotations

from app.director.combat_open_intent import combat_open_intent_proposal
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine


def test_combat_passthrough_end_turn():
    game = GameEngine()
    hero = game.create_character(1, "Combat Intent", "human", "fighter")
    hero.location = "The Whispering Cellar"
    hero.in_combat = True
    pkg = build_scene_package(hero)
    proposal = combat_open_intent_proposal("end turn", pkg, language="en")
    assert proposal is not None
    assert proposal.intent_kind == "end_turn"
    assert proposal.interaction_id is None


def test_combat_attack_free_text_passthrough():
    game = GameEngine()
    hero = game.create_character(1, "Bandit Fight", "human", "fighter")
    hero.location = "The Bandit Camp"
    hero.in_combat = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret("attack the bandit captain", pkg, language="en")
    assert proposal is not None
    assert proposal.intent_kind == "attack"