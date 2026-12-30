"""Quest overlay after the silt-heart echo settles — no dead objective screen."""

import pytest

from app.director.chapter_one_catalog import build_quest_context
from app.engine.quests import chapter_one_objective_overlay
from app.engine.service import GameEngine


def _post_echo_hero(**extra):
    game = GameEngine()
    hero = game.create_character(1, "Vela", "halfling", "rogue")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
        }
    )
    hero.quest_flags.update(extra)
    return game, hero


def test_fought_echo_quell_hint_does_not_offer_stealth_hush():
    _game, hero = _post_echo_hero(
        echo_ward_fought=True,
        silt_heart_echo_steel=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Quell the ferry silt breach"
    hint = overlay["objective_hint"].casefold()
    assert "hush" not in hint
    assert "fight" in hint
    assert "bargain" in hint


def test_silenced_echo_quell_hint_does_not_offer_bargain():
    _game, hero = _post_echo_hero(
        echo_ward_silenced=True,
        silt_heart_echo_quiet=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Quell the ferry silt breach"
    hint = overlay["objective_hint"].casefold()
    assert "bargain" not in hint
    assert "hush" in hint
    assert "fight" in hint


def test_settled_silt_points_to_caldus_before_nib_hush_is_unlocked():
    _game, hero = _post_echo_hero(soft_ledger_silt_crossing_hush=True)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Tell Caldus the silt-heart stilled"
    assert overlay["objective_location"] == "The Shrine of the Forgotten"
    hero.quest_flags["waterway_river_ledger_closed"] = True
    hero.quest_flags["waterway_pilgrim_watch_complete"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Collect the Soft Ledger hush at Nib's stall"
    assert overlay["objective_location"] == "The Goblin Market"


def test_settled_silt_points_at_shrine_without_hush():
    _game, hero = _post_echo_hero()
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Tell Caldus the silt-heart stilled"


def test_warden_coda_objective_deferred_while_silt_heart_open():
    from app.engine.river_brass_scavenge import FLAG_RIVER_COMPLETE, FLAG_RIVER_KNOWN
    from app.engine.silt_heart_echo import FLAG_FIGHT_ENGAGED

    _game, hero = _post_echo_hero(
        chapter_one_complete=True,
        waterway_silt_heart_named=True,
    )
    hero.quest_flags[FLAG_RIVER_KNOWN] = True
    hero.quest_flags[FLAG_RIVER_COMPLETE] = True
    hero.quest_flags.pop("silt_heart_echo_settled")
    overlay = chapter_one_objective_overlay(hero)
    assert "Warden" not in overlay.get("objective_label", "")
    assert "silt" in overlay["objective_label"].casefold()

    hero.quest_flags[FLAG_FIGHT_ENGAGED] = True
    overlay = chapter_one_objective_overlay(hero)
    assert "Warden" not in overlay.get("objective_label", "")


def test_silenced_echo_without_named_silt_points_at_mara():
    _game, hero = _post_echo_hero(
        chapter_one_complete=True,
        echo_ward_silenced=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("silt_heart_echo_settled")
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Ask Mara about the deeper pulse"
    assert overlay["objective_location"] == "The Sunken Corridor"
    assert "Sunken Corridor" in overlay["objective_hint"]
    assert "Underground River" not in overlay["objective_hint"]


def test_fought_echo_without_named_silt_points_at_mara():
    _game, hero = _post_echo_hero(
        chapter_one_complete=True,
        echo_ward_fought=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("silt_heart_echo_settled")
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Ask Mara about the deeper pulse"
    assert overlay["objective_location"] == "The Sunken Corridor"
    assert "Sunken Corridor" in overlay["objective_hint"]
    assert "Underground River" not in overlay["objective_hint"]
    ctx = build_quest_context(hero)
    assert ctx.get("objective_label") == "Ask Mara about the deeper pulse"


def test_fought_echo_silt_hints_do_not_ask_for_bound_memory():
    _game, hero = _post_echo_hero(
        chapter_one_complete=True,
        echo_ward_fought=True,
        waterway_silt_heart_named=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("silt_heart_echo_settled")
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Answer the silt-heart pulse"
    assert "steel" in overlay["objective_hint"].casefold()
    assert "bound memory" not in overlay["objective_hint"].casefold()

    hero.quest_flags["silt_heart_echo_attuned"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert "listen again" in overlay["objective_hint"].casefold()
    assert "bound memory" not in overlay["objective_hint"].casefold()
    assert "echo charm" not in overlay["objective_hint"].casefold()

    hero.quest_flags["silt_heart_echo_agitated"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert "listen again" in overlay["objective_hint"].casefold()
    assert "strike" in overlay["objective_hint"].casefold()
    assert "bound memory" not in overlay["objective_hint"].casefold()


def test_silenced_echo_silt_hints_keep_the_quiet_crossing():
    _game, hero = _post_echo_hero(
        chapter_one_complete=True,
        echo_ward_silenced=True,
        waterway_silt_heart_named=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("silt_heart_echo_settled")
    hero.quest_flags["silt_heart_echo_attuned"] = True
    hero.quest_flags["silt_heart_echo_agitated"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert "quiet crossing" in overlay["objective_hint"].casefold()
    assert "bound memory" not in overlay["objective_hint"].casefold()
    assert "steel" not in overlay["objective_hint"].casefold()


def test_quest_context_not_empty_after_full_campaign_and_silt():
    _game, hero = _post_echo_hero(
        soft_ledger_silt_crossing_hush=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
    )
    ctx = build_quest_context(hero)
    assert ctx.get("objective_label") == "Collect the Soft Ledger hush at Nib's stall"


@pytest.mark.parametrize(
    ("pending_field", "expected_label"),
    [
        ("pending_ability_score_improvement", "Claim your level training"),
        ("pending_expertise_choice", "Choose two more Expertise skills"),
        ("pending_spell_choice", "Choose spells for your spellbook"),
    ],
)
def test_pending_level_choice_precedes_late_waterway_objective(
    pending_field, expected_label
):
    """A required level-up choice must not be hidden behind the next quest beat."""
    _game, hero = _post_echo_hero(
        waterway_river_ledger_closed=True,
        soft_ledger_pilgrim_door=True,
    )
    hero.location = "The Shrine of the Forgotten"
    setattr(hero, pending_field, True)

    overlay = chapter_one_objective_overlay(hero)

    assert overlay["objective_label"] == expected_label
    assert overlay["objective_location"] == hero.location
