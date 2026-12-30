"""Corridor broken-moon brass token → Mara/Caldus/Nib living OPTIONS (inspect is not a dead end)."""

from __future__ import annotations

import pytest

from app.campaign_facts import record_fact_for_quest_flag
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine


def _hero(location: str = "The Sunken Corridor", **flags: bool):
    game = GameEngine()
    hero = game.create_character(1, "Moon", "human", "fighter")
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


@pytest.mark.parametrize(
    "phrase,language,interaction_id,expected_action",
    [
        (
            "Prozkoumat mosazný žeton v bahně",
            "cs",
            "corridor.inspect_brass_token",
            "inspect the brass token in the silt",
        ),
        (
            "Study the brass token in the silt",
            "en",
            "corridor.inspect_brass_token",
            "inspect the brass token in the silt",
        ),
        (
            "Sledovat pečeť zlomeného měsíce k Tržišti",
            "cs",
            "corridor.follow_brass_token_to_market",
            None,
        ),
        (
            "Follow the broken-moon mark toward the Market",
            "en",
            "corridor.follow_brass_token_to_market",
            None,
        ),
        (
            "Reach the Goblin Market via the Shrine",
            "en",
            "corridor.follow_brass_token_to_market",
            None,
        ),
        (
            "Dojít na Gobliní trh přes Svatyni",
            "cs",
            "corridor.follow_brass_token_to_market",
            None,
        ),
        (
            "Zeptat se Mary na mosazný žeton",
            "cs",
            "corridor.ask_mara_brass_token",
            "ask Mara about the brass token",
        ),
    ],
)
def test_lite_maps_live_corridor_brass_chip_labels(
    phrase, language, interaction_id, expected_action,
):
    """Visible CS/EN corridor brass chips typed verbatim must bind existing handlers."""
    flags: dict[str, bool] = {}
    if interaction_id != "corridor.inspect_brass_token":
        flags["disc_clue_sunken_corridor"] = True
    if interaction_id == "corridor.ask_mara_brass_token":
        flags.update(mara_warned=True, heard_waterway_danger=True)
    _, hero = _hero(**flags)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == interaction_id
    if expected_action:
        assert proposal.normalized_action == expected_action


def test_inspect_brass_token_writes_fact_and_opens_mara_market_options():
    game, hero = _hero()
    result, _ = game.resolve_action(hero, "inspect the brass token in the silt", None)
    assert result.state_changed
    assert hero.quest_flags.get("disc_clue_sunken_corridor")
    assert any(
        f.get("fact_id") == "clue:corridor:broken_moon_brass_token"
        for f in (hero.campaign_facts or [])
    )
    assert any("Ask Mara" in line or "Market" in line for line in result.events)

    pkg = build_scene_package(hero)
    assert pkg is not None
    ix_ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "corridor.ask_mara_brass_token" in ix_ids
    assert "corridor.follow_brass_token_to_market" in ix_ids
    assert "corridor.inspect_brass_token" not in ix_ids
    token = next(o for o in pkg["objects"] if o["object_id"] == "corridor_broken_moon_brass_token")
    assert token["state"] == "logged"
    assert token["inspectable"] is False
    assert any("broken-moon" in fact.casefold() or "brass token" in fact.casefold() for fact in pkg["description_facts"])


def test_broken_moon_route_label_matches_its_first_hop():
    _, hero = _hero(disc_clue_sunken_corridor=True)
    pkg = build_scene_package(hero)
    route = next(
        row
        for row in pkg["interactions"]
        if row["interaction_id"] == "corridor.follow_brass_token_to_market"
    )
    assert route["label"] == "Reach the Goblin Market via the Shrine"
    assert route["suggested_action_text"] == "travel to The Shrine of the Forgotten"


def test_ask_mara_and_caldus_notice_brass_token():
    game, hero = _hero(disc_clue_sunken_corridor=True, mara_warned=True, heard_waterway_danger=True)
    record_fact_for_quest_flag(hero, "disc_clue_sunken_corridor")

    talk, _ = game.resolve_action(hero, "ask Mara about the brass token", None)
    assert any("broken-moon" in line.casefold() or "fence" in line.casefold() for line in talk.events)

    hero.location = "The Shrine of the Forgotten"
    shrine_pkg = build_scene_package(hero)
    assert shrine_pkg is not None
    assert any("broken-moon" in fact.casefold() or "brass token" in fact.casefold() for fact in shrine_pkg["description_facts"])

    caldus, _ = game.resolve_action(hero, "talk to Caldus", None)
    assert any("broken-moon" in line.casefold() or "brass" in line.casefold() for line in caldus.events)


def test_press_nib_with_brass_token_persists_and_opens_market_options():
    game, hero = _hero(
        "The Goblin Market",
        disc_clue_sunken_corridor=True,
        bell_quest_accepted=True,
    )
    record_fact_for_quest_flag(hero, "disc_clue_sunken_corridor")

    pkg = build_scene_package(hero)
    assert pkg is not None
    assert any(ix["interaction_id"] == "market.press_brass_moon_token" for ix in pkg["interactions"])
    assert any(
        "broken-moon" in fact.casefold() and "nib" in fact.casefold()
        for fact in pkg["description_facts"]
    )

    result, _ = game.resolve_action(hero, "confront Nib with the broken-moon brass token", None)
    assert result.state_changed
    assert hero.quest_flags.get("corridor_brass_moon_pressed_on_nib")
    assert hero.quest_flags.get("bell_market_rumor")
    assert any(
        f.get("fact_id") == "bargain:nib:broken_moon_token_pressed"
        for f in (hero.campaign_facts or [])
    )

    pkg2 = build_scene_package(hero)
    assert pkg2 is not None
    assert all(ix["interaction_id"] != "market.press_brass_moon_token" for ix in pkg2["interactions"])
    assert any("already admitted" in fact.casefold() for fact in pkg2["description_facts"])

    talk, _ = game.resolve_action(hero, "talk to Nib", None)
    assert any("broken-moon" in line.casefold() or "token" in line.casefold() for line in talk.events)


def test_brass_token_study_persists_across_reload_shape():
    game, hero = _hero()
    game.resolve_action(hero, "study the brass token in the silt", None)
    assert hero.quest_flags["disc_clue_sunken_corridor"] is True

    reloaded = hero
    pkg = build_scene_package(reloaded)
    assert pkg is not None
    assert "corridor.ask_mara_brass_token" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    assert any(
        f.get("fact_id") == "clue:corridor:broken_moon_brass_token"
        for f in (reloaded.campaign_facts or [])
    )
