"""Small public-API helpers for tests that intentionally allow random encounters."""

from __future__ import annotations

from typing import Any


def finish_api_combat(client: Any, character_id: str, headers: dict[str, str]) -> dict:
    """Resolve an active encounter through the same endpoint a client uses.

    Exploration is allowed to start a real encounter.  Tests that are checking
    a later scene must finish that encounter instead of sending travel into a
    fight and accidentally asserting on older journal rows.
    """
    for _ in range(120):
        state_response = client.get(f"/characters/{character_id}", headers=headers)
        assert state_response.status_code == 200
        state = state_response.json()
        if not state.get("in_combat"):
            return state

        combatant = state.get("combatant") or {}
        enemy_name = combatant.get("name")
        assert enemy_name, "Active combat must expose its authoritative target"
        tactics = state.get("combat_tactics") or {}
        distance = int(tactics.get("distance_ft") or state.get("combat_distance_ft") or 0)
        movement = int(tactics.get("movement_remaining_ft") or 30)
        if distance > 5 and movement > 0:
            action = f"advance {min(distance - 5, movement)} ft"
        elif distance > 5:
            action = "end turn"
        else:
            action = f"attack {enemy_name}"

        response = client.post(
            f"/characters/{character_id}/actions",
            json={"action": action},
            headers=headers,
        )
        assert response.status_code == 200, action

        state = client.get(f"/characters/{character_id}", headers=headers).json()
        if state.get("in_combat") and state.get("combat_turn") == "player" and action != "end turn":
            response = client.post(
                f"/characters/{character_id}/actions",
                json={"action": "end turn"},
                headers=headers,
            )
            assert response.status_code == 200

    raise AssertionError("Encounter did not settle through the public action API")


def complete_cellar_opening(client: Any, character_id: str, headers: dict[str, str], *, survey_action: str) -> dict:
    """Play the authored cellar opening, retrying after an honest encounter."""
    for action in ("force open the stone panel", survey_action, "use the tracks to open the panel"):
        state = client.get(f"/characters/{character_id}", headers=headers).json()
        if state.get("quest_flags", {}).get("cellar_panel_opened"):
            return state
        response = client.post(
            f"/characters/{character_id}/actions",
            headers=headers,
            json={"action": action},
        )
        assert response.status_code == 200, action
        finish_api_combat(client, character_id, headers)

    # If the survey started a fight, its following track action was correctly
    # rejected during combat. Re-submit the same player intent after victory.
    for _ in range(2):
        state = client.get(f"/characters/{character_id}", headers=headers).json()
        if state.get("quest_flags", {}).get("cellar_panel_opened"):
            return state
        response = client.post(
            f"/characters/{character_id}/actions",
            headers=headers,
            json={"action": "use the tracks to open the panel"},
        )
        assert response.status_code == 200
        finish_api_combat(client, character_id, headers)

    state = client.get(f"/characters/{character_id}", headers=headers).json()
    assert state.get("quest_flags", {}).get("cellar_panel_opened"), "Cellar opening did not complete"
    return state
