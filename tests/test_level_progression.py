"""Tests for L4/L8 ASI and L5 class features added in Batch 3."""
import random

from app.engine.class_features import ASI_BOOST, ABILITY_CAP, reconcile_level_gated_features
from app.engine.ruleset_v1 import MAX_MVP_LEVEL
from app.engine.service import GameEngine, XP_THRESHOLD


def _hero(character_class: str, seed: int = 42) -> tuple[GameEngine, object]:
    game = GameEngine(random.Random(seed))
    hero = game.create_character(1, "Test", "human", character_class)
    return game, hero


def _level_up_to(game: GameEngine, hero, target_level: int) -> None:
    while hero.level < target_level:
        hero.xp += XP_THRESHOLD
        events, _ = game._level_up(hero)
        assert hero.level <= target_level, f"Level jumped too far: {hero.level}"
        if hero.pending_spell_choice:
            options = list(hero.pending_spell_choice_options)
            assert len(options) >= hero.pending_spell_choice_count
            result, _ = game.resolve_action(
                hero, f"Learn spells: {' and '.join(options[:hero.pending_spell_choice_count])}", None
            )
            assert result.state_changed
            assert not hero.pending_spell_choice
        if hero.pending_ability_score_improvement:
            primary = {
                "fighter": "strength",
                "rogue": "dexterity",
                "cleric": "wisdom",
                "wizard": "intelligence",
            }.get(hero.character_class, "strength")
            candidates = [primary, "strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]
            ability = next(
                (name for name in candidates if hero.abilities.get(name, 10) + ASI_BOOST <= ABILITY_CAP),
                None,
            )
            assert ability is not None
            result, _ = game.resolve_action(hero, f"Improve {ability} by {ASI_BOOST}", None)
            assert result.state_changed
            assert not hero.pending_ability_score_improvement
        if hero.pending_expertise_choice:
            from app.engine.class_features import remaining_expertise_candidates

            extra = remaining_expertise_candidates(hero)[:2]
            assert len(extra) == 2
            result, _ = game.resolve_action(
                hero,
                f"Gain expertise in {extra[0]} and {extra[1]}",
                None,
            )
            assert result.state_changed
            assert not hero.pending_expertise_choice
            assert len(hero.expertise_skills) == 4


def test_wizard_level_up_persists_a_real_spellbook_choice_and_blocks_other_turns():
    from dataclasses import asdict

    from app.engine.equipment import load_character_state

    game, hero = _hero("wizard", seed=7)
    known_before = list(hero.known_spells)
    hero.xp = XP_THRESHOLD
    events, facts = game._level_up(hero)

    assert hero.level == 2
    assert hero.known_spells == known_before
    assert hero.pending_spell_choice is True
    assert len(hero.pending_spell_choice_options) == 4
    assert facts["spell_choice_options"] == hero.pending_spell_choice_options
    assert hero.pending_level_up_facts["new_level"] == 2
    assert hero.pending_level_up_facts["max_spell_slots"] == facts["max_spell_slots"]
    assert any("Choose two spells" in event for event in events)

    denied, _ = game.resolve_action(hero, "look around", None)
    assert denied.action_rejected and not denied.state_changed

    saved = load_character_state(asdict(hero))
    assert saved.pending_spell_choice_options == hero.pending_spell_choice_options
    assert saved.pending_level_up_facts["spell_choice_options"] == hero.pending_spell_choice_options
    chosen = saved.pending_spell_choice_options[:2]
    saved.narration_language = "cs"
    result, _ = game.resolve_action(saved, f"Nauč se kouzla: {chosen[0]} a {chosen[1]}", None)
    assert result.state_changed and not result.action_rejected
    assert saved.pending_spell_choice is False
    assert saved.pending_level_up_facts == {}
    assert set(chosen).issubset(set(saved.known_spells))
    assert any("grimoáru" in event for event in result.events)


def test_valid_level_up_choices_do_not_consume_adventure_turns():
    from app.engine.class_features import remaining_expertise_candidates

    wizard_game, wizard = _hero("wizard", seed=31)
    wizard.xp = XP_THRESHOLD
    wizard_game._level_up(wizard)
    wizard.total_turns = 11
    wizard.turn_count = 7
    wizard_choices = wizard.pending_spell_choice_options[:wizard.pending_spell_choice_count]
    wizard_result, _ = wizard_game.resolve_action(
        wizard,
        f"Learn spells: {' and '.join(wizard_choices)}",
        None,
    )
    assert wizard_result.state_changed and not wizard_result.action_rejected
    assert wizard_result.counts_as_turn is False
    assert wizard.total_turns == 11
    assert wizard.turn_count == 7

    fighter_game, fighter = _hero("fighter", seed=32)
    fighter.xp = XP_THRESHOLD * 4
    fighter_game._grant_xp(fighter, 0)
    assert fighter.pending_ability_score_improvement is True
    fighter.total_turns = 13
    fighter.turn_count = 9
    fighter_result, _ = fighter_game.resolve_action(fighter, "Improve Strength by 2", None)
    assert fighter_result.state_changed and not fighter_result.action_rejected
    assert fighter_result.counts_as_turn is False
    assert fighter.total_turns == 13
    assert fighter.turn_count == 9

    rogue_game, rogue = _hero("rogue", seed=33)
    _level_up_to(rogue_game, rogue, 5)
    rogue.xp += XP_THRESHOLD
    rogue_game._grant_xp(rogue, 0)
    assert rogue.pending_expertise_choice is True
    expertise_choices = remaining_expertise_candidates(rogue)[:2]
    rogue.total_turns = 17
    rogue.turn_count = 12
    rogue_result, _ = rogue_game.resolve_action(
        rogue,
        f"Gain expertise in {expertise_choices[0]} and {expertise_choices[1]}",
        None,
    )
    assert rogue_result.state_changed and not rogue_result.action_rejected
    assert rogue_result.counts_as_turn is False
    assert rogue.total_turns == 17
    assert rogue.turn_count == 12


def test_multistep_wizard_level_up_keeps_context_until_all_choices_are_done():
    game, wizard = _hero("wizard", seed=44)
    wizard.level = 3
    wizard.xp = XP_THRESHOLD

    game._level_up(wizard)
    assert wizard.pending_spell_choice is True
    assert wizard.pending_ability_score_improvement is True

    choices = wizard.pending_spell_choice_options[:wizard.pending_spell_choice_count]
    spell_result, _ = game.resolve_action(
        wizard,
        f"Learn spells: {' and '.join(choices)}",
        None,
    )
    assert spell_result.state_changed
    assert wizard.pending_spell_choice is False
    assert wizard.pending_ability_score_improvement is True
    assert wizard.pending_level_up_facts["pending_spell_choice"] is False
    assert wizard.pending_level_up_facts["pending_ability_score_improvement"] is True

    ability_result, _ = game.resolve_action(wizard, "Improve Intelligence by 2", None)
    assert ability_result.state_changed
    assert wizard.pending_level_up_facts == {}


def test_wizard_spellbook_offer_can_finish_with_one_remaining_choice():
    from app.engine.spells import offer_wizard_level_up_spells, unlocked_auto_spell_candidates

    game, hero = _hero("wizard", seed=11)
    hero.max_spell_slots = {1: 2}
    candidates = unlocked_auto_spell_candidates(hero)
    assert len(candidates) >= 2
    hero.known_spells = list(candidates[:-1])

    options = offer_wizard_level_up_spells(hero, game.rng)

    assert options == candidates[-1:]
    assert hero.pending_spell_choice is True
    assert hero.pending_spell_choice_count == 1
    result, _ = game.resolve_action(hero, f"Learn spells: {options[0]}", None)
    assert result.state_changed and not result.action_rejected
    assert hero.pending_spell_choice is False
    assert options[0] in hero.known_spells


def test_stale_wizard_spellbook_offer_refreshes_without_stranding_the_player():
    game, hero = _hero("wizard", seed=19)
    hero.max_spell_slots = {1: 4, 2: 3, 3: 3, 4: 2}
    hero.pending_spell_choice = True
    hero.pending_spell_choice_options = ["Blight", "Greater Invisibility"]
    hero.pending_spell_choice_count = 2
    hero.known_spells.extend(hero.pending_spell_choice_options)

    result, _ = game.resolve_action(
        hero,
        "Learn spells: Blight and Greater Invisibility",
        None,
    )

    assert result.action_rejected
    assert not result.state_changed
    assert not any(
        spell in hero.known_spells
        for spell in hero.pending_spell_choice_options
    )


class TestLevelFourASI:
    def test_max_mvp_level_cap(self):
        assert MAX_MVP_LEVEL == 10

    def test_fighter_primary_stat_increases_at_level_4(self):
        game, hero = _hero("fighter")
        primary_before = hero.abilities["strength"]
        _level_up_to(game, hero, 4)
        assert hero.level == 4
        expected = min(ABILITY_CAP, primary_before + ASI_BOOST)
        assert hero.abilities["strength"] == expected

    def test_wizard_primary_stat_increases_at_level_4(self):
        game, hero = _hero("wizard")
        primary_before = hero.abilities["intelligence"]
        _level_up_to(game, hero, 4)
        expected = min(ABILITY_CAP, primary_before + ASI_BOOST)
        assert hero.abilities["intelligence"] == expected

    def test_asi_does_not_exceed_ability_cap(self):
        game, hero = _hero("fighter")
        hero.abilities["strength"] = 20
        _level_up_to(game, hero, 4)
        assert hero.abilities["strength"] == 20

    def test_asi_message_in_level_up_events(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, 3)
        hero.xp += XP_THRESHOLD
        events, _ = game._level_up(hero)
        assert hero.level == 4
        assert any("Ability Score Improvement" in e for e in events), (
            f"Level-up events missing ASI message: {events}"
        )

    def test_fighter_level_six_grants_asi(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, 5)
        hero.xp += XP_THRESHOLD
        events, _ = game._level_up(hero)
        assert hero.level == 6
        assert hero.pending_ability_score_improvement is True
        assert any("Ability Score Improvement" in e for e in events)
        result, _ = game.resolve_action(hero, "Improve Constitution by 2", None)
        assert result.state_changed
        assert hero.pending_ability_score_improvement is False
        assert hero.abilities["constitution"] >= 12

    def test_cleric_level_six_does_not_grant_asi(self):
        game, hero = _hero("cleric")
        _level_up_to(game, hero, 5)
        hero.xp += XP_THRESHOLD
        game._level_up(hero)
        assert hero.level == 6
        assert hero.pending_ability_score_improvement is False

    def test_rogue_level_six_grants_second_expertise_choice(self):
        from app.engine.class_features import remaining_expertise_candidates, skill_proficiency_multiplier

        game, hero = _hero("rogue")
        _level_up_to(game, hero, 5)
        assert len(hero.expertise_skills) == 2
        hero.xp += XP_THRESHOLD
        events, facts = game._level_up(hero)
        assert hero.level == 6
        assert hero.pending_expertise_choice is True
        assert hero.pending_ability_score_improvement is False
        assert any("Expertise" in e for e in events)
        extra = remaining_expertise_candidates(hero)
        assert len(extra) >= 2
        chosen = extra[:2]
        denied, _ = game.resolve_action(hero, "look around", None)
        assert denied.action_rejected
        hero.narration_language = "cs"
        result, _ = game.resolve_action(
            hero,
            f"Získej odbornost ve {chosen[0]} a {chosen[1]}",
            None,
        )
        assert result.state_changed
        assert hero.pending_expertise_choice is False
        assert set(chosen).issubset(set(hero.expertise_skills))
        assert len(hero.expertise_skills) == 4
        assert skill_proficiency_multiplier(hero, chosen[0]) == 6
        assert facts.get("pending_expertise_choice") is True
        assert any("Odbornost" in event for event in result.events)

    def test_legacy_rogue_past_six_is_offered_missed_expertise(self):
        from app.engine.equipment import load_character_state
        from dataclasses import asdict

        game, hero = _hero("rogue")
        hero.level = 8
        hero.pending_expertise_choice = False
        hero.quest_flags.pop("expertise_offered_6", None)
        loaded = load_character_state(asdict(hero))
        assert loaded.pending_expertise_choice is True
        assert loaded.quest_flags.get("expertise_offered_6") is True
        loaded.pending_expertise_choice = False
        again = load_character_state(asdict(loaded))
        assert again.pending_expertise_choice is False

    def test_rogue_level_ten_grants_asi(self):
        game, hero = _hero("rogue")
        _level_up_to(game, hero, 9)
        hero.xp += XP_THRESHOLD
        events, _ = game._level_up(hero)
        assert hero.level == 10
        assert hero.pending_ability_score_improvement is True
        assert any("Ability Score Improvement" in e for e in events)

    def test_legacy_fighter_past_six_is_offered_missed_asi(self):
        from app.engine.equipment import load_character_state
        from dataclasses import asdict

        game, hero = _hero("fighter")
        hero.level = 10
        hero.pending_ability_score_improvement = False
        hero.quest_flags.pop("asi_offered_6", None)
        loaded = load_character_state(asdict(hero))
        assert loaded.pending_ability_score_improvement is True
        assert loaded.quest_flags.get("asi_offered_6") is True
        loaded.pending_ability_score_improvement = False
        again = load_character_state(asdict(loaded))
        assert again.pending_ability_score_improvement is False

    def test_level_eight_grants_second_asi(self):
        game, hero = _hero("rogue")
        _level_up_to(game, hero, 7)
        dex_before_l8 = hero.abilities["dexterity"]
        hero.xp += XP_THRESHOLD
        events, _ = game._level_up(hero)
        assert hero.level == 8
        assert hero.pending_ability_score_improvement is True
        assert any("Ability Score Improvement" in e for e in events)
        result, _ = game.resolve_action(hero, "Improve Dexterity by 2", None)
        assert result.state_changed
        expected = min(ABILITY_CAP, dex_before_l8 + ASI_BOOST)
        assert hero.abilities["dexterity"] == expected

    def test_level_four_waits_for_player_choice_and_keeps_other_turns_unchanged(self):
        game, hero = _hero("cleric")
        _level_up_to(game, hero, 3)
        before = dict(hero.abilities)
        hero.xp += XP_THRESHOLD

        events, facts = game._grant_xp(hero, 0)
        denied, _ = game.resolve_action(hero, "look around", None)

        assert hero.level == 4
        assert hero.pending_ability_score_improvement is True
        assert hero.abilities == before
        assert facts["pending_ability_score_improvement"] is True
        assert any("two ability points" in event for event in events)
        assert denied.action_rejected and not denied.state_changed
        assert hero.pending_ability_score_improvement is True
        assert hero.abilities == before

    def test_invalid_or_over_cap_choice_is_rejected_without_mutation(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, 3)
        hero.abilities["strength"] = 19
        hero.xp += XP_THRESHOLD
        game._grant_xp(hero, 0)
        before = (dict(hero.abilities), hero.hp, hero.max_hp, hero.xp)

        wrong_points, _ = game.resolve_action(hero, "Improve Strength by 1", None)
        over_cap, _ = game.resolve_action(hero, "Improve Strength by 2", None)

        assert wrong_points.action_rejected and not wrong_points.state_changed
        assert over_cap.action_rejected and not over_cap.state_changed
        assert hero.pending_ability_score_improvement is True
        assert (hero.abilities, hero.hp, hero.max_hp, hero.xp) == before

    def test_split_choice_updates_two_scores_and_constitution_hp_persists(self):
        from dataclasses import asdict

        from app.engine.equipment import load_character_state

        game, hero = _hero("wizard")
        _level_up_to(game, hero, 3)
        hero.abilities["constitution"] = 13
        hero.hp = hero.max_hp - 3
        hero.xp += XP_THRESHOLD
        game._grant_xp(hero, 0)
        from tests.combat_turn_helpers import resolve_pending_spell_choice_for_test
        resolve_pending_spell_choice_for_test(game, hero)
        before_max_hp = hero.max_hp
        before_hp = hero.hp
        before_dexterity = hero.abilities["dexterity"]

        result, _ = game.resolve_action(hero, "Zvyš odolnost a obratnost o 1", None)

        assert result.state_changed and not result.action_rejected
        assert hero.abilities["constitution"] == 14
        assert hero.abilities["dexterity"] == before_dexterity + 1
        assert hero.max_hp == before_max_hp + hero.level
        assert hero.hp == before_hp + hero.level
        assert hero.max_hp - hero.hp == 3
        assert result.level_up_facts["constitution_hp_gain"] == hero.level
        saved = load_character_state(asdict(hero))
        assert saved.pending_ability_score_improvement is False
        assert saved.abilities == hero.abilities
        assert saved.hp == hero.hp

    def test_dexterity_choice_recalculates_armor_class(self):
        from app.engine.equipment import refresh_armor_class

        game, hero = _hero("wizard")
        hero.item_instances = []
        hero.inventory = []
        hero.abilities["dexterity"] = 12
        refresh_armor_class(hero)
        _level_up_to(game, hero, 3)
        hero.xp += XP_THRESHOLD
        game._grant_xp(hero, 0)
        from tests.combat_turn_helpers import resolve_pending_spell_choice_for_test
        resolve_pending_spell_choice_for_test(game, hero)
        before_ac = hero.armor_class

        game.resolve_action(hero, "Improve Dexterity by 2", None)

        assert hero.abilities["dexterity"] == 14
        assert hero.armor_class == before_ac + 1

    def test_saved_xp_resumes_level_five_after_choice(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, 3)

        game._grant_xp(hero, XP_THRESHOLD * 2)

        assert hero.level == 4
        assert hero.xp == XP_THRESHOLD
        assert hero.pending_ability_score_improvement is True

        result, _ = game.resolve_action(hero, "Improve Strength by 2", None)

        assert hero.level == 5
        assert hero.xp == 0
        assert hero.extra_attack_available is True
        assert result.level_up_facts["new_level"] == 5
        assert result.level_up_facts["ability_score_improvements"][0]["ability"] == "strength"


class TestLevelFiveFeatures:
    def test_fighter_gets_extra_attack_at_level_5(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, 5)
        assert hero.level == 5
        assert hero.extra_attack_available is True

    def test_rogue_gets_uncanny_dodge_at_level_5(self):
        game, hero = _hero("rogue")
        _level_up_to(game, hero, 5)
        assert hero.level == 5
        assert hero.uncanny_dodge_available is True

    def test_cleric_gets_destroy_undead_at_level_5(self):
        game, hero = _hero("cleric")
        _level_up_to(game, hero, 5)
        assert hero.level == 5
        assert hero.destroy_undead_available is True

    def test_wizard_no_boolean_flag_at_level_5(self):
        game, hero = _hero("wizard")
        _level_up_to(game, hero, 5)
        assert hero.level == 5
        assert 3 in hero.spell_slots or 3 in hero.max_spell_slots

    def test_level_5_features_persist_as_defaults(self):
        game, hero = _hero("fighter")
        hero.level = 5
        hero.extra_attack_available = False
        reconcile_level_gated_features(hero)
        assert hero.extra_attack_available is True

    def test_xp_cap_at_max_level(self):
        game, hero = _hero("fighter")
        _level_up_to(game, hero, MAX_MVP_LEVEL)
        assert hero.level == MAX_MVP_LEVEL
        hero.xp += XP_THRESHOLD * 10
        game._level_up(hero)
        assert hero.level == MAX_MVP_LEVEL


class TestRunSummaryAndHardcore:
    def test_new_character_has_zero_total_turns(self):
        _, hero = _hero("fighter")
        assert getattr(hero, "total_turns", 0) == 0

    def test_new_character_not_hardcore_by_default(self):
        _, hero = _hero("fighter")
        assert getattr(hero, "hardcore_mode", False) is False

    def test_hardcore_mode_set_via_apply_settings(self):
        game, hero = _hero("fighter")
        game.apply_settings(hero, hardcore_mode=True)
        assert hero.hardcore_mode is True

    def test_hardcore_mode_defeat_does_not_revive(self):
        game, hero = _hero("fighter")
        hero.hardcore_mode = True
        hero.in_combat = True
        events = game._recover_from_combat_defeat(hero)
        assert hero.hp == 0
        assert hero.death_state == "fallen"
        assert not hero.in_combat
        assert any("Hardcore" in e or "hardcore" in e.lower() for e in events)

    def test_normal_mode_defeat_revives(self):
        game, hero = _hero("fighter")
        hero.hardcore_mode = False
        hero.in_combat = True
        game._recover_from_combat_defeat(hero)
        assert hero.hp == 1
        assert hero.death_state == "alive"

    def test_run_seed_set_via_apply_settings(self):
        game, hero = _hero("fighter")
        game.apply_settings(hero, run_seed=20261202)
        assert hero.run_seed == 20261202

    def test_today_seed_is_valid_integer(self):
        from app.engine.daily_seed import today_seed

        seed = today_seed()
        assert isinstance(seed, int)
        assert seed > 20200000


def test_cleric_can_choose_a_modeled_prepared_loadout_only_at_a_safe_refuge():
    from dataclasses import asdict

    from app.engine.equipment import load_character_state
    from app.engine.spells import spell_preparation_facts

    game, hero = _hero("cleric")
    facts = spell_preparation_facts(hero)
    assert facts["can_prepare"] is True
    assert facts["budget"] > 0
    replacement = next(name for name in facts["available"] if name not in facts["selected"])

    hero.location = "The Sunken Corridor"
    before = list(hero.prepared_spells)
    denied, _ = game.resolve_action(hero, f"prepare spells: {replacement}", None)
    assert denied.action_rejected is True
    assert hero.prepared_spells == before

    hero.location = "The Whispering Cellar"
    chosen = [replacement, *facts["selected"][: max(0, facts["budget"] - 1)]]
    total_turns = hero.total_turns
    turn_count = hero.turn_count
    result, _ = game.resolve_action(hero, f"prepare spells: {' and '.join(chosen)}", None)
    assert result.state_changed is True
    assert result.action_rejected is False
    assert result.costs_adventure_mana is False
    assert result.counts_as_turn is False
    assert hero.total_turns == total_turns
    assert hero.turn_count == turn_count
    assert result.spell_facts["selected"] == chosen

    reloaded = load_character_state(asdict(hero))
    assert reloaded.prepared_spells == hero.prepared_spells


def test_invalid_prepared_spell_choice_does_not_mutate_or_spend_a_turn():
    from app.engine.spells import spell_preparation_facts

    game, hero = _hero("cleric")
    hero.location = "The Shrine of the Forgotten"
    hero.narration_language = "cs"
    before = list(hero.prepared_spells)
    turn_count = hero.turn_count
    budget = spell_preparation_facts(hero)["budget"]
    result, _ = game.resolve_action(hero, "prepare spells: not a real spell", None)
    assert result.action_rejected is True
    assert result.state_changed is False
    assert hero.prepared_spells == before
    assert hero.turn_count == turn_count
    assert budget > 0
    assert any("Vyber" in line for line in result.events)
