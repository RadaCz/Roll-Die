"""Post-breach waterway coda: typed Send must bind shrine/corridor/market chips."""

import pytest

from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.waterway_silt_breach import (
    preferred_brass_invent_scheme_action,
    preferred_ferry_rumormonger_action,
)
from tests.test_waterway_silt_breach import _post_gossip_hero
from tests.test_waterway_silt_coda import _post_silt_hero


def _hero_at(**flags):
    _game, hero = _post_silt_hero(**flags)
    return hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("tell Caldus the silt-heart stilled", "shrine.report_silt_heart_stilled"),
        ("report to Caldus that the river pulse went quiet", "shrine.report_silt_heart_stilled"),
        (
            "Caldus, the silt heart finally stilled after the Echo Ward",
            "shrine.report_silt_heart_stilled",
        ),
    ],
)
def test_shrine_silt_report_typed_send(phrase, interaction_id):
    hero = _hero_at()
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


@pytest.mark.parametrize(
    "phrase",
    [
        "řeknu Caldusovi, že siltové srdce utichlo",
        "řekni Caldusovi, že pulz řeky utichl",
        "promluvím s Caldusem o siltovém srdci, které se uklidnilo",
        "řeknu Caldusovi, že srdce v siltu ztichlo",
    ],
)
def test_shrine_silt_report_common_czech_free_text(phrase):
    """Natural Czech report phrasing must bind the live Caldus coda chip."""
    hero = _hero_at()
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.report_silt_heart_stilled"
    assert proposal.normalized_action == "talk to Caldus about the silt-heart stilled"
    assert not proposal.needs_clarification


@pytest.mark.parametrize(
    "location,flags,phrase,interaction_id",
    [
        (
            "The Goblin Market",
            {
                "waterway_river_ledger_closed": True,
                "waterway_pilgrim_watch_named": True,
                "waterway_pilgrim_watch_complete": True,
            },
            "řeknu Nibovi, co se šeptá o poutnících",
            "market.waterway_fence_line",
        ),
        (
            "The Goblin Market",
            {
                "waterway_river_ledger_closed": True,
                "waterway_pilgrim_watch_named": True,
                "waterway_pilgrim_watch_complete": True,
            },
            "mluvím s Nibem o drbech u plotu",
            "market.waterway_fence_line",
        ),
        (
            "The Goblin Market",
            {
                "waterway_river_ledger_closed": True,
                "waterway_pilgrim_watch_named": True,
                "waterway_pilgrim_watch_complete": True,
            },
            "poptám se Niba na pověsti u trhu",
            "market.waterway_fence_line",
        ),
        (
            "The Shrine of the Forgotten",
            {
                "waterway_river_ledger_closed": True,
                "waterway_pilgrim_watch_named": True,
                "waterway_pilgrim_watch_complete": True,
                "waterway_market_fence_line_heard": True,
                "waterway_fence_chalk_secured": True,
            },
            "řeknu Caldusovi, aby zapečetil tržní drby mokrou mosaznou křídou",
            "shrine.seal_waterway_gossip",
        ),
        (
            "The Shrine of the Forgotten",
            {
                "waterway_river_ledger_closed": True,
                "waterway_pilgrim_watch_named": True,
                "waterway_pilgrim_watch_complete": True,
                "waterway_market_fence_line_heard": True,
                "waterway_fence_chalk_secured": True,
            },
            "promluvím s Caldusem o uzavření drbů na trhu",
            "shrine.seal_waterway_gossip",
        ),
    ],
)
def test_common_czech_market_coda_free_text_binds_live_chip(
    location, flags, phrase, interaction_id
):
    hero = _hero_at(**flags)
    hero.location = location
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.needs_clarification


def test_shrine_silt_report_owns_primary_caldus_chip():
    """The objective's Caldus chip must close the river ledger on first click."""
    hero = _hero_at()
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    by_id = {row["interaction_id"]: row for row in pkg["ui_suggestions"]}

    assert by_id["shrine.report_silt_heart_stilled"]["priority"] == 100
    assert "shrine.speak_caldus" not in by_id


def test_waterway_coda_promotes_the_next_playable_chip():
    """Coda objectives must win over ambient talk and optional travel."""
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
    )
    hero.quest_flags.update(
        {
            "bell_quest_complete": True,
            "vault_hint_given": True,
            "vault_unlocked": True,
            "chapter_one_complete": True,
            "caldus_warden_victory_reported": True,
            "green_hand_quest_accepted": True,
            "green_hand_quest_complete": True,
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
        }
    )

    hero.location = "The Shrine of the Forgotten"
    shrine = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert shrine["travel.to_sunken_corridor"]["priority"] > shrine["shrine.speak_caldus"]["priority"]

    hero.location = "The Sunken Corridor"
    corridor = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert corridor["corridor.pilgrim_watch_patrol"]["priority"] > corridor["corridor.talk_mara"]["priority"]

    hero.quest_flags["waterway_pilgrim_watch_complete"] = True
    hero.quest_flags["soft_ledger_silt_crossing_hush"] = True
    corridor = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert corridor["travel.to_shrine_of_the_forgotten"]["priority"] > corridor["corridor.talk_mara"]["priority"]

    hero.location = "The Goblin Market"
    market = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert market["market.collect_silt_ledger_hush"]["priority"] > market["market.speak_nib"]["priority"]


def test_ferry_breach_naming_owns_primary_caldus_chip():
    """After gossip is sealed, the ferry-threat handoff must beat generic talk."""
    hero = _hero_at(waterway_market_gossip_sealed=True)
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    by_id = {row["interaction_id"]: row for row in pkg["ui_suggestions"]}

    assert by_id["shrine.ask_silt_breach_threat"]["priority"] == 100
    assert "shrine.speak_caldus" not in by_id


@pytest.mark.parametrize(
    "phrase",
    [
        "řeknu Caldusovi o hrozbě pod přívozem",
        "zeptám se Calduse, co probudilo pod přívozem",
        "promluvím s Caldusem o koboldích drápech u přívozu",
    ],
)
def test_common_czech_ferry_threat_free_text_binds_live_caldus_chip(phrase):
    """Natural Czech threat reports must reach the active breach handoff."""
    hero = _hero_at(waterway_market_gossip_sealed=True)
    hero.location = "The Shrine of the Forgotten"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.ask_silt_breach_threat"
    assert not proposal.needs_clarification


def test_ferry_breach_scouting_promotes_the_real_river_action():
    """Once Caldus names the nest, travel/scout beats ambient corridor choices."""
    hero = _hero_at(waterway_market_gossip_sealed=True, waterway_silt_breach_known=True)
    hero.location = "The Sunken Corridor"
    corridor = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert corridor["waterway.travel_ferry_breach_route"]["priority"] == 110

    hero.location = "The Underground River"
    river = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert river["river.scout_silt_breach"]["priority"] == 110


@pytest.mark.parametrize(
    "phrase",
    [
        "prozkoumám přívoz pod řetězem",
        "prohlédnu řetěz a hledám koboldí tunel",
        "naslouchám siltu pod přívozem",
    ],
)
def test_common_czech_scout_phrases_bind_live_river_chip(phrase):
    hero = _hero_at(waterway_market_gossip_sealed=True, waterway_silt_breach_known=True)
    hero.location = "The Underground River"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "river.scout_silt_breach"
    assert not proposal.needs_clarification


def _river_resolution_hero(**flags):
    hero = _hero_at(
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        **flags,
    )
    # This helper's post-silt state represents the crypt-quiet branch; clear it
    # when testing the alternative bargain/hush/ward choices themselves.
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags.pop("silt_heart_echo_quiet", None)
    hero.location = "The Underground River"
    return hero


@pytest.mark.parametrize(
    "phrase,interaction_id,flags",
    [
        (
            "vyjednám s koboldy o klidném průchodu u přívozu",
            "river.bargain_silt_breach",
            {},
        ),
        ("uspím koboldí tunel plížením", "river.hush_silt_breach", {}),
        ("přivážu echo ward na řetěz přívozu", "river.ward_silt_breach", {"echo_ward_bound": True}),
        ("zaplatím koboldům za klidný přívoz", "river.pay_silt_breach", {}),
        ("zaútočím na koboldy v tunelu", "river.fight_silt_breach", {}),
    ],
)
def test_common_czech_breach_resolution_phrases_bind_live_chips(phrase, interaction_id, flags):
    hero = _river_resolution_hero(**flags)
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.needs_clarification


@pytest.mark.parametrize(
    "phrase",
    [
        "řeknu Caldusovi, že koboldí tunel utichl",
        "ohlásím Caldusovi utišení průlomu u přívozu",
        "řeknu Caldusovi o tom, že přívoz je bezpečný",
        "promluvím s Caldusem o klidném přívozu",
    ],
)
def test_common_czech_breach_report_phrases_bind_the_return_chip(phrase):
    hero = _hero_at(
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
    )
    hero.location = "The Shrine of the Forgotten"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.report_silt_breach_quelled"
    assert not proposal.needs_clarification


def test_common_czech_ferry_watch_phrase_binds_the_next_river_chip():
    hero = _hero_at(
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
    )
    hero.location = "The Underground River"
    proposal = lite_interpret(
        "ohlídám přechod pro poutníky", build_scene_package(hero), language="cs"
    )
    assert proposal is not None
    assert proposal.interaction_id == "river.quiet_ferry_watch"
    assert not proposal.needs_clarification


def test_ferry_breach_resolution_promotes_report_back_to_caldus():
    """After the nest sleeps, the route home and shrine report stay primary."""
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
    )
    hero.location = "The Underground River"
    river = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert river["river.travel_shrine_breach_report"]["priority"] == 110

    hero.location = "The Shrine of the Forgotten"
    shrine = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert shrine["shrine.report_silt_breach_quelled"]["priority"] == 100
    assert "shrine.speak_caldus" not in shrine


def test_ferry_aftermath_promotes_watch_and_market_rumor_route():
    """The post-report watch and rumormonger beats keep their next hop primary."""
    hero = _hero_at(
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
    )
    hero.location = "The Underground River"
    river = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert river["river.quiet_ferry_watch"]["priority"] == 110

    hero.quest_flags["waterway_ferry_quiet_standing_acknowledged"] = True
    hero.location = "The Goblin Market"
    market = {row["interaction_id"]: row for row in build_scene_package(hero)["ui_suggestions"]}
    assert market["market.sting_ferry_rumormonger"]["priority"] == 110


def test_shrine_gossip_seal_typed_send():
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
    )
    hero.location = "The Shrine of the Forgotten"
    pkg = build_scene_package(hero)
    phrase = "tell Caldus to seal the market gossip with the wet brass chalk"
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "shrine.seal_waterway_gossip"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "walk the pilgrim watch",
        "patrol the corridor for pilgrims",
        "listen for pilgrims on the watch",
    ],
)
def test_corridor_pilgrim_watch_typed_send(phrase):
    hero = _hero_at(waterway_river_ledger_closed=True, waterway_pilgrim_watch_named=True)
    hero.location = "The Sunken Corridor"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.pilgrim_watch_patrol"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "Projdu hlídku pro poutníky",
        "Pohlídám poutníky v chodbě",
        "Půjdu na hlídku poutníků",
        "Ohlídám přechod poutníků",
        "Zkontroluji cestu pro poutníky",
        "Naslouchám poutníkům v chodbě",
    ],
)
def test_common_czech_pilgrim_watch_free_text_binds_live_chip(phrase):
    hero = _hero_at(waterway_river_ledger_closed=True, waterway_pilgrim_watch_named=True)
    hero.location = "The Sunken Corridor"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.pilgrim_watch_patrol"
    assert proposal.normalized_action == "walk the pilgrim watch in the corridor"
    assert not proposal.needs_clarification


def test_market_fence_line_typed_send():
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
    )
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    proposal = lite_interpret("ask Nib about the market fence line", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.waterway_fence_line"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "search the fence board for wet brass chalk",
        "pry the loose plank behind Nib for brass chalk",
        "show the courier mark and search the fence board for wet brass chalk",
    ],
)
def test_market_fence_chalk_typed_send(phrase):
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
    )
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.search_waterway_fence_chalk"
    assert not proposal.needs_clarification
    assert not proposal.narrative_only
    if "courier mark" in phrase:
        from app.director.validator import validate_proposal

        validated = validate_proposal(proposal, pkg, hero)
        assert "courier mark" in (validated.normalized_action or "").casefold()


@pytest.mark.parametrize(
    "phrase",
    [
        "Prohledám plot u Niba",
        "Najdu mokrou mosaznou křídu za plotem",
        "Vypáčím volné prkno za Nibem",
        "Prozkoumám desku u stánku",
        "Hledám křídu u plotu",
        "Prohledám Nibův plot a najdu křídu",
    ],
)
def test_common_czech_fence_chalk_search_free_text_binds_live_chip(phrase):
    hero = _hero_at(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
    )
    hero.location = "The Goblin Market"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "market.search_waterway_fence_chalk"
    assert not proposal.needs_clarification


def test_river_quiet_ferry_watch_without_brass_scavenge_flag():
    """Ferry standing must not depend on river_brass_scavenge_known."""
    _game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
    )
    hero.location = "The Underground River"
    pkg = build_scene_package(hero)
    assert any(
        row["interaction_id"] == "river.quiet_ferry_watch" for row in (pkg.get("interactions") or [])
    )
    proposal = lite_interpret("guard the ferry chain for pilgrims", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "river.quiet_ferry_watch"
    assert not proposal.narrative_only


@pytest.mark.parametrize("character_class", ["rogue", "fighter", "cleric", "wizard"])
def test_market_rumormonger_class_phrases(character_class):
    _game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
    )
    hero.character_class = character_class
    hero.level = 5
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    phrase = preferred_ferry_rumormonger_action(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.sting_ferry_rumormonger"
    assert not proposal.narrative_only


def _post_invent_hero(character_class: str = "rogue"):
    _game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
        waterway_ferry_rumormonger_stung=True,
    )
    hero.character_class = character_class
    hero.level = 5
    hero.location = "The Goblin Market"
    return _game, hero


@pytest.mark.parametrize(
    "phrase",
    [
        "invent my next move against the smugglers",
        "trace the brass chalk smugglers at Nib fence using my ferry grease read",
        "case the brass chalk trail at Nib's fence board",
        "vymyslím plán, jak vystopovat pašeráky mosazné křídy u Nibova plotu",
    ],
)
def test_market_invent_brass_typed_send(phrase):
    _game, hero = _post_invent_hero("cleric")
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.invent_brass_scheme"
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


@pytest.mark.parametrize("character_class", ["rogue", "fighter", "cleric", "wizard"])
def test_market_invent_class_chip_phrases(character_class):
    _game, hero = _post_invent_hero(character_class)
    pkg = build_scene_package(hero)
    phrase = preferred_brass_invent_scheme_action(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.invent_brass_scheme"
    assert not proposal.narrative_only


def _post_brass_corridor_hero(character_class: str = "cleric"):
    _game, hero = _post_invent_hero(character_class)
    hero.quest_flags["waterway_brass_invent_scheme_done"] = True
    hero.location = "The Sunken Corridor"
    return _game, hero


@pytest.mark.parametrize(
    "phrase",
    [
        "ask Mara what pilgrims still fear on the shrine road",
        "ask Mara what still frightens pilgrims near the ferry",
        "what still frightens pilgrims on the ferry road",
    ],
)
def test_corridor_mara_pilgrims_fear_typed_send(phrase):
    _game, hero = _post_brass_corridor_hero("fighter")
    pkg = build_scene_package(hero)
    assert "corridor.ask_mara_pilgrims_fear" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.ask_mara_pilgrims_fear"
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


def _post_brass_market_hero(character_class: str = "rogue"):
    _game, hero = _post_invent_hero(character_class)
    hero.quest_flags["waterway_brass_invent_scheme_done"] = True
    return _game, hero


def _post_brass_river_hero(character_class: str = "cleric"):
    _game, hero = _post_brass_market_hero(character_class)
    hero.location = "The Underground River"
    return _game, hero


@pytest.mark.parametrize(
    "phrase",
    [
        "eavesdrop on Nib fence gossip about brass",
        "watch the fence board for runners",
        "lean on Nib stall and listen for rumor",
        "prohledám plot kvůli mosazným kupcům",
    ],
)
def test_market_post_brass_fence_read_typed_send(phrase):
    _game, hero = _post_brass_market_hero("fighter")
    pkg = build_scene_package(hero)
    assert "market.post_brass_fence_read" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    language = "cs" if phrase.startswith("prohledám") else "en"
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "market.post_brass_fence_read"
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


@pytest.mark.parametrize(
    "phrase",
    [
        "scout the river bank for brass runners",
        "listen at the ferry chain for gossip traders",
        "watch the silt for smuggler signs",
    ],
)
def test_river_post_brass_buyer_read_typed_send(phrase):
    _game, hero = _post_brass_river_hero("wizard")
    pkg = build_scene_package(hero)
    assert "river.post_brass_buyer_read" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "river.post_brass_buyer_read"
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


def test_market_rumormonger_wizard_paraphrase():
    _game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
    )
    hero.character_class = "wizard"
    hero.level = 5
    hero.location = "The Goblin Market"
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "prove the claw rumor hawker faked the ferry grease marks",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "market.sting_ferry_rumormonger"
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase",
    [
        "proplížím se kolem šiřitele drbů a použiju mastnotu z řetězu",
        "zastraším šiřitele drápových drbů u Nibova plotu",
        "odhalím prodavače falešných drápů poutníkům",
        "dokážu, že drápy z přívozu jsou falešné",
    ],
)
def test_common_czech_rumormonger_phrases_bind_the_market_chip(phrase):
    _game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
    )
    hero.character_class = "rogue"
    hero.level = 5
    hero.location = "The Goblin Market"
    proposal = lite_interpret(phrase, build_scene_package(hero), language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "market.sting_ferry_rumormonger"
    assert not proposal.needs_clarification
    assert proposal.normalized_action == phrase
