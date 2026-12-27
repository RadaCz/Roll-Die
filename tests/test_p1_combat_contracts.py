"""P1 regressions for action validation, ammunition, and weapon properties."""

from __future__ import annotations

import random

import pytest

from app.engine.combat_range import consume_ammunition
from app.engine.equipment import (
    WEAPONS,
    heavy_weapon_disadvantage,
    sync_item_instances,
    weapon_shield_conflict,
)
from app.engine.echo_ward import ITEM_WARNING_CHARM
from app.engine.models import MonsterState
from app.engine.service import GameEngine


def _combatant(game: GameEngine, klass: str = "fighter"):
    hero = game.create_character(1, "P1", "human", klass)
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 1
    hero.combat_flags = {
        "action_used": False,
        "bonus_action_used": False,
        "reaction_used": False,
    }
    return hero, MonsterState(name="Goblin scout", hp=40, max_hp=40, template_key="goblin")


@pytest.mark.parametrize("case", ["missing", "full", "spent_charm"])
def test_invalid_item_use_does_not_consume_combat_action(case: str):
    game = GameEngine(random.Random(1))
    hero, monster = _combatant(game)
    if case == "full":
        hero.inventory.append("healing potion")
        hero.hp = hero.max_hp
        action = "drink potion"
    elif case == "spent_charm":
        hero.inventory.append(ITEM_WARNING_CHARM)
        hero.location = "The Cellar"
        action = "use echo warning charm"
    else:
        action = "drink potion"
    sync_item_instances(hero)

    result, _ = game.resolve_action(hero, action, monster)

    assert not result.state_changed
    assert result.action_rejected
    assert not hero.combat_flags.get("action_used")


def test_valid_potion_use_consumes_the_action_once():
    game = GameEngine(random.Random(2))
    hero, monster = _combatant(game)
    hero.hp = hero.max_hp - 5
    hero.inventory.append("healing potion")
    sync_item_instances(hero)

    result, _ = game.resolve_action(hero, "drink potion", monster)

    assert result.state_changed
    assert hero.combat_flags.get("action_used") is True
    assert "healing potion" not in hero.inventory


def test_equipment_change_cannot_bypass_action_cost_without_monster_payload():
    game = GameEngine(random.Random(22))
    hero, _monster = _combatant(game)
    hero.inventory.append("mace")
    sync_item_instances(hero)

    result, returned_monster = game.resolve_action(hero, "equip mace", None)

    assert result.state_changed
    assert returned_monster is None
    assert hero.combat_flags.get("action_used") is True


def test_invalid_channel_divinity_does_not_consume_action():
    game = GameEngine(random.Random(3))
    cleric, monster = _combatant(game, "cleric")
    cleric.level = 2
    cleric.divine_domain = "life"
    cleric.channel_divinity_available = True
    cleric.hp = cleric.max_hp

    preserve, _ = game.resolve_action(cleric, "preserve life", monster)
    assert not preserve.state_changed
    assert preserve.action_rejected
    assert not cleric.combat_flags.get("action_used")
    assert cleric.channel_divinity_available

    living, _ = game.resolve_action(cleric, "turn undead", monster)
    assert not living.state_changed
    assert living.action_rejected
    assert not cleric.combat_flags.get("action_used")
    assert cleric.channel_divinity_available


def test_preserve_life_cannot_bypass_action_cost_without_monster_payload():
    game = GameEngine(random.Random(23))
    cleric, _monster = _combatant(game, "cleric")
    cleric.level = 2
    cleric.divine_domain = "life"
    cleric.channel_divinity_available = True
    cleric.hp = max(1, cleric.max_hp // 3)

    result, returned_monster = game.resolve_action(cleric, "preserve life", None)

    assert result.state_changed
    assert returned_monster is None
    assert cleric.combat_flags.get("action_used") is True


def test_bolts_are_consumed_one_at_a_time():
    hero = GameEngine().create_character(1, "Archer", "human", "fighter")
    hero.inventory = ["light crossbow", "20 bolts"]
    sync_item_instances(hero)

    spent, note = consume_ammunition(hero, WEAPONS["light_crossbow"])

    assert spent
    assert note == " (1 bolt spent)"
    assert hero.inventory == ["light crossbow", "19 bolts"]


def test_loading_crossbow_blocks_fighter_extra_attack():
    game = GameEngine(random.Random(4))
    hero, monster = _combatant(game)
    hero.level = 5
    hero.extra_attack_available = True
    hero.inventory = ["light crossbow", "20 bolts"]
    sync_item_instances(hero)
    hero.combat_distance_ft = 30
    hero.combat_movement_remaining_ft = 0
    game.rng.randint = lambda _low, high: high

    result, _ = game.resolve_action(hero, "attack goblin", monster)

    assert result.state_changed
    assert hero.inventory == ["light crossbow", "19 bolts"]
    assert any("Loading prevents" in line for line in result.events)


def test_two_handed_weapon_cannot_be_used_with_shield():
    game = GameEngine(random.Random(5))
    hero, monster = _combatant(game)
    hero.inventory = ["light crossbow", "shield", "20 bolts"]
    sync_item_instances(hero)
    weapon = WEAPONS["light_crossbow"]

    assert weapon_shield_conflict(hero, weapon)
    result, _ = game.resolve_action(hero, "attack goblin", monster)
    assert not result.state_changed
    assert not hero.combat_flags.get("action_used")


def test_heavy_weapon_disadvantage_applies_to_small_races():
    game = GameEngine(random.Random(6))
    halfling = game.create_character(1, "Small", "halfling", "fighter")
    human = game.create_character(2, "Medium", "human", "fighter")

    assert heavy_weapon_disadvantage(halfling, WEAPONS["longbow"])
    assert not heavy_weapon_disadvantage(human, WEAPONS["longbow"])


def test_light_weapons_have_pinned_physical_damage_types():
    assert WEAPONS["shortsword"].damage_type == "piercing"
    assert WEAPONS["rapier"].damage_type == "piercing"
    assert WEAPONS["dagger"].damage_type == "piercing"


def test_combat_tactics_weapon_heavy_disadvantage_in_payload():
    """Phase 1 #2 — heavy-weapon disadvantage on attacks must surface on combat_tactics.weapon_range."""
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(7))
    hero = game.create_character(1, "Small", "halfling", "fighter")
    hero.inventory = ["longbow", "20 arrows"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "longbow")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 60
    hero.combatant = {"name": "Goblin", "hp": 10, "max_hp": 10, "armor_class": 12}

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is True
    assert wr.get("disadvantage_reason") == "heavy weapon"


def test_combat_tactics_weapon_no_ammunition_denial_in_payload():
    """Phase 1 #2 — ranged attack ammo check must mirror resolve denials on combat_tactics."""
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(8))
    hero, _ = _combatant(game)
    hero.inventory = ["light crossbow"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "light crossbow")
    hero.combat_distance_ft = 30

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is False
    assert "no ammunition" in wr.get("denial", "").casefold()


def test_combat_tactics_weapon_shield_conflict_denial_in_payload():
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(9))
    hero, _ = _combatant(game)
    hero.inventory = ["light crossbow", "shield", "20 bolts"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "light crossbow")
    hero.combat_distance_ft = 30

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is False
    assert "shield" in wr.get("denial", "").casefold()


def test_combat_tactics_thrown_weapon_in_range_in_payload():
    """Phase 1 #2 — thrown range must surface when melee cannot reach."""
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon
    from app.engine.models import MonsterState

    game = GameEngine(random.Random(10))
    hero, _ = _combatant(game)
    hero.inventory = ["handaxe"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "handaxe")
    hero.combat_distance_ft = 15

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is True
    assert wr.get("attack_mode") == "thrown"
    assert wr.get("normal_ft") == 20

    monster = MonsterState(
        name="Goblin",
        hp=10,
        max_hp=10,
        armor_class=12,
        attack_bonus=3,
        damage="1d6+1",
        template_key="goblin",
    )
    result, _ = game.resolve_action(hero, "attack Goblin", monster)
    assert result.state_changed
    assert any("thrown" in line.casefold() for line in result.events)


def test_combat_tactics_loading_weapon_single_attack_stroke_in_payload():
    """Phase 1 #2 — loading property must cap attack_strokes on weapon_range preview."""
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(12))
    hero, _ = _combatant(game)
    hero.level = 5
    hero.extra_attack_available = True
    hero.inventory = ["light crossbow", "20 bolts"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "light crossbow")
    hero.combat_distance_ft = 30

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is True
    assert wr["attack_strokes"] == 1
    assert "loading" in {p.casefold() for p in wr.get("properties", [])}


def test_combat_tactics_melee_fighter_extra_attack_strokes_in_payload():
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(13))
    hero, _ = _combatant(game)
    hero.level = 5
    hero.extra_attack_available = True
    hero.inventory = ["longsword"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "longsword")
    hero.combat_distance_ft = 5

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["attack_strokes"] == 2


def test_melee_only_weapon_still_denied_beyond_reach_in_payload():
    from app.api import character_api_payload
    from app.engine.equipment import set_equipped_weapon

    game = GameEngine(random.Random(11))
    hero, _ = _combatant(game)
    hero.inventory = ["longsword"]
    sync_item_instances(hero)
    set_equipped_weapon(hero, "longsword")
    hero.combat_distance_ft = 15

    wr = character_api_payload(hero)["combat_tactics"]["weapon_range"]
    assert wr["can_attack"] is False
