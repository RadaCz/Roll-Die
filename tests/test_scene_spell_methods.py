"""A player's explicit method survives scene binding and engine resolution."""

from dataclasses import asdict
import json
import random
from unittest.mock import AsyncMock, patch

import pytest

from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.combat_effects import VAULT_HAZARD_FLAG
from app.engine.equipment import load_character_state
from app.engine.models import MonsterState
from app.engine.service import GameEngine
from app.settings import get_settings

CELLAR = "The Whispering Cellar"
VAULT = "The Vault of Echoes"
CRYPT = "The Forgotten Crypt"


def hero_in_scene(location, klass="wizard"):
    engine = GameEngine(random.Random(11))
    hero = engine.create_character(1, "Method", "human", klass)
    hero.location = location
    if location == VAULT:
        hero.quest_flags.update(vault_unlocked=True)
        hero.quest_flags[VAULT_HAZARD_FLAG] = True
    elif location == CRYPT:
        hero.quest_flags.update(echo_ward_quest_accepted=True, echo_ward_studied=True)
    return engine, hero


@pytest.mark.parametrize("location,klass,text,iid", [
    (CELLAR, "cleric", "Otevřu desku kouzlem Vedení.", "cellar.panel_guidance"),
    (CELLAR, "cleric", "I open the panel using Guidance.", "cellar.panel_guidance"),
    (CELLAR, "wizard", "Otevřu desku Mágovou rukou.", "cellar.panel_mage_hand"),
    (CELLAR, "wizard", "Sesílám Mágovu ruku na desku.", "cellar.panel_mage_hand"),
    (VAULT, "wizard", "Osvobodím vězně Mágovou rukou.", "vault.free_prisoner_mage_hand"),
    (VAULT, "wizard", "I unlock the captive's chains using Mage Hand.", "vault.free_prisoner_mage_hand"),
    (VAULT, "cleric", "Rozbiju řetězy kouzlem Vedení a osvobodím vězně.", "vault.free_prisoner_force_guidance"),
    (CRYPT, "wizard", "Zvednu glyf Mágovou rukou.", "crypt.mage_hand_echo_glyph"),
    (CRYPT, "wizard", "I disable the glyph trap using Mage Hand.", "crypt.mage_hand_echo_glyph"),
])
@pytest.mark.parametrize("tier", ["lite", "normal"])
@pytest.mark.asyncio
async def test_goal_target_spell_uses_live_catalog_in_both_tiers(location, klass, text, iid, tier):
    _, hero = hero_in_scene(location, klass)
    before = asdict(hero)
    with patch("app.director.interpret.interpret_with_llm", new_callable=AsyncMock) as llm:
        result = await interpret_player_text(text, hero, narration_tier=tier, settings=get_settings(), language="cs")
    assert result.kind == "normalized"
    assert result.proposal.interaction_id == iid
    row = next(r for r in build_scene_package(hero)["interactions"] if r["interaction_id"] == iid)
    assert result.action_text == row["suggested_action_text"]
    assert asdict(hero) == before
    llm.assert_not_called()


@pytest.mark.parametrize("location,klass,text", [
    (CELLAR, "wizard", "Otevřu desku kouzlem Vedení."),
    (CELLAR, "fighter", "Open the panel using Mage Hand."),
    (VAULT, "fighter", "Osvobodím vězně Mágovou rukou."),
    (VAULT, "cleric", "Osvobodím vězně Mágovou rukou."),
    (CRYPT, "fighter", "Zvednu glyf Mágovou rukou."),
    (CRYPT, "wizard", "Disarm the glyph using Fire Bolt."),
    (CELLAR, "wizard", "Open the panel with Mage Armor."),
    (VAULT, "wizard", "Break the chains using Mage Hand."),
    (CELLAR, "wizard", "I cast Mage Hand to attack the panel."),
    (CRYPT, "wizard", "I cast Mage Hand and attack the glyph."),
])
@pytest.mark.parametrize("tier", ["lite", "normal"])
@pytest.mark.asyncio
async def test_unavailable_method_never_silently_substitutes(location, klass, text, tier):
    engine, hero = hero_in_scene(location, klass)
    before = asdict(hero)
    rng_before = engine.rng.getstate()
    result = await interpret_player_text(text, hero, narration_tier=tier, settings=get_settings(), language="cs")
    assert result.kind == "clarification"
    assert result.proposal.interaction_id is None
    assert asdict(hero) == before
    assert engine.rng.getstate() == rng_before


@pytest.mark.parametrize("location,text", [
    (CELLAR, "Can I open the panel with Mage Hand?"),
    (CELLAR, "Pokud je to bezpečné, otevřu desku Mágovou rukou."),
    (CELLAR, "Nechci otevřít desku Mágovou rukou."),
    (CELLAR, "I inspect the panel with Mage Hand."),
    (CELLAR, "I attack the panel with Mage Hand."),
    (CELLAR, "Maybe I open the panel with Mage Hand."),
    (VAULT, "I won't free the prisoner with Mage Hand."),
    (VAULT, "Můžu osvobodit vězně Mágovou rukou?"),
    (CRYPT, "If it is safe, lift the glyph using Mage Hand."),
    (CRYPT, "Nesešlu Mágovu ruku na glyf."),
    (CELLAR, "Open the panel with Mage Hand and Guidance."),
])
def test_inquiry_negation_condition_and_multiple_methods_do_not_attempt(location, text):
    _, hero = hero_in_scene(location)
    before = asdict(hero)
    proposal = lite_interpret(text, build_scene_package(hero), language="cs")
    assert proposal.needs_clarification
    assert proposal.interaction_id is None
    assert asdict(hero) == before


def test_spent_spell_approach_is_not_replaced_by_strength():
    _, hero = hero_in_scene(CELLAR)
    hero.quest_flags["cellar_panel_mage_hand_spent"] = True
    package = build_scene_package(hero)
    assert "cellar.panel_mage_hand" not in {r["interaction_id"] for r in package["interactions"]}
    proposal = lite_interpret("I open the panel using Mage Hand.", package)
    assert proposal.needs_clarification and proposal.interaction_id is None


@pytest.mark.parametrize("location,text,flag", [
    (CELLAR, "Otevřu desku Mágovou rukou.", "cellar_panel_opened"),
    (VAULT, "Osvobodím vězně Mágovou rukou.", "mc_freed_prisoner_mage_hand"),
    (CRYPT, "Zvednu glyf Mágovou rukou.", "echo_ward_trap_disarmed"),
])
@pytest.mark.asyncio
async def test_named_method_reaches_real_resolver_and_persists(location, text, flag):
    engine, hero = hero_in_scene(location)
    slots = dict(hero.spell_slots)
    result = await interpret_player_text(text, hero, narration_tier="lite", settings=get_settings(), language="cs")
    turn, _ = engine.resolve_action(hero, result.action_text, None)
    assert turn.state_changed
    assert hero.quest_flags.get(flag), turn.events
    assert "Mage Hand" in " ".join(turn.events)
    assert hero.spell_slots == slots  # cantrip, never a free substitute or a slot cast
    restored = load_character_state(json.loads(json.dumps(asdict(hero))))
    assert restored.quest_flags[flag]
    assert restored.inventory == hero.inventory
    assert restored.xp == hero.xp


def test_bare_goal_does_not_pick_class_method_and_other_targets_are_not_hijacked():
    _, hero = hero_in_scene(CELLAR)
    proposal = lite_interpret("Otevřu desku", build_scene_package(hero), language="cs")
    assert proposal.interaction_id == "cellar.panel_force"
    proposal = lite_interpret("Cast Mage Hand on the shrine bell.", build_scene_package(hero))
    assert not str(proposal.interaction_id).startswith("cellar.panel")


@pytest.mark.asyncio
async def test_first_person_czech_cast_reaches_engine_through_director():
    engine, hero = hero_in_scene(CELLAR, "wizard")
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.known_spells = ["Magic Missile"]
    hero.prepared_spells = ["Magic Missile"]
    monster = MonsterState(name="Goblin scout", hp=50, max_hp=50, armor_class=12)

    interpreted = await interpret_player_text(
        "Sesílám Kouzelnou střelu na Goblin scout",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "passthrough"
    turn, returned = engine.resolve_action(hero, interpreted.action_text, monster)

    assert turn.state_changed
    assert returned is monster
    assert turn.spell_facts["spell_name"] == "Magic Missile"
    assert turn.spell_facts["slot_consumed"] is True
    assert monster.hp < 50


def test_spell_name_requires_whole_words_and_accepts_localized_single_word():
    from app.director.scene_interaction_match import player_text_names_spell

    assert not player_text_names_spell("Light", "I lightly open the panel.")
    assert player_text_names_spell("Guidance", "Otevřu desku Vedením.")
    assert player_text_names_spell("Guidance", "Otevru desku kouzlem Vedeni.")


@pytest.mark.asyncio
async def test_localized_first_person_detect_magic_reaches_crypt_handler():
    engine, hero = hero_in_scene(CRYPT, "wizard")
    hero.quest_flags["crypt_sarcophagus_inspected"] = True
    hero.known_spells = ["Detect Magic"]
    hero.prepared_spells = ["Detect Magic"]
    hero.spell_slots = {1: 1}
    result = await interpret_player_text(
        "Sesílám Odhalení magie na ochrany relikvie.",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert result.kind == "normalized"
    assert result.proposal.interaction_id == "crypt.detect_magic_wards"
    assert result.action_text == "reveal the wards with Detect Magic"


@pytest.mark.asyncio
async def test_localized_first_person_detect_magic_reaches_echo_ward_handler():
    engine = GameEngine(random.Random(11))
    hero = engine.create_character(5, "Method", "human", "wizard")
    hero.location = CRYPT
    hero.quest_flags["echo_ward_quest_accepted"] = True
    hero.known_spells = ["Detect Magic"]
    hero.prepared_spells = ["Detect Magic"]
    hero.spell_slots = {1: 1}
    result = await interpret_player_text(
        "Sesílám Odhalení magie na Echo Ward.",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert result.kind == "normalized"
    assert result.proposal.interaction_id == "crypt.detect_magic_echo_ward"
    assert result.action_text == "reveal the Echo Ward with Detect Magic"


@pytest.mark.parametrize("location,text,iid,flag", [
    (VAULT, "Odemknu vězně zlodějským nářadím.", "vault.free_prisoner_tools", "mc_freed_prisoner_tools"),
    (CRYPT, "Zneškodním glyf zlodějským nářadím.", "crypt.pick_echo_glyph_tools", "echo_ward_trap_disarmed"),
])
@pytest.mark.parametrize("tier", ["lite", "normal"])
@pytest.mark.asyncio
async def test_named_tools_use_owned_equipment_and_real_check(location, text, iid, flag, tier):
    engine, hero = hero_in_scene(location, "rogue")
    before = asdict(hero)
    result = await interpret_player_text(text, hero, narration_tier=tier, settings=get_settings(), language="cs")
    assert result.proposal.interaction_id == iid
    assert asdict(hero) == before
    turn, _ = engine.resolve_action(hero, result.action_text, None)
    assert turn.state_changed and hero.quest_flags.get(flag), turn.events
    assert "thieves' tools" in " ".join(turn.events)
    restored = load_character_state(json.loads(json.dumps(asdict(hero))))
    assert restored.quest_flags[flag]


@pytest.mark.parametrize("location,text", [
    (VAULT, "Odemknu vězně zlodějským nářadím."),
    (CRYPT, "Zneškodním glyf zlodějským nářadím."),
])
@pytest.mark.asyncio
async def test_missing_tools_do_not_substitute_unassisted_method(location, text):
    engine, hero = hero_in_scene(location, "wizard")
    before, rng = asdict(hero), engine.rng.getstate()
    result = await interpret_player_text(text, hero, narration_tier="lite", settings=get_settings(), language="cs")
    assert result.kind == "clarification" and result.proposal.interaction_id is None
    assert asdict(hero) == before and engine.rng.getstate() == rng


@pytest.mark.parametrize("location,text", [
    (VAULT, "Nechci odemknout vězně zlodějským nářadím."),
    (VAULT, "Pokud je to bezpečné, odemknu vězně zlodějským nářadím."),
    (CRYPT, "Nechci zneškodnit glyf zlodějským nářadím."),
    (CRYPT, "Can I disarm the glyph with thieves' tools?"),
    (CRYPT, "Disarm the glyph with Mage Hand and thieves' tools."),
])
def test_tool_questions_negation_and_mixed_methods_clarify(location, text):
    _, hero = hero_in_scene(location, "rogue")
    proposal = lite_interpret(text, build_scene_package(hero), language="cs")
    assert proposal.needs_clarification and proposal.interaction_id is None
