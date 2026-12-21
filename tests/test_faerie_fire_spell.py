"""Faerie Fire uses the existing save, concentration, condition and combat paths."""

from __future__ import annotations

import random
from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.engine.conditions import monster_grants_advantage_to_attackers
from app.engine.equipment import load_character_state
from app.engine.models import MonsterState
from app.engine.service import GameEngine


def _bard() -> tuple[GameEngine, object, MonsterState]:
    game = GameEngine(random.Random(1))
    hero = game.create_character(1, "Lute", "human", "bard")
    hero.prepared_spells = list(hero.prepared_spells) + ["Faerie Fire"]
    hero.in_combat = True
    hero.combat_turn = "player"
    monster = MonsterState(
        name="Goblin scout",
        hp=7,
        max_hp=7,
        armor_class=13,
        saving_throws={"dexterity": 0},
    )
    return game, hero, monster


def test_faerie_fire_failed_save_outlines_target_and_starts_concentration():
    game, hero, monster = _bard()
    game.rng.randint = lambda lower, upper: lower

    result, _ = game.resolve_action(hero, "cast Faerie Fire at goblin", monster)

    assert result.state_changed
    assert result.spell_facts["effect"]["applied"] is True
    assert monster_grants_advantage_to_attackers(monster)
    assert hero.concentration_spell == "Faerie Fire"
    assert hero.spell_slots == {1: 1}
    assert any("outlined in Faerie Fire" in line for line in result.events)


def test_faerie_fire_condition_survives_character_reload():
    game, hero, monster = _bard()
    game.rng.randint = lambda lower, upper: lower
    game.resolve_action(hero, "cast Faerie Fire at goblin", monster)

    restored = load_character_state(
        decode_character_state(encode_character_state(asdict(hero)))
    )

    assert restored.combatant is not None
    assert restored.combatant["conditions"][0]["condition_id"] == "faerie_fire"
