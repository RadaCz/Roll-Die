"""Fighter / Rogue / Cleric / Wizard identity at Moonbroken Landing (Phase 2 #3).

Survey and Rell social chips change suggested_action_text; engine resolution stays shared.
"""

from __future__ import annotations

import pytest
from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.director.scene_package import build_scene_package
from app.engine.equipment import load_character_state
from app.engine.green_hand_arc import (
    FLAG_LANDING_SURVEYED,
    FLAG_QUEST_ACCEPTED,
    FLAG_TOLL_PERSUADED,
    LANDING,
    preferred_landing_persuade_rell_action,
    preferred_landing_survey_action,
)
from app.engine.models import RollResult
from app.engine.service import GameEngine


def _landing_hero(klass: str):
    game = GameEngine()
    hero = game.create_character(1, "GHClass", "human", klass)
    hero.location = LANDING
    hero.quest_flags["caldus_warden_victory_reported"] = True
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    return game, hero


@pytest.mark.parametrize(
    "klass,chip_needle,flavor_needle",
    [
        ("fighter", "ambush", "steel at the rope"),
        ("rogue", "chalk", "shadow"),
        ("cleric", "desecrat", "sacrilege"),
        ("wizard", "arcane", "resonance"),
    ],
)
def test_landing_survey_chip_and_flavor(klass, chip_needle, flavor_needle):
    game, hero = _landing_hero(klass)
    pkg = build_scene_package(hero)
    chip = next(i for i in pkg["interactions"] if i["interaction_id"] == "landing.survey")
    assert chip["suggested_action_text"] == preferred_landing_survey_action(hero)
    assert chip_needle in chip["suggested_action_text"].casefold()

    result, _ = game.resolve_action(hero, chip["suggested_action_text"], None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_LANDING_SURVEYED)
    joined = " ".join(result.events).casefold()
    assert flavor_needle in joined


@pytest.mark.parametrize(
    "klass,expected_skill",
    [
        ("fighter", "Intimidation"),
        ("rogue", "Deception"),
        ("cleric", "Persuasion"),
        ("wizard", "Persuasion"),
    ],
)
def test_landing_persuade_chip_uses_class_default_method(klass, expected_skill, monkeypatch):
    game, hero = _landing_hero(klass)
    hero.quest_flags[FLAG_LANDING_SURVEYED] = True
    pkg = build_scene_package(hero)
    chip = next(i for i in pkg["interactions"] if i["interaction_id"] == "landing.persuade_rell")
    assert chip["suggested_action_text"] == preferred_landing_persuade_rell_action(hero)

    seen: list[str] = []

    def fake(self, character, skill, dc, **kwargs):
        seen.append(skill)
        return RollResult("1d20", (20,), 0, 20), True, ""

    monkeypatch.setattr(GameEngine, "skill_check", fake)
    result, _ = game.resolve_action(hero, chip["suggested_action_text"], None)
    assert result.state_changed
    assert seen == [expected_skill]
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)


def test_landing_survey_flavor_survives_reload():
    game, hero = _landing_hero("wizard")
    action = preferred_landing_survey_action(hero)
    result, _ = game.resolve_action(hero, action, None)
    assert result.state_changed
    payload = encode_character_state(asdict(hero))
    restored = load_character_state(decode_character_state(payload))
    assert restored.quest_flags.get(FLAG_LANDING_SURVEYED)