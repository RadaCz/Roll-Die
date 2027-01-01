"""Open Intent honesty — natural CS/EN green-hand ask → Caldus lore."""

from __future__ import annotations

import pytest

from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.discoveries import SHRINE_CLUE_FLAG
from app.engine.service import GameEngine

SHRINE = "The Shrine of the Forgotten"
ASK = "shrine.ask_green_hand"
STUDY = "shrine.study_map_fragment"


def _hero_green_ready():
    game = GameEngine()
    hero = game.create_character(1, "Green Intent", "human", "fighter")
    hero.location = SHRINE
    hero.quest_flags[SHRINE_CLUE_FLAG] = True
    return game, hero


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("ask Caldus about the green hand", "en"),
        ("ask Caldus about the green hand fragment", "en"),
        ("Show Caldus the green map scrap", "en"),
        ("Tell Caldus about the green hand mark", "en"),
        ("Talk to Caldus about the green fragment", "en"),
        ("Zeptej se Calduse na zelenou ruku", "cs"),
        ("Zeptám se Calduse na zelenou ruku", "cs"),
        ("Ukážu Caldusovi zelený útržek mapy", "cs"),
        ("Ukazu Caldusovi zelený fragment", "cs"),
        ("Promluvím s Caldusem o zelené ruce", "cs"),
        ("Řeknu Caldusovi o zelené značce", "cs"),
        ("Zeptám se na zelenou ruku", "cs"),
        ("Co znamená zelená ruka, Caldusi?", "cs"),
    ],
)
def test_natural_ask_green_hand_binds(phrase, language):
    _, hero = _hero_green_ready()
    pkg = build_scene_package(hero)
    assert ASK in {row["interaction_id"] for row in pkg["interactions"]}

    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == ASK
    assert proposal.needs_clarification is False
    assert "green hand" in (proposal.normalized_action or "").casefold()


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("study the map fragment", "en"),
        ("Decipher the green hand fragment", "en"),
        ("Prostuduji útržek mapy", "cs"),
        ("Rozluštím zelený fragment", "cs"),
        ("Co znamená ten útržek?", "cs"),
    ],
)
def test_study_map_still_binds_without_caldus(phrase, language):
    _, hero = _hero_green_ready()
    pkg = build_scene_package(hero)
    assert STUDY in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == STUDY
    assert proposal.needs_clarification is False


def test_ask_green_hand_resolves_lore_flag():
    game, hero = _hero_green_ready()
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Zeptám se Calduse na zelenou ruku", pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == ASK
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed is True
    assert hero.quest_flags.get("green_hand_lore") is True


def _hero_at_green_hand_shrine(**flags):
    game = GameEngine()
    hero = game.create_character(1, "Green Handoff", "human", "fighter")
    hero.location = SHRINE
    hero.quest_flags.update(flags)
    return game, hero


@pytest.mark.parametrize(
    "phrase",
    [
        "Promluvím s Caldusem o konci mosazné války",
        "Řeknu Caldusovi, že Green Hand skončila",
        "Uzavřu s Caldusem válku Green Hand",
    ],
)
def test_common_czech_green_hand_close_phrases_bind_the_coda_chip(phrase):
    _, hero = _hero_at_green_hand_shrine(
        green_hand_coda_ready=True,
        green_hand_adventure_complete=True,
        green_hand_quest_complete=True,
    )
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.close_green_hand_war"
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase",
    [
        "Zeptám se Calduse na Echo Ward",
        "Promluvím s Caldusem o Echo Ward",
    ],
)
def test_echo_topic_does_not_fall_back_to_unrelated_caldus_talk_before_close(phrase):
    _, hero = _hero_at_green_hand_shrine(
        green_hand_coda_ready=True,
        green_hand_adventure_complete=True,
        green_hand_quest_complete=True,
    )
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id is None
    assert proposal.needs_clarification is True
    assert "uzavři" in (proposal.clarification_question or "").casefold()


def test_echo_topic_binds_ask_and_travel_after_the_campaign_handoff():
    _, hero = _hero_at_green_hand_shrine(
        green_hand_campaign_complete=True,
        echo_ward_quest_offered=True,
    )
    pkg = build_scene_package(hero)
    ask = lite_interpret("Zeptám se Calduse na Echo Ward", pkg, language="cs")
    assert ask is not None
    assert ask.interaction_id == "shrine.ask_echo_ward"
    hero.quest_flags["echo_ward_quest_accepted"] = True
    pkg = build_scene_package(hero)
    travel = lite_interpret("Vydám se na cestu k Echo Ward", pkg, language="cs")
    assert travel is not None
    assert travel.interaction_id == "shrine.travel_echo_ward_corridor"
