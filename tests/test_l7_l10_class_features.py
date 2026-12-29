"""L7–L10 core class features for the four MVP classes."""

from __future__ import annotations

import random
from dataclasses import asdict

from app.engine.class_features import (
    destroy_undead_applies,
    evasion_adjusted_damage,
    use_divine_intervention,
    use_turn_undead,
)
from app.engine.combat_effects import SaveEffectDefinition, resolve_save_effect
from app.engine.equipment import load_character_state
from app.engine.intent import CLASS_FEATURE, parse_action_intent
from app.engine.models import MonsterState
from app.engine.ruleset_v1 import public_summary
from app.engine.saving_throws import SavingThrowRequest, perform_saving_throw
from app.engine.service import GameEngine, XP_THRESHOLD
from tests.combat_turn_helpers import resolve_pending_ability_choice_for_test


def _hero(character_class: str, seed: int = 11) -> tuple[GameEngine, object]:
    game = GameEngine(random.Random(seed))
    hero = game.create_character(1, "Hero", "human", character_class)
    return game, hero


def _level_up_to(game: GameEngine, hero, target_level: int) -> None:
    while hero.level < target_level:
        hero.xp += XP_THRESHOLD
        game._level_up(hero)
        resolve_pending_ability_choice_for_test(game, hero)
        if hero.pending_expertise_choice:
            from app.engine.class_features import remaining_expertise_candidates

            extra = remaining_expertise_candidates(hero)[:2]
            game.resolve_action(hero, f"Gain expertise in {extra[0]} and {extra[1]}", None)


def test_public_summary_lists_l7_l10_core_features_and_honest_gaps():
    notes = public_summary()["notes"]
    assert "Rogue Evasion" in notes
    assert "Fighter Indomitable" in notes
    assert "Divine Intervention" in notes
    assert "Higher slots also upcast" in notes
    assert "Blight" in notes
    assert "Death Ward" in notes
    assert "Greater Invisibility" in notes
    assert "Mass Cure Wounds" in notes
    assert "auto-prepare" in notes
    assert "Martial Archetype" in notes


def test_rogue_level_seven_gains_evasion():
    game, hero = _hero("rogue")
    _level_up_to(game, hero, 6)
    hero.xp += XP_THRESHOLD
    events, facts = game._level_up(hero)
    assert hero.level == 7
    assert hero.evasion_available is True
    assert "Evasion" in facts["class_features_gained"]
    assert any("Evasion" in event for event in events)


def test_evasion_rewrites_dexterity_half_damage_only():
    game, hero = _hero("rogue")
    hero.level = 7
    hero.evasion_available = True
    none, note = evasion_adjusted_damage(
        hero,
        ability="dexterity",
        on_success="half",
        success=True,
        rolled_total=11,
        damage=5,
    )
    half, fail_note = evasion_adjusted_damage(
        hero,
        ability="dexterity",
        on_success="half",
        success=False,
        rolled_total=11,
        damage=11,
    )
    unchanged, empty = evasion_adjusted_damage(
        hero,
        ability="constitution",
        on_success="half",
        success=True,
        rolled_total=11,
        damage=5,
    )
    assert none == 0 and "no damage" in note
    assert half == 5 and "half damage" in fail_note
    assert unchanged == 5 and empty == ""


def test_evasion_applies_on_save_effect_resolution():
    game, hero = _hero("rogue")
    hero.level = 7
    hero.evasion_available = True
    hero.hp = 20
    hero.max_hp = 20
    game.rng.randint = lambda _a, _b: 20
    hazard = SaveEffectDefinition(
        ability="dexterity",
        dc=10,
        damage_dice="2d6",
        damage_bonus=0,
        on_fail="full",
        on_success="half",
        source="test",
        source_id="fire_burst",
        context_en="A burst of fire.",
        outcome_success_en="You duck.",
        outcome_fail_en="Fire washes over you.",
    )
    result, damage, events = resolve_save_effect(game, hero, hazard)
    assert result.success
    assert damage == 0
    assert hero.hp == 20
    assert any("Evasion" in event for event in events)


def test_cleric_level_eight_destroy_undead_kills_ghoul():
    game, hero = _hero("cleric")
    _level_up_to(game, hero, 8)
    assert hero.destroy_undead_available is True
    assert destroy_undead_applies(hero, "ghoul")
    hero.in_combat = True
    hero.channel_divinity_available = True
    hero.channel_divinity_uses_spent = 0
    ghoul = MonsterState(
        name="Cellar ghoul",
        hp=22,
        max_hp=22,
        saving_throws={"wisdom": 0},
        template_key="ghoul",
    )
    game.rng.randint = lambda _a, _b: 1
    ok, _, facts = use_turn_undead(game, hero, ghoul)
    assert ok and facts.get("destroyed")
    assert ghoul.hp == 0


def test_fighter_level_nine_gains_indomitable_and_rerolls_failed_save():
    game, hero = _hero("fighter")
    _level_up_to(game, hero, 8)
    hero.xp += XP_THRESHOLD
    events, facts = game._level_up(hero)
    assert hero.level == 9
    assert hero.indomitable_available is True
    assert "Indomitable" in facts["class_features_gained"]
    rolls = iter([1, 20])
    game.rng.randint = lambda _a, _b: next(rolls)
    result = perform_saving_throw(
        game,
        hero,
        SavingThrowRequest("wisdom", 15, "test", "indomitable"),
    )
    assert result.success
    assert result.d20_roll == 20
    assert "Indomitable" in result.lucky_note
    assert hero.indomitable_available is False


def test_spent_indomitable_does_not_reroll_and_returns_on_long_rest():
    game, hero = _hero("fighter")
    hero.level = 9
    hero.indomitable_available = False
    hero.quest_flags["indomitable_granted"] = True
    game.rng.randint = lambda _a, _b: 1
    result = perform_saving_throw(
        game,
        hero,
        SavingThrowRequest("wisdom", 15, "test", "spent"),
    )
    assert result.success is False
    from app.engine.class_features import on_long_rest_class_features

    notes = on_long_rest_class_features(hero)
    assert hero.indomitable_available is True
    assert any("Indomitable" in note for note in notes)


def test_legacy_fighter_nine_plus_is_granted_indomitable_on_load():
    game, hero = _hero("fighter")
    hero.level = 10
    hero.indomitable_available = False
    hero.quest_flags.pop("indomitable_granted", None)
    loaded = load_character_state(asdict(hero))
    assert loaded.indomitable_available is True
    loaded.indomitable_available = False
    again = load_character_state(asdict(loaded))
    assert again.indomitable_available is False


def test_cleric_level_ten_divine_intervention_intent_and_failure():
    parsed = parse_action_intent("Divine Intervention")
    assert parsed.kind == CLASS_FEATURE
    assert parsed.class_feature == "divine_intervention"
    czech = parse_action_intent("božský zásah")
    assert czech.class_feature == "divine_intervention"

    game, hero = _hero("cleric")
    _level_up_to(game, hero, 10)
    assert hero.divine_intervention_available is True
    hero.hp = 4
    game.rng.randint = lambda _a, _b: 100
    ok, lines, facts = use_divine_intervention(game, hero, None)
    assert ok and facts["success"] is False
    assert hero.hp == 4
    assert hero.divine_intervention_available is False
    assert any("unanswered" in line for line in lines)


def test_invalid_divine_intervention_does_not_consume_combat_action():
    game, hero = _hero("fighter")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 1
    hero.combat_flags = {}
    monster = MonsterState(name="Training goblin", hp=30, max_hp=30, armor_class=10)

    result, _ = game.resolve_action(hero, "Divine Intervention", monster)

    assert result.action_rejected is True
    assert result.state_changed is False
    assert hero.combat_flags.get("action_used") is not True
    assert hero.combat_turn == "player"
    assert any("level 10 cleric" in line for line in result.events)


def test_divine_intervention_success_heals_and_locks_seven_long_rests():
    game, hero = _hero("cleric")
    hero.level = 10
    hero.divine_intervention_available = True
    hero.quest_flags["divine_intervention_granted"] = True
    hero.hp = 3
    hero.max_hp = 40
    game.rng.randint = lambda _a, _b: 7
    ok, _, facts = use_divine_intervention(game, hero, None)
    assert ok and facts["success"] is True
    assert hero.hp == 40
    assert hero.divine_intervention_lock_long_rests == 7
    from app.engine.class_features import on_long_rest_class_features

    for remaining in range(6, 0, -1):
        on_long_rest_class_features(hero)
        assert hero.divine_intervention_available is False
        assert hero.divine_intervention_lock_long_rests == remaining
    on_long_rest_class_features(hero)
    assert hero.divine_intervention_lock_long_rests == 0
    assert hero.divine_intervention_available is True


def test_wizard_level_seven_learns_blight_and_cleric_level_nine_prepares_mass_cure_wounds():
    game, wizard = _hero("wizard")
    _level_up_to(game, wizard, 7)
    assert "Blight" in wizard.known_spells
    game, cleric = _hero("cleric", seed=21)
    _level_up_to(game, cleric, 9)
    assert cleric.max_spell_slots.get(5) == 1
    assert "Mass Cure Wounds" in cleric.prepared_spells


def test_blight_and_cone_of_cold_cast_from_their_native_slots():
    game, wizard = _hero("wizard", seed=22)
    wizard.level = 9
    wizard.known_spells = list(dict.fromkeys([*wizard.known_spells, "Blight", "Cone of Cold"]))
    wizard.prepared_spells = list(dict.fromkeys([*wizard.prepared_spells, "Blight", "Cone of Cold"]))
    wizard.spell_slots = {4: 1, 5: 1}
    wizard.max_spell_slots = {4: 1, 5: 1}
    wizard.in_combat = True
    wizard.combat_turn = "player"
    game.rng.randint = lambda _a, _b: 1
    monster = MonsterState(
        name="Goblin scout",
        hp=200,
        max_hp=200,
        armor_class=10,
        saving_throws={"constitution": -10},
    )
    blight, monster = game.resolve_action(wizard, "cast Blight", monster)
    assert blight.spell_facts["slot_level"] == 4
    assert blight.spell_facts["effect"]["damage"] == 8
    wizard.combat_turn = "player"
    wizard.combat_flags = {}
    cone, _ = game.resolve_action(wizard, "cast Cone of Cold", monster)
    assert cone.spell_facts["slot_level"] == 5
    assert cone.spell_facts["effect"]["damage"] == 8


def test_cleric_level_nine_casts_mass_cure_wounds_from_fifth_slot():
    game, cleric = _hero("cleric", seed=23)
    cleric.level = 9
    cleric.prepared_spells = list(dict.fromkeys([*cleric.prepared_spells, "Mass Cure Wounds"]))
    cleric.spell_slots = {5: 1}
    cleric.max_spell_slots = {5: 1}
    cleric.hp = 10
    cleric.max_hp = 40
    cleric.in_combat = True
    cleric.combat_turn = "player"
    game.rng.randint = lambda _a, _b: 1
    result, _ = game.resolve_action(cleric, "cast Mass Cure Wounds", None)
    assert result.spell_facts["slot_level"] == 5
    assert result.spell_facts["effect"]["disciple_of_life"] == 7
    assert cleric.hp > 10
    assert cleric.spell_slots.get(5, 0) == 0


def test_wizard_level_seven_gains_fourth_level_slot_and_fireball_upcasts():
    game, hero = _hero("wizard")
    _level_up_to(game, hero, 7)
    assert hero.max_spell_slots.get(4) == 1
    hero.known_spells = list(dict.fromkeys([*hero.known_spells, "Fireball"]))
    hero.prepared_spells = list(dict.fromkeys([*hero.prepared_spells, "Fireball"]))
    hero.spell_slots = {4: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    game.rng.randint = lambda _a, _b: 1
    monster = MonsterState(
        name="Goblin scout",
        hp=200,
        max_hp=200,
        armor_class=10,
        saving_throws={"dexterity": -10},
    )
    result, _ = game.resolve_action(hero, "cast Fireball", monster)
    assert result.spell_facts["slot_level"] == 4
    assert result.spell_facts["effect"]["damage"] == 9


def test_existing_high_level_casters_receive_modeled_spells_on_load():
    game, wizard = _hero("wizard", seed=24)
    _level_up_to(game, wizard, 7)
    wizard.known_spells = [name for name in wizard.known_spells if name != "Blight"]
    wizard.prepared_spells = [name for name in wizard.prepared_spells if name != "Blight"]
    loaded = load_character_state(asdict(wizard))
    assert "Blight" in loaded.known_spells
    game, cleric = _hero("cleric", seed=25)
    _level_up_to(game, cleric, 9)
    cleric.prepared_spells = [name for name in cleric.prepared_spells if name != "Mass Cure Wounds"]
    loaded_cleric = load_character_state(asdict(cleric))
    assert "Mass Cure Wounds" in loaded_cleric.prepared_spells


def test_level_features_survive_reload():
    game, rogue = _hero("rogue")
    _level_up_to(game, rogue, 7)
    loaded = load_character_state(asdict(rogue))
    assert loaded.evasion_available is True
    game, fighter = _hero("fighter", seed=12)
    _level_up_to(game, fighter, 9)
    loaded_fighter = load_character_state(asdict(fighter))
    assert loaded_fighter.indomitable_available is True
    game, cleric = _hero("cleric", seed=13)
    _level_up_to(game, cleric, 10)
    loaded_cleric = load_character_state(asdict(cleric))
    assert loaded_cleric.divine_intervention_available is True


def test_level_up_auto_prepare_skips_catalog_only_spells():
    from app.engine.srd_spell_effects import MODELED_SPELL_EFFECTS
    from app.engine.spells import spell_is_auto_playable

    game, cleric = _hero("cleric", seed=31)
    _level_up_to(game, cleric, 10)
    unmodeled = [
        name
        for name in cleric.prepared_spells
        if not spell_is_auto_playable(name)
    ]
    assert unmodeled == []
    assert "Shield of Faith" in cleric.prepared_spells
    assert "Inflict Wounds" in cleric.prepared_spells
    assert "Mass Cure Wounds" in cleric.prepared_spells
    assert all(
        name in MODELED_SPELL_EFFECTS or name == "Detect Magic"
        for name in cleric.prepared_spells
    )

    game, wizard = _hero("wizard", seed=32)
    _level_up_to(game, wizard, 10)
    assert "Disguise Self" not in wizard.known_spells
    assert "Thunderwave" in wizard.known_spells
    assert "Cone of Cold" in wizard.prepared_spells
    assert all(spell_is_auto_playable(name) for name in wizard.prepared_spells)


def test_reload_replaces_catalog_only_prepared_spells_with_modeled_ones():
    from app.engine.spells import spell_is_auto_playable

    game, cleric = _hero("cleric", seed=33)
    _level_up_to(game, cleric, 8)
    cleric.prepared_spells = list(cleric.prepared_spells) + ["Bane", "Command"]
    loaded = load_character_state(asdict(cleric))
    assert "Bane" not in loaded.prepared_spells
    assert "Command" not in loaded.prepared_spells
    assert all(spell_is_auto_playable(name) for name in loaded.prepared_spells)
    assert "Shield of Faith" in loaded.prepared_spells


def test_cleric_and_wizard_gain_modeled_cantrips_at_four_and_ten():
    from app.engine.spells import spell_level

    game, cleric = _hero("cleric", seed=41)
    _level_up_to(game, cleric, 4)
    cleric_cantrips = [name for name in cleric.prepared_spells if spell_level(name) == 0]
    assert len(cleric_cantrips) == 4
    assert "Light" in cleric_cantrips
    _level_up_to(game, cleric, 10)
    cleric_cantrips = [name for name in cleric.prepared_spells if spell_level(name) == 0]
    assert len(cleric_cantrips) == 5
    assert "Resistance" in cleric_cantrips

    game, wizard = _hero("wizard", seed=42)
    _level_up_to(game, wizard, 10)
    wizard_cantrips = [name for name in wizard.known_spells if spell_level(name) == 0]
    assert len(wizard_cantrips) == 5
    assert set(wizard_cantrips) <= set(wizard.prepared_spells)

    wizard.known_spells = [
        name
        for name in wizard.known_spells
        if name in {"Fire Bolt", "Mage Hand", "Light"} or (spell_level(name) or 0) > 0
    ]
    wizard.prepared_spells = [
        name for name in wizard.prepared_spells if name in wizard.known_spells
    ]
    loaded = load_character_state(asdict(wizard))
    loaded_cantrips = [name for name in loaded.known_spells if spell_level(name) == 0]
    assert len(loaded_cantrips) == 5


def test_cleric_creation_keeps_inflict_wounds_without_restoring_healing_word():
    from app.engine.character_creation import default_spell_picks

    game = GameEngine(random.Random(46))
    cantrips, level_one = default_spell_picks("cleric")
    swapped = [spell if spell != "Healing Word" else "Inflict Wounds" for spell in level_one]
    hero = game.create_character(
        1,
        "Nessa",
        "human",
        "cleric",
        cantrips=cantrips,
        level_one_spells=swapped,
    )
    assert "Inflict Wounds" in hero.prepared_spells
    assert "Healing Word" not in hero.prepared_spells
    assert "Bless" in hero.prepared_spells
    assert "Cure Wounds" in hero.prepared_spells
    from app.engine.spells import prepared_budget_count

    assert prepared_budget_count(hero) == 4
    loaded = load_character_state(asdict(hero))
    assert "Inflict Wounds" in loaded.prepared_spells
    assert "Healing Word" not in loaded.prepared_spells
    assert prepared_budget_count(loaded) == 4


def test_life_domain_spells_do_not_consume_cleric_prepare_budget():
    from app.engine.spells import prepared_budget_count, spell_level

    game, cleric = _hero("cleric", seed=43)
    leveled = [name for name in cleric.prepared_spells if (spell_level(name) or 0) > 0]
    assert "Bless" in leveled
    assert "Cure Wounds" in leveled
    assert prepared_budget_count(cleric) == 4
    assert len(leveled) >= 6


def test_sacred_flame_combat_scales_to_two_dice_at_level_five():
    game, cleric = _hero("cleric", seed=44)
    _level_up_to(game, cleric, 5)
    cleric.in_combat = True
    cleric.combat_turn = "player"
    if "Sacred Flame" not in cleric.prepared_spells:
        cleric.prepared_spells = ["Sacred Flame", *list(cleric.prepared_spells)]
    monster = MonsterState(
        name="Goblin scout",
        hp=30,
        max_hp=30,
        armor_class=12,
        saving_throws={"dexterity": -5},
    )
    game.rng.randint = lambda _a, _b: 1
    result, after = game.resolve_action(cleric, "cast Sacred Flame", monster)
    assert result.state_changed
    effect = (result.spell_facts or {}).get("effect") or {}
    assert effect.get("damage") == 2
    assert after is not None
    assert after.hp == 28


def test_cleric_level_seven_prepares_and_casts_death_ward():
    game, cleric = _hero("cleric", seed=44)
    _level_up_to(game, cleric, 7)
    assert cleric.max_spell_slots.get(4) == 1
    assert "Death Ward" in cleric.prepared_spells
    result, _ = game.resolve_action(cleric, "cast Death Ward", None)
    assert result.state_changed
    assert cleric.death_ward_active is True
    assert result.spell_facts["slot_level"] == 4
    from app.engine.death_ward import apply_incoming_player_damage

    cleric.hp = 4
    notes = apply_incoming_player_damage(cleric, 9)
    assert cleric.hp == 1
    assert cleric.death_ward_active is False
    assert any("Death Ward" in note for note in notes)
    loaded = load_character_state(asdict(cleric))
    assert loaded.death_ward_active is False


def test_wizard_level_seven_learns_greater_invisibility_and_keeps_it_after_attack():
    game, wizard = _hero("wizard", seed=45)
    _level_up_to(game, wizard, 7)
    assert "Greater Invisibility" in wizard.known_spells
    wizard.prepared_spells = list(dict.fromkeys([*wizard.prepared_spells, "Greater Invisibility"]))
    wizard.in_combat = True
    wizard.combat_turn = "player"
    wizard.combat_flags = {}
    monster = MonsterState(name="Goblin scout", hp=40, max_hp=40, armor_class=10)
    cast, monster = game.resolve_action(wizard, "cast Greater Invisibility", monster)
    assert cast.state_changed
    assert wizard.invisible is True
    assert wizard.concentration_effect == "greater_invisible"
    wizard.combat_turn = "player"
    wizard.combat_flags = {}
    attack, monster = game.resolve_action(wizard, "attack", monster)
    assert not attack.action_rejected
    assert wizard.invisible is True
    assert wizard.concentration_effect == "greater_invisible"


def test_wizard_prepares_to_srd_limit_after_asi_and_keeps_high_level_spells_on_reload():
    from app.engine.class_features import wizard_prepared_count
    from app.engine.spells import prepared_budget_count, spell_is_castable, spell_level

    game, wizard = _hero("wizard", seed=47)
    _level_up_to(game, wizard, 10)
    known_leveled = [
        name
        for name in wizard.known_spells
        if (spell_level(name) or 0) > 0 and spell_is_castable(wizard, name)
    ]
    expected = min(wizard_prepared_count(wizard), len(known_leveled))
    assert prepared_budget_count(wizard) == expected
    assert "Cone of Cold" in wizard.prepared_spells
    assert "Greater Invisibility" in wizard.prepared_spells
    assert "Detect Magic" in wizard.prepared_spells
    assert spell_is_castable(wizard, "Cone of Cold")
    assert spell_is_castable(wizard, "Detect Magic")

    loaded = load_character_state(asdict(wizard))
    assert prepared_budget_count(loaded) == expected
    assert "Cone of Cold" in loaded.prepared_spells
    assert spell_is_castable(loaded, "Cone of Cold")
