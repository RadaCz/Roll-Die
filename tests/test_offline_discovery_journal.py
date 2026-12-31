"""Discovery turns: offline narrator must not stack generic explore filler on engine facts."""

from app.ai.base import NarrationContext
from app.ai.offline import narrate_offline


def test_corridor_footprints_skip_generic_explore_prose():
    events = (
        "New discovery: Wet footprints lead toward a pale light beneath the shrine doors.",
        "Mara's lantern catches the same trail toward the shrine.",
        "Ask Mara about those wet footprints, or follow them under the shrine doors before they dry.",
    )
    context = NarrationContext(
        action="inspect the wet footprints",
        location="The Sunken Corridor",
        events=events,
        scene_kind="explore",
        language="en",
        memories=(),
    )
    prose = narrate_offline(context)
    assert "attention slides over cold rock" not in prose.lower()
    assert events[0] in prose
    assert "Mara's lantern" in prose


def test_czech_cellar_panel_discovery_does_not_leak_english_event_body():
    events = (
        "New discovery: Scratches around a stone panel mark the cellar's hidden passage.",
        "Try forcing the panel, working its mechanism, or studying the tracks you logged here.",
    )
    context = NarrationContext(
        action="Prohlédnu si desku",
        location="The Whispering Cellar",
        events=events,
        scene_kind="explore",
        language="cs",
        memories=(),
    )
    prose = narrate_offline(context)
    assert "deska" in prose or "rýhy" in prose
    assert "Scratches around" not in prose
    assert "Try forcing" not in prose
