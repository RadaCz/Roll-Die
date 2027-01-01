"""Travel turns: offline narrator must not stack generic arrival on engine facts."""

from app.ai.base import NarrationContext
from app.ai.offline import narrate_offline


def test_travel_with_atmosphere_skips_generic_arrival_prose():
    atmosphere = (
        "Fresh draft from the cellar panel cools the flooded passage; "
        "wet footprints still trail toward the shrine light ahead."
    )
    context = NarrationContext(
        action="Travel to The Sunken Corridor",
        location="The Sunken Corridor",
        events=("You travel to The Sunken Corridor.", atmosphere),
        scene_kind="travel",
        language="en",
        memories=(),
    )
    prose = narrate_offline(context)
    assert "air smells of dust and stone" not in prose
    assert atmosphere in prose


def test_travel_banner_only_yields_empty_narrator_prose():
    context = NarrationContext(
        action="Travel to The Sunken Corridor",
        location="The Sunken Corridor",
        events=("You travel to The Sunken Corridor.",),
        scene_kind="travel",
        language="en",
        memories=(),
    )
    assert narrate_offline(context) == ""


def test_czech_travel_narration_localizes_arrival_at_the_source():
    atmosphere = (
        "Fresh draft from the cellar panel cools the flooded passage; "
        "wet footprints still trail toward the shrine light ahead."
    )
    context = NarrationContext(
        action="Cesta do Potopené chodby",
        location="The Sunken Corridor",
        events=("You travel to The Sunken Corridor.", atmosphere),
        scene_kind="travel",
        language="cs",
        memories=(),
    )

    prose = narrate_offline(context)

    assert prose == (
        "Čerstvý průvan z panelu sklepa chladí zaplavenou chodbu; "
        "mokré stopy stále vedou ke světlu svatyně vpředu."
    )
    assert "Fresh draft" not in prose
