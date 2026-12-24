"""Reactions interrupt a turn; resolving them must preserve its remaining budget."""

from dataclasses import asdict
import random

import pytest

from app.engine.combat_action_economy import economy_snapshot, spend_reaction
from app.engine.conditions import apply_monster_condition, apply_player_condition
from app.engine.equipment import load_character_state
from app.engine.models import MonsterState
from app.engine.reactive_spells import (
    has_pending_reaction,
    shield_reaction_offer_available,
    uncanny_dodge_offer_available,
)
from app.engine.service import GameEngine


def _fight(character_class="wizard"):
    game = GameEngine(random.Random(33))
    hero = game.create_character(1, "Reaction", "human", character_class)
    hero.hp = hero.max_hp = 100
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 3
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    hero.combat_flags = {"action_used": True, "bonus_action_used": False}
    if character_class == "wizard":
        hero.known_spells = ["Shield"]
        hero.prepared_spells = ["Shield"]
        hero.spell_slots = {1: 2}
    else:
        hero.level = 5
        hero.uncanny_dodge_available = True
    monster = MonsterState(
        name="Goblin", hp=100, max_hp=100, armor_class=12,
        attack_bonus=20, damage="1d4", template_key="goblin",
    )
    hero.combatant = asdict(monster)
    return game, hero, monster


@pytest.mark.parametrize("action", ["decline reaction", "cast Shield", "seslat Štít"])
def test_opportunity_reaction_resumes_same_turn_after_reload(action):
    game, hero, monster = _fight()
    moved, _ = game.resolve_action(hero, "step back 10 ft", monster)
    assert moved.state_changed and has_pending_reaction(hero)
    hero = load_character_state(asdict(hero))
    hp_before = hero.hp

    result, _ = game.resolve_action(hero, action, monster)

    assert result.state_changed
    assert not has_pending_reaction(hero)
    assert hero.combat_turn == "player"
    assert hero.combat_round == 3
    assert hero.combat_distance_ft == 15
    assert hero.combat_movement_remaining_ft == 20
    assert hero.combat_flags["action_used"]
    assert not hero.combat_flags["bonus_action_used"]
    assert hero.hp < hp_before
    if action != "decline reaction":
        assert hero.shield_active
        assert hero.spell_slots == {1: 1}
        assert hero.combat_flags["reaction_used"]


def test_uncanny_dodge_opportunity_reaction_keeps_spent_action_and_movement():
    game, hero, monster = _fight("rogue")
    game.resolve_action(hero, "step back 10 ft", monster)
    assert hero.combat_reaction_pending["kind"] == "uncanny_dodge_vs_attack"

    result, _ = game.resolve_action(hero, "uncanny dodge", monster)

    assert result.state_changed
    assert hero.combat_round == 3
    assert hero.combat_movement_remaining_ft == 20
    assert hero.combat_flags["action_used"]
    assert hero.combat_flags["reaction_used"]


def test_last_movement_waits_for_opportunity_reaction_before_advancing(monkeypatch):
    game, hero, monster = _fight()
    hero.combat_movement_remaining_ft = 10
    hero.combat_flags["bonus_action_used"] = True

    def premature_enemy_turn(*args, **kwargs):
        pytest.fail("The pending opportunity reaction must resolve before the enemy turn")

    monkeypatch.setattr(game, "_enemy_turn", premature_enemy_turn)
    game.resolve_action(hero, "step back 10 ft", monster)

    assert has_pending_reaction(hero)
    assert hero.combat_turn == "reaction"
    assert hero.combat_round == 3
    assert hero.combat_movement_remaining_ft == 0
    snap = economy_snapshot(hero)
    assert snap["reaction_turn"] is True
    assert snap["reaction_prompt"] is True
    assert snap["player_turn"] is False
    assert snap["reaction_available"] is True


def test_completing_last_movement_reaction_advances_enemy_exactly_once(monkeypatch):
    game, hero, monster = _fight()
    hero.combat_movement_remaining_ft = 10
    hero.combat_flags["bonus_action_used"] = True
    calls = []

    def enemy_turn(character, enemy):
        calls.append(character.combat_round)
        game._finish_player_combat_round(character)
        return ["Enemy turn completes."], {}

    monkeypatch.setattr(game, "_enemy_turn", enemy_turn)
    game.resolve_action(hero, "step back 10 ft", monster)
    assert calls == []
    game.resolve_action(hero, "cast Shield", monster)

    assert calls == [3]
    assert hero.combat_round == 4
    assert not hero.combat_flags["action_used"]
    assert not hero.shield_active


@pytest.mark.parametrize("character_class", ["wizard", "rogue"])
def test_paralyzed_hero_cannot_react_or_receive_reaction_offer(character_class):
    game, hero, monster = _fight(character_class)
    apply_player_condition(hero, "paralyzed", "ghoul", applied_at_round=3)

    assert not shield_reaction_offer_available(hero)
    assert not uncanny_dodge_offer_available(hero)
    assert not economy_snapshot(hero)["reaction_available"]
    before = asdict(hero)
    assert not spend_reaction(hero)[0]
    assert asdict(hero) == before
    hp_before = monster.hp
    game._player_opportunity_attack_on_enemy(hero, monster)
    assert monster.hp == hp_before
    assert not hero.combat_flags.get("reaction_used")


@pytest.mark.parametrize("condition", ["unconscious", "turned"])
def test_sleeping_or_turned_enemy_cannot_opportunity_attack_when_player_withdraws(condition):
    game, hero, monster = _fight()
    apply_monster_condition(monster, condition, "spell", applied_at_round=hero.combat_round)
    hp_before = hero.hp

    result, _ = game.resolve_action(hero, "step back 10 ft", monster)

    assert result.state_changed
    assert hero.hp == hp_before
    assert not has_pending_reaction(hero)
    assert not hero.combat_flags.get("enemy_reaction_used")


def test_shield_reaction_cannot_spend_slot_without_access_to_spell():
    game, hero, monster = _fight()
    game.resolve_action(hero, "step back 10 ft", monster)
    assert has_pending_reaction(hero)
    hero.known_spells = hero.prepared_spells = []
    before = asdict(hero)

    result, _ = game.resolve_action(hero, "cast Shield", monster)

    assert not result.state_changed
    assert "known or prepared" in " ".join(result.events)
    assert asdict(hero) == before


@pytest.mark.parametrize("blocked_by,reason", [
    ("slots", "no spell slot"),
    ("reaction", "already used your reaction"),
    ("paralysis", "incapacitated"),
])
def test_invalid_pending_shield_preserves_state_and_specific_reason(blocked_by, reason):
    game, hero, monster = _fight()
    game.resolve_action(hero, "step back 10 ft", monster)
    assert has_pending_reaction(hero)
    if blocked_by == "slots":
        hero.spell_slots = {}
    elif blocked_by == "reaction":
        hero.combat_flags["reaction_used"] = True
    else:
        apply_player_condition(hero, "paralyzed", "ghoul", applied_at_round=3)
    before = asdict(hero)

    result, _ = game.resolve_action(hero, "cast Shield", monster)

    assert not result.state_changed
    assert reason in " ".join(result.events)
    assert asdict(hero) == before


def test_normal_enemy_turn_reaction_still_starts_a_new_player_turn():
    game, hero, monster = _fight()
    game.resolve_action(hero, "end turn", monster)
    assert has_pending_reaction(hero)
    assert hero.combat_reaction_pending.get("resume_turn") != "player"

    game.resolve_action(hero, "cast Shield", monster)

    assert hero.combat_round == 4
    assert hero.combat_turn == "player"
    assert not hero.combat_flags["action_used"]
    assert not hero.combat_flags.get("reaction_used")
    assert not hero.shield_active


@pytest.mark.parametrize("reaction", [None, "cast Shield"])
def test_missed_attack_never_triggers_on_hit_save(monkeypatch, reaction):
    game, hero, monster = _fight()
    monster.template_key = "ghoul"
    monster.attack_bonus = 0
    hero.abilities["dexterity"] = 10
    calls = []

    def save_ability(character, key, trigger):
        calls.append(trigger)
        return [], {}

    monkeypatch.setattr(game, "_enemy_save_ability", save_ability)
    # Natural 1 misses outright; total 12 would hit base AC 10 but Shield stops it.
    monkeypatch.setattr(game.rng, "randint", lambda a, b: 12 if reaction else 1)
    game.resolve_action(hero, "end turn", monster)
    if reaction:
        assert has_pending_reaction(hero)
        game.resolve_action(hero, reaction, monster)

    assert "on_hit" not in calls


@pytest.mark.parametrize("movement", [False, True])
@pytest.mark.parametrize("reaction", [None, "cast Shield"])
def test_actual_hits_trigger_on_hit_effect_exactly_once(monkeypatch, movement, reaction):
    game, hero, monster = _fight()
    monster.template_key = "ghoul"
    if reaction is None:
        hero.known_spells = hero.prepared_spells = []
    calls = []

    def save_ability(character, key, trigger):
        calls.append(trigger)
        return [], {}

    monkeypatch.setattr(game, "_enemy_save_ability", save_ability)
    monkeypatch.setattr(game.rng, "randint", lambda a, b: b)
    game.resolve_action(hero, "step back 10 ft" if movement else "end turn", monster)
    if reaction:
        assert has_pending_reaction(hero)
        game.resolve_action(hero, reaction, monster)

    assert calls.count("on_hit") == 1
