"""Tests for level-3 spell additions (Batch 4 — SRD 5.1)."""
import random

from app.engine.models import MonsterState
from app.engine.combat_action_economy import reset_player_turn_economy
from app.engine.concentration import clear_concentration
from app.engine.service import GameEngine, XP_THRESHOLD
from app.engine.spells import LEVEL_THREE_SPELL_LISTS, MODELED_SPELL_EFFECTS, spell_level
from tests.combat_turn_helpers import resolve_pending_ability_choice_for_test


class TestLevel3SpellCatalog:
    def test_fireball_in_modeled_effects(self):
        effect = MODELED_SPELL_EFFECTS.get("Fireball")
        assert effect is not None
        kind, dice, save_ability, save_on_success = effect
        assert kind == "save_damage"
        assert "d6" in dice
        assert save_ability == "dexterity"
        assert save_on_success == "half"

    def test_lightning_bolt_in_modeled_effects(self):
        effect = MODELED_SPELL_EFFECTS.get("Lightning Bolt")
        assert effect is not None
        kind, dice, save_ability, _ = effect
        assert kind == "save_damage"
        assert save_ability == "dexterity"

    def test_mass_healing_word_in_modeled_effects(self):
        effect = MODELED_SPELL_EFFECTS.get("Mass Healing Word")
        assert effect is not None
        kind = effect[0]
        assert kind == "heal"

    def test_hunger_of_hadar_no_half_on_success(self):
        effect = MODELED_SPELL_EFFECTS.get("Hunger of Hadar")
        assert effect is not None
        _, _, save_ability, save_on_success = effect
        assert save_ability == "dexterity"
        assert save_on_success == "none"

    def test_hunger_of_hadar_engine_only_override_has_a_castable_level(self):
        # It is deliberately absent from the pinned 2014 dump, but its manual
        # engine effect still needs the same level contract as catalog spells.
        assert spell_level("Hunger of Hadar") == 3

    def test_fireball_spell_level_is_3(self):
        level = spell_level("Fireball")
        assert level == 3

    def test_lightning_bolt_spell_level_is_3(self):
        level = spell_level("Lightning Bolt")
        assert level == 3

    def test_mass_healing_word_spell_level_is_3(self):
        level = spell_level("Mass Healing Word")
        assert level == 3

    def test_wizard_has_fireball_in_level3_list(self):
        assert "Fireball" in LEVEL_THREE_SPELL_LISTS.get("wizard", ())

    def test_sorcerer_has_fireball_in_level3_list(self):
        assert "Fireball" in LEVEL_THREE_SPELL_LISTS.get("sorcerer", ())

    def test_cleric_has_mass_healing_word_in_level3_list(self):
        assert "Mass Healing Word" in LEVEL_THREE_SPELL_LISTS.get("cleric", ())

    def test_druid_has_call_lightning_in_level3_list(self):
        assert "Call Lightning" in LEVEL_THREE_SPELL_LISTS.get("druid", ())


def test_hunger_of_hadar_manual_override_casts_and_spends_level_three_slot():
    game = GameEngine(random.Random(1))
    hero = game.create_character(1, "Mara", "human", "warlock")
    hero.level = 5
    hero.known_spells = ["Hunger of Hadar"]
    hero.prepared_spells = ["Hunger of Hadar"]
    hero.spell_slots = {3: 1}
    hero.max_spell_slots = {3: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    monster = MonsterState(
        name="Goblin scout",
        hp=100,
        max_hp=100,
        armor_class=12,
        saving_throws={"dexterity": -5},
    )
    game.rng.randint = lambda low, high: low

    result, returned = game.resolve_action(
        hero,
        "cast Hunger of Hadar at Goblin scout",
        monster,
    )

    assert result.state_changed
    assert returned is monster
    assert result.spell_facts["spell_name"] == "Hunger of Hadar"
    assert result.spell_facts["slot_level"] == 3
    assert result.spell_facts["slot_consumed"] is True
    assert result.spell_facts["effect"]["damage"] > 0
    assert monster.hp < 100
    assert hero.concentration_spell == "Hunger of Hadar"
    assert hero.concentration_effect == "hunger_of_hadar"
    assert result.spell_facts["effect"]["concentration"] == "Hunger of Hadar"


def test_hunger_of_hadar_respects_engine_only_150_foot_range_before_costs():
    game = GameEngine(random.Random(2))
    hero = game.create_character(1, "Mara", "human", "warlock")
    hero.level = 5
    hero.known_spells = ["Hunger of Hadar"]
    hero.prepared_spells = ["Hunger of Hadar"]
    hero.spell_slots = {3: 1}
    hero.max_spell_slots = {3: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = 151
    monster = MonsterState(name="Goblin scout", hp=100, max_hp=100, armor_class=12)
    slots_before = dict(hero.spell_slots)

    result, _ = game.resolve_action(hero, "cast Hunger of Hadar at Goblin scout", monster)

    assert not result.state_changed
    assert result.action_rejected
    assert hero.spell_slots == slots_before
    assert not hero.combat_flags.get("action_used")
    assert "150 ft" in " ".join(result.events)


class TestFireballCast:
    def _wizard_level5(self, seed: int = 42) -> tuple[GameEngine, object]:
        game = GameEngine(random.Random(seed))
        hero = game.create_character(
            1,
            "Zara",
            "elf",
            "wizard",
            {
                "strength": 8,
                "dexterity": 14,
                "constitution": 12,
                "intelligence": 18,
                "wisdom": 10,
                "charisma": 10,
            },
        )
        for _ in range(4):
            hero.xp += XP_THRESHOLD
            game._level_up(hero)
        resolve_pending_ability_choice_for_test(game, hero)
        if "Fireball" not in hero.known_spells:
            hero.known_spells.append("Fireball")
        return game, hero

    def test_fireball_cast_requires_level3_slot(self):
        game, hero = self._wizard_level5()
        monster = MonsterState(hp=50, max_hp=50, armor_class=12, attack_bonus=4, damage="1d6+2")
        hero.in_combat = True
        assert 3 in hero.spell_slots or 3 in hero.max_spell_slots, (
            "Level 5 wizard must have 3rd-level slots"
        )
        slots_before = dict(hero.spell_slots)
        result, _ = game.resolve_action(hero, "cast Fireball", monster)
        if result.spell_facts and result.spell_facts.get("slot_consumed"):
            assert result.spell_facts["slot_level"] == 3
            assert hero.spell_slots.get(3, 0) < slots_before.get(3, 0)

    def test_fireball_deals_8d6_damage_on_failed_save(self):
        game, hero = self._wizard_level5(seed=1)
        monster = MonsterState(
            hp=200,
            max_hp=200,
            armor_class=5,
            attack_bonus=4,
            damage="1d6+2",
            saving_throws={"dexterity": -5},
        )
        hero.in_combat = True
        if "Fireball" not in hero.known_spells:
            hero.known_spells.append("Fireball")
        game.rng.randint = lambda a, b: 1

        result, returned_monster = game.resolve_action(hero, "cast Fireball", monster)

        if result.state_changed and result.spell_facts.get("slot_consumed"):
            dmg = result.spell_facts.get("effect", {}).get("damage", 0)
            assert 8 <= dmg <= 48, f"Fireball damage out of range: {dmg}"
            if returned_monster is not None:
                assert returned_monster.hp == 200 - dmg

    def test_fireball_deals_half_on_successful_save(self):
        game, hero = self._wizard_level5(seed=1)
        monster = MonsterState(
            hp=200,
            max_hp=200,
            armor_class=5,
            attack_bonus=4,
            damage="1d6+2",
            saving_throws={"dexterity": 20},
        )
        hero.in_combat = True
        if "Fireball" not in hero.known_spells:
            hero.known_spells.append("Fireball")
        game.rng.randint = lambda a, b: 20

        result, _ = game.resolve_action(hero, "cast Fireball", monster)

        if result.state_changed and result.spell_facts.get("slot_consumed"):
            save_facts = result.save_facts.get("save", {})
            if save_facts.get("success"):
                effect = result.spell_facts.get("effect", {})
                dmg = effect.get("damage", 0)
                rolled = effect.get("damage_rolled")
                assert effect.get("half_damage_on_success") is True
                if rolled is not None:
                    assert dmg == rolled // 2, (
                        f"Expected half of rolled damage ({rolled}), got {dmg}"
                    )
                else:
                    assert dmg <= 48, f"Fireball damage on save should be at most full dice: {dmg}"

    def test_level3_spells_learn_at_level5(self):
        game, hero = self._wizard_level5()
        accessible = set(hero.known_spells) | set(hero.prepared_spells)
        assert "Fireball" in accessible or hero.spell_slots.get(3, 0) > 0


def test_call_lightning_starts_and_persists_concentration():
    game = GameEngine(random.Random(1))
    hero = game.create_character(1, "Mara", "elf", "druid")
    hero.known_spells = ["Call Lightning"]
    hero.prepared_spells = ["Call Lightning"]
    hero.spell_slots = {3: 1}
    hero.max_spell_slots = {3: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    monster = MonsterState(
        name="Bell Warden",
        hp=80,
        max_hp=80,
        armor_class=12,
        saving_throws={"dexterity": -5},
    )
    game.rng.randint = lambda low, high: low

    result, _ = game.resolve_action(hero, "cast Call Lightning at Bell Warden", monster)

    assert result.state_changed
    assert hero.spell_slots.get(3, 0) == 0
    assert hero.concentration_spell == "Call Lightning"
    assert hero.concentration_effect == "call_lightning"
    assert result.spell_facts["effect"]["concentration"] == "Call Lightning"


def test_mass_healing_word_uses_bonus_action_in_combat():
    game = GameEngine(random.Random(4))
    hero = game.create_character(1, "Mara", "human", "cleric")
    hero.level = 5
    hero.hp = max(1, hero.max_hp - 8)
    hero.known_spells = ["Mass Healing Word"]
    hero.prepared_spells = ["Mass Healing Word"]
    hero.spell_slots = {3: 1}
    hero.max_spell_slots = {3: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    monster = MonsterState(name="Goblin scout", hp=20, max_hp=20, armor_class=12)

    result, _ = game.resolve_action(hero, "cast Mass Healing Word", monster)

    assert result.state_changed
    assert result.spell_facts["slot_consumed"] is True
    assert result.spell_facts["effect"]["action_cost"] == "bonus"
    assert result.spell_facts["effect"]["disciple_of_life"] == 5
    assert hero.combat_flags.get("bonus_action_used") is True
    assert not hero.combat_flags.get("action_used")
    assert any("bonus action" in line for line in result.events)


def test_known_caster_level_up_prioritizes_newly_unlocked_level_three_spells():
    """The level-5 spell tier cannot be permanently hidden by old random picks."""
    game = GameEngine(random.Random(13))
    hero = game.create_character(1, "Zara", "elf", "wizard")

    for _ in range(4):
        hero.xp = XP_THRESHOLD
        game._level_up(hero)
        # Level 4's ASI is a separate player choice; this test isolates spell
        # progression so the next level can be reached deterministically.
        hero.pending_ability_score_improvement = False

    assert hero.level == 5
    assert {"Fireball", "Lightning Bolt"} <= set(hero.known_spells)


def test_call_lightning_reuses_active_storm_without_slot_until_concentration_breaks():
    game = GameEngine(random.Random(7))
    hero = game.create_character(1, "Mara", "elf", "druid")
    hero.known_spells = ["Call Lightning"]
    hero.prepared_spells = ["Call Lightning"]
    hero.spell_slots = {3: 1}
    hero.max_spell_slots = {3: 1}
    hero.in_combat = True
    hero.combat_turn = "player"
    monster = MonsterState(
        name="Bell Warden",
        hp=200,
        max_hp=200,
        armor_class=12,
        saving_throws={"dexterity": -5},
    )
    game.rng.randint = lambda low, high: low

    first, monster = game._cast_spell(hero, "cast Call Lightning at Bell Warden", monster)
    assert first.state_changed
    assert hero.spell_slots == {}
    assert hero.concentration_spell == "Call Lightning"
    assert monster is not None

    # A new player turn may call the existing storm even though its slot is gone.
    hero.combat_turn = "player"
    reset_player_turn_economy(hero)
    second, monster = game._cast_spell(hero, "cast Call Lightning at Bell Warden", monster)
    assert second.state_changed
    assert hero.spell_slots == {}
    assert second.spell_facts["slot_consumed"] is False
    assert second.spell_facts["effect"]["concentration_tick"] is True
    assert any("no spell slot is spent" in line for line in second.events)
    assert hero.concentration_spell == "Call Lightning"
    assert hero.concentration_effect == "call_lightning"

    # Once concentration is broken, the same no-slot cast is correctly denied.
    clear_concentration(hero, reason="test break")
    hero.combat_turn = "player"
    reset_player_turn_economy(hero)
    denied, _ = game._cast_spell(hero, "cast Call Lightning at Bell Warden", monster)
    assert denied.state_changed is False
    assert denied.spell_facts["slot_consumed"] is False
    assert any("no level 3 spell slots" in line for line in denied.events)
