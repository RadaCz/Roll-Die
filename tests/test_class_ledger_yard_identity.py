"""Fighter / Rogue / Cleric / Wizard at Soft Ledger and Brass Yard (Phase 2 #3).

Read and investigate chips change suggested_action_text; engine resolution stays shared.
"""

from __future__ import annotations

import pytest
from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.director.scene_package import build_scene_package
from app.engine.equipment import load_character_state
from app.engine.green_hand_arc import (
    FLAG_COURIER_MET,
    FLAG_SOFT_LEDGER_READ,
    SOFT_LEDGER,
    preferred_soft_ledger_read_action,
)
from app.engine.green_hand_brass_yard import (
    BRASS_YARD,
    FLAG_NORTH_YARD_KNOWN,
    FLAG_VEX_EXPOSED,
    preferred_brass_yard_investigate_action,
)
from app.engine.models import RollResult
from app.engine.service import GameEngine


def _soft_ledger_hero(klass: str):
    game = GameEngine()
    hero = game.create_character(1, "GHClass", "human", klass)
    hero.location = SOFT_LEDGER
    hero.quest_flags[FLAG_COURIER_MET] = True
    return game, hero


def _brass_yard_hero(klass: str):
    game = GameEngine()
    hero = game.create_character(1, "GHClass", "human", klass)
    hero.location = BRASS_YARD
    hero.quest_flags[FLAG_NORTH_YARD_KNOWN] = True
    hero.quest_flags["green_hand_brass_yard_arrived"] = True
    return game, hero


@pytest.mark.parametrize(
    "klass,chip_needle,flavor_needle",
    [
        ("fighter", "ambush", "back covered"),
        ("rogue", "forged", "pilgrim law"),
        ("cleric", "desecrat", "sacrilege"),
        ("wizard", "cipher", "fence magic"),
    ],
)
def test_soft_ledger_read_chip_and_flavor(klass, chip_needle, flavor_needle):
    game, hero = _soft_ledger_hero(klass)
    pkg = build_scene_package(hero)
    chip = next(i for i in pkg["interactions"] if i["interaction_id"] == "soft_ledger.read")
    assert chip["suggested_action_text"] == preferred_soft_ledger_read_action(hero)
    assert chip_needle in chip["suggested_action_text"].casefold()

    result, _ = game.resolve_action(hero, chip["suggested_action_text"], None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_SOFT_LEDGER_READ)
    joined = " ".join(result.events).casefold()
    assert flavor_needle in joined


@pytest.mark.parametrize(
    "klass,chip_needle,flavor_needle",
    [
        ("fighter", "ambush", "steel already"),
        ("rogue", "hidden", "fence marks"),
        ("cleric", "sacrilegious", "sacrilege"),
        ("wizard", "arcane", "stolen shrine"),
    ],
)
def test_brass_yard_investigate_chip_and_flavor(klass, chip_needle, flavor_needle, monkeypatch):
    game, hero = _brass_yard_hero(klass)
    pkg = build_scene_package(hero)
    chip = next(i for i in pkg["interactions"] if i["interaction_id"] == "brass_yard.investigate")
    assert chip["suggested_action_text"] == preferred_brass_yard_investigate_action(hero)
    assert chip_needle in chip["suggested_action_text"].casefold()

    def fake(self, character, skill, dc, **kwargs):
        return RollResult("1d20", (20,), 0, 20), True, ""

    monkeypatch.setattr(GameEngine, "skill_check", fake)
    result, _ = game.resolve_action(hero, chip["suggested_action_text"], None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_VEX_EXPOSED)
    joined = " ".join(result.events).casefold()
    assert flavor_needle in joined


def test_soft_ledger_read_flavor_survives_reload():
    game, hero = _soft_ledger_hero("cleric")
    action = preferred_soft_ledger_read_action(hero)
    result, _ = game.resolve_action(hero, action, None)
    assert result.state_changed
    payload = encode_character_state(asdict(hero))
    restored = load_character_state(decode_character_state(payload))
    assert restored.quest_flags.get(FLAG_SOFT_LEDGER_READ)