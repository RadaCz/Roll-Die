"""Natural-language combat movement commands."""

from __future__ import annotations

import pytest

from app.engine.combat_positioning import init_combat_distance
from app.engine.combat_move import combat_move_delta_ft
from app.engine.intent import COMBAT_MOVE, parse_action_intent
from app.engine.models import MonsterState
from app.engine.service import GameEngine


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("advance", -15),
        ("move closer 30 ft", -30),
        ("přibliž se", -15),
        ("přiblížím se", -15),
        ("přibližuji se o 30 stop", -30),
        ("přistoupím", -15),
        ("jdu blíž", -15),
        ("step back", 15),
        ("ustup", 15),
        ("ustoupím", 15),
        ("ustupuji o 30 stop", 30),
        ("couvám", 15),
        ("jdu zpět", 15),
    ],
)
def test_combat_move_accepts_natural_english_and_czech_forms(text: str, expected: int) -> None:
    assert combat_move_delta_ft(text) == expected


@pytest.mark.parametrize("text", ["přiblížím se o 0 stop", "ustoupím o 0 stop"])
def test_zero_distance_remains_invalid(text: str) -> None:
    assert combat_move_delta_ft(text) == 0


@pytest.mark.parametrize("text", ["přiblížím se", "ustoupím"])
def test_natural_forms_reach_the_authoritative_intent_parser(text: str) -> None:
    intent = parse_action_intent(text)
    assert intent.kind == COMBAT_MOVE


@pytest.mark.parametrize(
    ("text", "expected_distance"),
    [("přiblížím se", 45), ("ustoupím", 75)],
)
def test_natural_forms_move_the_authoritative_combat_state(text: str, expected_distance: int) -> None:
    game = GameEngine()
    hero = game.create_character(1, "Natural Move", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combatant = {
        "name": "Kobold skirmisher",
        "template_key": "kobold",
        "hp": 5,
        "max_hp": 5,
        "armor_class": 12,
    }
    init_combat_distance(hero, "kobold")
    monster = MonsterState(
        name="Kobold skirmisher",
        hp=5,
        max_hp=5,
        armor_class=12,
        attack_bonus=3,
        damage="1d4+1",
        template_key="kobold",
    )

    result, _ = game.resolve_action(hero, text, monster)

    assert result.state_changed is True
    assert hero.combat_distance_ft == expected_distance

