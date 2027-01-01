"""Univerzální Sprint (Dash) za Action — docs/COMBAT_RULES_APPROVED.md §1."""

from __future__ import annotations

import json
import random
import uuid

import pytest
from fastapi.testclient import TestClient

from app.api import app
from app.db import init_db
from app.engine.class_features import (
    grant_dash_movement_ft,
    mark_player_turn_start,
    use_cunning_dash,
    use_dash_action,
)
from app.engine.combat_action_economy import spend_action, spend_bonus_action
from app.engine.models import MonsterState
from app.engine.service import GameEngine
from tests.test_spells import create_hero

client = TestClient(app)


@pytest.fixture
def setup_db():
    import asyncio

    asyncio.run(init_db())
    yield


def _combat_hero(game: GameEngine, klass: str, *, level: int = 1):
    hero = game.create_character(1, f"Sprint-{klass}", "human", klass)
    hero.level = level
    hero.speed = 30
    hero.in_combat = True
    hero.combat_turn = "player"
    hero.combat_round = 1
    hero.combat_flags = {
        "action_used": False,
        "bonus_action_used": False,
        "reaction_used": False,
    }
    mark_player_turn_start(hero)
    hero.combat_movement_remaining_ft = 10
    monster = MonsterState(
        name="Goblin scout",
        hp=20,
        max_hp=20,
        armor_class=13,
        attack_bonus=4,
        damage="1d6+2",
        template_key="goblin",
    )
    hero.combatant = {
        "name": monster.name,
        "hp": monster.hp,
        "max_hp": monster.max_hp,
        "armor_class": monster.armor_class,
    }
    return hero, monster


def test_grant_dash_movement_adds_to_remaining_budget():
    game = GameEngine(random.Random(7))
    hero, _ = _combat_hero(game, "fighter")
    before = hero.combat_movement_remaining_ft
    granted = grant_dash_movement_ft(hero)
    assert granted == 30
    assert hero.combat_movement_remaining_ft == before + 30


def test_use_dash_action_spends_action_once():
    game = GameEngine(random.Random(8))
    hero, _ = _combat_hero(game, "cleric", level=1)
    ok, _, facts = use_dash_action(hero)
    assert ok
    assert hero.combat_flags["action_used"]
    assert facts["movement_granted_ft"] == 30
    assert hero.combat_movement_remaining_ft == 40
    assert not use_dash_action(hero)[0]


@pytest.mark.parametrize("klass", ["fighter", "cleric", "wizard"])
def test_universal_sprint_action_adds_speed(klass: str):
    game = GameEngine(random.Random(9))
    hero, monster = _combat_hero(game, klass, level=1 if klass != "wizard" else 1)
    before = hero.combat_movement_remaining_ft
    result, _ = game.resolve_action(hero, "sprint", monster)
    assert result.state_changed
    assert hero.combat_flags["action_used"]
    assert hero.combat_movement_remaining_ft == before + hero.speed


def test_sprint_emits_dash_action_resolution_beat():
    game = GameEngine(random.Random(91))
    hero, monster = _combat_hero(game, "fighter", level=1)
    result, _ = game.resolve_action(hero, "sprint", monster)
    beats = (result.resolution or {}).get("beats") or []
    dash = next((b for b in beats if b.get("kind") == "dash_action"), None)
    assert dash is not None
    assert dash.get("movement_granted_ft") == hero.speed
    assert dash.get("actor") == "hero"


def test_action_surge_emits_resolution_beat():
    game = GameEngine(random.Random(7))
    hero, monster = _combat_hero(game, "fighter", level=3)
    hero.action_surge_available = True
    game.resolve_action(hero, "attack", monster)
    hero.combat_flags["action_used"] = True
    result, _ = game.resolve_action(hero, "action surge", monster)
    beats = (result.resolution or {}).get("beats") or []
    surge = next((b for b in beats if b.get("kind") == "action_surge"), None)
    assert surge is not None
    assert surge.get("actor") == "hero"
    assert surge.get("extra_action") is True


def test_preserve_life_emits_resolution_beat():
    game = GameEngine(random.Random(88))
    hero = game.create_character(1, "Cleric-PL", "human", "cleric")
    hero.level = 2
    hero.divine_domain = "life"
    hero.channel_divinity_available = True
    hero.hp = 5
    hero.max_hp = 20
    hero.in_combat = True
    monster = MonsterState(
        name="Goblin scout",
        hp=20,
        max_hp=20,
        armor_class=13,
        attack_bonus=4,
        damage="1d6+2",
        template_key="goblin",
    )
    result, _ = game.resolve_action(hero, "preserve life", monster)
    beats = (result.resolution or {}).get("beats") or []
    heal = next((b for b in beats if b.get("kind") == "preserve_life"), None)
    assert heal is not None
    assert heal.get("healing") == 5
    assert heal.get("actor") == "hero"
    assert heal.get("hero", {}).get("hp_current") == 10


def test_turn_undead_emits_resolution_beat():
    game = GameEngine(random.Random(89))
    hero = game.create_character(1, "Cleric-TU", "human", "cleric")
    hero.level = 2
    hero.divine_domain = "life"
    hero.channel_divinity_available = True
    hero.in_combat = True
    mark_player_turn_start(hero)
    skel = MonsterState(
        name="Skeleton",
        hp=12,
        max_hp=12,
        armor_class=13,
        attack_bonus=3,
        damage="1d6+1",
        saving_throws={"wisdom": -1},
        template_key="skeleton",
    )
    game.rng.randint = lambda _a, _b: 20
    result, _ = game.resolve_action(hero, "turn undead", skel)
    beats = (result.resolution or {}).get("beats") or []
    turn = next((b for b in beats if b.get("kind") == "turn_undead"), None)
    assert turn is not None
    assert turn.get("dc") is not None
    assert turn.get("roll_total") is not None
    assert turn.get("save_succeeded") is True
    assert turn.get("target") == "Skeleton"
    assert turn.get("actor") == "hero"


def test_hide_emits_combat_hide_resolution_beat():
    game = GameEngine(random.Random(42))
    hero, monster = _combat_hero(game, "rogue", level=2)
    result, _ = game.resolve_action(hero, "hide", monster)
    beats = (result.resolution or {}).get("beats") or []
    hide = next((b for b in beats if b.get("kind") == "hide"), None)
    assert hide is not None
    assert hide.get("actor") == "hero"
    assert hide.get("stealth_total") == result.class_facts.get("stealth_total")
    assert hide.get("success") == result.class_facts.get("success")
    assert hide.get("cunning_action") is True
    assert hide.get("dc") == 12


def test_rogue_sprint_uses_action_not_bonus():
    game = GameEngine(random.Random(13))
    hero, monster = _combat_hero(game, "rogue", level=2)
    assert not hero.combat_flags.get("bonus_action_used")
    result, _ = game.resolve_action(hero, "sprint", monster)
    assert result.state_changed
    assert hero.combat_flags["action_used"]
    assert not hero.combat_flags.get("bonus_action_used")


def test_rogue_cunning_then_sprint_action_same_turn():
    game = GameEngine(random.Random(10))
    hero, monster = _combat_hero(game, "rogue", level=2)
    before = hero.combat_movement_remaining_ft
    bonus, _ = game.resolve_action(hero, "dash", monster)
    assert bonus.state_changed
    assert hero.combat_flags["bonus_action_used"]
    assert not hero.combat_flags.get("action_used")
    mid = hero.combat_movement_remaining_ft
    assert mid == before + hero.speed

    action, _ = game.resolve_action(hero, "sprint", monster)
    assert action.state_changed
    assert hero.combat_flags["action_used"]
    assert hero.combat_movement_remaining_ft == mid + hero.speed


def test_rogue_sprint_reject_when_action_spent_no_extra_movement():
    game = GameEngine(random.Random(11))
    hero, monster = _combat_hero(game, "rogue", level=2)
    spend_bonus_action(hero)
    spend_action(hero)
    before = hero.combat_movement_remaining_ft
    result, _ = game.resolve_action(hero, "sprint", monster)
    assert not result.state_changed
    assert hero.combat_movement_remaining_ft == before


def test_sprint_api_idempotent_idempotency_key(setup_db):
    client.post("/auth/register", json={"username": "sprintidem", "password": "password123"})
    token = client.post("/auth/login", json={"username": "sprintidem", "password": "password123"}).json()[
        "access_token"
    ]
    headers = {"Authorization": f"Bearer {token}"}
    char_id = client.post(
        "/characters",
        json={"name": "Sprinter", "race": "human", "character_class": "fighter"},
        headers=headers,
    ).json()["id"]

    from app.db import Session, CharacterRecord, decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state
    import asyncio

    async def seed_combat():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            hero = load_character_state(decode_character_state(record.payload))
            hero.in_combat = True
            hero.combat_turn = "player"
            hero.combat_movement_remaining_ft = 25
            hero.combat_flags = {"action_used": False, "bonus_action_used": False, "reaction_used": False}
            hero.combatant = {"name": "Goblin", "hp": 12, "max_hp": 12, "armor_class": 12}
            from dataclasses import asdict

            record.payload = encode_character_state(asdict(hero))
            await session.commit()

    asyncio.run(seed_combat())
    key = str(uuid.uuid4())
    idem_headers = {**headers, "Idempotency-Key": key}
    first = client.post(f"/characters/{char_id}/actions", json={"action": "sprint"}, headers=idem_headers)
    second = client.post(f"/characters/{char_id}/actions", json={"action": "sprint"}, headers=idem_headers)
    assert first.status_code == 200 and second.status_code == 200
    move_a = first.json()["character"]["combat_movement_remaining_ft"]
    move_b = second.json()["character"]["combat_movement_remaining_ft"]
    assert move_a == move_b
    assert first.json()["events"] == second.json()["events"]


def test_sprint_stream_commits_without_server_error(setup_db):
    client.post("/auth/register", json={"username": "sprintstream", "password": "password123"})
    token = client.post("/auth/login", json={"username": "sprintstream", "password": "password123"}).json()[
        "access_token"
    ]
    headers = {"Authorization": f"Bearer {token}", "Idempotency-Key": str(uuid.uuid4())}
    char_id = client.post(
        "/characters",
        json={"name": "Stream Sprinter", "race": "human", "character_class": "fighter"},
        headers=headers,
    ).json()["id"]

    from app.db import Session, CharacterRecord, decode_character_state, encode_character_state
    from app.engine.encounters import build_monster
    from app.engine.equipment import load_character_state
    from dataclasses import asdict
    import asyncio

    async def seed_combat():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            hero = load_character_state(decode_character_state(record.payload))
            hero.in_combat = True
            hero.combat_turn = "player"
            hero.combat_movement_remaining_ft = 25
            hero.narration_language = "cs"
            hero.combat_flags = {"action_used": False, "bonus_action_used": False, "reaction_used": False}
            hero.combatant = asdict(build_monster(hero.difficulty, "kobold"))

            record.payload = encode_character_state(asdict(hero))
            await session.commit()

    asyncio.run(seed_combat())
    streamed = client.post(f"/characters/{char_id}/actions/stream", json={"action": "sprint"}, headers=headers)

    assert streamed.status_code == 200, streamed.text
    assert "event: turn" in streamed.text
    assert "event: complete" in streamed.text
    payloads = [
        json.loads(line.removeprefix("data: "))
        for line in streamed.text.splitlines()
        if line.startswith("data: ")
    ]
    assert payloads[0]["character"]["combat_movement_remaining_ft"] == 55
    assert payloads[-1]["narration_status"] in {"offline", "fallback"}


def test_rogue_bonus_dash_api(setup_db):
    client.post("/auth/register", json={"username": "roguedash", "password": "password123"})
    token = client.post("/auth/login", json={"username": "roguedash", "password": "password123"}).json()[
        "access_token"
    ]
    headers = {"Authorization": f"Bearer {token}"}
    char_id = client.post(
        "/characters",
        json={
            "name": "Rogue",
            "race": "human",
            "character_class": "rogue",
            "abilities": {
                "strength": 10,
                "dexterity": 16,
                "constitution": 12,
                "intelligence": 10,
                "wisdom": 10,
                "charisma": 10,
            },
        },
        headers=headers,
    ).json()["id"]

    from app.db import Session, CharacterRecord, decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state
    import asyncio

    async def seed_combat():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            hero = load_character_state(decode_character_state(record.payload))
            hero.level = 2
            hero.in_combat = True
            hero.combat_turn = "player"
            hero.combat_movement_remaining_ft = 30
            hero.combat_flags = {"action_used": False, "bonus_action_used": False, "reaction_used": False}
            hero.combatant = {"name": "Goblin", "hp": 12, "max_hp": 12, "armor_class": 12}
            from dataclasses import asdict

            record.payload = encode_character_state(asdict(hero))
            await session.commit()

    asyncio.run(seed_combat())
    body = client.post(f"/characters/{char_id}/actions", json={"action": "dash"}, headers=headers).json()
    assert body["character"]["combat_flags"]["bonus_action_used"] is True
    assert not body["character"]["combat_flags"].get("action_used")


def test_sprint_denial_sets_action_rejected():
    game = GameEngine(random.Random(14))
    hero, monster = _combat_hero(game, "fighter")
    spend_action(hero)
    result, _ = game.resolve_action(hero, "sprint", monster)
    assert not result.state_changed
    assert result.action_rejected

    hero2, monster2 = _combat_hero(game, "fighter")
    hero2.in_combat = False
    result2, _ = game.resolve_action(hero2, "sprint", monster2)
    assert result2.action_rejected

    game3 = GameEngine(random.Random(15))
    hero3, monster3 = _combat_hero(game3, "fighter")
    hero3.conditions = [{"condition_id": "paralyzed", "source_id": "ghoul"}]
    result3, _ = game3.resolve_action(hero3, "sprint", monster3)
    assert result3.action_rejected
    assert not hero3.combat_flags.get("action_used")


def test_cunning_dash_still_bonus_only_for_rogue():
    game = GameEngine(random.Random(12))
    hero = create_hero("fighter")
    hero.in_combat = True
    hero.combat_movement_remaining_ft = 30
    assert not use_cunning_dash(hero)[0]
