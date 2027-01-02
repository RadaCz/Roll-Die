"""The opening route must stay sealed until the Cellar panel is actually opened."""

from app.director.scene_package import build_scene_package
from app.engine.locations import visible_connections
from app.engine.service import GameEngine


CELLAR = "The Whispering Cellar"
CORRIDOR = "The Sunken Corridor"


def _hero():
    game = GameEngine()
    hero = game.create_character(1, "Gate", "human", "fighter")
    hero.location = CELLAR
    return game, hero


def test_fresh_cellar_hides_corridor_until_panel_is_open():
    _, hero = _hero()

    assert CORRIDOR not in visible_connections(CELLAR, hero.quest_flags)
    package = build_scene_package(hero)
    ids = {row["interaction_id"] for row in package["interactions"]}
    assert "cellar.passage_to_corridor" not in ids
    assert not any(
        row.get("suggested_action_text") == f"travel to {CORRIDOR}"
        for row in package["ui_suggestions"]
    )


def test_opened_panel_reveals_authored_corridor_route():
    _, hero = _hero()
    hero.quest_flags["cellar_panel_opened"] = True

    assert visible_connections(CELLAR, hero.quest_flags) == (CORRIDOR,)
    package = build_scene_package(hero)
    ids = {row["interaction_id"] for row in package["interactions"]}
    assert "cellar.passage_to_corridor" in ids


def test_typed_travel_cannot_bypass_sealed_panel():
    game, hero = _hero()

    blocked, _ = game.resolve_action(hero, f"travel to {CORRIDOR}", None)
    assert blocked.action_rejected
    assert not blocked.state_changed
    assert hero.location == CELLAR
    assert "panel" in blocked.events[0].casefold()

    hero.quest_flags["cellar_panel_opened"] = True
    opened, _ = game.resolve_action(hero, f"travel to {CORRIDOR}", None)
    assert opened.state_changed
    assert hero.location == CORRIDOR
