"""CS podívat se na … must bind existing inspect chips (unauthored look-at)."""

from __future__ import annotations

import pytest

from app.director.crypt_open_intent import classify_crypt_approach
from app.director.lite_interpreter import lite_interpret
from app.director.market_open_intent import classify_market_approach
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine
from tests.test_open_intent_waterway_coda import _post_invent_hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("podívat se na sarkofág", "crypt.inspect_sarcophagus"),
        ("podívat se na mísu", "shrine.inspect_bowl"),
        ("podívat se na Nibův stánek", "market.inspect_stall"),
    ],
)
def test_podivat_look_at_binds_inspect_chips(phrase, interaction_id):
    game = GameEngine()
    hero = game.create_character(1, "Look At", "human", "rogue")
    if interaction_id.startswith("crypt"):
        hero.location = "The Forgotten Crypt"
    elif interaction_id.startswith("shrine"):
        hero.location = "The Shrine of the Forgotten"
    else:
        hero.location = "The Goblin Market"
        hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False


def test_classify_crypt_podivat_sarkofag():
    assert classify_crypt_approach("podívat se na sarkofág") == "inspect"


def test_classify_market_podivat_stall():
    assert classify_market_approach("podívat se na Nibův stánek") == "inspect_stall"


@pytest.mark.parametrize(
    "phrase",
    [
        "předlož Nibovi mosazný žeton",
        "present the brass token to Nib",
    ],
)
def test_brass_token_press_still_binds_after_stall_look_at_matcher(phrase):
    game = GameEngine()
    hero = game.create_character(1, "Token", "human", "rogue")
    hero.location = "The Goblin Market"
    hero.quest_flags["bell_quest_accepted"] = True
    hero.quest_flags["disc_clue_sunken_corridor"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs" if "předlož" in phrase else "en")
    assert proposal is not None
    assert proposal.interaction_id == "market.press_brass_moon_token"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "invent my next move against the smugglers",
        "trace the brass chalk smugglers at Nib fence using my ferry grease read",
        "case the brass chalk trail at Nib's fence board",
    ],
)
def test_invent_brass_still_binds_after_stall_look_at_matcher(phrase):
    _game, hero = _post_invent_hero("cleric")
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.invent_brass_scheme"
    assert not proposal.narrative_only
    assert not proposal.needs_clarification