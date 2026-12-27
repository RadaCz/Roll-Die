"""Sprint 27.1 — COMBAT_MOVE intent and encounter distance initialization."""

from __future__ import annotations

import random

import pytest

from app.engine.combat_positioning import ensure_encounter_distance, movement_remaining
from app.engine.intent import COMBAT_MOVE, parse_action_intent
from app.engine.models import MonsterState
from app.engine.service import GameEngine


@pytest.fixture
def game() -> GameEngine:
    return GameEngine(random.Random(11))


def test_combat_move_intent_advance_and_reject_zero():
    intent = parse_action_intent("advance 15 ft")
    assert intent.kind == COMBAT_MOVE
    assert intent.move_delta_ft == -15
    bad = parse_action_intent("advance 0 ft")
    assert bad.kind == "rejected"


def test_combat_move_via_resolve_action(game: GameEngine):
    hero = game.create_character(1, "Mover", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 40
    hero.combat_movement_remaining_ft = 30
    hero.combatant = {"name": "Kobold", "hp": 5, "max_hp": 5, "armor_class": 12}
    monster = MonsterState(name="Kobold", hp=5, max_hp=5, armor_class=12, attack_bonus=3, damage="1d4+1", template_key="kobold")
    result, _ = game.resolve_action(hero, "advance 15 ft", monster)
    assert result.state_changed
    assert hero.combat_distance_ft == 25
    assert movement_remaining(hero) == 15
    assert not hero.combat_flags.get("action_used")


def test_combat_tactics_positioning_survives_encode_and_api_payload(game: GameEngine):
    """Phase 1 #4 — distance/movement in combat_tactics must match after save/load."""
    from dataclasses import asdict

    from app.api import character_api_payload
    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state

    hero = game.create_character(2, "Persist", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 40
    hero.combat_movement_remaining_ft = 30
    hero.combatant = {"name": "Kobold", "hp": 5, "max_hp": 5, "armor_class": 12}
    monster = MonsterState(
        name="Kobold",
        hp=5,
        max_hp=5,
        armor_class=12,
        attack_bonus=3,
        damage="1d4+1",
        template_key="kobold",
    )
    moved, _ = game.resolve_action(hero, "advance 15 ft", monster)
    assert moved.state_changed

    tactics_before = character_api_payload(hero)["combat_tactics"]
    assert tactics_before["distance_ft"] == 25
    assert tactics_before["movement_remaining_ft"] == 15
    assert tactics_before["economy"]["action_available"] is True

    restored = load_character_state(decode_character_state(encode_character_state(asdict(hero))))
    tactics_after = character_api_payload(restored)["combat_tactics"]
    assert tactics_after["distance_ft"] == tactics_before["distance_ft"]
    assert tactics_after["movement_remaining_ft"] == tactics_before["movement_remaining_ft"]
    assert tactics_after["economy"] == tactics_before["economy"]


def test_ensure_encounter_distance_idempotent(game: GameEngine):
    hero = game.create_character(1, "T", "human", "fighter")
    hero.in_combat = True
    first = ensure_encounter_distance(hero, "kobold")
    assert hero.combat_distance_ft == 60 and first
    second = ensure_encounter_distance(hero, "goblin")
    assert hero.combat_distance_ft == 60 and not second


def test_combat_tactics_foe_opportunity_attack_risk_matches_engine(game: GameEngine):
    """Phase 1 #2 — API exposes step-back OA risk; Shocking Grasp rider clears it."""
    from app.api import character_api_payload
    from app.engine.combat_reactions import FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS

    hero = game.create_character(3, "Wiz", "human", "wizard")
    hero.intelligence = 18
    hero.known_spells = hero.prepared_spells = ["Shocking Grasp", "Fire Bolt", "Mage Hand", "Light"]
    hero.spell_slots = {1: 2}
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    hero.combat_flags = {}
    hero.combatant = {"name": "Goblin", "hp": 40, "max_hp": 40, "armor_class": 5}
    monster = MonsterState(
        name="Goblin",
        hp=40,
        max_hp=40,
        armor_class=5,
        attack_bonus=2,
        damage="1d6",
        template_key="goblin",
    )
    game.rng.randint = lambda a, b: 18 if b == 20 else 4

    at_risk = character_api_payload(hero)["combat_tactics"]
    assert at_risk["foe_opportunity_attack_risk"] is True

    cast, _ = game.resolve_action(hero, "cast Shocking Grasp at goblin", monster)
    assert cast.state_changed
    assert hero.combat_flags.get(FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS)

    after_grasp = character_api_payload(hero)["combat_tactics"]
    assert after_grasp["foe_opportunity_attack_risk"] is False


def test_combat_tactics_foe_opportunity_attack_risk_false_when_disengaged(game: GameEngine):
    """Phase 1 #4 — disengage flag clears retreat OA risk on API combat_tactics."""
    from app.api import character_api_payload
    from app.engine.combat_reactions import FLAG_DISENGAGED

    hero = game.create_character(1, "F", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    hero.combat_flags = {}
    hero.combatant = {"name": "Goblin", "hp": 12, "max_hp": 12, "armor_class": 12}
    monster = MonsterState(
        name="Goblin",
        hp=12,
        max_hp=12,
        armor_class=12,
        attack_bonus=4,
        damage="1d6+2",
        template_key="goblin",
    )

    before = character_api_payload(hero)["combat_tactics"]
    assert before["foe_opportunity_attack_risk"] is True

    d, _ = game.resolve_action(hero, "disengage", monster)
    assert d.state_changed
    assert hero.combat_flags.get(FLAG_DISENGAGED)

    after = character_api_payload(hero)["combat_tactics"]
    assert after["foe_opportunity_attack_risk"] is False


def test_combat_tactics_foe_opportunity_attack_risk_false_when_prisoner_freed_blocks_reaction(
    game: GameEngine,
):
    """Bell Warden round 1 — freed prisoner blocks enemy reaction; UI must not coach OA."""
    from app.api import character_api_payload

    hero = game.create_character(3, "F", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 1
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    hero.quest_flags["mc_freed_prisoner"] = True
    hero.combatant = {"name": "Bell Warden", "template_key": "bell_warden", "hp": 40, "max_hp": 40}
    tactics = character_api_payload(hero)["combat_tactics"]
    assert tactics["foe_opportunity_attack_risk"] is False


def test_kobold_enemy_ranged_at_distance(game: GameEngine):
    hero = game.create_character(1, "Target", "human", "fighter")
    hero.in_combat = True
    hero.combat_turn = "enemy"
    hero.combat_distance_ft = 60
    hero.combat_flags = {"action_used": True}
    monster = MonsterState(name="Kobold skirmisher", hp=5, max_hp=5, armor_class=12, attack_bonus=3, damage="1d4+1", template_key="kobold")
    events, _ = game._enemy_turn(hero, monster)
    joined = " ".join(events).casefold()
    assert "ranged" in joined or "miss" in joined or "hits" in joined
    assert hero.combat_turn == "player"
