"""Location-scoped Open Intent — Sunken Corridor free text → existing handlers."""

from __future__ import annotations

import asyncio
from dataclasses import asdict

import pytest

from app.director.corridor_open_intent import (
    classify_corridor_approach,
)
from app.director.scene_interaction_match import player_follows_broken_moon_mark_to_market
from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.db import decode_character_state, encode_character_state
from app.engine.equipment import load_character_state
from app.engine.models import CharacterState
from app.engine.service import GameEngine
from app.settings import get_settings

CORRIDOR = "The Sunken Corridor"


def _hero_at_corridor(**flags: bool) -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Corridor Intent", "human", "rogue")
    hero.location = CORRIDOR
    for key, value in flags.items():
        hero.quest_flags[key] = value
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Prohlédnu mokré stopy na kamenech.", "tracks"),
        (
            "skloním se ke mokrým stopám v chodbě a podívám se, kam vedou",
            "tracks",
        ),
        ("prohlédnu mokré stopy", "tracks"),
        ("Studuju ty otisky u zdi.", "tracks"),
        ("I'll inspect the wet footprints.", "tracks"),
        ("I study the tracks along the flooded stones.", "tracks"),
        ("Poslouchám vodu ve škvíře.", "listen_water"),
        ("Přiložím ucho k vodě.", "listen_water"),
        ("I listen to the water.", "listen_water"),
        ("I put my ear to the waterway.", "listen_water"),
        ("peek at the water", "listen_water"),
        ("glance into the water", "listen_water"),
        ("Poslouchám, jestli se blíží stalker.", "stalker"),
        ("Naslouchám nebezpečí ve vodě.", "stalker"),
        ("I listen for the waterway stalker.", "stalker"),
        ("I face the stalker in the flooded corridor.", "stalker"),
        ("Sleduju stopu ke svatyni.", "follow_trail"),
        ("Follow the stalker's trail to the shrine.", "follow_trail"),
        ("Follow the wet footprints toward the shrine.", "follow_tracks"),
        ("Follow the tracks to the shrine.", "follow_tracks"),
        ("Následuju mokré stopy ke svatyni.", "follow_tracks"),
        ("Půjdu po stopách ke svatyni.", "follow_tracks"),
        ("Půjdu po vodní cestě k řece.", "follow_waterway"),
        ("I'll follow the waterway to the Underground River.", "follow_waterway"),
        ("Zkusím tu něco udělat.", "ambiguous"),
        ("What should I do about the water?", "ambiguous"),
        ("talk to Mara", None),
        ("travel to The Goblin Market", None),
        ("listen for voices", "ambiguous"),
        ("listen for voices in the corridor", "ambiguous"),
        ("poslouchat hlasy", "ambiguous"),
        ("lean in and listen for whispers", "ambiguous"),
        (
            "posvítím Světlem do vody, ať uvidím, co tam číhá",
            "stalker_light",
        ),
        ("I'll shine Light into the water to see what lurks", "stalker_light"),
    ],
)
def test_classify_corridor_approaches_cs_en(phrase, approach):
    assert classify_corridor_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase,language,interaction_id",
    [
        ("prohlédnout si mokrý kámen", "cs", "explore.survey"),
        ("glance at the rope", "en", "explore.survey"),
        ("Study the wet stone in the corridor", "en", "explore.survey"),
    ],
)
def test_lite_maps_corridor_ambient_look_to_survey(phrase, language, interaction_id):
    _, hero = _hero_at_corridor()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.narrative_only


def test_lite_maps_corridor_listen_and_tracks_before_warning():
    _, hero = _hero_at_corridor()
    pkg = build_scene_package(hero)

    listen = lite_interpret("Poslouchám vodu ve škvíře.", pkg, language="cs")
    assert listen is not None
    assert listen.interaction_id == "corridor.listen_water"
    assert listen.needs_clarification is False

    peek = lite_interpret("peek at the water", pkg, language="en")
    assert peek is not None
    assert peek.interaction_id == "corridor.listen_water"
    assert not peek.narrative_only

    tracks = lite_interpret("I'll inspect the wet footprints.", pkg, language="en")
    assert tracks is not None
    assert tracks.interaction_id == "corridor.inspect_tracks"

    natural_cs = lite_interpret(
        "skloním se ke mokrým stopám v chodbě a podívám se, kam vedou",
        pkg,
        language="cs",
    )
    assert natural_cs is not None
    assert natural_cs.interaction_id == "corridor.inspect_tracks"


@pytest.mark.asyncio
async def test_corridor_capability_question_does_not_execute_listen_chip():
    _, hero = _hero_at_corridor()
    result = await interpret_player_text(
        "can I listen to the water?",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="en",
    )

    assert result.kind == "clarification"
    assert result.proposal is not None
    assert result.proposal.interaction_id is None
    assert result.proposal.needs_clarification is True


def test_lite_maps_stalker_and_waterway_after_mara_warning():
    _, hero = _hero_at_corridor(mara_warned=True)
    pkg = build_scene_package(hero)
    assert "corridor.face_stalker" in {row["interaction_id"] for row in pkg["interactions"]}

    stalker = lite_interpret("I listen for the waterway stalker.", pkg, language="en")
    assert stalker is not None
    assert stalker.interaction_id == "corridor.face_stalker"

    river = lite_interpret("Půjdu po vodní cestě k řece.", pkg, language="cs")
    assert river is not None
    assert river.interaction_id == "corridor.follow_waterway"


def test_wizard_natural_light_stalker_intent_after_mara_warning():
    game = GameEngine()
    wizard = game.create_character(1, "Lyra", "elf", "wizard")
    wizard.location = CORRIDOR
    wizard.quest_flags["mara_warned"] = True
    pkg = build_scene_package(wizard)
    assert "corridor.face_stalker_light" in {
        row["interaction_id"] for row in pkg["interactions"]
    }

    cs_phrase = "posvítím Světlem do vody, ať uvidím, co tam číhá"
    proposal = lite_interpret(cs_phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.face_stalker_light"
    assert proposal.normalized_action == "reveal the waterway stalker with Light"
    assert proposal.narrative_only is False

    en_phrase = "I'll cast Light into the water to see what lurks there"
    proposal_en = lite_interpret(en_phrase, pkg, language="en")
    assert proposal_en is not None
    assert proposal_en.interaction_id == "corridor.face_stalker_light"


def test_fighter_light_phrase_does_not_bind_light_stalker_chip():
    game = GameEngine()
    fighter = game.create_character(1, "Bram", "human", "fighter")
    fighter.location = CORRIDOR
    fighter.quest_flags["mara_warned"] = True
    pkg = build_scene_package(fighter)
    assert "corridor.face_stalker_light" not in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(
        "posvítím Světlem do vody, ať uvidím, co tam číhá",
        pkg,
        language="cs",
    )
    assert proposal is None or proposal.interaction_id != "corridor.face_stalker_light"


def test_ambiguous_corridor_intent_asks_without_mutation():
    game, hero = _hero_at_corridor()
    before = dict(hero.quest_flags)
    rng_before = game.rng.getstate()

    interpreted = asyncio.run(
        interpret_player_text(
            "Zkusím tu něco udělat.",
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs",
        )
    )

    assert interpreted.kind == "clarification"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game.rng.getstate() == rng_before


def test_listen_for_voices_clarifies_water_and_tracks_not_narrative_only():
    _, hero = _hero_at_corridor()
    pkg = build_scene_package(hero)
    proposal = lite_interpret("listen for voices in the corridor", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification
    assert not proposal.narrative_only
    assert proposal.interaction_id is None
    assert "water" in proposal.clarification_question.casefold()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("Follow the wet footprints toward the shrine.", "en"),
        ("Follow the tracks to the shrine.", "en"),
        ("Následuju mokré stopy ke svatyni.", "cs"),
        ("Půjdu po stopách ke svatyni.", "cs"),
    ],
)
async def test_following_unlogged_tracks_clarifies_without_inspecting_or_rolling(phrase, language):
    game, hero = _hero_at_corridor()
    flags_before = dict(hero.quest_flags)
    rng_before = game.rng.getstate()

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language=language,
    )

    assert interpreted.kind == "clarification"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id is None
    message = interpreted.player_message.casefold()
    if language == "en":
        assert "study" in message or "inspect" in message
    else:
        assert "prohléd" in message or "prohled" in message
    assert "disc_track_sunken_corridor" not in hero.quest_flags
    assert hero.quest_flags == flags_before
    assert game.rng.getstate() == rng_before


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("Follow the wet footprints toward the shrine.", "en"),
        ("Follow the tracks to the shrine.", "en"),
        ("Následuju mokré stopy ke svatyni.", "cs"),
        ("Půjdu po stopách ke svatyni.", "cs"),
    ],
)
async def test_following_logged_tracks_reaches_existing_travel_resolver(phrase, language):
    game, hero = _hero_at_corridor(disc_track_sunken_corridor=True)
    before_location = hero.location

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language=language,
    )

    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.follow_tracks_to_shrine"
    assert interpreted.proposal.intent_kind == "travel"
    assert interpreted.action_text == "travel to The Shrine of the Forgotten"
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)

    assert turn.state_changed
    assert before_location == CORRIDOR
    assert hero.location == "The Shrine of the Forgotten"
    assert "The Shrine of the Forgotten" in hero.visited_locations

    restored = load_character_state(decode_character_state(encode_character_state(asdict(hero))))
    restored_scene = build_scene_package(restored)
    assert restored.location == "The Shrine of the Forgotten"
    assert "The Shrine of the Forgotten" in restored.visited_locations
    assert restored_scene is not None
    assert restored_scene["location_id"] == "The Shrine of the Forgotten"


def test_stalker_specific_trail_keeps_its_existing_route():
    _, hero = _hero_at_corridor(mara_warned=True, stalker_trail_found=True)
    pkg = build_scene_package(hero)

    proposal = lite_interpret("Follow the stalker's trail to the shrine.", pkg, language="en")

    assert proposal is not None
    assert proposal.interaction_id == "corridor.follow_stalker_trail"


def test_engine_resolves_normalized_listen_from_open_intent():
    """Natural CS phrase → Lite proposal → existing focused-inspect handler."""
    from app.engine.discoveries import try_focused_inspect

    game, hero = _hero_at_corridor()
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Poslouchám vodu ve škvíře.", pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.listen_water"
    result = try_focused_inspect(hero, proposal.normalized_action)
    assert result is not None
    assert result.state_changed
    assert hero.quest_flags.get("heard_waterway_danger") or hero.quest_flags.get("mara_warned")
    assert game is not None


@pytest.mark.parametrize(
    "phrase,expected",
    [
        ("půjdu podle té pečeti zlomeného měsíce k trhu", True),
        ("Sledovat pečeť zlomeného měsíce k Tržišti", True),
        ("Follow the broken-moon mark toward the Market", True),
        ("zeptám se Mary, co znamená ta pečeť zlomeného měsíce na žetonu", False),
        ("Prohlédnu mosazný žeton v bahně", False),
    ],
)
def test_player_follows_broken_moon_mark_matcher(phrase, expected):
    assert player_follows_broken_moon_mark_to_market(phrase) is expected


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("půjdu podle té pečeti zlomeného měsíce k trhu", "cs"),
        ("Sledovat pečeť zlomeného měsíce k Tržišti", "cs"),
        ("Follow the broken-moon mark toward the Market", "en"),
    ],
)
async def test_follow_broken_moon_mark_travels_via_shrine_hop(phrase, language):
    game, hero = _hero_at_corridor(disc_clue_sunken_corridor=True)
    before_location = hero.location

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language=language,
    )

    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.follow_brass_token_to_market"
    assert interpreted.action_text == "travel to The Shrine of the Forgotten"
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)

    assert turn.state_changed
    assert before_location == CORRIDOR
    assert hero.location == "The Shrine of the Forgotten"


@pytest.mark.asyncio
async def test_natural_cs_tracks_phrase_inspects_without_generic_quiet_fallback():
    from app.engine.discoveries import try_focused_inspect

    game, hero = _hero_at_corridor()
    phrase = "skloním se ke mokrým stopám v chodbě a podívám se, kam vedou"
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.inspect_tracks"
    result = try_focused_inspect(hero, interpreted.action_text)
    assert result is not None
    assert result.state_changed
    assert hero.quest_flags.get("disc_track_sunken_corridor")
    assert game is not None
