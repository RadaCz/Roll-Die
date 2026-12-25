"""Combat P0a — spell range vs combat_distance_ft."""

from __future__ import annotations

import random

import pytest

from app.api import character_api_payload
from app.engine.models import MonsterState
from app.engine.service import GameEngine
from tests.test_spells import create_hero, force_high_rolls, grant_wizard_spell


@pytest.fixture
def game() -> GameEngine:
    return GameEngine(random.Random(11))


def _wizard_in_combat(distance_ft: int):
    hero = create_hero("wizard", intelligence=16)
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = distance_ft
    hero.combatant = {"name": "Goblin scout"}
    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)
    grant_wizard_spell(
        hero,
        "Fire Bolt",
        "Magic Missile",
        "Burning Hands",
        "Scorching Ray",
        "Faerie Fire",
    )
    hero.spell_slots = {1: 2, 2: 1}
    monster = MonsterState(
        name="Goblin scout",
        hp=12,
        max_hp=12,
        armor_class=13,
        attack_bonus=4,
        damage="1d6+2",
        template_key="goblin",
    )
    return hero, monster


def _cleric_in_combat(distance_ft: int):
    hero = create_hero("cleric", wisdom=16)
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_distance_ft = distance_ft
    hero.combatant = {"name": "Goblin scout"}
    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)
    if "Sacred Flame" not in hero.prepared_spells:
        hero.prepared_spells.append("Sacred Flame")
    if "Cure Wounds" not in hero.prepared_spells:
        hero.prepared_spells.append("Cure Wounds")
    hero.max_hp = 24
    hero.hp = 8
    monster = MonsterState(name="Goblin scout", hp=12, max_hp=12, armor_class=13)
    return hero, monster


@pytest.mark.parametrize("spell", ["Fire Bolt", "Magic Missile", "Scorching Ray", "Faerie Fire"])
def test_offensive_spell_within_range(game: GameEngine, spell: str):
    force_high_rolls(game)
    hero, monster = _wizard_in_combat(60 if spell == "Faerie Fire" else 120)
    result, _ = game.resolve_action(hero, f"cast {spell}", monster)
    assert result.state_changed


@pytest.mark.parametrize("spell", ["Fire Bolt", "Magic Missile", "Scorching Ray", "Faerie Fire"])
def test_offensive_spell_beyond_range_no_cost(game: GameEngine, spell: str):
    hero, monster = _wizard_in_combat(61 if spell == "Faerie Fire" else 121)
    slots_before = dict(hero.spell_slots)
    result, _ = game.resolve_action(hero, f"cast {spell}", monster)
    assert not result.state_changed
    assert result.action_rejected
    assert hero.spell_slots == slots_before
    assert not hero.combat_flags.get("action_used")
    assert "ft away" in " ".join(result.events)


def test_sacred_flame_on_range_boundary(game: GameEngine):
    force_high_rolls(game)
    hero, monster = _cleric_in_combat(60)
    ok, _ = game.resolve_action(hero, "cast Sacred Flame", monster)
    assert ok.state_changed


def test_sacred_flame_beyond_sixty_denied(game: GameEngine):
    hero, monster = _cleric_in_combat(61)
    slots = dict(hero.spell_slots)
    deny, _ = game.resolve_action(hero, "cast Sacred Flame", monster)
    assert not deny.state_changed
    assert deny.action_rejected
    assert hero.spell_slots == slots
    assert "Sacred Flame" in deny.events[0]


def test_burning_hands_fifteen_vs_twenty(game: GameEngine):
    force_high_rolls(game)
    hero, monster = _wizard_in_combat(15)
    slots = dict(hero.spell_slots)
    ok, _ = game.resolve_action(hero, "cast Burning Hands", monster)
    assert ok.state_changed

    hero, monster = _wizard_in_combat(20)
    slots = dict(hero.spell_slots)
    deny, _ = game.resolve_action(hero, "cast Burning Hands", monster)
    assert not deny.state_changed
    assert deny.action_rejected
    assert hero.spell_slots == slots


def test_healing_spell_always_ok_at_any_distance(game: GameEngine):
    force_high_rolls(game)
    hero, monster = _cleric_in_combat(200)
    slots = dict(hero.spell_slots)
    result, _ = game.resolve_action(hero, "cast Cure Wounds", monster)
    assert result.state_changed
    assert hero.spell_slots != slots


def test_combat_tactics_spell_melee_disadvantage_in_payload():
    hero, monster = _wizard_in_combat(5)
    from app.engine.combat_reactions import sync_monster_to_combatant

    sync_monster_to_combatant(hero, monster)
    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    fire = by_name["Fire Bolt"]
    assert fire["can_cast"] is True
    assert fire.get("disadvantage_reason") == "ranged in melee"
    assert "disadvantage_reason" not in by_name["Magic Missile"]
    assert "disadvantage_reason" not in by_name["Burning Hands"]


def test_combat_tactics_spell_full_health_heal_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — heal spells at full HP must mirror resolve on combat_tactics.spells."""
    hero, monster = _cleric_in_combat(5)
    hero.hp = hero.max_hp
    if "Healing Word" not in hero.prepared_spells:
        hero.prepared_spells.append("Healing Word")

    deny, _ = game.resolve_action(hero, "cast Cure Wounds", monster)
    assert not deny.state_changed
    assert "full health" in deny.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    cure = by_name["Cure Wounds"]
    word = by_name["Healing Word"]
    assert cure["can_cast"] is False
    assert cure["denial"]
    assert "full health" in cure["denial"].casefold()
    assert word["can_cast"] is False
    assert word["denial"]
    assert by_name["Sacred Flame"]["can_cast"] is True


def test_combat_tactics_spell_aid_already_active_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — repeat Aid must mirror resolve on combat_tactics.spells."""
    hero, monster = _cleric_in_combat(5)
    hero.spell_slots[2] = 2
    hero.max_spell_slots[2] = 2
    if "Aid" not in hero.prepared_spells:
        hero.prepared_spells.append("Aid")
    game.resolve_action(hero, "cast Aid", monster)
    from app.engine.class_features import mark_player_turn_start

    mark_player_turn_start(hero)
    again, _ = game.resolve_action(hero, "cast Aid", monster)
    assert not again.state_changed
    assert "bolstering" in again.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    aid = by_name["Aid"]
    assert aid["can_cast"] is False
    assert aid["denial"]
    assert "bolstering" in aid["denial"].casefold()
    assert by_name["Sacred Flame"]["can_cast"] is True


def test_combat_tactics_spell_turn_pairing_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — bonus-action spell pairing must mirror resolve on combat_tactics.spells."""
    hero, monster = _cleric_in_combat(5)
    hero.hp = 5
    hero.max_hp = 20
    if "Healing Word" not in hero.prepared_spells:
        hero.prepared_spells.append("Healing Word")
    game.resolve_action(hero, "cast Healing Word", monster)
    deny, _ = game.resolve_action(hero, "cast Cure Wounds", monster)
    assert not deny.state_changed
    assert deny.action_rejected
    assert "bonus-action spell" in deny.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    cure = by_name["Cure Wounds"]
    assert cure["can_cast"] is False
    assert cure["denial"]
    assert "bonus-action spell" in cure["denial"].casefold()
    assert by_name["Sacred Flame"]["can_cast"] is True


def test_combat_tactics_spell_spare_dying_standing_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — Spare the Dying while standing must mirror resolve on combat_tactics.spells."""
    hero, monster = _cleric_in_combat(5)
    if "Spare the Dying" not in hero.prepared_spells:
        hero.prepared_spells.append("Spare the Dying")
    deny, _ = game.resolve_action(hero, "cast Spare the Dying", monster)
    assert not deny.state_changed
    assert "still standing" in deny.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    spare = by_name["Spare the Dying"]
    assert spare["can_cast"] is False
    assert spare["denial"]
    assert "still standing" in spare["denial"].casefold()
    assert by_name["Sacred Flame"]["can_cast"] is True


def test_combat_tactics_spell_mage_armor_already_active_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — repeat Mage Armor while buff applies must mirror resolve on combat_tactics.spells."""
    hero, monster = _wizard_in_combat(60)
    grant_wizard_spell(hero, "Mage Armor")
    hero.spell_slots = {1: 2}
    game.resolve_action(hero, "cast Mage Armor", monster)
    assert hero.mage_armor_active
    slots_before = dict(hero.spell_slots)
    deny, _ = game.resolve_action(hero, "cast Mage Armor", monster)
    assert hero.spell_slots == slots_before
    assert deny.spell_facts and deny.spell_facts.get("slot_consumed") is False
    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    armor = by_name["Mage Armor"]
    assert armor["can_cast"] is False
    assert "already protecting" in (armor["denial"] or "").casefold()
    assert by_name["Fire Bolt"]["can_cast"] is True


def test_combat_tactics_spell_mage_armor_worn_armor_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — Mage Armor while wearing armor must mirror resolve on combat_tactics.spells."""
    hero, monster = _wizard_in_combat(5)
    hero.item_instances = [{"name": "chain mail", "equipped_slot": "armor"}]
    from tests.test_spells import grant_wizard_spell

    grant_wizard_spell(hero, "Mage Armor")
    slots = dict(hero.spell_slots)
    deny, _ = game.resolve_action(hero, "cast Mage Armor", monster)
    assert not deny.state_changed
    assert hero.spell_slots == slots
    assert "wear armor" in deny.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    armor = by_name["Mage Armor"]
    assert armor["can_cast"] is False
    assert armor["denial"]
    assert "wear armor" in armor["denial"].casefold()
    assert by_name["Fire Bolt"]["can_cast"] is True


def test_combat_tactics_spell_slot_denial_in_payload(game: GameEngine):
    """Phase 1 #2 — leveled spell without adequate slot must mirror resolve on combat_tactics.spells."""
    hero, monster = _wizard_in_combat(60)
    hero.spell_slots = {1: 1, 2: 0}
    hero.max_spell_slots = {1: 2, 2: 1}
    deny, _ = game.resolve_action(hero, "cast Scorching Ray", monster)
    assert not deny.state_changed
    assert deny.action_rejected
    assert "no level 2 spell slots" in deny.events[0].casefold()

    payload = character_api_payload(hero)
    by_name = {row["name"]: row for row in payload["combat_tactics"]["spells"]}
    ray = by_name["Scorching Ray"]
    assert ray["can_cast"] is False
    assert ray["denial"]
    assert "no level 2 spell slots" in ray["denial"].casefold()
    assert by_name["Fire Bolt"]["can_cast"] is True


def test_combat_tactics_spells_payload():
    hero, _ = _wizard_in_combat(121)
    payload = character_api_payload(hero)
    economy = payload["combat_tactics"]["economy"]
    assert economy["player_turn"] is True
    assert economy["reaction_turn"] is False
    assert economy["reaction_prompt"] is False
    assert economy["action_available"] is True
    assert economy["reaction_available"] is True
    spells = payload["combat_tactics"]["spells"]
    by_name = {row["name"]: row for row in spells}
    assert by_name["Fire Bolt"]["range_ft"] == 120
    assert by_name["Fire Bolt"]["can_cast"] is False
    assert by_name["Fire Bolt"]["denial"]
    assert by_name["Burning Hands"]["range_ft"] == 15
    assert by_name["Burning Hands"]["can_cast"] is False
