"""Post–Chapter One Green Hand / Moonbroken Landing adventure beat."""

import random

import pytest

from app.engine.green_hand_arc import (
    FLAG_COURIER_MET,
    FLAG_LANDING_SURVEYED,
    FLAG_QUEST_ACCEPTED,
    FLAG_QUEST_COMPLETE,
    FLAG_SOFT_LEDGER_READ,
    FLAG_TOLL_FIGHT_ENGAGED,
    FLAG_TOLL_FLED,
    FLAG_TOLL_FOUGHT,
    FLAG_TOLL_PAID,
    FLAG_TOLL_PERSUADE_FAILED,
    FLAG_TOLL_PERSUADED,
    LANDING,
    MARKET,
    SHRINE,
    SOFT_LEDGER,
    TOLL_GOLD_GP,
    persuasion_dc,
)
from app.engine.locations import LOCATIONS, travel_allowed
from app.engine.models import RollResult
from app.engine.quests import main_quest_step_id
from app.engine.service import GameEngine
from app.engine.srd_chapter_one_facts import FLAG_MC_HELPED_BANDIT


def _hero_after_chapter_one_coda(game: GameEngine):
    hero = game.create_character(
        1,
        "Arin",
        "human",
        "fighter",
        abilities={
            "strength": 14,
            "dexterity": 12,
            "constitution": 12,
            "intelligence": 10,
            "wisdom": 10,
            "charisma": 16,
        },
    )
    hero.level = 3
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags = {
        "chapter_one_complete": True,
        "caldus_warden_victory_reported": True,
        "vault_unlocked": True,
        "bell_quest_complete": True,
    }
    hero.gold = 20
    return hero


def test_moonbroken_landing_in_graph():
    assert LANDING in LOCATIONS
    assert LANDING in LOCATIONS["The Goblin Market"].connections
    assert "The Goblin Market" in LOCATIONS[LANDING].connections
    assert SOFT_LEDGER in LOCATIONS
    assert SOFT_LEDGER in LOCATIONS["The Goblin Market"].connections


def test_landing_requires_warden_report():
    assert not travel_allowed(LANDING, {"chapter_one_complete": True})
    assert not travel_allowed(LANDING, {"caldus_warden_victory_reported": True})
    assert travel_allowed(
        LANDING,
        {"caldus_warden_victory_reported": True, "green_hand_quest_accepted": True},
    )
    assert not travel_allowed(SOFT_LEDGER, {"green_hand_quest_complete": True})
    assert travel_allowed(SOFT_LEDGER, {"green_hand_courier_met": True})


def test_persuasion_dc_uses_authoritative_helped_bandit_flag():
    assert persuasion_dc({FLAG_MC_HELPED_BANDIT: True}) == 11
    assert persuasion_dc({"mc_helped_wounded_bandit": True}) == 14  # wrong flag — no mercy DC
    assert persuasion_dc({"mc_abandoned_prisoner": True}) == 16
    assert persuasion_dc({}) == 14


def test_echo_silence_lowers_toll_persuasion_dc():
    base = persuasion_dc({})
    quiet = persuasion_dc({"echo_ward_silenced": True, "echo_ward_complete": True})
    assert quiet <= base - 2


def test_echo_bound_lowers_toll_gold():
    from app.engine.green_hand_arc import toll_gold_gp

    assert toll_gold_gp({"echo_ward_bound": True}) == TOLL_GOLD_GP - 1
    assert toll_gold_gp({"echo_ward_silenced": True}) == TOLL_GOLD_GP - 2


def test_cold_stare_uses_intimidation_and_keeps_fail_forward(monkeypatch):
    game = GameEngine(random.Random(2))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    seen: list[str] = []

    def capture(_hero, skill, dc):
        seen.append(skill)
        return RollResult("1d20", (2,), 0, 2), False, ""

    monkeypatch.setattr(game, "skill_check", capture)
    result, _ = game.resolve_action(
        hero,
        "I fix Rell with a cold stare until he drops the false toll",
        None,
    )
    assert result.state_changed
    assert seen == ["Intimidation"]
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    joined = " ".join(result.events).casefold()
    assert "pay" in joined and "cut the rope" in joined

    retry, _ = game.resolve_action(
        hero,
        "intimidate Rell to drop the false toll",
        None,
    )
    assert not retry.state_changed
    assert "will not work again" in " ".join(retry.events).casefold()


def test_common_czech_premluv_reaches_persuasion_engine(monkeypatch):
    game = GameEngine(random.Random(22))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    seen: list[str] = []

    def capture(_hero, skill, dc):
        seen.append(skill)
        return RollResult("1d20", (20,), 0, 20), True, ""

    monkeypatch.setattr(game, "skill_check", capture)
    result, _ = game.resolve_action(hero, "Přemluvím Rella, aby pustil falešné mýto", None)
    assert result.state_changed
    assert seen == ["Persuasion"]
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)


def test_common_czech_preriznu_starts_the_toll_rope_fight():
    game = GameEngine(random.Random(23))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    result, monster = game.resolve_action(hero, "Přeříznu mýtní lano", None)
    assert result.state_changed
    assert monster is not None
    assert hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)


def test_missing_courier_mark_does_not_spend_the_toll_attempt():
    game = GameEngine(random.Random(4))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    result, _ = game.resolve_action(
        hero,
        "bluff Rell by showing the courier mark I do not have",
        None,
    )
    assert result.action_rejected
    assert not result.state_changed
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    assert "no Green Hand courier mark" in " ".join(result.events)


def test_echo_silence_changes_landing_toll_price_and_survives_reload():
    from app.campaign_facts import hydrate_campaign_facts_on_load, record_fact_for_quest_flag
    from app.director.scene_package import build_scene_package
    from app.engine.green_hand_arc import toll_gold_gp

    game = GameEngine(random.Random(5))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_LANDING_SURVEYED] = True
    hero.location = LANDING
    base = toll_gold_gp(hero.quest_flags)

    hero.quest_flags["echo_ward_silenced"] = True
    record_fact_for_quest_flag(hero, "echo_ward_silenced")
    cheaper = toll_gold_gp(hero.quest_flags)
    assert cheaper == base - 2

    ask, _ = game.resolve_action(hero, "how much does the toll cost at the pier", None)
    assert not ask.state_changed
    assert f"{cheaper} gp" in " ".join(ask.events)
    assert "echo silence" in " ".join(ask.events).casefold()

    hydrate_campaign_facts_on_load(hero)
    assert hero.quest_flags.get("echo_ward_silenced")
    pkg = build_scene_package(hero)
    assert pkg is not None
    assert any(
        row.get("fact_id") == "story:hero:echo_ward_silenced"
        for row in (hero.campaign_facts or [])
    )
    again, _ = game.resolve_action(hero, "ask about the toll price", None)
    assert f"{cheaper} gp" in " ".join(again.events)


def test_conditional_pay_does_not_spend_toll_gold():
    game = GameEngine(random.Random(6))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_LANDING_SURVEYED] = True
    hero.location = LANDING
    gold_before = hero.gold
    result, _ = game.resolve_action(
        hero,
        "I will pay Rell's toll if he drops the rope first",
        None,
    )
    assert hero.gold == gold_before
    assert not hero.quest_flags.get(FLAG_TOLL_PAID)
    joined = " ".join(result.events).casefold()
    assert "not yet a payment" in joined or "conditional" in joined or "podmín" in joined


def test_echo_silence_closes_waterway_bargain_after_reload():
    from app.campaign_facts import hydrate_campaign_facts_on_load, record_fact_for_quest_flag
    from app.engine.waterway_silt_breach import (
        breach_bargain_available,
        try_waterway_silt_breach_arc,
    )

    game = GameEngine()
    hero = game.create_character(8, "Echo Residue", "human", "cleric")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "echo_ward_silenced": True,
            "silt_heart_echo_settled": True,
            "waterway_silt_breach_known": True,
            "waterway_silt_breach_scouted": True,
            "waterway_market_gossip_sealed": True,
        }
    )
    record_fact_for_quest_flag(hero, "echo_ward_silenced")
    hero.location = "The Underground River"
    assert breach_bargain_available(hero.quest_flags) is False
    hydrate_campaign_facts_on_load(hero)
    assert hero.quest_flags.get("echo_ward_silenced")
    result, monster = try_waterway_silt_breach_arc(
        game,
        hero,
        "negotiate with the kobolds about the silt breach",
        None,
    )
    assert monster is None
    assert result is not None and not result.state_changed
    assert "will not bargain" in " ".join(result.events).casefold()


def test_intimidate_rell_uses_intimidation_skill(monkeypatch):
    game = GameEngine(random.Random(2))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING

    seen: list[str] = []

    def capture(_hero, skill, dc):
        seen.append(skill)
        return RollResult("1d20", (18,), 0, 18), True, ""

    monkeypatch.setattr(game, "skill_check", capture)
    result, _ = game.resolve_action(
        hero,
        "intimidate Rell to drop the false toll",
        None,
    )
    assert result.state_changed
    assert seen == ["Intimidation"]
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)


def test_moonbroken_cz_survey_free_text():
    """Representative CZ free-text agency at the landing (no per-class matrix)."""
    game = GameEngine(random.Random(3))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    result, _ = game.resolve_action(
        hero,
        "prohlédni si přístaviště a hledej stopy po falešných výběrech",
        None,
    )
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_LANDING_SURVEYED)
    assert any("toll" in line.casefold() or "mýt" in line.casefold() for line in result.events)


def test_accept_quest_and_pay_toll():
    game = GameEngine(random.Random(1))
    hero = _hero_after_chapter_one_coda(game)
    assert main_quest_step_id(hero.quest_flags) == "green_hand_quest_accepted"

    result, _ = game.resolve_action(hero, "ask Caldus about the green hand tolls", None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_QUEST_ACCEPTED)

    hop, _ = game.resolve_action(hero, "travel to The Goblin Market", None)
    assert hop.state_changed
    travel, _ = game.resolve_action(hero, "travel to The Moonbroken Landing", None)
    assert hero.location == LANDING
    assert travel.state_changed

    # Price inquiry must not spend gold.
    ask, _ = game.resolve_action(hero, "ask about the toll price", None)
    assert not ask.state_changed
    assert hero.gold == 20
    assert "8 gp" in " ".join(ask.events)

    # Bare "gold" is not payment consent.
    bare, _ = game.resolve_action(hero, "gold", None)
    assert not hero.quest_flags.get(FLAG_TOLL_PAID)

    pay, _ = game.resolve_action(hero, "pay the green hand toll", None)
    assert pay.state_changed
    assert hero.quest_flags.get(FLAG_TOLL_PAID)
    assert hero.quest_flags.get(FLAG_QUEST_COMPLETE)
    assert hero.gold == 12
    assert main_quest_step_id(hero.quest_flags) == "green_hand_courier_met"


def test_toll_price_hint_has_one_sentence_boundary():
    game = GameEngine(random.Random(101))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_MC_HELPED_BANDIT] = True
    hero.location = LANDING

    hinted, _ = game.resolve_action(hero, "ask about the toll price", None)
    hinted_line = " ".join(hinted.events)
    assert ").." not in hinted_line
    assert "). Say you pay" in hinted_line

    hero.quest_flags.pop(FLAG_MC_HELPED_BANDIT)
    plain, _ = game.resolve_action(hero, "ask about the toll price", None)
    plain_line = " ".join(plain.events)
    assert "silence. Say you pay" in plain_line


def test_inquire_persuade_does_not_roll_skill():
    game = GameEngine(random.Random(88))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    rolled = []

    def capture(*_a, **_k):
        rolled.append(True)
        raise AssertionError("inquire must not roll Persuasion")

    game.skill_check = capture
    result, _ = game.resolve_action(
        hero, "can I persuade Rell to drop the toll", None
    )
    assert not result.state_changed
    assert not rolled
    assert "DC" in " ".join(result.events)
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADED)


def test_persuade_toll_with_real_bandit_mercy(monkeypatch):
    game = GameEngine(random.Random(2))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_MC_HELPED_BANDIT] = True
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING

    monkeypatch.setattr(
        game,
        "skill_check",
        lambda _hero, skill, dc: (
            RollResult("1d20", (12,), 0, 12),
            dc <= 11,
            "",
        ),
    )
    result, _ = game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)
    assert hero.quest_flags.get(FLAG_QUEST_COMPLETE)
    assert "mercy" in " ".join(result.events).casefold() or "bandit" in " ".join(
        result.events
    ).casefold()


def test_persuade_failure_blocks_retry(monkeypatch):
    game = GameEngine(random.Random(3))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING

    monkeypatch.setattr(
        game,
        "skill_check",
        lambda *_a, **_k: (RollResult("1d20", (2,), 0, 2), False, ""),
    )
    fail, _ = game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert fail.state_changed
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    assert not hero.quest_flags.get(FLAG_QUEST_COMPLETE)

    again, _ = game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert not again.state_changed
    assert "will not work again" in " ".join(again.events).casefold() or "not work" in " ".join(
        again.events
    ).casefold()


def test_persuade_failure_then_short_gold_pay_blocked_then_fight(monkeypatch):
    game = GameEngine(random.Random(31))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    hero.gold = 3
    hero.hp = 40
    hero.max_hp = 40

    monkeypatch.setattr(
        game,
        "skill_check",
        lambda *_a, **_k: (RollResult("1d20", (2,), 0, 2), False, ""),
    )
    fail, _ = game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert fail.state_changed
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)

    pay, _ = game.resolve_action(hero, "pay the green hand toll", None)
    assert not pay.state_changed
    assert hero.gold == 3
    assert not hero.quest_flags.get(FLAG_QUEST_COMPLETE)
    assert str(TOLL_GOLD_GP) in " ".join(pay.events)

    start, monster = game.resolve_action(hero, "cut the toll rope", None)
    assert start.state_changed
    assert hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)
    monster.hp = 0
    events: list[str] = []
    game._on_monster_killed_in_combat(hero, monster, events)
    assert hero.quest_flags.get(FLAG_TOLL_FOUGHT)
    assert hero.quest_flags.get(FLAG_QUEST_COMPLETE)


def test_flee_after_persuade_fail_omits_retry_words(monkeypatch):
    game = GameEngine(random.Random(32))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_TOLL_PERSUADE_FAILED] = True
    hero.location = LANDING
    hero.hp = 40
    hero.max_hp = 40

    _start, monster = game.resolve_action(hero, "cut the toll rope", None)
    assert hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)
    monkeypatch.setattr(
        game,
        "ability_check",
        lambda *_a, **_k: (RollResult("1d20", (20,), 0, 20), True, ""),
    )
    flee, _ = game.resolve_action(hero, "flee", monster)
    assert flee.state_changed
    joined = " ".join(flee.events).casefold()
    assert "persuade" not in joined
    assert str(TOLL_GOLD_GP) in joined


def test_fight_engage_does_not_complete_quest_flee_keeps_open(monkeypatch):
    game = GameEngine(random.Random(4))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    hero.hp = 40
    hero.max_hp = 40

    start, monster = game.resolve_action(hero, "cut the toll rope", None)
    assert start.state_changed
    assert hero.in_combat
    assert monster is not None
    assert hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)
    assert not hero.quest_flags.get(FLAG_TOLL_FOUGHT)
    assert not hero.quest_flags.get(FLAG_QUEST_COMPLETE)

    monkeypatch.setattr(
        game,
        "ability_check",
        lambda *_a, **_k: (RollResult("1d20", (20,), 0, 20), True, ""),
    )
    flee, _ = game.resolve_action(hero, "flee", monster)
    assert flee.state_changed
    assert not hero.in_combat
    assert not hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)
    assert hero.quest_flags.get(FLAG_TOLL_FLED)
    assert not hero.quest_flags.get(FLAG_QUEST_COMPLETE)

    # After flee, payment still works.
    pay, _ = game.resolve_action(hero, "pay the green hand toll", None)
    assert pay.state_changed
    assert hero.quest_flags.get(FLAG_QUEST_COMPLETE)


def test_fight_victory_requires_engaged_blade():
    game = GameEngine(random.Random(5))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    hero.hp = 40
    hero.max_hp = 40

    start, monster = game.resolve_action(hero, "cut the toll rope", None)
    assert hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)
    monster.hp = 0
    events: list[str] = []
    game._on_monster_killed_in_combat(hero, monster, events)
    assert hero.quest_flags.get(FLAG_TOLL_FOUGHT)
    assert hero.quest_flags.get(FLAG_QUEST_COMPLETE)
    assert not hero.quest_flags.get(FLAG_TOLL_FIGHT_ENGAGED)


def test_unrelated_landing_kill_does_not_complete_without_engage():
    from app.engine.encounters import build_monster

    game = GameEngine(random.Random(6))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    # No engage flag — random kill must not finish the toll.
    monster = build_monster("normal", "bandit")
    events: list[str] = []
    game._on_monster_killed_in_combat(hero, monster, events)
    assert not hero.quest_flags.get(FLAG_QUEST_COMPLETE)
    assert not hero.quest_flags.get(FLAG_TOLL_FOUGHT)


def test_courier_and_soft_ledger_use_persuade_path(monkeypatch):
    game = GameEngine(random.Random(7))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_MC_HELPED_BANDIT] = True
    hero.location = LANDING
    monkeypatch.setattr(
        game,
        "skill_check",
        lambda *_a, **_k: (RollResult("1d20", (20,), 0, 20), True, ""),
    )
    game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)

    game.resolve_action(hero, "travel to The Goblin Market", None)
    courier, _ = game.resolve_action(hero, "ask about the green hand courier", None)
    assert courier.state_changed
    assert hero.quest_flags.get(FLAG_COURIER_MET)
    assert "soft ledger" in " ".join(courier.events).casefold()

    travel, _ = game.resolve_action(hero, "travel to The Soft Ledger Cut", None)
    assert travel.state_changed
    assert hero.location == SOFT_LEDGER
    read, _ = game.resolve_action(hero, "read the soft ledger", None)
    assert read.state_changed
    assert hero.quest_flags.get(FLAG_SOFT_LEDGER_READ)
    assert hero.quest_flags.get("green_hand_north_yard_known")
    assert hero.quest_flags.get("green_hand_named_fence")
    assert hero.quest_flags.get("green_hand_safe_passage")
    joined = " ".join(read.events).casefold()
    assert "brass yard" in joined or "vex" in joined


def test_scene_package_at_shrine_offers_moonbroken_continuation():
    from app.director.scene_package import build_scene_package

    game = GameEngine(random.Random(81))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = SHRINE
    package = build_scene_package(hero)
    assert package is not None
    qc = package.get("quest_context") or {}
    assert qc.get("objective_label") == "Silence the false tolls"
    assert qc.get("objective_location") == LANDING
    interaction_ids = {row["interaction_id"] for row in package["interactions"]}
    ui_ids = {row["interaction_id"] for row in package["ui_suggestions"]}
    assert "shrine.travel_moonbroken_landing" in interaction_ids
    assert "shrine.travel_moonbroken_landing" in ui_ids
    row = next(
        ix
        for ix in package["interactions"]
        if ix["interaction_id"] == "shrine.travel_moonbroken_landing"
    )
    assert row["suggested_action_text"] == f"travel to {MARKET}"
    assert "shrine.present_bandit_ledger" not in ui_ids
    travel, _ = game.resolve_action(hero, row["suggested_action_text"], None)
    assert travel.state_changed
    assert hero.location == MARKET


def test_scene_package_at_landing():
    from app.director.scene_package import build_scene_package

    game = GameEngine(random.Random(8))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    package = build_scene_package(hero)
    assert package is not None
    ids = {row["interaction_id"] for row in package["interactions"]}
    assert "landing.persuade_rell" in ids
    assert "landing.pay_toll" in ids
    assert "landing.ask_toll_price" in ids
    assert "landing.cut_toll_rope" in ids
    assert any(npc.get("npc_id") == "rell" for npc in package.get("npcs_present") or [])
    assert any(
        obj.get("object_id") == "landing_false_toll_rope"
        for obj in package.get("objects") or []
    )
    assert any(risk.get("risk_id") == "landing_false_toll" for risk in package.get("risks") or [])


def test_landing_rope_state_preserves_paid_vs_steel_consequence():
    from app.director.scene_package import build_scene_package

    game = GameEngine(random.Random(82))
    hero = _hero_after_chapter_one_coda(game)
    hero.location = LANDING
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True

    hero.quest_flags[FLAG_TOLL_PAID] = True
    paid_package = build_scene_package(hero)
    paid_rope = next(obj for obj in paid_package["objects"] if obj["object_id"] == "landing_false_toll_rope")
    assert paid_rope["state"] == "released"

    hero.quest_flags.pop(FLAG_TOLL_PAID)
    hero.quest_flags[FLAG_TOLL_FOUGHT] = True
    fought_package = build_scene_package(hero)
    fought_rope = next(obj for obj in fought_package["objects"] if obj["object_id"] == "landing_false_toll_rope")
    assert fought_rope["state"] == "cut"


def test_caldus_follow_up_names_green_hand_road():
    game = GameEngine(random.Random(9))
    hero = _hero_after_chapter_one_coda(game)
    result, _ = game.resolve_action(hero, "talk to Caldus", None)
    joined = " ".join(result.events).casefold()
    assert "green hand" in joined or "moonbroken" in joined


def test_encode_decode_preserves_green_hand_flags():
    from dataclasses import asdict

    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state

    game = GameEngine(random.Random(10))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_TOLL_PAID] = True
    hero.quest_flags[FLAG_QUEST_COMPLETE] = True
    hero.quest_flags[FLAG_COURIER_MET] = True
    again = load_character_state(decode_character_state(encode_character_state(asdict(hero))))
    assert again.quest_flags.get(FLAG_TOLL_PAID)
    assert again.quest_flags.get(FLAG_COURIER_MET)


def _succeed_landing_social(monkeypatch, game, hero, phrase):
    monkeypatch.setattr(
        game,
        "skill_check",
        lambda *_a, **_k: (RollResult("1d20", (20,), 0, 20), True, ""),
    )
    result, _ = game.resolve_action(hero, phrase, None)
    assert result.state_changed
    return result


def test_intimidate_success_changes_soft_ledger_and_vex_dc(monkeypatch):
    from app.engine.green_hand_arc import COURIER_MARK_ITEM, FLAG_TOLL_INTIMIDATED
    from app.engine.green_hand_brass_yard import persuade_vex_dc

    game = GameEngine(random.Random(11))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    _succeed_landing_social(
        monkeypatch, game, hero, "intimidate Rell to drop the false toll"
    )
    assert hero.quest_flags.get(FLAG_TOLL_INTIMIDATED)
    assert any(COURIER_MARK_ITEM.casefold() in item.casefold() for item in hero.inventory)

    game.resolve_action(hero, "travel to The Goblin Market", None)
    courier, _ = game.resolve_action(hero, "ask about the green hand courier", None)
    assert "knife" in " ".join(courier.events).casefold()
    game.resolve_action(hero, "travel to The Soft Ledger Cut", None)
    read, _ = game.resolve_action(hero, "read the soft ledger", None)
    assert read.state_changed
    assert hero.quest_flags.get("green_hand_north_yard_known")
    assert not hero.quest_flags.get("green_hand_named_fence")
    assert hero.quest_flags.get("green_hand_partial_intel")
    threatened = persuade_vex_dc(hero.quest_flags)
    trusted = persuade_vex_dc({"green_hand_named_fence": True})
    assert threatened > trusted


def test_deceive_success_denies_named_fence_and_raises_vex_dc(monkeypatch):
    from app.engine.green_hand_arc import FLAG_TOLL_DECEIVED
    from app.engine.green_hand_brass_yard import persuade_vex_dc

    game = GameEngine(random.Random(12))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    _succeed_landing_social(
        monkeypatch,
        game,
        hero,
        "bluff Rell as a Green Hand courier and convince him to drop the toll",
    )
    assert hero.quest_flags.get(FLAG_TOLL_DECEIVED)
    game.resolve_action(hero, "travel to The Goblin Market", None)
    game.resolve_action(hero, "ask about the green hand courier", None)
    game.resolve_action(hero, "travel to The Soft Ledger Cut", None)
    game.resolve_action(hero, "read the soft ledger", None)
    assert not hero.quest_flags.get("green_hand_named_fence")
    bluffed = persuade_vex_dc(hero.quest_flags)
    named = persuade_vex_dc({"green_hand_named_fence": True})
    assert bluffed > named


def test_guidance_without_the_cantrip_does_not_spend_rells_attempt():
    game = GameEngine(random.Random(13))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    result, _ = game.resolve_action(
        hero,
        "persuade Rell with Guidance to drop the false toll",
        None,
    )
    assert result.action_rejected
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADED)


def test_inspect_toll_rope_names_the_pier_and_survives_survey():
    from app.director.scene_package import build_scene_package

    game = GameEngine(random.Random(14))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    result, _ = game.resolve_action(hero, "inspect the toll rope", None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_LANDING_SURVEYED)
    assert "cracked shrine bells" in " ".join(result.events).casefold()
    package = build_scene_package(hero)
    ids = {row["interaction_id"] for row in package.get("interactions") or []}
    assert "landing.inspect_toll_rope" in ids


def test_chapter_one_complete_hides_leftover_ledger_briefing():
    from app.director.scene_package import build_scene_package

    game = GameEngine(random.Random(23))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags["bandit_shrine_evidence"] = True
    hero.quest_flags["vault_hint_given"] = True
    hero.inventory.append("Shrine goods ledger")
    hero.location = SHRINE
    package = build_scene_package(hero)
    ids = {row["interaction_id"] for row in package.get("interactions") or []}
    ui_ids = {row["interaction_id"] for row in package.get("ui_suggestions") or []}
    assert "shrine.present_bandit_ledger" not in ids
    assert "shrine.present_bandit_ledger" not in ui_ids
    hero.location = MARKET
    market = build_scene_package(hero)
    market_ids = {row["interaction_id"] for row in market.get("interactions") or []}
    assert "market.take_ledger_to_shrine" not in market_ids


def test_camp_fallout_hides_chapter_one_ledger_return():
    from app.director.scene_package import build_scene_package
    from app.engine.bandit_camp_fallout import FLAG_FALLOUT_KNOWN

    game = GameEngine(random.Random(19))
    hero = _hero_after_chapter_one_coda(game)
    hero.location = "The Bandit Camp"
    hero.quest_flags["chapter_one_complete"] = True
    hero.quest_flags["bandit_shrine_evidence"] = True
    hero.quest_flags["broken_moon_wharf_complete"] = True
    hero.quest_flags[FLAG_FALLOUT_KNOWN] = True
    package = build_scene_package(hero)
    ids = {row["interaction_id"] for row in package.get("interactions") or []}
    assert "bandit.return_with_ledger" not in ids
    assert "bandit.fallout_deal" in ids
    assert "bandit.fallout_pay" in ids


def test_brass_yard_talk_suggestions_keep_catalog_category():
    from app.director.scene_package import build_scene_package
    from app.engine.green_hand_brass_yard import FLAG_NORTH_YARD_KNOWN

    game = GameEngine(random.Random(17))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_NORTH_YARD_KNOWN] = True
    hero.location = "The North Brass Yard"
    package = build_scene_package(hero)
    by_id = {row["interaction_id"]: row for row in package.get("ui_suggestions") or []}
    assert by_id["brass_yard.persuade_vex"]["category"] == "talk"
    assert by_id["brass_yard.ask_hush_price"]["category"] == "talk"
    assert by_id["brass_yard.buy_hush"]["category"] == "talk"


def test_showing_courier_mark_opens_soft_ledger_after_intimidation(monkeypatch):
    from app.engine.green_hand_arc import COURIER_MARK_ITEM, FLAG_TOLL_INTIMIDATED

    game = GameEngine(random.Random(15))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    _succeed_landing_social(
        monkeypatch, game, hero, "intimidate Rell to drop the false toll"
    )
    assert hero.quest_flags.get(FLAG_TOLL_INTIMIDATED)
    game.resolve_action(hero, "travel to The Goblin Market", None)
    game.resolve_action(hero, "ask about the green hand courier", None)
    game.resolve_action(hero, "travel to The Soft Ledger Cut", None)
    shown, _ = game.resolve_action(hero, "show the courier mark to the ledger keepers", None)
    assert shown.state_changed
    assert hero.quest_flags.get("soft_ledger_cut_read")
    assert hero.quest_flags.get("green_hand_partial_intel")
    assert not hero.quest_flags.get("green_hand_named_fence")
    assert any(COURIER_MARK_ITEM.casefold() in item.casefold() for item in hero.inventory)


def test_empty_courier_mark_claim_does_not_open_vex():
    from app.engine.green_hand_brass_yard import FLAG_NORTH_YARD_KNOWN

    game = GameEngine(random.Random(16))
    hero = _hero_after_chapter_one_coda(game)
    hero.location = "The North Brass Yard"
    hero.quest_flags[FLAG_NORTH_YARD_KNOWN] = True
    result, _ = game.resolve_action(hero, "show Vex the courier mark", None)
    assert result.action_rejected
    assert not hero.quest_flags.get("green_hand_vex_persuade_failed")


def _cleric_at_landing(game: GameEngine):
    hero = game.create_character(
        2,
        "Mira",
        "human",
        "cleric",
        abilities={
            "strength": 10,
            "dexterity": 10,
            "constitution": 12,
            "intelligence": 10,
            "wisdom": 16,
            "charisma": 12,
        },
    )
    hero.level = 3
    hero.location = LANDING
    hero.quest_flags = {
        "chapter_one_complete": True,
        "caldus_warden_victory_reported": True,
        FLAG_QUEST_ACCEPTED: True,
        FLAG_LANDING_SURVEYED: True,
    }
    return hero


def test_cleric_guidance_adds_to_rell_check_and_ends():
    game = GameEngine(random.Random(17))
    hero = _cleric_at_landing(game)
    result, _ = game.resolve_action(
        hero,
        "persuade Rell with Guidance to drop the false toll",
        None,
    )
    joined = " ".join(result.events)
    assert "Guidance +" in joined
    assert joined.index("Guidance:") < joined.index("Persuasion check")
    assert not hero.concentration_effect
    assert result.state_changed
    assert result.spell_facts.get("spell_name") == "Guidance"
    skill = (result.save_facts or {}).get("skill") or {}
    assert "Guidance +" in joined
    assert skill.get("total") is not None


def test_rell_guidance_uses_pending_die_without_recast():
    game = GameEngine(random.Random(21))
    hero = _cleric_at_landing(game)
    game._cast_spell(hero, "cast Guidance", None)
    pending = hero.concentration_bonus
    assert pending > 0
    result, _ = game.resolve_action(
        hero,
        "persuade Rell with Guidance to drop the false toll",
        None,
    )
    joined = " ".join(result.events)
    assert f"Guidance +{pending}" in joined
    assert "replaced by Guidance" not in joined
    assert not hero.concentration_effect
    leftover = game.skill_check(hero, "Persuasion", 10)
    assert "Guidance +" not in leftover[2]


def test_rell_guidance_reject_does_not_spend_the_toll_attempt():
    game = GameEngine(random.Random(4))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags[FLAG_LANDING_SURVEYED] = True
    hero.location = LANDING
    result, _ = game.resolve_action(
        hero,
        "persuade Rell with Guidance to drop the false toll",
        None,
    )
    assert result.action_rejected
    assert not result.state_changed
    assert not hero.concentration_effect
    assert not hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)


def test_rell_guidance_consumes_on_failure_and_reload_keeps_no_bonus():
    from dataclasses import asdict

    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state

    game = GameEngine(random.Random(9))
    hero = _cleric_at_landing(game)
    hero.abilities = dict(hero.abilities)
    hero.abilities["charisma"] = 6
    result, _ = game.resolve_action(
        hero,
        "persuade Rell with Guidance to drop the false toll",
        None,
    )
    assert "Guidance +" in " ".join(result.events)
    assert not hero.concentration_effect
    if not result.save_facts.get("skill", {}).get("success"):
        assert hero.quest_flags.get(FLAG_TOLL_PERSUADE_FAILED)
    leftover = game.skill_check(hero, "Persuasion", 10)
    assert "Guidance +" not in leftover[2]
    payload = encode_character_state(asdict(hero))
    reloaded = load_character_state(decode_character_state(payload))
    assert not reloaded.concentration_effect
    assert reloaded.concentration_bonus == 0


def test_intimidation_is_steel_not_quiet_at_caldus_coda():
    from app.engine.green_hand_coda import quiet_path_score, steel_path_score

    frightened = {
        "green_hand_toll_persuaded": True,
        "green_hand_toll_intimidated": True,
    }
    trusted = {"green_hand_toll_persuaded": True}
    assert quiet_path_score(frightened) == 0
    assert steel_path_score(frightened) == 1
    assert quiet_path_score(trusted) == 1
    assert steel_path_score(trusted) == 0
