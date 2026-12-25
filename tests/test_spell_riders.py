"""Player-visible combat riders for cantrips with durable SRD consequences."""

from __future__ import annotations

import random

from app.engine.models import MonsterState
from app.engine.service import GameEngine
from dataclasses import asdict

from tests.test_spells import begin_combat, create_hero, force_high_rolls, grant_wizard_spell


def _fail_save_max_damage(game: GameEngine) -> None:
    def randint(lower: int, upper: int) -> int:
        return 1 if upper == 20 else upper

    game.rng.randint = randint


def _set_combat_adjacent(hero, adjacent: MonsterState) -> None:
    hero.combat_adjacent_enemy = asdict(adjacent)


def test_ray_of_frost_reduces_enemy_movement_for_the_current_round():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Ray of Frost")
    begin_combat(hero)
    hero.combat_distance_ft = 60
    hero.combat_movement_remaining_ft = 0
    monster = MonsterState(
        name="Bell Warden",
        template_key="bell_warden",
        hp=100,
        max_hp=100,
        armor_class=5,
    )

    result, returned = game.resolve_action(hero, "cast Ray of Frost at bell warden", monster)

    assert result.state_changed
    assert returned is monster
    effect = result.spell_facts["effect"]
    assert effect["rider_applied"] is True
    assert effect["speed_reduction_ft"] == 10
    assert any("slows Bell Warden by 10 ft" in event for event in result.events)
    # Bell Warden's 30-ft speed is reduced to 20 ft, so it remains at 40 ft.
    assert any("closes 20 ft (now 40 ft)" in event for event in result.events)
    beats = result.resolution.get("beats") or []
    attack_beats = [b for b in beats if b.get("kind") == "attack" and b.get("spell_name") == "Ray of Frost"]
    assert attack_beats
    assert attack_beats[0].get("ray_frost_slow") is True


def test_shocking_grasp_hit_beat_carries_no_reactions_rider_flag():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Shocking Grasp")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=5,
    )

    cast, _ = game.resolve_action(hero, "cast Shocking Grasp at goblin scout", monster)

    beats = cast.resolution.get("beats") or []
    attack_beats = [b for b in beats if b.get("kind") == "attack" and b.get("spell_name") == "Shocking Grasp"]
    assert attack_beats
    assert attack_beats[0].get("shocking_grasp_no_reactions") is True


def test_chill_touch_hit_beat_carries_healing_block_rider_flag():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Chill Touch")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=5,
    )

    cast, _ = game.resolve_action(hero, "cast Chill Touch at goblin", monster)

    beats = cast.resolution.get("beats") or []
    attack_beats = [b for b in beats if b.get("kind") == "attack" and b.get("spell_name") == "Chill Touch"]
    assert attack_beats
    assert attack_beats[0].get("chill_touch_healing_blocked") is True


def test_shocking_grasp_has_advantage_against_metal_armor():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Shocking Grasp")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    monster = MonsterState(
        name="Animated armor",
        template_key="animated_armor",
        hp=40,
        max_hp=40,
        armor_class=18,
    )

    cast, _ = game.resolve_action(hero, "cast Shocking Grasp at animated armor", monster)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["metal_armor_advantage"] is True
    attacks = effect["attacks"]
    assert len(attacks) == 1
    roll = attacks[0]["roll"]
    assert len(roll["rolls"]) == 2
    assert any("metal — advantage" in event for event in cast.events)


def test_shocking_grasp_skips_metal_advantage_against_leather():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Shocking Grasp")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=15,
    )

    cast, _ = game.resolve_action(hero, "cast Shocking Grasp at goblin", monster)

    effect = cast.spell_facts["effect"]
    assert not effect.get("metal_armor_advantage")
    attacks = effect["attacks"]
    assert len(attacks) == 1
    roll = attacks[0]["roll"]
    assert len(roll["rolls"]) == 1
    assert not any("metal — advantage" in event for event in cast.events)


def test_shocking_grasp_suppresses_opportunity_attack_until_next_turn():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Shocking Grasp")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=5,
    )

    cast, _ = game.resolve_action(hero, "cast Shocking Grasp at goblin", monster)
    move, _ = game.resolve_action(hero, "step back 10 ft", monster)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["rider_applied"] is True
    assert effect["no_reactions_until"] == "your_next_turn"
    assert any("cuts off Goblin scout's reactions" in event for event in cast.events)
    assert any("without an opportunity attack" in event for event in move.events)
    assert not any("Opportunity attack" in event for event in move.events)

    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)
    assert "enemy_shocking_grasp_no_reactions" not in hero.combat_flags


def test_hobgoblin_encounter_seeds_adjacent_goblin_for_acid_splash():
    from app.engine.encounters import build_monster, seed_combat_adjacent_ally

    hero = create_hero("wizard")
    primary = build_monster("normal", "hobgoblin")
    lines = seed_combat_adjacent_ally(hero, primary)

    assert lines
    assert hero.combat_adjacent_enemy is not None
    assert hero.combat_adjacent_enemy["template_key"] == "goblin"


def test_acid_splash_hits_adjacent_creature_within_five_feet():
    game = GameEngine(random.Random(1))
    _fail_save_max_damage(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Acid Splash")
    begin_combat(hero)
    hero.combat_distance_ft = 30
    primary = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=10,
        saving_throws={"dexterity": 0},
    )
    secondary = MonsterState(
        name="Goblin brute",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=10,
        saving_throws={"dexterity": 0},
    )
    _set_combat_adjacent(hero, secondary)

    cast, _ = game.resolve_action(hero, "cast Acid Splash at goblin scout", primary)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["rider_applied"] is True
    splash = effect["secondary_splash"]
    assert splash["name"] == "Goblin brute"
    assert splash["damage"] == 6
    assert primary.hp == 34
    assert hero.combat_adjacent_enemy["hp"] == 34
    assert any("also splashes Goblin brute" in event for event in cast.events)
    beats = cast.resolution.get("beats") or []
    assert len(beats) >= 2
    focus = cast.resolution.get("combat_beat_focus") or {}
    primary_beat = beats[focus["last_hero_beat_index"]]
    assert primary_beat.get("splash_secondary") is True


def test_acid_splash_without_adjacent_foe_only_damages_the_primary_target():
    game = GameEngine(random.Random(1))
    _fail_save_max_damage(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Acid Splash")
    begin_combat(hero)
    hero.combat_distance_ft = 30
    primary = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=10,
        saving_throws={"dexterity": 0},
    )

    cast, _ = game.resolve_action(hero, "cast Acid Splash at goblin scout", primary)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert "secondary_splash" not in effect
    assert effect["damage"] == 6
    assert primary.hp == 34


def test_chill_touch_blocks_enemy_healing_until_the_casters_next_turn():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Chill Touch")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=5,
    )

    cast, _ = game.resolve_action(hero, "cast Chill Touch at goblin", monster)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["healing_blocked_until"] == "your_next_turn"
    assert any("cannot regain hit points until your next turn" in event for event in cast.events)

    from app.engine.conditions import monster_cannot_regain_hp, try_apply_monster_healing

    assert monster_cannot_regain_hp(monster)
    gained, lines = try_apply_monster_healing(monster, 5, source="regeneration")
    assert gained == 0
    assert any("blocked by Chill Touch" in line for line in lines)
    assert monster.hp == 40 - effect["damage"]

    from app.engine.service_combat_flow import CombatFlowSurface

    CombatFlowSurface.finish_player_combat_round(hero, monster)
    assert not monster_cannot_regain_hp(monster)
    gained, _ = try_apply_monster_healing(monster, 3, source="regeneration")
    assert gained == 3


def test_guidance_rejects_a_non_self_target_in_solo_play():
    game = GameEngine(random.Random(1))
    hero = create_hero("cleric", wisdom=14)
    result, _ = game.resolve_action(hero, "cast Guidance at goblin scout", None)

    assert not result.state_changed
    assert hero.concentration_spell == ""
    assert any("solo adventure" in event.casefold() for event in result.events)


def test_true_strike_grants_advantage_on_the_next_turns_first_attack_only():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "True Strike")
    begin_combat(hero)
    hero.combat_distance_ft = 30
    monster = MonsterState(
        name="Goblin scout",
        template_key="goblin",
        hp=40,
        max_hp=40,
        armor_class=18,
    )

    cast, _ = game.resolve_action(hero, "cast True Strike at goblin scout", monster)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["advantage_on_next_turn"] is True
    assert hero.concentration_spell == "True Strike"
    assert any("next turn has advantage" in event for event in cast.events)

    from app.engine.class_features import attack_advantage_roll, mark_player_turn_start
    from app.engine.combat_reactions import monster_from_combat_dict, sync_monster_to_combatant
    from app.engine.conditions import consume_monster_advantage, monster_next_attack_advantage
    from app.engine.true_strike import end_true_strike_after_attack

    sync_monster_to_combatant(hero, monster)
    assert not monster_next_attack_advantage(monster)
    mark_player_turn_start(hero)
    armed = monster_from_combat_dict(hero.combatant)
    assert armed is not None
    assert monster_next_attack_advantage(armed)

    attack_roll, _, note = attack_advantage_roll(
        game,
        hero,
        5,
        target_advantage=monster_next_attack_advantage(armed),
        monster=armed,
    )
    assert len(attack_roll.values) == 2
    assert "advantage" in note
    assert consume_monster_advantage(armed)
    end_true_strike_after_attack(hero, "true_strike")
    assert hero.concentration_spell == ""


def test_chill_touch_gives_an_undead_enemy_disadvantage_on_its_next_attack():
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=18)
    grant_wizard_spell(hero, "Chill Touch")
    begin_combat(hero)
    hero.combat_distance_ft = 5
    hero.combat_movement_remaining_ft = 30
    monster = MonsterState(
        name="Rattling skeleton",
        template_key="skeleton",
        hp=40,
        max_hp=40,
        armor_class=5,
    )

    cast, _ = game.resolve_action(hero, "cast Chill Touch at rattling skeleton", monster)

    assert cast.state_changed
    effect = cast.spell_facts["effect"]
    assert effect["rider_applied"] is True
    assert effect["undead_attack_disadvantage"] is True
    assert any("next attack against you with disadvantage" in event for event in cast.events)

    from app.engine.conditions import monster_next_attack_disadvantage

    assert monster_next_attack_disadvantage(monster)
    hero.combat_movement_remaining_ft = 0
    end_turn, _ = game.resolve_action(hero, "end turn", monster)
    assert end_turn.state_changed
    assert not monster_next_attack_disadvantage(monster)


def test_eldritch_blast_attack_beats_carry_beam_index_at_level_five():
    game = GameEngine(random.Random(2))
    force_high_rolls(game)
    hero = create_hero("wizard", intelligence=16)
    hero.level = 5
    hero.known_spells.append("Eldritch Blast")
    begin_combat(hero)
    hero.combat_distance_ft = 60
    monster = MonsterState(
        name="Goblin scout",
        hp=80,
        max_hp=80,
        armor_class=10,
    )

    result, _ = game.resolve_action(hero, "cast Eldritch Blast at goblin", monster)

    assert result.state_changed
    beats = list((result.resolution or {}).get("beats") or [])
    attacks = [b for b in beats if b.get("kind") == "attack"]
    blast_beats = [b for b in attacks if b.get("spell_name") == "Eldritch Blast"]
    assert len(blast_beats) == 2
    assert [b.get("beam_index") for b in blast_beats] == [1, 2]
    assert blast_beats[0].get("beam_total") == 2


def test_poison_spray_save_beat_marks_constitution_rider():
    game = GameEngine(random.Random(1))
    _fail_save_max_damage(game)
    hero = create_hero("wizard", intelligence=16)
    hero.known_spells.append("Poison Spray")
    monster = MonsterState(
        name="Goblin scout",
        hp=40,
        max_hp=40,
        armor_class=10,
        saving_throws={"constitution": 0},
    )
    begin_combat(hero)
    hero.combat_distance_ft = 10

    result, _ = game.resolve_action(hero, "cast Poison Spray at goblin", monster)

    assert result.state_changed
    beats = list((result.resolution or {}).get("beats") or [])
    save_beats = [
        b
        for b in beats
        if b.get("kind") == "spell_damage" and b.get("spell_name") == "Poison Spray"
    ]
    assert len(save_beats) == 1
    assert save_beats[0].get("poison_spray") is True


def test_inflict_wounds_lethal_spell_attack_beat_retains_enemy_hp_snapshot():
    """Melee touch spell attack — lethal hit must pin foe 0/N on the beat for CombatMoment chips."""
    game = GameEngine(random.Random(1))
    force_high_rolls(game)
    hero = create_hero("cleric", wisdom=16)
    hero.prepared_spells = list(hero.prepared_spells) + ["Inflict Wounds"]
    monster = MonsterState(
        name="Goblin scout",
        hp=7,
        max_hp=7,
        armor_class=10,
    )
    begin_combat(hero)
    hero.combat_distance_ft = 5
    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)

    result, defeated = game.resolve_action(hero, "cast Inflict Wounds at goblin", monster)

    assert result.state_changed
    assert defeated is None
    assert hero.in_combat is False
    beats = list((result.resolution or {}).get("beats") or [])
    touch = [
        b
        for b in beats
        if b.get("kind") == "attack" and b.get("spell_name") == "Inflict Wounds"
    ]
    assert len(touch) == 1
    assert touch[0].get("enemy") == {
        "hp_current": 0,
        "hp_max": 7,
        "name": "Goblin scout",
    }


def test_poison_spray_lethal_save_beat_retains_enemy_hp_snapshot():
    """Cellar goblins (7 HP) — lethal save-fail must pin foe HP on the beat for CombatMoment chips."""
    game = GameEngine(random.Random(1))
    _fail_save_max_damage(game)
    hero = create_hero("wizard", intelligence=16)
    hero.known_spells.append("Poison Spray")
    monster = MonsterState(
        name="Goblin scout",
        hp=7,
        max_hp=7,
        armor_class=10,
        saving_throws={"constitution": 0},
    )
    begin_combat(hero)
    hero.combat_distance_ft = 10

    result, defeated = game.resolve_action(hero, "cast Poison Spray at goblin", monster)

    assert result.state_changed
    assert defeated is None
    assert hero.in_combat is False
    beats = list((result.resolution or {}).get("beats") or [])
    spray = [
        b
        for b in beats
        if b.get("kind") == "spell_damage" and b.get("spell_name") == "Poison Spray"
    ]
    assert len(spray) == 1
    assert spray[0].get("enemy") == {
        "hp_current": 0,
        "hp_max": 7,
        "name": "Goblin scout",
    }
    focus = (result.resolution or {}).get("combat_beat_focus") or {}
    assert focus.get("last_hero_beat_index") == 0


def test_scorching_ray_lethal_multi_attack_beat_retains_enemy_hp_snapshot():
    """Three-ray spell attack — killing ray must pin foe 0/N on that beat for CombatMoment chips."""
    game = GameEngine(random.Random(8))
    game.rng.randint = lambda low, high: high
    hero = create_hero("wizard", intelligence=16)
    hero.level = 3
    grant_wizard_spell(hero, "Scorching Ray")
    hero.max_spell_slots = {1: 4, 2: 2}
    hero.spell_slots = {2: 1}
    monster = MonsterState(
        name="Goblin scout",
        hp=7,
        max_hp=7,
        armor_class=10,
    )
    begin_combat(hero)
    hero.combat_distance_ft = 30
    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)

    result, defeated = game.resolve_action(hero, "cast Scorching Ray at goblin", monster)

    assert result.state_changed
    assert defeated is None
    assert hero.in_combat is False
    beats = list((result.resolution or {}).get("beats") or [])
    rays = [
        b
        for b in beats
        if b.get("kind") == "attack" and b.get("spell_name") == "Scorching Ray"
    ]
    assert len(rays) == 3
    assert [b.get("beam_index") for b in rays] == [1, 2, 3]
    assert all(b.get("beam_total") == 3 for b in rays)
    lethal = [b for b in rays if (b.get("enemy") or {}).get("hp_current") == 0]
    assert lethal, "expected at least one ray beat with foe at 0 HP"
    assert lethal[0].get("enemy") == {
        "hp_current": 0,
        "hp_max": 7,
        "name": "Goblin scout",
    }
