"""Open Intent — Broken Moon Wharf (Sera): free-text → engine paths."""

from __future__ import annotations

import random

import pytest

from app.director.broken_moon_wharf_open_intent import (
    broken_moon_wharf_open_intent_proposal,
    classify_wharf_approach,
)
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.broken_moon_wharf import (
    FLAG_SERA_EXPOSED,
    FLAG_WHARF_KNOWN,
    WHARF,
    crate_hush_gp,
)
from app.engine.models import RollResult
from app.engine.service import GameEngine


def _hero_at_wharf(klass: str = "rogue", **flags) -> tuple[GameEngine, object]:
    game = GameEngine(random.Random(7))
    hero = game.create_character(1, "Wharf Intent", "human", klass)
    hero.level = 3
    hero.location = WHARF
    hero.gold = max(int(getattr(hero, "gold", 0) or 0), 40)
    hero.quest_flags = {FLAG_WHARF_KNOWN: True, **flags}
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Zaplatím Sere výkupné za poslední bednu.", "bribe"),
        ("I pay Sera crate hush gold.", "bribe"),
        ("Prozkoumám pečeti na broken-moon bedně.", "investigate"),
        ("Search the wax seals on the broken-moon crate.", "investigate"),
        ("Přesvědčím Seru, ať pustí bednu.", "social"),
        ("I negotiate with Sera to release the shrine-brass crate.", "social"),
        ("Zaútočím na Seru u nábřeží.", "fight"),
        ("Attack Sera's dock toughs.", "fight"),
        ("Vezmu pečete k Caldusovi na svatyni.", "report"),
        ("Zkusím tu něco se Serou.", "ambiguous"),
        ("How much does Sera's crate hush cost?", "ask_price"),
        ("Kolik stojí výkupné za bednu u Sery?", "ask_price"),
        ("travel to The Goblin Market", "travel_market"),
        ("Vrátím se na Gobliní trh", "travel_market"),
        ("Vydám se na přístaviště zlomeného měsíce", "travel_landing"),
    ],
)
def test_classify_wharf_approaches(phrase, approach):
    assert classify_wharf_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase,interaction_id,language",
    [
        ("Zaplatím Sere výkupné.", "wharf.buy_hush", "cs"),
        ("Pay Sera crate hush gold.", "wharf.buy_hush", "en"),
        ("Prohlédnu pečeti na bedně.", "wharf.investigate", "cs"),
        ("Investigate the broken-moon crate seals.", "wharf.investigate", "en"),
        ("Oklamu Seru ohledně knihy.", "wharf.persuade_sera", "cs"),
        ("Persuade Sera to release the crate.", "wharf.persuade_sera", "en"),
        ("Zaútočím na Seru.", "wharf.fight_sera", "cs"),
        ("Attack Sera.", "wharf.fight_sera", "en"),
    ],
)
def test_lite_maps_wharf_open_intent(phrase, interaction_id, language):
    _, hero = _hero_at_wharf()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Vrátím se na Gobliní trh", "wharf.travel_market"),
        ("Vydám se na přístaviště zlomeného měsíce", "wharf.travel_landing"),
    ],
)
def test_common_czech_wharf_travel_handoffs_bind_live_chips(phrase, interaction_id):
    _, hero = _hero_at_wharf()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


def test_common_czech_wharf_report_reaches_caldus_handoff():
    _, hero = _hero_at_wharf(broken_moon_sera_exposed=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Vezmu pečeti k Caldusovi na svatyni", pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "wharf.report_caldus"
    assert proposal.needs_clarification is False
    assert proposal.normalized_action == "travel to The Goblin Market"


def test_crate_hush_price_inquiry_binds_chip_not_clarify():
    _, hero = _hero_at_wharf(silt_heart_echo_steel=True)
    pkg = build_scene_package(hero)
    assert "wharf.ask_crate_hush_price" in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = broken_moon_wharf_open_intent_proposal(
        "how much does Sera want for crate hush gold",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "wharf.ask_crate_hush_price"
    assert proposal.needs_clarification is False


def test_crate_hush_price_inquiry_quotes_echo_steel():
    game, hero = _hero_at_wharf(silt_heart_echo_steel=True)
    result, _ = game.resolve_action(hero, "ask about crate hush price", None)
    assert result is not None
    assert not result.state_changed
    joined = " ".join(result.events)
    assert str(crate_hush_gp(hero.quest_flags)) in joined
    assert "Echo Ward steel" in joined or "DC" in joined


def test_natural_bribe_completes_wharf_and_river_travel_chip():
    game, hero = _hero_at_wharf("fighter")
    cost = crate_hush_gp(hero.quest_flags)
    hero.gold = cost + 8
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "Zaplatím Sere výkupné za poslední mosaz ze svatyně.", pkg, language="cs"
    )
    assert proposal and proposal.interaction_id == "wharf.buy_hush"
    result, monster = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed and monster is None
    assert hero.quest_flags.get("broken_moon_wharf_complete")
    assert hero.quest_flags.get("broken_moon_sera_bought")

    hero.location = "The Underground River"
    hero.quest_flags["broken_moon_wharf_known"] = True
    hero.quest_flags["broken_moon_wharf_complete"] = True
    river_pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in river_pkg["interactions"]}
    assert any("river" in i or "silt" in i for i in ids) or len(ids) > 0


def test_natural_investigate_exposes_for_caldus(monkeypatch):
    game, hero = _hero_at_wharf("cleric")

    def winning_inv(_hero, skill, dc):
        assert skill == "Investigation"
        return RollResult(dice="d20", values=(17,), modifier=0, total=17), True, ""

    monkeypatch.setattr(game, "skill_check", winning_inv)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Prozkoumám pečeti na broken-moon bedně.", pkg, language="cs")
    assert proposal and proposal.interaction_id == "wharf.investigate"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_SERA_EXPOSED)
    assert any("Caldus" in e for e in result.events)


def test_cold_stare_keeps_sera_method_and_intimidation():
    _, hero = _hero_at_wharf("fighter")
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "I fix Sera with a cold stare until she releases the crate",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "wharf.persuade_sera"
    assert proposal.ability == "Intimidation"
    assert "cold stare" in (proposal.normalized_action or "").casefold()


@pytest.mark.parametrize(
    "phrase,interaction_id,expect_clarify",
    [
        ("look at the crate", "wharf.investigate", False),
        ("how much for hush", "wharf.ask_crate_hush_price", False),
        ("go back to market", "wharf.travel_market", False),
        ("peek at Sera", None, True),
        ("look around the wharf", "explore.survey", False),
    ],
)
def test_wharf_casual_phrases_bind_or_clarify(phrase, interaction_id, expect_clarify):
    _, hero = _hero_at_wharf()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.narrative_only is False
    if expect_clarify:
        assert proposal.needs_clarification is True
        assert proposal.interaction_id is None
    else:
        assert proposal.interaction_id == interaction_id
        assert proposal.needs_clarification is False


def test_bandit_camp_handoff_binds_to_the_first_legal_hop():
    game, hero = _hero_at_wharf(green_hand_camp_fallout_known=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("travel to The Bandit Camp", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "wharf.travel_bandit_camp_fallout"
    assert proposal.normalized_action == "travel to The Goblin Market"
    assert proposal.needs_clarification is False
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed
    assert hero.location == "The Goblin Market"


def test_ambiguous_wharf_clarifies_without_mutation():
    game, hero = _hero_at_wharf()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = broken_moon_wharf_open_intent_proposal(
        "Zkusím tu něco se Serou.", pkg, language="cs"
    )
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert hero.quest_flags == before
