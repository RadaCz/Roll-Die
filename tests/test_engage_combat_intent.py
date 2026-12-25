"""Engage intent — combat entry without spending the main action on an attack."""

from __future__ import annotations

import random

from app.engine.intent import ATTACK, ENGAGE, UNKNOWN, parse_action_intent
from app.engine.models import RollResult
from app.engine.service import GameEngine


def test_intent_recognizes_engage_before_attack():
    assert parse_action_intent("confront the goblin scout").kind == ENGAGE
    assert parse_action_intent("fight the goblin scout").kind == ENGAGE
    assert parse_action_intent("attack the goblin scout").kind == ATTACK


def test_social_confront_nib_is_not_engage():
    """Market chips use confront Nib with … — must not open combat engage routing."""
    assert (
        parse_action_intent("confront Nib with the broken-moon brass token").kind == UNKNOWN
    )
    assert parse_action_intent("confront Nib with the bandit ledger").kind == UNKNOWN


def test_engage_opens_combat_without_spending_main_action():
    game = GameEngine(random.Random(7))
    hero = game.create_character(1, "Caster", "human", "wizard")
    hero.location = "The Whispering Cellar"

    pool = [20, 1]

    def fake_roll(dice: str, modifier: int = 0, critical: bool = False):
        n = pool.pop(0) if pool else 10
        return RollResult(dice=dice, values=(n,), modifier=modifier, total=n + modifier)

    game.roll = fake_roll

    result, monster = game.resolve_action(hero, "confront the goblin scout", None)
    assert monster is not None
    assert hero.in_combat
    assert any("Initiative:" in line for line in result.events)
    assert not hero.combat_flags.get("action_used")
    assert hero.combat_turn == "player"