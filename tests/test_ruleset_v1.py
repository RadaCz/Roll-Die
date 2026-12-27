import pytest

from app.engine.ruleset_v1 import (
    MVP_CLASSES,
    MVP_RACES,
    class_mvp_playable,
    race_mvp_playable,
    validate_mvp_creation,
)
from app.engine.reference import class_list, race_list
from app.engine.ruleset_v1 import public_summary
from app.engine.service import GameEngine, XP_THRESHOLD


def test_ruleset_xp_per_level_matches_engine_threshold():
    assert public_summary()["xp_per_level"] == XP_THRESHOLD


def test_public_summary_matches_playable_level_ten_rules():
    notes = public_summary()["notes"]
    assert public_summary()["max_level"] == 10
    assert "Levels above 5 are locked" not in notes
    assert "Fighter also at 6" in notes
    assert "Rogue also at 10" in notes
    assert "two more at level 6" in notes
    assert "Rogue Expertise 6" not in notes
    assert "feats are unsupported" in notes
    assert "Rogue Evasion" in notes
    assert "Fighter Indomitable" in notes
    assert "Divine Intervention" in notes
    assert "auto-learn and auto-prepare" in notes
    assert "Wizard creation HP" in notes
    assert "cantrips known" in notes
    assert "do not consume the cleric prepare budget" in notes
    assert "Cleric creation prepares four other 1st-level spells" in notes
    assert "Cleric level 10 grants Resistance" in notes
    assert "Experience no longer advances past level 10" in notes


def test_mvp_race_and_class_sets():
    assert MVP_RACES == frozenset({"human", "elf", "dwarf", "halfling"})
    assert MVP_CLASSES == frozenset({"fighter", "rogue", "cleric", "wizard"})


def test_reference_lists_expose_mvp_playable_flags():
    races = {item["key"]: item["mvp_playable"] for item in race_list()}
    classes = {item["key"]: item["mvp_playable"] for item in class_list()}
    assert races["human"] is True
    assert races["tiefling"] is False
    assert classes["wizard"] is True
    assert classes["bard"] is False


def test_engine_allows_non_mvp_for_unit_tests():
    game = GameEngine(__import__("random").Random(1))
    hero = game.create_character(1, "X", "tiefling", "bard")
    assert hero.race == "tiefling"


def test_helpers():
    assert race_mvp_playable("elf")
    assert not class_mvp_playable("paladin")
    with pytest.raises(ValueError):
        validate_mvp_creation("dragonborn", "wizard")
