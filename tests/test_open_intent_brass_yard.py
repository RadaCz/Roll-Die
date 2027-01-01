"""Open Intent — North Brass Yard (Vex): distinct free-text approaches → engine paths."""

from __future__ import annotations

import random

import pytest

from app.director.brass_yard_open_intent import (
    brass_yard_open_intent_proposal,
    classify_brass_yard_approach,
)
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.green_hand_brass_yard import (
    BRASS_YARD,
    FLAG_ALARM_DISABLED,
    FLAG_NORTH_YARD_KNOWN,
    FLAG_VEX_BOUGHT_OFF,
    FLAG_VEX_EXPOSED,
    vex_hush_gp,
)
from app.engine.models import RollResult
from app.engine.service import GameEngine


def _hero_at_yard(klass: str = "rogue", **flags) -> tuple[GameEngine, object]:
    game = GameEngine(random.Random(42))
    hero = game.create_character(1, "Yard Intent", "human", klass)
    hero.level = 3
    hero.location = BRASS_YARD
    hero.gold = max(int(getattr(hero, "gold", 0) or 0), 40)
    hero.quest_flags = {FLAG_NORTH_YARD_KNOWN: True, **flags}
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Zhasnu signální lucernu a přestřihnu křídové dráty.", "alarm"),
        ("I'll douse the trip-lantern and mute the chalk alarm wires.", "alarm"),
        ("Disable the chalk alarm with my thieves' tools.", "alarm"),
        ("Podplatím Vexe, ať zastaví vozy.", "bribe"),
        ("I slip Vex hush gold to stop the north brass wagons.", "bribe"),
        ("Prohledám hromady mosazi kvůli manifestům.", "investigate"),
        ("Search the brass stacks for shipping manifests.", "investigate"),
        ("Vydávám se za posla a oklamu Vexe.", "social"),
        ("I pose as a Green Hand courier to bluff Vex.", "social"),
        ("Předložím mu důkaz ze Soft Ledger.", "social"),
        ("I'll intimidate Vex until he backs down.", "social"),
        ("Zaútočím na Vexe mezi hromadami.", "fight"),
        ("I draw steel and challenge Vex in the yard.", "fight"),
        ("Vydám se na Molo zlomeného měsíce.", "travel_wharf"),
        ("Vrátím se na Gobliní trh.", "travel_market"),
        ("Zkusím tu něco s Vexem.", "ambiguous"),
        ("travel to The Goblin Market", "travel_market"),
    ],
)
def test_classify_brass_yard_approaches(phrase, approach):
    assert classify_brass_yard_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase,interaction_id,language",
    [
        ("Zhasnu signální lucernu a přestřihnu křídové dráty.", "brass_yard.disable_alarm", "cs"),
        ("I'll mute the chalk alarm with thieves' tools.", "brass_yard.disable_alarm", "en"),
        ("Podplatím Vexe výkupným.", "brass_yard.buy_hush", "cs"),
        ("I pay Vex hush gold.", "brass_yard.buy_hush", "en"),
        ("Prohledám manifesty v hromadách mosazi.", "brass_yard.investigate", "cs"),
        ("Copy the brass shipping manifests.", "brass_yard.investigate", "en"),
        ("Oklamu Vexe, že jsem posel z trhu.", "brass_yard.persuade_vex", "cs"),
        ("I bluff Vex as a courier.", "brass_yard.persuade_vex", "en"),
        ("Zaútočím na Vexe.", "brass_yard.fight_vex", "cs"),
        ("Attack Vex's enforcers.", "brass_yard.fight_vex", "en"),
    ],
)
def test_lite_maps_brass_yard_open_intent(phrase, interaction_id, language):
    _, hero = _hero_at_yard()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


@pytest.mark.parametrize(
    "phrase,interaction_id,flags",
    [
        (
            "Vezmu manifesty ke Caldusovi do svatyně.",
            "brass_yard.report_caldus",
            {FLAG_VEX_EXPOSED: True},
        ),
        (
            "Předložím Caldusovi manifesty z mosazného dvora.",
            "brass_yard.report_caldus",
            {FLAG_VEX_EXPOSED: True},
        ),
        ("Vrátím se na Gobliní trh.", "travel.to_goblin_market", {}),
        (
            "Vydám se na Molo zlomeného měsíce.",
            "brass_yard.travel_broken_moon_wharf",
            {"green_hand_adventure_complete": True, "broken_moon_wharf_known": True},
        ),
    ],
)
def test_common_czech_brass_yard_handoffs_bind_live_chips(phrase, interaction_id, flags):
    _, hero = _hero_at_yard(**flags)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("survey the yard", "en"),
        ("look around", "en"),
        ("prohlédnu dvůr", "cs"),
    ],
)
def test_brass_yard_survey_phrases_bind_explore_chip(phrase, language):
    _, hero = _hero_at_yard()
    pkg = build_scene_package(hero)
    assert "explore.survey" in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "explore.survey"
    assert proposal.narrative_only is False


def test_ambiguous_brass_yard_clarifies_without_mutation():
    game, hero = _hero_at_yard()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = brass_yard_open_intent_proposal("Zkusím tu něco s Vexem.", pkg, language="cs")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


def test_natural_alarm_disable_mutates_yard_state():
    """Rogue class-shaped path: tools/alarm wording → explore handler, no ambush."""
    game, hero = _hero_at_yard("rogue")
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "Ztlumím křídový alarm zlodějským nářadím.", pkg, language="cs"
    )
    assert proposal and proposal.interaction_id == "brass_yard.disable_alarm"
    result, monster = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed
    assert monster is None
    assert hero.quest_flags.get(FLAG_ALARM_DISABLED)


def test_natural_bribe_opens_wharf_on_next_quest_step():
    """Pay path persists adventure completion and unlocks Broken Moon Wharf."""
    game, hero = _hero_at_yard("fighter")
    cost = vex_hush_gp(hero.quest_flags)
    hero.gold = cost + 5
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Zaplatím Vexovi výkupné za severní mosaz.", pkg, language="cs")
    assert proposal and proposal.interaction_id == "brass_yard.buy_hush"
    gold_before = hero.gold
    result, monster = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed and monster is None
    assert hero.quest_flags.get(FLAG_VEX_BOUGHT_OFF)
    assert hero.quest_flags.get("broken_moon_wharf_known")
    assert hero.gold == gold_before - cost
    assert hero.quest_flags.get("green_hand_adventure_complete")

    hero.location = "The Goblin Market"
    market_pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in market_pkg["interactions"]}
    assert "market.travel_broken_moon_wharf" in ids


def test_natural_investigate_exposes_then_shrine_recall(monkeypatch):
    """Investigation skill path → exposed flag → Caldus can read proof later."""
    game, hero = _hero_at_yard("cleric")

    def winning_inv(_hero, skill, dc):
        assert skill == "Investigation"
        return RollResult(dice="d20", values=(18,), modifier=0, total=18), True, ""

    monkeypatch.setattr(game, "skill_check", winning_inv)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "Prozkoumám manifesty za hromadami mosazi.", pkg, language="cs"
    )
    assert proposal and proposal.interaction_id == "brass_yard.investigate"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_VEX_EXPOSED)
    assert any("Caldus" in e for e in result.events)

    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags[FLAG_VEX_EXPOSED] = True
    result2, _ = game.resolve_action(
        hero, "report the brass manifests to Caldus", None
    )
    assert result2.state_changed
    assert hero.quest_flags.get("green_hand_adventure_complete")


def test_natural_slip_hush_phrase_pays_without_quote_only():
    game, hero = _hero_at_yard()
    cost = vex_hush_gp(hero.quest_flags)
    hero.gold = cost + 10
    phrase = "I'll slip Vex hush gold to stop the north brass wagons."
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal and proposal.interaction_id == "brass_yard.buy_hush"
    gold_before = hero.gold
    result, _ = game.resolve_action(hero, phrase, None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_VEX_BOUGHT_OFF)
    assert hero.gold == gold_before - cost
    assert not any("say you pay if you agree" in e.casefold() for e in result.events)


def test_price_inquiry_does_not_spend_hush_via_open_intent():
    game, hero = _hero_at_yard("fighter")
    before_gold = hero.gold
    pkg = build_scene_package(hero)
    proposal = lite_interpret("How much is Vex hush gold?", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "brass_yard.ask_hush_price"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert not result.state_changed
    assert f"{vex_hush_gp(hero.quest_flags)} gp" in " ".join(result.events)
    assert hero.gold == before_gold
    assert not hero.quest_flags.get(FLAG_VEX_BOUGHT_OFF)


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Kolik chce Vex za mlčení?", "cs"),
        ("what does Vex charge for hush gold", "en"),
    ],
)
def test_price_inquiry_binds_authoritative_quote_without_spending(phrase, language):
    game, hero = _hero_at_yard("fighter")
    before_gold = hero.gold
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "brass_yard.ask_hush_price"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert not result.state_changed
    assert f"{vex_hush_gp(hero.quest_flags)} gp" in " ".join(result.events)
    assert hero.gold == before_gold


def test_resolved_vex_exposes_direct_wharf_route_chip_and_free_text():
    game, hero = _hero_at_yard("fighter")
    hero.quest_flags.update({"green_hand_adventure_complete": True, "broken_moon_wharf_known": True})
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "brass_yard.travel_broken_moon_wharf" in ids
    route = next(
        row for row in pkg["interactions"]
        if row["interaction_id"] == "brass_yard.travel_broken_moon_wharf"
    )
    assert route["label"] == "Travel to the Broken Moon Wharf via Goblin Market"
    proposal = lite_interpret("travel to The Broken Moon Wharf", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "brass_yard.travel_broken_moon_wharf"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed
    assert hero.location == "The Goblin Market"
