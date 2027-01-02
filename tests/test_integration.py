import pytest
import asyncio
from fastapi.testclient import TestClient
from app.api import app
from app.db import (
    CharacterRecord,
    Session,
    decode_character_state,
    encode_character_state,
    init_db,
)
from sqlalchemy import text

client = TestClient(app)


@pytest.fixture
def setup_db():
    """Initialize database for tests."""
    asyncio.run(init_db())
    yield
    # Cleanup: drop all tables after tests
    async def cleanup():
        async with Session() as session:
            await session.execute(text("DELETE FROM energy_transactions"))
            await session.execute(text("DELETE FROM api_keys"))
            await session.execute(text("DELETE FROM characters"))
            await session.execute(text("DELETE FROM events"))
            await session.execute(text("DELETE FROM users"))
            await session.commit()
    asyncio.run(cleanup())


def test_health_check(setup_db):
    """Test health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert "version" in body
    assert body["database"]["status"] == "up"


def test_full_character_flow(setup_db):
    """Test complete character creation and action flow."""
    # Register and login
    client.post("/auth/register", json={"username": "flowuser", "password": "password123"})
    login = client.post("/auth/login", json={"username": "flowuser", "password": "password123"})
    token = login.json()["access_token"]
    
    # Create character
    create = client.post(
        "/characters",
        json={"name": "TestHero", "race": "human", "character_class": "fighter"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert create.status_code == 201
    char = create.json()
    assert char["name"] == "TestHero"
    
    # Get character
    get = client.get(
        f"/characters/{char['id']}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert get.status_code == 200
    
    # Perform action
    action = client.post(
        f"/characters/{char['id']}/actions",
        json={"action": "attack goblin"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert action.status_code == 200
    assert "events" in action.json()
    assert "narration" in action.json()

def test_character_payload_has_schema_version(setup_db):
    client.post("/auth/register", json={"username": "schemauser", "password": "password123"})
    token = client.post(
        "/auth/login", json={"username": "schemauser", "password": "password123"}
    ).json()["access_token"]
    created = client.post(
        "/characters",
        json={"name": "VersionedHero", "race": "human", "character_class": "fighter"},
        headers={"Authorization": f"Bearer {token}"},
    ).json()

    async def read_payload():
        async with Session() as session:
            record = await session.get(CharacterRecord, created["id"])
            return record.payload

    payload = asyncio.run(read_payload())
    assert '"schema_version": 1' in payload
    assert decode_character_state(payload)["name"] == "VersionedHero"

def test_list_characters_is_scoped_to_authenticated_user(setup_db):
    client.post("/auth/register", json={"username": "listowner", "password": "password123"})
    owner_token = client.post(
        "/auth/login", json={"username": "listowner", "password": "password123"}
    ).json()["access_token"]
    owner_headers = {"Authorization": f"Bearer {owner_token}"}

    first = client.post(
        "/characters",
        json={"name": "FirstHero", "race": "human", "character_class": "fighter"},
        headers=owner_headers,
    ).json()
    second = client.post(
        "/characters",
        json={"name": "SecondHero", "race": "elf", "character_class": "wizard"},
        headers=owner_headers,
    ).json()
    listed = client.get("/characters", headers=owner_headers)
    assert listed.status_code == 200
    assert {character["id"] for character in listed.json()} == {first["id"], second["id"]}

    client.post("/auth/register", json={"username": "listother", "password": "password123"})
    other_token = client.post(
        "/auth/login", json={"username": "listother", "password": "password123"}
    ).json()["access_token"]
    other_list = client.get(
        "/characters", headers={"Authorization": f"Bearer {other_token}"}
    )
    assert other_list.status_code == 200
    assert other_list.json() == []

    assert client.get("/characters").status_code == 401


def test_character_journal_is_owned_ordered_and_bounded(setup_db):
    client.post("/auth/register", json={"username": "journalowner", "password": "password123"})
    owner_token = client.post(
        "/auth/login", json={"username": "journalowner", "password": "password123"}
    ).json()["access_token"]
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    character = client.post(
        "/characters",
        json={"name": "JournalHero", "race": "human", "character_class": "fighter"},
        headers=owner_headers,
    ).json()

    for action_text in (
        "force open the stone panel",
        "search the cellar",
        "use the tracks to open the panel",
    ):
        state = client.get(f"/characters/{character['id']}", headers=owner_headers).json()
        if state.get("quest_flags", {}).get("cellar_panel_opened"):
            break
        client.post(
            f"/characters/{character['id']}/actions",
            json={"action": action_text},
            headers=owner_headers,
        )

    # A failed panel attempt leaves the authored survey route available, but
    # that survey can honestly trigger a random encounter.  Resolve that
    # encounter through the same public action endpoint before testing travel
    # journal ordering; otherwise the next travel requests are validly denied
    # by combat and the test accidentally asserts on the first two turns.
    for _ in range(120):
        state = client.get(f"/characters/{character['id']}", headers=owner_headers).json()
        if not state.get("in_combat"):
            break
        combatant = state.get("combatant") or {}
        enemy_name = combatant.get("name")
        assert enemy_name, "Active combat must expose its authoritative target"
        tactics = state.get("combat_tactics") or {}
        distance = int(tactics.get("distance_ft") or state.get("combat_distance_ft") or 0)
        if distance > 5:
            movement = min(distance - 5, int(tactics.get("movement_remaining_ft") or 30))
            combat_action = f"advance {movement} ft"
        else:
            combat_action = f"attack {enemy_name}"
        response = client.post(
            f"/characters/{character['id']}/actions",
            json={"action": combat_action},
            headers=owner_headers,
        )
        assert response.status_code == 200
        state = client.get(f"/characters/{character['id']}", headers=owner_headers).json()
        if state.get("in_combat") and state.get("combat_turn") == "player":
            economy = (state.get("combat_tactics") or {}).get("economy") or {}
            if economy.get("action_used") or combat_action.startswith("advance"):
                response = client.post(
                    f"/characters/{character['id']}/actions",
                    json={"action": "end turn"},
                    headers=owner_headers,
                )
                assert response.status_code == 200
    else:
        pytest.fail("Survey encounter did not settle through the public action API")

    state = client.get(f"/characters/{character['id']}", headers=owner_headers).json()
    assert not state.get("in_combat")

    # Rejected no-op actions (for example a breather at full HP) are not journal
    # turns. Use three deterministic travel turns so this test covers ownership,
    # chronological ordering, and the response limit without allowing a random
    # exploration encounter to put the character into combat between requests.
    for action_text in (
        "travel to The Sunken Corridor",
        "travel to The Shrine of the Forgotten",
        "travel to The Goblin Market",
    ):
        response = client.post(
            f"/characters/{character['id']}/actions",
            json={"action": action_text},
            headers=owner_headers,
        )
        assert response.status_code == 200

    events = client.get(
        f"/characters/{character['id']}/events?limit=2", headers=owner_headers
    )
    assert events.status_code == 200
    assert [event["action"] for event in events.json()] == [
        "travel to The Shrine of the Forgotten",
        "travel to The Goblin Market",
    ]
    assert all({"id", "action", "result", "created_at"} <= event.keys() for event in events.json())
    latest_result = events.json()[-1]["result"]
    latest_lower = latest_result.lower()
    assert (
        "You travel to The Goblin Market." in latest_result
        or "goblin market" in latest_lower
    )
    assert client.get(f"/characters/{character['id']}/events?limit=0", headers=owner_headers).status_code == 422

    client.post("/auth/register", json={"username": "journalother", "password": "password123"})
    other_token = client.post(
        "/auth/login", json={"username": "journalother", "password": "password123"}
    ).json()["access_token"]
    hidden = client.get(
        f"/characters/{character['id']}/events",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert hidden.status_code == 404


def test_missing_token(setup_db):
    """Test that missing token returns 401."""
    response = client.post(
        "/characters",
        json={"name": "Test", "race": "human", "character_class": "fighter"}
    )
    assert response.status_code == 401


def test_other_users_character_is_not_reachable(setup_db):
    """Test that a character belonging to another user cannot be read or acted on."""
    # Owner creates a character
    client.post("/auth/register", json={"username": "owner1", "password": "password123"})
    owner_token = client.post(
        "/auth/login", json={"username": "owner1", "password": "password123"}
    ).json()["access_token"]
    create = client.post(
        "/characters",
        json={"name": "OwnerHero", "race": "human", "character_class": "fighter"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    char_id = create.json()["id"]

    # Second user must not read or act on it
    client.post("/auth/register", json={"username": "intruder1", "password": "password123"})
    intruder_token = client.post(
        "/auth/login", json={"username": "intruder1", "password": "password123"}
    ).json()["access_token"]
    intruder_headers = {"Authorization": f"Bearer {intruder_token}"}

    read = client.get(f"/characters/{char_id}", headers=intruder_headers)
    assert read.status_code == 404

    action = client.post(
        f"/characters/{char_id}/actions",
        json={"action": "attack"},
        headers=intruder_headers,
    )
    assert action.status_code == 404


def test_dead_character_cannot_act(setup_db):
    """Test that a fallen character is rejected with 409."""
    # Register, login, create character
    client.post("/auth/register", json={"username": "deaduser", "password": "password123"})
    token = client.post(
        "/auth/login", json={"username": "deaduser", "password": "password123"}
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    create = client.post(
        "/characters",
        json={"name": "Doomed", "race": "human", "character_class": "fighter"},
        headers=headers,
    )
    char_id = create.json()["id"]

    # Force the stored character to 0 HP
    async def set_zero_hp():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            state = decode_character_state(record.payload)
            state["hp"] = 0
            record.payload = encode_character_state(state)
            await session.commit()

    asyncio.run(set_zero_hp())

    response = client.post(
        f"/characters/{char_id}/actions", json={"action": "attack"}, headers=headers
    )
    assert response.status_code == 409


def test_fallen_cleric_can_cast_localized_spare_the_dying(setup_db):
    """The API must allow the modeled cantrip to stabilize a fallen hero."""
    client.post("/auth/register", json={"username": "fallencleric", "password": "password123"})
    token = client.post(
        "/auth/login", json={"username": "fallencleric", "password": "password123"}
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    char_id = client.post(
        "/characters",
        json={"name": "Mercy", "race": "human", "character_class": "cleric"},
        headers=headers,
    ).json()["id"]

    async def set_fallen():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            state = decode_character_state(record.payload)
            state["hp"] = 0
            state["death_state"] = "fallen"
            record.payload = encode_character_state(state)
            await session.commit()

    asyncio.run(set_fallen())

    response = client.post(
        f"/characters/{char_id}/actions",
        json={"action": "Ušetření umírajícího"},
        headers=headers,
    )
    assert response.status_code == 200

    async def read_state():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            return decode_character_state(record.payload)

    state = asyncio.run(read_state())
    assert state["hp"] == 0
    assert state["death_state"] == "alive"


def test_empty_action(setup_db):
    """Test that empty action is rejected."""
    # Register and login
    client.post("/auth/register", json={"username": "emptyuser", "password": "password123"})
    login = client.post("/auth/login", json={"username": "emptyuser", "password": "password123"})
    token = login.json()["access_token"]
    
    # Create character first
    create = client.post(
        "/characters",
        json={"name": "EmptyChar", "race": "human", "character_class": "fighter"},
        headers={"Authorization": f"Bearer {token}"}
    )
    char_id = create.json()["id"]
    
    # Try empty action
    response = client.post(
        f"/characters/{char_id}/actions",
        json={"action": "   "},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 400


def test_e2e_fallen_hook_is_hidden_in_normal_runs(setup_db, monkeypatch):
    from app import api as api_module

    monkeypatch.setattr(api_module, "e2e_hooks_enabled", lambda: False)
    client.post("/auth/register", json={"username": "e2ehook", "password": "password123"})
    token = client.post(
        "/auth/login", json={"username": "e2ehook", "password": "password123"}
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    char_id = client.post(
        "/characters",
        json={"name": "Hook", "race": "human", "character_class": "fighter"},
        headers=headers,
    ).json()["id"]
    assert client.post(f"/characters/{char_id}/__e2e/fallen", headers=headers).status_code == 404


def test_e2e_fallen_hook_sets_hp_and_revive_works(setup_db, monkeypatch):
    from app import api as api_module

    client.post("/auth/register", json={"username": "e2erev", "password": "password123"})
    token = client.post(
        "/auth/login", json={"username": "e2erev", "password": "password123"}
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    char_id = client.post(
        "/characters",
        json={"name": "Rev", "race": "human", "character_class": "fighter"},
        headers=headers,
    ).json()["id"]

    async def give_gold():
        async with Session() as session:
            record = await session.get(CharacterRecord, char_id)
            state = decode_character_state(record.payload)
            state["gold"] = 12
            record.payload = encode_character_state(state)
            await session.commit()

    asyncio.run(give_gold())
    monkeypatch.setattr(api_module, "e2e_hooks_enabled", lambda: True)
    fallen = client.post(f"/characters/{char_id}/__e2e/fallen", headers=headers)
    assert fallen.status_code == 200
    assert fallen.json()["character"]["hp"] == 0
    revived = client.post(f"/characters/{char_id}/revive", headers=headers)
    assert revived.status_code == 200
    body = revived.json()
    assert body["character"]["hp"] == 1
    assert body["gold_lost"] >= 1
    assert body["character"].get("scene_package"), "revive must return ScenePackage for play UI"
