"""The opening puzzle must narrate its resolved consequence, not generic luck."""
import pytest

from app.ai.base import NarrationContext
from app.ai.offline import narrate_offline
from app.engine.discoveries import try_focused_inspect
from app.engine.service import GameEngine


@pytest.mark.parametrize("language", ["cs", "en"])
def test_travel_never_describes_leaving_the_destination(language):
    from app.ai.offline_variety import generic_scene_prose

    for index in range(24):
        context = NarrationContext(
            action=f"travel to The Sunken Corridor {index}",
            events=("You travel to The Sunken Corridor.",),
            location="The Sunken Corridor", memories=(),
            language=language, scene_kind="travel",
        )
        text = generic_scene_prose(context, language=language)
        assert "dál od" not in text
        assert "away from" not in text
        assert "dokud se nevrátíš" not in text
        assert "until you return" not in text


@pytest.mark.parametrize("language", ["cs", "en"])
def test_listening_repeats_actual_information_without_opening_panel(language):
    game = GameEngine()
    hero = game.create_character(1, "Listener", "human", "rogue")
    for _ in range(2):
        turn = try_focused_inspect(hero, "listen at the stone panel crack")
        assert turn is not None
        text = narrate_offline(NarrationContext(
            action="Naslouchám za kamennou deskou.", events=tuple(turn.events),
            location=hero.location, memories=(), language=language,
        ))
        assert ("kapání" if language == "cs" else "dripping") in text
        assert not hero.quest_flags.get("cellar_panel_opened")
        assert hero.xp == 0


@pytest.mark.parametrize("language", ["cs", "en"])
@pytest.mark.parametrize("success", [True, False])
def test_panel_consequence_wins_over_generic_check(language, success):
    outcome = (
        "The stone panel slides aside without a sound, revealing a narrow crawl toward the corridor."
        if success else
        "The pins slip back into place — the panel remains closed. That approach is spent."
    )
    text = narrate_offline(NarrationContext(
        action="work the panel mechanism", location="The Whispering Cellar", memories=(),
        language=language, events=(
            f"Dexterity check: {20 if success else 2} vs DC 12 — {'success' if success else 'failure'}.",
            outcome,
        ),
    ))
    if language == "en":
        assert text == outcome
    elif success:
        assert "průchod" in text and "tiše" in text
    else:
        assert "zavřená" in text and "jiný přístup" in text
