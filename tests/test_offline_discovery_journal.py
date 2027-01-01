"""Discovery turns: offline narrator must not stack generic explore filler on engine facts."""

import pytest

from app.ai.base import NarrationContext
from app.ai.offline import narrate_offline
from app.engine.locations import LOCATIONS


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


def test_english_talk_discovery_uses_dialogue_voice_once():
    context = NarrationContext(
        action="talk to Mara",
        location="The Sunken Corridor",
        events=(
            "Mara lowers her voice: something tracks the flooded corridor.",
            "New discovery: Danger follows the waterway.",
            "She notes the old cellar passage is open again.",
        ),
        scene_kind="talk",
        language="en",
        memories=(),
        resolution={"intent_kind": "talk", "target_refs": ["mara"]},
        scene_dossier={
            "npcs_present": [
                {"id": "mara", "name": "Mara", "relationship_to_hero": "neutral"},
            ],
        },
    )

    prose = narrate_offline(context)
    assert "Mara lowers her voice" not in prose
    assert "New discovery" not in prose
    assert "Mara" in prose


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


def test_czech_discovery_marker_case_does_not_drop_catalog_translation():
    from app.ai.offline_variety import prose_from_engine_discovery_events

    context = NarrationContext(
        action="prozkoumám okolí",
        location="The Underground River",
        events=(
            "new discovery: Something heavy sloshes against the stones downstream.",
        ),
        scene_kind="explore",
        language="cs",
        memories=(),
    )

    prose = prose_from_engine_discovery_events(context, language="cs")

    assert prose is not None
    assert "Nový nález:" in prose
    assert "Something heavy" not in prose


@pytest.mark.parametrize("location", tuple(LOCATIONS))
@pytest.mark.parametrize("kind", ("track", "clue"))
def test_czech_location_discoveries_keep_the_authored_fact_without_english_leak(location, kind):
    location_data = LOCATIONS[location]
    body = getattr(location_data, f"{kind}_discovery")
    context = NarrationContext(
        action="prozkoumám okolí",
        location=location,
        events=(f"New discovery: {body}",),
        scene_kind="explore",
        language="cs",
        memories=(),
    )

    prose = narrate_offline(context)

    assert prose.strip()
    assert " ".join(body.split()[:3]) not in prose
    assert "New discovery" not in prose


def test_czech_special_discovery_keeps_the_engine_consequence_visible():
    context = NarrationContext(
        action="prozkoumám okolí",
        location="The Underground River",
        events=(
            "New discovery: Something heavy sloshes against the stones downstream.",
            "Mara's warning rings true — danger follows the waterway toward the Underground River.",
        ),
        scene_kind="explore",
        language="cs",
        memories=(),
    )

    prose = narrate_offline(context)

    assert "Nový nález: Něco těžkého šplouchá o kameny po proudu." in prose
    assert "Something heavy" not in prose
    assert "Mara's warning" not in prose


@pytest.mark.parametrize(
    "event",
    [
        (
            "New discovery: A bounty notice lists stolen shrine goods headed for the market. "
            "The notice names the Goblin Market as the fence — confront Nib there before it cools."
        ),
        (
            "New discovery: A nameless sarcophagus lid bears claw marks from the inside. "
            "An echo shard glows behind brittle wards — study them (History, Investigation, Arcana, "
            "Religion, or Detect Magic) before you claim it."
        ),
    ],
)
def test_czech_dynamic_discovery_lines_are_localized_as_a_whole(event):
    context = NarrationContext(
        action="prozkoumám nález",
        location="The Forgotten Crypt",
        events=(event,),
        scene_kind="explore",
        language="cs",
        memories=(),
    )

    prose = narrate_offline(context)

    assert "Nový nález:" in prose
    assert "New discovery:" not in prose
    assert "The notice names" not in prose
    assert "An echo shard glows" not in prose
