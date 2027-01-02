"""Opening bell objective follows location, not a stale cellar survey line."""

from app.director.scene_package import build_scene_package
from app.engine.models import CharacterState


def _hero(location: str, visited: list[str] | None = None, **flags: bool) -> CharacterState:
    hero = CharacterState(
        id="1",
        owner_id=1,
        name="Seeker",
        race="human",
        character_class="fighter",
        location=location,
        visited_locations=visited or [location],
    )
    hero.quest_flags.update(flags)
    return hero


def _context(hero: CharacterState) -> dict:
    package = build_scene_package(hero)
    assert package is not None
    return package["quest_context"]


def test_cellar_opening_objective_still_explores_the_cellar():
    ctx = _context(_hero("The Whispering Cellar"))
    assert ctx["main_quest_step_id"] == "bell_quest_accepted"
    assert ctx["objective_label"] == "Explore the Whispering Cellar"
    assert "stone panel" in ctx["objective_hint"].casefold()
    assert "bell" not in ctx["objective_label"].casefold()
    assert "bell" not in ctx["objective_hint"].casefold()
    assert ctx["objective_location"] == "The Whispering Cellar"


def test_corridor_opening_objective_leaves_the_cellar_behind():
    ctx = _context(
        _hero(
            "The Sunken Corridor",
            ["The Whispering Cellar", "The Sunken Corridor"],
        )
    )
    hint = ctx["objective_hint"].casefold()
    assert "explore the cellar" not in hint
    assert "behind you" in hint
    assert ctx["objective_location"] == "The Shrine of the Forgotten"


def test_open_panel_objective_points_to_the_hidden_passage():
    ctx = _context(
        _hero(
            "The Whispering Cellar",
            cellar_panel_opened=True,
        )
    )
    assert ctx["objective_label"] == "Take the hidden passage to the corridor"
    assert "open" in ctx["objective_hint"].casefold()
    assert "sunken corridor" in ctx["objective_hint"].casefold()
    assert ctx["objective_location"] == "The Whispering Cellar"


def test_marked_cellar_objective_points_to_a_remaining_panel_approach():
    ctx = _context(
        _hero(
            "The Whispering Cellar",
            cellar_panel_marked=True,
            cellar_panel_force_spent=True,
        )
    )
    assert ctx["objective_label"] == "Open the stone panel"
    assert "remaining approach" in ctx["objective_hint"].casefold()
    assert "survey" in ctx["objective_hint"].casefold()
    assert ctx["objective_location"] == "The Whispering Cellar"


def test_cellar_tracks_objective_points_to_no_roll_fail_forward():
    ctx = _context(
        _hero(
            "The Whispering Cellar",
            cellar_panel_force_spent=True,
            cellar_panel_dex_spent=True,
            disc_track_whispering_cellar=True,
        )
    )
    assert ctx["objective_label"] == "Use the hidden tracks"
    assert "without another roll" in ctx["objective_hint"].casefold()
    assert "sunken corridor" in ctx["objective_hint"].casefold()
    assert ctx["objective_location"] == "The Whispering Cellar"


def test_shrine_opening_objective_matches_arrival():
    ctx = _context(
        _hero(
            "The Shrine of the Forgotten",
            ["The Whispering Cellar", "The Sunken Corridor", "The Shrine of the Forgotten"],
        )
    )
    hint = ctx["objective_hint"].casefold()
    assert "explore the cellar" not in hint
    assert "shrine" in hint
    assert ctx["objective_label"] == "Ask about the stolen shrine bell"
    assert ctx["objective_location"] == "The Shrine of the Forgotten"
    assert ctx["main_quest_step_id"] == "bell_quest_accepted"


def test_failed_persuasion_adds_market_objective_overlay():
    ctx = _context(
        _hero(
            "The Goblin Market",
            ["The Shrine of the Forgotten", "The Goblin Market"],
            bell_quest_accepted=True,
            nib_bell_persuasion_failed=True,
        )
    )
    assert ctx["main_quest_step_id"] == "bell_acquired"
    assert "persuasion failed" in ctx["objective_hint"].casefold()
    assert "bluff" in ctx["objective_hint"].casefold()


def test_accepted_quest_drops_cellar_opening_override():
    ctx = _context(
        _hero(
            "The Shrine of the Forgotten",
            ["The Whispering Cellar", "The Shrine of the Forgotten"],
            bell_quest_accepted=True,
        )
    )
    assert "explore the cellar" not in ctx.get("objective_hint", "").casefold()
    assert ctx["main_quest_step_id"] == "bell_acquired"
    assert "goblin market" in ctx["objective_hint"].casefold()
