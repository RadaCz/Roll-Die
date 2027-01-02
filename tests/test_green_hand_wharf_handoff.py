"""The post-Vex objective must open the last Green Hand crate lead in the UI and engine."""

from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.director.chapter_one_catalog import build_available_interactions, build_quest_context
from app.director.scene_package import build_scene_package
from app.engine.equipment import load_character_state
from app.engine.service import GameEngine


def _legacy_vex_complete_hero():
    game = GameEngine()
    hero = game.create_character(1, "Legacy", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags.update(
        {
            "cellar_panel_opened": True,
            "chapter_one_complete": True,
            "bell_quest_complete": True,
            "vault_unlocked": True,
            "caldus_warden_victory_reported": True,
            "green_hand_quest_complete": True,
            "green_hand_courier_met": True,
            "green_hand_north_yard_known": True,
            "green_hand_adventure_complete": True,
        }
    )
    return game, hero


def test_post_vex_legacy_save_surfaces_and_persists_wharf_handoff():
    game, hero = _legacy_vex_complete_hero()

    context = build_quest_context(hero)
    assert context["main_quest_step_id"] == "broken_moon_wharf_known"
    assert context["objective_location"] == "The Shrine of the Forgotten"
    assert context["objective_label"] == "Ask about remaining Green Hand brass"

    rows = build_available_interactions(hero)
    handoff = next(row for row in rows if row["interaction_id"] == "shrine.ask_remaining_green_hand_brass")
    assert handoff["suggested_action_text"] == "ask Caldus about the last Green Hand crate"

    result, _ = game.resolve_action(hero, handoff["suggested_action_text"], None)
    assert result.state_changed
    assert hero.quest_flags["broken_moon_wharf_known"] is True
    assert build_quest_context(hero)["objective_label"] == "Close the last Green Hand crate"
    assert build_quest_context(hero)["objective_location"] == "The Broken Moon Wharf"

    restored = load_character_state(decode_character_state(encode_character_state(asdict(hero))))
    package = build_scene_package(restored)
    assert package is not None
    assert package["quest_context"]["objective_location"] == "The Broken Moon Wharf"
    assert any(
        row["interaction_id"] == "shrine.travel_broken_moon_wharf"
        for row in package["interactions"]
    )


def test_post_vex_czech_free_text_recovers_only_the_named_lead():
    game, hero = _legacy_vex_complete_hero()

    result, _ = game.resolve_action(
        hero,
        "zeptej se Calduse na poslední bednu Zelené ruky",
        None,
    )

    assert result.state_changed
    assert hero.quest_flags["broken_moon_wharf_known"] is True

    game2, hero2 = _legacy_vex_complete_hero()
    generic, _ = game2.resolve_action(hero2, "talk to Caldus", None)
    assert not generic.state_changed
    assert not hero2.quest_flags.get("broken_moon_wharf_known")
