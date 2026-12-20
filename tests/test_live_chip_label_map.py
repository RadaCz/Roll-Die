"""Live UI chip labels (EN label_key + CS i18n) must bind existing handlers in Lite."""

from __future__ import annotations

import pytest

from app.settings import get_settings
from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine


def _hero(location: str = "The Sunken Corridor", *, background: str = "folk_hero", **flags: bool):
    game = GameEngine()
    hero = game.create_character(
        1,
        "Chip",
        "human",
        "fighter",
        background=background,
        class_skills=["Athletics", "Insight"],
    )
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


@pytest.mark.parametrize(
    "phrase,language,interaction_id,expected_action",
    [
        (
            "Prozkoumat okolí",
            "cs",
            "explore.survey",
            "search The Sunken Corridor",
        ),
        (
            "Survey the area",
            "en",
            "explore.survey",
            "search The Sunken Corridor",
        ),
        (
            "Cesta ke Svatyni zapomenutých",
            "cs",
            "travel.to_shrine_of_the_forgotten",
            "travel to The Shrine of the Forgotten",
        ),
        (
            "Travel to The Shrine of the Forgotten",
            "en",
            "travel.to_shrine_of_the_forgotten",
            "travel to The Shrine of the Forgotten",
        ),
    ],
)
def test_lite_maps_survey_and_travel_chip_labels(
    phrase, language, interaction_id, expected_action,
):
    _, hero = _hero()
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == interaction_id
    assert proposal.normalized_action == expected_action


def test_lite_maps_hospitality_chip_labels_not_narrative_only():
    _, hero = _hero(background="folk_hero")
    pkg = build_scene_package(hero)
    for phrase, language in (
        ("Call on rustic hospitality", "en"),
        ("Spolehnout na lidovou pohostinnost", "cs"),
    ):
        proposal = lite_interpret(phrase, pkg, language=language)
        assert proposal is not None
        assert proposal.narrative_only is False
        assert proposal.normalized_action == "call on rustic hospitality"


def test_lite_maps_cs_goblin_market_travel_from_shrine():
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Cesta na Gobliní trh", pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == "travel.to_goblin_market"
    assert proposal.normalized_action == "travel to The Goblin Market"


def test_hospitality_chip_reaches_engine_for_folk_hero():
    game, hero = _hero(background="folk_hero", mara_warned=True)
    result, _ = game.resolve_action(hero, "Spolehnout na lidovou pohostinnost", None)
    assert result.state_changed
    assert hero.quest_flags.get("bg_folk_hero_hospitality_used")


@pytest.mark.parametrize(
    "phrase",
    [
        "Travel to Goblin Market",
        "Travel to Gobliní trh",
        "Cesta na Gobliní trh",
    ],
)
def test_lite_maps_mixed_and_cs_goblin_travel_from_shrine(phrase):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "travel.to_goblin_market"
    assert proposal.normalized_action == "travel to The Goblin Market"


@pytest.mark.parametrize(
    "phrase",
    [
        "Travel to Sunken Corridor",
        "Travel to Potopená chodba",
        "Cesta do Potopené chodby",
    ],
)
def test_lite_maps_mixed_and_cs_corridor_travel_from_shrine(phrase):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "travel.to_sunken_corridor"


def test_lite_maps_corridor_follow_tracks_and_waterway_chip_labels():
    _, hero = _hero(disc_track_sunken_corridor=True, mara_warned=True)
    pkg = build_scene_package(hero)
    tracks = lite_interpret("Sledovat mokré stopy ke svatyni", pkg, language="cs")
    assert tracks is not None
    assert tracks.interaction_id == "corridor.follow_tracks_to_shrine"
    water = lite_interpret("Následovat tok vody do Podzemní řeky", pkg, language="cs")
    assert water is not None
    assert water.interaction_id == "corridor.follow_waterway"


@pytest.mark.asyncio
async def test_interpret_player_text_normalizes_hospitality_chip_not_narrative():
    _, hero = _hero(background="folk_hero", mara_warned=True)
    for phrase in ("Call on rustic hospitality", "Spolehnout na lidovou pohostinnost"):
        interpreted = await interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs" if "Spolehnout" in phrase else "en",
        )
        assert interpreted.kind == "normalized"
        assert interpreted.action_text == "call on rustic hospitality"


@pytest.mark.parametrize(
    "phrase,location,interaction_id,expected_action",
    [
        (
            "Cesta do Šeptajícího sklepa",
            "The Sunken Corridor",
            "travel.to_whispering_cellar",
            "travel to The Whispering Cellar",
        ),
        (
            "Cesta k Podzemní řece",
            "The Sunken Corridor",
            "travel.to_underground_river",
            "travel to The Underground River",
        ),
        (
            "Cesta do Zapomenuté krypty",
            "The Underground River",
            "travel.to_forgotten_crypt",
            "travel to The Forgotten Crypt",
        ),
    ],
)
def test_lite_maps_full_cs_travel_chip_labels(phrase, location, interaction_id, expected_action):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = location
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    assert proposal.normalized_action == expected_action


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,location,interaction_id,expected_action",
    [
        (
            "Cesta do Šeptajícího sklepa",
            "The Sunken Corridor",
            "travel.to_whispering_cellar",
            "travel to The Whispering Cellar",
        ),
        (
            "Cesta k Podzemní řece",
            "The Sunken Corridor",
            "travel.to_underground_river",
            "travel to The Underground River",
        ),
        (
            "Cesta do Zapomenuté krypty",
            "The Underground River",
            "travel.to_forgotten_crypt",
            "travel to The Forgotten Crypt",
        ),
    ],
)
async def test_interpret_player_text_normalizes_full_cs_travel_chips(
    phrase, location, interaction_id, expected_action,
):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = location
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    assert interpreted.action_text == expected_action