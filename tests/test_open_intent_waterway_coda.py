"""Post-breach waterway coda: typed Send must bind shrine/corridor/market chips."""

import pytest

from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from tests.test_waterway_silt_coda import _post_silt_hero


def _hero_at(**flags):
    _game, hero = _post_silt_hero(**flags)
    return hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("tell Caldus the silt-heart stilled", "shrine.report_silt_heart_stilled"),
        ("report to Caldus that the river pulse went quiet", "shrine.report_silt_heart_stilled"),
        (
            "Caldus, the silt heart finally stilled after the Echo Ward",
            "shrine.report_silt_heart_stilled",
        ),
    ],
)
def test_shrine_silt_report_typed_send(phrase, interaction_id):
    hero = _hero_at()
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


def test_shrine_gossip_seal_typed_send():
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
    )
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    phrase = "tell Caldus to seal the market gossip with the wet brass chalk"
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.seal_waterway_gossip"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "walk the pilgrim watch",
        "patrol the corridor for pilgrims",
        "listen for pilgrims on the watch",
    ],
)
def test_corridor_pilgrim_watch_typed_send(phrase):
    hero = _hero_at(waterway_river_ledger_closed=True, waterway_pilgrim_watch_named=True)
    hero.location = "The Sunken Corridor"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.pilgrim_watch_patrol"
    assert not proposal.narrative_only


def test_market_fence_line_typed_send():
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
    )
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    proposal = lite_interpret("ask Nib about the market fence line", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.waterway_fence_line"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "search the fence board for wet brass chalk",
        "pry the loose plank behind Nib for brass chalk",
    ],
)
def test_market_fence_chalk_typed_send(phrase):
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
    )
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.search_waterway_fence_chalk"
    assert not proposal.needs_clarification
    assert not proposal.narrative_only