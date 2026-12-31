"""Open Intent — Soft Ledger Cut and Bell Warden's Pit free text."""

from __future__ import annotations

import pytest

from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.green_hand_arc import FLAG_COURIER_MET, FLAG_NORTH_YARD_KNOWN, SOFT_LEDGER
from app.engine.broken_moon_wharf import FLAG_WHARF_KNOWN
from app.engine.service import GameEngine

PIT = "The Bell Warden's Pit"


def _hero_soft_ledger():
    game = GameEngine()
    hero = game.create_character(1, "Ledger Intent", "human", "fighter")
    hero.location = SOFT_LEDGER
    hero.quest_flags[FLAG_COURIER_MET] = True
    return game, hero


def _hero_pit_prep():
    game = GameEngine()
    hero = game.create_character(1, "Pit Intent", "human", "fighter")
    hero.location = PIT
    hero.level = 3
    hero.quest_flags["vault_unlocked"] = True
    return game, hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("read the soft ledger", "soft_ledger.read"),
        ("přečtu měkkou účetní knihu", "soft_ledger.read"),
        ("travel to The Goblin Market", "soft_ledger.travel_market"),
    ],
)
def test_soft_ledger_open_intent_binds(phrase, interaction_id):
    _, hero = _hero_soft_ledger()
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="en" if phrase.startswith("travel") else "cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("look at the ledger", "en"),
        ("browse the manifests", "en"),
        ("kouknu na knihu", "cs"),
    ],
)
def test_soft_ledger_casual_read_phrases_bind(phrase, language):
    _, hero = _hero_soft_ledger()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "soft_ledger.read"
    assert proposal.narrative_only is False


def test_soft_ledger_brass_yard_travel_when_known():
    _, hero = _hero_soft_ledger()
    hero.quest_flags[FLAG_NORTH_YARD_KNOWN] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret("head to the North Brass Yard", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "soft_ledger.travel_brass_yard"


@pytest.mark.parametrize(
    "phrase",
    [
        "return to wharf",
        "back to the pier",
    ],
)
def test_soft_ledger_wharf_return_binds_market_travel(phrase):
    _, hero = _hero_soft_ledger()
    hero.quest_flags[FLAG_WHARF_KNOWN] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "soft_ledger.travel_market"
    assert proposal.narrative_only is False


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("survey the cut", "en"),
        ("look around", "en"),
        ("what can I see here", "en"),
    ],
)
def test_soft_ledger_survey_phrases_bind_explore_chip(phrase, language):
    _, hero = _hero_soft_ledger()
    pkg = build_scene_package(hero)
    assert "explore.survey" in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "explore.survey"
    assert proposal.narrative_only is False


def test_soft_ledger_return_explains_market_handoff_to_wharf():
    _, hero = _hero_soft_ledger()
    hero.quest_flags[FLAG_WHARF_KNOWN] = True
    pkg = build_scene_package(hero)
    row = next(item for item in pkg["interactions"] if item["interaction_id"] == "soft_ledger.travel_market")
    assert row["label"] == "Return to the Goblin Market for the Broken Moon Wharf"


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Return to the Goblin Market for the Broken Moon Wharf", "en"),
        ("Zpět na Gobliní trh k cestě na Molo zlomeného měsíce", "cs"),
        ("Travel to the North Brass Yard", "en"),
        ("Cesta na Severní mosazný dvůr", "cs"),
    ],
)
def test_soft_ledger_travel_chip_labels_not_narrative_only(phrase, language):
    _, hero = _hero_soft_ledger()
    hero.quest_flags[FLAG_NORTH_YARD_KNOWN] = True
    hero.quest_flags[FLAG_WHARF_KNOWN] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id in {
        "soft_ledger.travel_market",
        "soft_ledger.travel_brass_yard",
    }


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("study the toll carving on the wall", "pit.inspect_toll_carving"),
        ("attack the Bell Warden", "pit.attack_warden"),
        ("zaútočím na strážce zvonu", "pit.attack_warden"),
    ],
)
def test_pit_open_intent_binds(phrase, interaction_id):
    _, hero = _hero_pit_prep()
    pkg = build_scene_package(hero)
    lang = "cs" if "zaútoč" in phrase else "en"
    proposal = lite_interpret(phrase, pkg, language=lang)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("return to vault", "travel.to_vault_of_echoes"),
        ("go down and fight", "pit.attack_warden"),
    ],
)
def test_pit_travel_and_fight_phrases_bind(phrase, interaction_id):
    _, hero = _hero_pit_prep()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.narrative_only is False


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Travel to Vault of Echoes", "en"),
        ("Cesta do Komnaty ozvěn", "cs"),
    ],
)
def test_pit_vault_travel_chip_labels_not_narrative_only(phrase, language):
    _, hero = _hero_pit_prep()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "travel.to_vault_of_echoes"
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "extra_flags,phrase,interaction_id",
    [
        (
            {"mc_abandoned_prisoner": True},
            "look at the chains",
            "pit.inspect_answering_chains",
        ),
        (
            {"mc_freed_prisoner": True},
            "study the chalk",
            "pit.inspect_scribe_chalk_rim",
        ),
    ],
)
def test_pit_chalk_and_chains_bind_when_prep_chips_exist(extra_flags, phrase, interaction_id):
    _, hero = _hero_pit_prep()
    hero.quest_flags.update(extra_flags)
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.narrative_only is False
