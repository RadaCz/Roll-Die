"""Live UI chip labels (EN label_key + CS i18n) must bind existing handlers in Lite."""

from __future__ import annotations

import pytest

from app.settings import get_settings
from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine


def _hero(location: str = "The Sunken Corridor", *, background: str = "folk_hero", **flags: bool):
    game = GameEngine()
    hero = game.create_character(
        1,
        "Chip",
        "human",
        "fighter",
        background=background,
        class_skills=["Athletics", "Insight"],
    )
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


@pytest.mark.parametrize(
    "phrase,language,interaction_id,expected_action",
    [
        (
            "Prozkoumat okolí",
            "cs",
            "explore.survey",
            "search The Sunken Corridor",
        ),
        (
            "Survey the area",
            "en",
            "explore.survey",
            "search The Sunken Corridor",
        ),
        (
            "Cesta ke Svatyni zapomenutých",
            "cs",
            "travel.to_shrine_of_the_forgotten",
            "travel to The Shrine of the Forgotten",
        ),
        (
            "Travel to The Shrine of the Forgotten",
            "en",
            "travel.to_shrine_of_the_forgotten",
            "travel to The Shrine of the Forgotten",
        ),
    ],
)
def test_lite_maps_survey_and_travel_chip_labels(
    phrase, language, interaction_id, expected_action,
):
    _, hero = _hero()
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == interaction_id
    assert proposal.normalized_action == expected_action


def test_lite_maps_hospitality_chip_labels_not_narrative_only():
    _, hero = _hero(background="folk_hero")
    pkg = build_scene_package(hero)
    for phrase, language in (
        ("Call on rustic hospitality", "en"),
        ("Spolehnout na lidovou pohostinnost", "cs"),
    ):
        proposal = lite_interpret(phrase, pkg, language=language)
        assert proposal is not None
        assert proposal.narrative_only is False
        assert proposal.normalized_action == "call on rustic hospitality"


def test_lite_maps_cs_goblin_market_travel_from_shrine():
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Cesta na Gobliní trh", pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == "travel.to_goblin_market"
    assert proposal.normalized_action == "travel to The Goblin Market"


def test_hospitality_chip_reaches_engine_for_folk_hero():
    game, hero = _hero(background="folk_hero", mara_warned=True)
    result, _ = game.resolve_action(hero, "Spolehnout na lidovou pohostinnost", None)
    assert result.state_changed
    assert hero.quest_flags.get("bg_folk_hero_hospitality_used")


@pytest.mark.parametrize(
    "phrase",
    [
        "Travel to Goblin Market",
        "Travel to Gobliní trh",
        "Cesta na Gobliní trh",
    ],
)
def test_lite_maps_mixed_and_cs_goblin_travel_from_shrine(phrase):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "travel.to_goblin_market"
    assert proposal.normalized_action == "travel to The Goblin Market"


@pytest.mark.parametrize(
    "phrase",
    [
        "Travel to Sunken Corridor",
        "Travel to Potopená chodba",
        "Cesta do Potopené chodby",
    ],
)
def test_lite_maps_mixed_and_cs_corridor_travel_from_shrine(phrase):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags["bell_quest_accepted"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "travel.to_sunken_corridor"


def test_lite_maps_corridor_follow_tracks_and_waterway_chip_labels():
    _, hero = _hero(disc_track_sunken_corridor=True, mara_warned=True)
    pkg = build_scene_package(hero)
    tracks = lite_interpret("Sledovat mokré stopy ke svatyni", pkg, language="cs")
    assert tracks is not None
    assert tracks.interaction_id == "corridor.follow_tracks_to_shrine"
    water = lite_interpret("Následovat tok vody do Podzemní řeky", pkg, language="cs")
    assert water is not None
    assert water.interaction_id == "corridor.follow_waterway"


@pytest.mark.asyncio
async def test_interpret_player_text_normalizes_hospitality_chip_not_narrative():
    _, hero = _hero(background="folk_hero", mara_warned=True)
    for phrase in ("Call on rustic hospitality", "Spolehnout na lidovou pohostinnost"):
        interpreted = await interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language="cs" if "Spolehnout" in phrase else "en",
        )
        assert interpreted.kind == "normalized"
        assert interpreted.action_text == "call on rustic hospitality"


@pytest.mark.parametrize(
    "phrase,location,interaction_id,expected_action",
    [
        (
            "Cesta do Šeptajícího sklepa",
            "The Sunken Corridor",
            "travel.to_whispering_cellar",
            "travel to The Whispering Cellar",
        ),
        (
            "Cesta k Podzemní řece",
            "The Sunken Corridor",
            "travel.to_underground_river",
            "travel to The Underground River",
        ),
        (
            "Cesta do Zapomenuté krypty",
            "The Underground River",
            "travel.to_forgotten_crypt",
            "travel to The Forgotten Crypt",
        ),
    ],
)
def test_lite_maps_full_cs_travel_chip_labels(phrase, location, interaction_id, expected_action):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = location
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    assert proposal.normalized_action == expected_action


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,location,interaction_id,expected_action",
    [
        (
            "Cesta do Šeptajícího sklepa",
            "The Sunken Corridor",
            "travel.to_whispering_cellar",
            "travel to The Whispering Cellar",
        ),
        (
            "Cesta k Podzemní řece",
            "The Sunken Corridor",
            "travel.to_underground_river",
            "travel to The Underground River",
        ),
        (
            "Cesta do Zapomenuté krypty",
            "The Underground River",
            "travel.to_forgotten_crypt",
            "travel to The Forgotten Crypt",
        ),
    ],
)
async def test_interpret_player_text_normalizes_full_cs_travel_chips(
    phrase, location, interaction_id, expected_action,
):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = location
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    assert interpreted.action_text == expected_action


def _market_hero(quest_flags: dict):
    from app.engine.green_hand_arc import MARKET

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 3
    hero.location = MARKET
    hero.quest_flags = quest_flags
    return game, hero


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Travel to the Moonbroken Landing", "en"),
        ("Cesta do Přístaviště zlomeného měsíce", "cs"),
        ("Travel to Přístaviště zlomeného měsíce", "cs"),
    ],
)
def test_lite_maps_moonbroken_landing_travel_chip_labels(phrase, language):
    from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED, LANDING

    game, hero = _market_hero(
        {
            "chapter_one_complete": True,
            "caldus_warden_victory_reported": True,
            FLAG_QUEST_ACCEPTED: True,
        }
    )
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "market.travel_moonbroken_landing"
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == LANDING
    assert travel.state_changed


@pytest.mark.parametrize(
    "phrase,interaction_id,expected_location",
    [
        (
            "Travel to the Soft Ledger Cut",
            "market.travel_soft_ledger_cut",
            "The Soft Ledger Cut",
        ),
        (
            "Cesta do Výřezu měkké účetní knihy",
            "market.travel_soft_ledger_cut",
            "The Soft Ledger Cut",
        ),
        (
            "Travel to the Broken Moon Wharf",
            "market.travel_broken_moon_wharf",
            "The Broken Moon Wharf",
        ),
        (
            "Cesta na Molo zlomeného měsíce",
            "market.travel_broken_moon_wharf",
            "The Broken Moon Wharf",
        ),
        (
            "Travel to the Bandit Camp fallout",
            "market.travel_bandit_camp_fallout",
            "The Bandit Camp",
        ),
        (
            "Cesta do Tábora loupežníků — dopady",
            "market.travel_bandit_camp_fallout",
            "The Bandit Camp",
        ),
        (
            "Travel to Tábor loupežníků fallout",
            "market.travel_bandit_camp_fallout",
            "The Bandit Camp",
        ),
    ],
)
def test_lite_maps_green_hand_market_travel_chip_labels(
    phrase, interaction_id, expected_location,
):
    from app.engine.bandit_camp_fallout import FLAG_FALLOUT_KNOWN
    from app.engine.broken_moon_wharf import FLAG_WHARF_KNOWN
    from app.engine.green_hand_arc import FLAG_COURIER_MET, FLAG_QUEST_COMPLETE

    game, hero = _market_hero(
        {
            "chapter_one_complete": True,
            FLAG_QUEST_COMPLETE: True,
            FLAG_COURIER_MET: True,
            FLAG_WHARF_KNOWN: True,
            FLAG_FALLOUT_KNOWN: True,
        }
    )
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == expected_location
    assert travel.state_changed


def test_lite_maps_soft_ledger_brass_yard_travel_chips():
    from app.engine.green_hand_arc import FLAG_NORTH_YARD_KNOWN, SOFT_LEDGER

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 3
    hero.location = SOFT_LEDGER
    hero.quest_flags = {
        "chapter_one_complete": True,
        FLAG_NORTH_YARD_KNOWN: True,
    }
    pkg = build_scene_package(hero)
    for phrase, iid in (
        ("Travel to the North Brass Yard", "soft_ledger.travel_brass_yard"),
        ("Cesta na Severní mosazný dvůr", "soft_ledger.travel_brass_yard"),
        ("Travel to Severní mosazný dvůr", "soft_ledger.travel_brass_yard"),
    ):
        proposal = lite_interpret(phrase, pkg, language="cs")
        assert proposal is not None
        assert proposal.interaction_id == iid
    proposal = lite_interpret(
        "Cesta na Severní mosazný dvůr", pkg, language="cs"
    )
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == "The North Brass Yard"
    assert travel.state_changed


def test_lite_maps_shrine_toward_underground_river_chip():
    from app.engine.river_brass_scavenge import FLAG_RIVER_KNOWN

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags = {
        "chapter_one_complete": True,
        FLAG_RIVER_KNOWN: True,
    }
    pkg = build_scene_package(hero)
    for phrase in (
        "Travel toward the Underground River",
        "Směr k Podzemní řece",
        "Travel toward Podzemní řeka",
    ):
        proposal = lite_interpret(phrase, pkg, language="cs")
        assert proposal is not None
        assert proposal.interaction_id == "shrine.travel_underground_river"
    proposal = lite_interpret("Směr k Podzemní řece", pkg, language="cs")
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == "The Sunken Corridor"
    assert travel.state_changed


def _green_hand_return_hero(location: str, *, coda: bool = False):
    from app.engine.broken_moon_wharf import FLAG_WHARF_KNOWN

    from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 3
    hero.location = location
    flags = {
        "chapter_one_complete": True,
        FLAG_QUEST_ACCEPTED: True,
        FLAG_WHARF_KNOWN: True,
    }
    if coda:
        flags["caldus_warden_victory_reported"] = False
    else:
        flags["caldus_warden_victory_reported"] = True
    hero.quest_flags = flags
    return game, hero


@pytest.mark.parametrize(
    "location,phrase,interaction_id,expected_location",
    [
        (
            "The Moonbroken Landing",
            "Zpět na Gobliní trh",
            "landing.travel_market",
            "The Goblin Market",
        ),
        (
            "The Moonbroken Landing",
            "Return to the Goblin Market",
            "landing.travel_market",
            "The Goblin Market",
        ),
        (
            "The Broken Moon Wharf",
            "Zpět na Gobliní trh",
            "wharf.travel_market",
            "The Goblin Market",
        ),
        (
            "The Broken Moon Wharf",
            "Return to the Moonbroken Landing",
            "wharf.travel_landing",
            "The Moonbroken Landing",
        ),
        (
            "The Broken Moon Wharf",
            "Zpět na Přístaviště zlomeného měsíce",
            "wharf.travel_landing",
            "The Moonbroken Landing",
        ),
        (
            "The Broken Moon Wharf",
            "Return to Přístaviště zlomeného měsíce",
            "wharf.travel_landing",
            "The Moonbroken Landing",
        ),
    ],
)
def test_lite_maps_green_hand_return_travel_chip_labels(
    location, phrase, interaction_id, expected_location,
):
    game, hero = _green_hand_return_hero(location)
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == expected_location
    assert travel.state_changed


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "location,phrase,interaction_id,expected_location",
    [
        (
            "The Moonbroken Landing",
            "Zpět na Gobliní trh",
            "landing.travel_market",
            "The Goblin Market",
        ),
        (
            "The Broken Moon Wharf",
            "Zpět na Gobliní trh",
            "wharf.travel_market",
            "The Goblin Market",
        ),
        (
            "The Broken Moon Wharf",
            "Zpět na Přístaviště zlomeného měsíce",
            "wharf.travel_landing",
            "The Moonbroken Landing",
        ),
    ],
)
async def test_interpret_player_text_normalizes_green_hand_return_chips(
    location, phrase, interaction_id, expected_location,
):
    game, hero = _green_hand_return_hero(location)
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    travel, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.location == expected_location
    assert travel.state_changed


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,language,expected_location",
    [
        (
            "Travel to the Bandit Camp fallout",
            "en",
            "The Bandit Camp",
        ),
        (
            "Cesta do Tábora loupežníků — dopady",
            "cs",
            "The Bandit Camp",
        ),
        (
            "Travel to Přístaviště zlomeného měsíce",
            "cs",
            "The Moonbroken Landing",
        ),
    ],
)
async def test_interpret_player_text_normalizes_green_hand_travel_chips(
    phrase, language, expected_location,
):
    from app.engine.bandit_camp_fallout import FLAG_FALLOUT_KNOWN
    from app.engine.broken_moon_wharf import FLAG_WHARF_KNOWN
    from app.engine.green_hand_arc import (
        FLAG_COURIER_MET,
        FLAG_QUEST_ACCEPTED,
        FLAG_QUEST_COMPLETE,
    )

    if expected_location == "The Moonbroken Landing":
        game, hero = _market_hero(
            {
                "chapter_one_complete": True,
                "caldus_warden_victory_reported": True,
                FLAG_QUEST_ACCEPTED: True,
            }
        )
    else:
        game, hero = _market_hero(
            {
                "chapter_one_complete": True,
                FLAG_QUEST_COMPLETE: True,
                FLAG_COURIER_MET: True,
                FLAG_WHARF_KNOWN: True,
                FLAG_FALLOUT_KNOWN: True,
            }
        )
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language=language,
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    travel, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.location == expected_location
    assert travel.state_changed


CODA_CS_DIRECT = "Vrať se do svatyně a řekni Caldusovi, že Strážce padl"
SHRINE = "The Shrine of the Forgotten"


def _coda_return_hero(location: str):
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = location
    hero.quest_flags["chapter_one_complete"] = True
    hero.quest_flags["caldus_warden_victory_reported"] = False
    return game, hero


@pytest.mark.parametrize(
    "location",
    [
        "The Goblin Market",
        "The Sunken Corridor",
        "The Vault of Echoes",
    ],
)
def test_lite_maps_cs_coda_direct_return_chip(location):
    game, hero = _coda_return_hero(location)
    pkg = build_scene_package(hero)
    assert "coda.return_report_caldus" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(CODA_CS_DIRECT, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "coda.return_report_caldus"
    travel, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.location == SHRINE
    assert travel.state_changed


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "location",
    [
        "The Goblin Market",
        "The Sunken Corridor",
        "The Vault of Echoes",
    ],
)
async def test_interpret_player_text_cs_coda_direct_return_chip(location):
    game, hero = _coda_return_hero(location)
    interpreted = await interpret_player_text(
        CODA_CS_DIRECT,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "coda.return_report_caldus"
    travel, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.location == SHRINE
    assert travel.state_changed


def _underleveled_vault_hero():
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 2
    hero.location = "The Vault of Echoes"
    hero.quest_flags["vault_unlocked"] = True
    return game, hero


def _crypt_claw_marks_hero():
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = "The Forgotten Crypt"
    hero.quest_flags["echo_ward_complete"] = True
    hero.quest_flags["crypt_sarcophagus_inspected"] = True
    return game, hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Prozkoumat škrábance na víku", "crypt.revisit_claw_marks_after_echo"),
        ("Study the claw marks on the lid", "crypt.revisit_claw_marks_after_echo"),
    ],
)
def test_lite_maps_crypt_claw_mark_visible_chip(phrase, interaction_id):
    _, hero = _crypt_claw_marks_hero()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs" if "škr" in phrase else "en")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Hledej kryptovou relikvii, abys zesílil", "prep.seek_crypt_relic_power"),
        ("Seek the crypt relic to grow stronger", "prep.seek_crypt_relic_power"),
        ("Prozkoumej okraj Jámy (souboj od 3. úrovně)", "prep.scout_pit_rim_underleveled"),
        ("Scout the Pit rim (fight at level 3)", "prep.scout_pit_rim_underleveled"),
    ],
)
def test_lite_maps_prep_visible_chip_labels(phrase, interaction_id):
    _, hero = _underleveled_vault_hero()
    pkg = build_scene_package(hero)
    lang = "cs" if any(c in phrase for c in "ěščřžýáíéúůďťň") else "en"
    proposal = lite_interpret(phrase, pkg, language=lang)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    assert proposal.intent_kind == "travel"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Hledej kryptovou relikvii, abys zesílil", "prep.seek_crypt_relic_power"),
        ("Prozkoumat škrábance na víku", "crypt.revisit_claw_marks_after_echo"),
    ],
)
async def test_interpret_player_text_prep_and_inspect_visible_chips(phrase, interaction_id):
    if interaction_id.startswith("crypt"):
        game, hero = _crypt_claw_marks_hero()
    else:
        game, hero = _underleveled_vault_hero()
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    assert interpreted.proposal.narrative_only is False


def test_lite_maps_pit_embedded_prep_bandit_via_route():
    from app.display_localization import display_ui_chip_label

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 2
    hero.location = "The Bell Warden's Pit"
    hero.quest_flags["vault_unlocked"] = True
    pkg = build_scene_package(hero)
    visible = display_ui_chip_label("Press the Bandit Camp via Vault of Echoes", "cs")
    proposal = lite_interpret(visible, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == "prep.seek_bandit_camp_via_route"


def test_lite_maps_pit_toll_carving_visible_cs():
    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 2
    hero.location = "The Bell Warden's Pit"
    hero.quest_flags["vault_unlocked"] = True
    pkg = build_scene_package(hero)
    assert "pit.inspect_toll_carving" in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret("Prozkoumat rytinu mýta na stěně", pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == "pit.inspect_toll_carving"


@pytest.mark.asyncio
async def test_interpret_landing_rell_persuade_visible_cs_chip():
    from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED, LANDING

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.location = LANDING
    hero.quest_flags["caldus_warden_victory_reported"] = True
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.quest_flags["moonbroken_landing_surveyed"] = True
    interpreted = await interpret_player_text(
        "Přemluvit Rella, ať pustí falešné mýto",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "landing.persuade_rell"
    assert interpreted.proposal.ability == "Persuasion"
    assert interpreted.proposal.narrative_only is False


@pytest.mark.parametrize(
    "location,phrase_en,phrase_cs,interaction_id",
    [
        (
            "The Moonbroken Landing",
            "Ask Rell the toll price",
            "Zeptat se Rella na cenu mýta",
            "landing.ask_toll_price",
        ),
        (
            "The Moonbroken Landing",
            "Pay the Green Hand toll",
            "Zaplatit mýto Zelené ruky",
            "landing.pay_toll",
        ),
        (
            "The Moonbroken Landing",
            "Cut the false toll rope",
            "Přeříznout lano falešného mýta",
            "landing.cut_toll_rope",
        ),
        (
            "The Goblin Market",
            "Inspect Nib's stall",
            "Prohlédnout Nibův stánek",
            "market.inspect_stall",
        ),
        (
            "The Sunken Corridor",
            "Listen at the water",
            "Poslouchat u vody",
            "corridor.listen_water",
        ),
        (
            "The Underground River",
            "Inspect the broken ferry chain",
            "Prohlédnout přetržený přívozní řetěz",
            "river.inspect_chain",
        ),
        (
            "The Bell Warden's Pit",
            "Press the Bandit Camp via Vault of Echoes",
            "Prozkoumej Tábor loupežníků přes Komnatu ozvěn",
            "prep.seek_bandit_camp_via_route",
        ),
    ],
)
def test_lite_maps_remaining_cs_visible_chip_labels(
    location, phrase_en, phrase_cs, interaction_id,
):
    from app.display_localization import display_ui_chip_label
    from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED, LANDING

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 2 if location == "The Bell Warden's Pit" else 1
    hero.location = location
    if location in {LANDING, "The Moonbroken Landing"}:
        hero.quest_flags["chapter_one_complete"] = True
        hero.quest_flags["caldus_warden_victory_reported"] = True
        hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    if location == "The Bell Warden's Pit":
        hero.quest_flags["vault_unlocked"] = True
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    for phrase, language in ((phrase_en, "en"), (phrase_cs, "cs")):
        if language == "cs":
            assert display_ui_chip_label(phrase_en, "cs") == phrase_cs
        proposal = lite_interpret(phrase, pkg, language=language)
        assert proposal is not None, phrase
        assert proposal.narrative_only is False, phrase
        assert proposal.interaction_id == interaction_id, phrase


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "location,phrase_cs,interaction_id",
    [
        ("The Moonbroken Landing", "Zeptat se Rella na cenu mýta", "landing.ask_toll_price"),
        ("The Goblin Market", "Prohlédnout Nibův stánek", "market.inspect_stall"),
        ("The Sunken Corridor", "Poslouchat u vody", "corridor.listen_water"),
        ("The Underground River", "Prohlédnout přetržený přívozní řetěz", "river.inspect_chain"),
        (
            "The Bell Warden's Pit",
            "Prozkoumej Tábor loupežníků přes Komnatu ozvěn",
            "prep.seek_bandit_camp_via_route",
        ),
    ],
)
async def test_interpret_player_text_remaining_cs_visible_chips(
    location, phrase_cs, interaction_id,
):
    from app.engine.green_hand_arc import FLAG_QUEST_ACCEPTED, LANDING

    game = GameEngine()
    hero = game.create_character(1, "Chip", "human", "fighter")
    hero.level = 2 if location == "The Bell Warden's Pit" else 1
    hero.location = location
    if location == LANDING:
        hero.quest_flags["chapter_one_complete"] = True
        hero.quest_flags["caldus_warden_victory_reported"] = True
        hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    if location == "The Bell Warden's Pit":
        hero.quest_flags["vault_unlocked"] = True
    interpreted = await interpret_player_text(
        phrase_cs,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    assert interpreted.proposal.narrative_only is False


NIB_SHOP_MARKET = "The Goblin Market"


def _nib_shop_market_hero(*, gold: int = 100, inventory: list[str] | None = None):
    game = GameEngine()
    hero = game.create_character(1, "Trader", "human", "fighter")
    hero.location = NIB_SHOP_MARKET
    hero.gold = gold
    if inventory is not None:
        from app.engine.equipment import default_item_instances

        hero.inventory = list(inventory)
        hero.item_instances = default_item_instances(hero.inventory)
    return game, hero


@pytest.mark.parametrize(
    "phrase,expected_action",
    [
        ("Koupit lečivý lektvar", "buy healing potion"),
        ("Buy Shortsword +1", "buy shortsword +1"),
        ("Koupit krátký meč +1", "buy shortsword +1"),
        ("Prodat krátký meč", "sell shortsword"),
        ("Prodat Shortsword", "sell shortsword"),
        ("Prodat kroužkovou zbroj", "sell chain mail"),
        ("Prodat štít", "sell shield"),
    ],
)
def test_lite_maps_nib_shop_visible_chip_labels(phrase, expected_action):
    _, hero = _nib_shop_market_hero(inventory=["shortsword", "chain mail", "shield"])
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.normalized_action == expected_action
    assert proposal.intent_kind == "shop"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,gold,inventory,expect_changed",
    [
        ("Koupit lečivý lektvar", 100, [], True),
        ("Prodat krátký meč", 5, ["shortsword", "mace"], True),
        ("Prodat kroužkovou zbroj", 5, ["chain mail"], True),
        ("Buy Shortsword +1", 5, [], False),
    ],
)
async def test_interpret_player_text_nib_shop_cs_visible_chips(
    phrase, gold, inventory, expect_changed,
):
    game, hero = _nib_shop_market_hero(gold=gold, inventory=inventory)
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "passthrough"
    assert interpreted.action_text
    before_gold = hero.gold
    before_inv = list(hero.inventory)
    result, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert result.state_changed is expect_changed
    if expect_changed:
        assert hero.gold != before_gold or hero.inventory != before_inv