"""Chapter One places always expose scene furniture — not plate+verbs alone."""

from dataclasses import asdict

from app.db import decode_character_state, encode_character_state
from app.director.chapter_one_catalog import build_scene_objects, build_scene_risks
from app.director.scene_package import build_scene_package
from app.engine.service import GameEngine


def _hero(location: str, **flags):
    game = GameEngine()
    hero = game.create_character(1, "Hero", "human", "fighter")
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


def test_market_fence_chalk_risk_shows_landing_dc():
    _game, trusted = _hero(
        "The Goblin Market",
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        waterway_market_fence_line_heard=True,
        green_hand_toll_persuaded=True,
        silt_heart_echo_quiet=True,
        soft_ledger_silt_crossing_hush=True,
        waterway_pilgrim_watch_complete=True,
    )
    _game, frightened = _hero(
        "The Goblin Market",
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        waterway_market_fence_line_heard=True,
        green_hand_toll_persuaded=True,
        green_hand_toll_intimidated=True,
        silt_heart_echo_quiet=True,
        soft_ledger_silt_crossing_hush=True,
        waterway_pilgrim_watch_complete=True,
    )
    quiet_risk = next(
        r for r in build_scene_risks(trusted) if r["risk_id"] == "market_waterway_fence_chalk"
    )
    steel_risk = next(
        r for r in build_scene_risks(frightened) if r["risk_id"] == "market_waterway_fence_chalk"
    )
    assert "DC 9" in quiet_risk["summary"]
    assert "DC 11" in steel_risk["summary"]
    pkg = build_scene_package(trusted)
    assert any(o["object_id"] == "market_fence_board" for o in pkg["objects"])


def test_cellar_shows_sealed_panel_before_any_inspect():
    _game, hero = _hero("The Whispering Cellar")
    objs = build_scene_objects(hero)
    panel = next(o for o in objs if o["object_id"] == "cellar_stone_panel")
    assert panel["state"] == "sealed"
    assert panel["inspectable"] is True
    risks = build_scene_risks(hero)
    assert any(r["risk_id"] == "cellar_panel_sealed_draft" for r in risks)
    pkg = build_scene_package(hero)
    assert any(o["object_id"] == "cellar_stone_panel" for o in pkg["objects"])


def test_cellar_panel_state_tracks_mark_and_open():
    _game, hero = _hero("The Whispering Cellar", cellar_panel_marked=True)
    assert build_scene_objects(hero)[0]["state"] == "marked"
    hero.quest_flags["cellar_panel_opened"] = True
    panel = build_scene_objects(hero)[0]
    assert panel["state"] == "open"
    assert panel["inspectable"] is False


def test_shrine_offering_bowl_always_present():
    _game, hero = _hero("The Shrine of the Forgotten")
    objs = build_scene_objects(hero)
    bowl = next(o for o in objs if o["object_id"] == "shrine_offering_bowl")
    assert bowl["state"] == "full"
    assert bowl["inspectable"] is True


def test_market_stall_always_present():
    _game, hero = _hero("The Goblin Market")
    objs = build_scene_objects(hero)
    assert any(o["object_id"] == "market_nib_stall" for o in objs)


def test_bandit_camp_shows_bounty_and_wounded_furniture():
    _game, hero = _hero("The Bandit Camp")
    ids = {o["object_id"] for o in build_scene_objects(hero)}
    assert "bandit_bounty_notice" in ids
    assert "bandit_wounded_runner" in ids


def test_corridor_shows_wet_tracks_before_vault_fork():
    _game, hero = _hero("The Sunken Corridor")
    objs = build_scene_objects(hero)
    tracks = next(o for o in objs if o["object_id"] == "corridor_wet_tracks")
    assert tracks["state"] == "fresh"
    assert tracks["inspectable"] is True


def test_river_ferry_chain_visible_on_arrival():
    _game, hero = _hero("The Underground River")
    objs = build_scene_objects(hero)
    assert any(o["object_id"] == "river_ferry_chain" for o in objs)


def test_vault_shows_shrine_tag_keyring_before_study():
    _game, hero = _hero("The Vault of Echoes", vault_unlocked=True)
    objs = build_scene_objects(hero)
    keyring = next(o for o in objs if o["object_id"] == "vault_shrine_tag_keyring")
    assert keyring["state"] == "ominous"
    assert keyring["inspectable"] is True
    hero.quest_flags["disc_clue_vault_of_echoes"] = True
    studied = next(o for o in build_scene_objects(hero) if o["object_id"] == "vault_shrine_tag_keyring")
    assert studied["state"] == "studied"
    assert studied["inspectable"] is False


def test_soft_ledger_book_visible_after_courier():
    _game, hero = _hero("The Soft Ledger Cut", green_hand_courier_met=True)
    book = next(o for o in build_scene_objects(hero) if o["object_id"] == "soft_ledger_book")
    assert book["label"] == "Soft-bound Green Hand ledger"
    assert book["state"] == "wet ink"
    assert book["inspectable"] is True
    hero.quest_flags["soft_ledger_cut_read"] = True
    read = next(o for o in build_scene_objects(hero) if o["object_id"] == "soft_ledger_book")
    assert read["state"] == "read"
    assert read["inspectable"] is False


def test_crypt_echo_ward_object_during_quest():
    _game, hero = _hero("The Forgotten Crypt", echo_ward_quest_accepted=True)
    ward = next(o for o in build_scene_objects(hero) if o["object_id"] == "crypt_echo_ward")
    assert ward["label"] == "Echo Ward haunt"
    assert ward["state"] == "warded"
    assert ward["inspectable"] is True
    hero.quest_flags["echo_ward_studied"] = True
    studied = next(o for o in build_scene_objects(hero) if o["object_id"] == "crypt_echo_ward")
    assert studied["state"] == "mapped"
    assert studied["inspectable"] is False
    risks = build_scene_risks(hero)
    assert any(r["risk_id"] == "crypt_echo_glyph_trap" for r in risks)


def test_environment_objects_survive_reload():
    _game, hero = _hero("The Whispering Cellar")
    before = build_scene_objects(hero)
    restored = decode_character_state(encode_character_state(asdict(hero)))
    game = GameEngine()
    again = game.create_character(2, "Reload", "human", "rogue")
    again.location = restored["location"]
    again.quest_flags.update(restored["quest_flags"])
    after = build_scene_objects(again)
    assert before[0]["object_id"] == after[0]["object_id"]
    assert before[0]["state"] == after[0]["state"]
