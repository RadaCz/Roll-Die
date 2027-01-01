"""Open Intent — Moonbroken Landing Rell toll conflict."""

from __future__ import annotations

import pytest

from app.director.landing_open_intent import classify_landing_approach, landing_open_intent_proposal
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED, LANDING
from app.engine.service import GameEngine

_PERSUADE = "landing.persuade_rell"
_PAY = "landing.pay_toll"
_FIGHT = "landing.cut_toll_rope"


def _hero_at_landing():
    game = GameEngine()
    hero = game.create_character(1, "Landing Intent", "human", "fighter")
    hero.location = LANDING
    hero.quest_flags["caldus_warden_victory_reported"] = True
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags["moonbroken_landing_surveyed"] = True
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("intimidate Rell to drop the false toll", "social"),
        ("Přemluvím Rella, aby pustil falešné mýto", "social"),
        ("pay the green hand toll", "pay"),
        ("how much does the toll cost", "ask_price"),
        ("cut the toll rope", "fight"),
        ("Přeříznu mýtní lano", "fight"),
        ("survey the landing for false toll marks", "survey"),
        ("inspect the toll rope", "inspect_rope"),
        ("Vrátím se na Gobliní trh", "travel_market"),
    ],
)
def test_classify_landing_approach(phrase, approach):
    assert classify_landing_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("intimidate Rell to drop the false toll", _PERSUADE),
        ("pay the green hand toll", _PAY),
        ("draw steel and cut the toll rope", _FIGHT),
    ],
)
def test_landing_natural_phrases_bind(phrase, interaction_id):
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Přemluvím Rella, aby pustil falešné mýto", _PERSUADE),
        ("Přeříznu mýtní lano", _FIGHT),
        ("Vrátím se na Gobliní trh", "landing.travel_market"),
    ],
)
def test_common_czech_landing_handoff_phrases_bind_live_chips(phrase, interaction_id):
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


def test_intimidate_proposal_carries_intimidation_skill():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = landing_open_intent_proposal(
        "intimidate Rell to drop the false toll",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == _PERSUADE
    assert proposal.ability == "Intimidation"


def test_cold_stare_keeps_player_method_and_intimidation():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = landing_open_intent_proposal(
        "I fix Rell with a cold stare until he drops the false toll",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == _PERSUADE
    assert proposal.ability == "Intimidation"
    assert "cold stare" in (proposal.normalized_action or "").casefold()
    assert proposal.needs_clarification is False


def test_ambiguous_rogue_social_asks_for_method():
    game = GameEngine()
    hero = game.create_character(4, "Rogue Ask", "human", "rogue")
    hero.location = LANDING
    hero.quest_flags["caldus_warden_victory_reported"] = True
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags["moonbroken_landing_surveyed"] = True
    pkg = build_scene_package(hero)
    proposal = landing_open_intent_proposal(
        "talk to Rell about dropping the false toll",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.needs_clarification is True


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("I refuse to pay the toll", "en"),
        ("odmítám zaplatit mýto", "cs"),
        ("I won't pay Rell's toll — not a single coin", "en"),
    ],
)
def test_refusing_the_toll_does_not_pay(phrase, language):
    from dataclasses import asdict
    import asyncio

    from app.director.interpret import interpret_player_text
    from app.engine.equipment import load_character_state
    from app.settings import get_settings

    game, hero = _hero_at_landing()
    hero.gold = 40
    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language=language,
        )
    )
    assert interpreted.proposal is None or interpreted.proposal.interaction_id != _PAY
    if interpreted.kind in ("clarification", "unsupported"):
        assert hero.gold == 40
        assert not hero.quest_flags.get("green_hand_toll_paid")
        return
    action = interpreted.action_text if interpreted.kind == "normalized" else phrase
    game.resolve_action(hero, action if interpreted.kind != "narrative" else phrase, None)
    assert hero.gold == 40
    assert not hero.quest_flags.get("green_hand_toll_paid")
    reloaded = load_character_state(asdict(hero))
    assert reloaded.gold == 40
    assert not reloaded.quest_flags.get("green_hand_toll_paid")


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("if they lower the price I will pay", "en"),
        ("když sleví, zaplatím", "cs"),
    ],
)
def test_conditional_pay_clarifies_on_lite_without_spending(phrase, language):
    import asyncio

    from app.director.interpret import interpret_player_text
    from app.settings import get_settings

    game, hero = _hero_at_landing()
    hero.gold = 40
    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language=language,
        )
    )
    assert interpreted.kind == "clarification"
    assert hero.gold == 40
    assert not hero.quest_flags.get("green_hand_toll_paid")
    result, _ = game.resolve_action(hero, phrase, None)
    assert hero.gold == 40
    assert not result.state_changed


def test_toll_price_inquiry_binds_chip_not_clarify():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = landing_open_intent_proposal(
        "how much does the toll cost at the pier",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "landing.ask_toll_price"
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,language,expect_id,expect_clarify",
    [
        ("survey the pier", "en", "explore.survey", False),
        ("read the toll sign", "en", "landing.ask_toll_price", False),
        ("kouknu na mýto", "cs", "landing.ask_toll_price", False),
        ("peek at Rell", "en", None, True),
        ("inspect Rell", "en", None, True),
        ("go back to the market", "en", "landing.travel_market", False),
        ("check the toll booth", "en", "explore.survey", False),
        ("travel to the soft ledger", "en", "landing.travel_market", False),
        ("look around", "en", "explore.survey", False),
        ("what can I see here", "en", "explore.survey", False),
    ],
)
def test_landing_unauthored_phrases_bind_or_clarify(phrase, language, expect_id, expect_clarify):
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    if expect_clarify:
        assert proposal.needs_clarification is True
        assert proposal.interaction_id is None
    else:
        assert proposal.interaction_id == expect_id
        assert proposal.needs_clarification is False
