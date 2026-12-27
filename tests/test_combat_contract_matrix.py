"""Deterministic cross-layer checks for combat ownership, failure, and economy."""

from __future__ import annotations

import random

import pytest

from app.engine.class_features import mark_player_turn_start
from app.engine.combat_action_economy import spend_action
from app.engine.equipment import equipped_weapon, sync_item_instances
from app.engine.models import MonsterState
from app.engine.service import GameEngine


def _combatant(game: GameEngine, klass: str = "wizard"):
    hero = game.create_character(1, "Contract", "human", klass)
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 1
    mark_player_turn_start(hero)
    hero.combat_movement_remaining_ft = 0
    hero.hp = hero.max_hp
    # Keep the enemy turn deterministic: no Shield reaction window can pause
    # the closure before initiative returns to the player.
    hero.known_spells = []
    hero.prepared_spells = []
    hero.spell_slots = {}
    monster = MonsterState(
        name="Training goblin",
        hp=80,
        max_hp=80,
        armor_class=18,
        attack_bonus=0,
        damage="1d2+0",
        template_key="goblin",
    )
    return hero, monster


@pytest.mark.parametrize("action", ["cunning dash", "cunning disengage"])
def test_rogue_cunning_action_cannot_spend_bonus_on_enemy_turn(action: str):
    game = GameEngine(random.Random(101))
    rogue, monster = _combatant(game, "rogue")
    rogue.level = 2
    rogue.combat_turn = "enemy"

    result, _ = game.resolve_action(rogue, action, monster)

    assert not result.state_changed
    assert result.action_rejected
    assert any("not your turn" in line.casefold() for line in result.events)
    assert not rogue.combat_flags.get("bonus_action_used")


def test_invalid_action_surge_keeps_specific_reason():
    game = GameEngine(random.Random(102))
    fighter, monster = _combatant(game, "fighter")
    fighter.level = 2
    fighter.action_surge_available = False

    result, _ = game.resolve_action(fighter, "action surge", monster)

    assert not result.state_changed
    assert result.action_rejected
    assert any("spent until" in line.casefold() for line in result.events)
    assert not any("cannot be used here" in line.casefold() for line in result.events)
    assert not fighter.combat_flags.get("action_used")


@pytest.mark.parametrize(
    ("inventory", "action"),
    [
        (["Echo warning charm"], "use echo warning charm"),
        (["muted brass dust"], "use muted brass dust"),
    ],
)
def test_echo_ward_combat_items_share_potion_turn_closure(inventory, action):
    game = GameEngine(random.Random(103))
    hero, monster = _combatant(game)
    hero.inventory = list(inventory)
    hero.location = "The Shrine of the Forgotten"
    sync_item_instances(hero)

    result, _ = game.resolve_action(hero, action, monster)

    assert result.state_changed
    assert any("enemy" in line.casefold() or "goblin" in line.casefold() for line in result.events)
    assert hero.combat_round == 2
    assert hero.combat_turn == "player"


@pytest.mark.parametrize(
    ("klass", "level", "action", "spend_action_first", "speed", "disable_second_wind"),
    [
        ("fighter", 1, "disengage", False, 30, True),
        ("rogue", 2, "disengage", True, 30, False),
    ],
)
def test_combat_movement_closes_turn_when_action_pools_are_spent(
    klass: str,
    level: int,
    action: str,
    spend_action_first: bool,
    speed: int,
    disable_second_wind: bool,
):
    game = GameEngine(random.Random(106))
    hero, monster = _combatant(game, klass)
    hero.level = level
    hero.speed = speed
    hero.combat_movement_remaining_ft = 0
    if disable_second_wind:
        hero.second_wind_available = False
    if spend_action_first:
        assert spend_action(hero)[0]

    result, _ = game.resolve_action(hero, action, monster)

    assert result.state_changed
    assert any("goblin" in line.casefold() or "enemy" in line.casefold() for line in result.events)
    assert hero.combat_round == 2
    assert hero.combat_turn == "player"


def test_combat_equipment_change_uses_action_and_closes_turn():
    game = GameEngine(random.Random(104))
    fighter, monster = _combatant(game, "fighter")
    fighter.second_wind_available = False
    fighter.inventory.extend(["mace", "shield", "chain mail"])
    sync_item_instances(fighter)
    before = equipped_weapon(fighter).key

    result, _ = game.resolve_action(fighter, "equip mace", monster)

    assert result.state_changed
    assert equipped_weapon(fighter).key == "mace"
    assert equipped_weapon(fighter).key != before
    assert any("uses your action" in line.casefold() for line in result.events)
    assert fighter.combat_round == 2
    assert fighter.combat_turn == "player"


def test_invalid_combat_equipment_does_not_consume_action():
    game = GameEngine(random.Random(105))
    fighter, monster = _combatant(game, "fighter")
    before = equipped_weapon(fighter).key

    result, _ = game.resolve_action(fighter, "equip nonexistent relic", monster)

    assert not result.state_changed
    assert result.action_rejected
    assert equipped_weapon(fighter).key == before
    assert not fighter.combat_flags.get("action_used")


@pytest.mark.parametrize(
    "action",
    [
        "attack",
        "disengage",
        "end turn",
        "decline reaction",
        "uncanny dodge",
        "cast Shield",
    ],
)
def test_mechanical_combat_commands_outside_context_are_rejected(action: str):
    game = GameEngine(random.Random(107))
    hero = game.create_character(1, "Contract", "human", "wizard")

    result, _ = game.resolve_action(hero, action, None)

    assert not result.state_changed
    assert result.action_rejected
    assert result.resolution.get("status") == "rejected"

