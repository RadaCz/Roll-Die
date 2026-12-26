"""State-aware Chapter One location atmosphere — travel + ScenePackage continuity."""

import random

from app.director.scene_package import build_scene_package
from app.engine.location_atmosphere import location_arrival_atmosphere
from app.engine.service import GameEngine


def _hero(location: str = "The Whispering Cellar", **flags):
    game = GameEngine(random.Random(7))
    hero = game.create_character(1, "Wanderer", "human", "fighter")
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


def test_bandit_camp_atmosphere_changes_after_evidence():
    _, hero = _hero("The Bandit Camp")
    before = location_arrival_atmosphere(hero)
    assert "bandit captain drills" in before.casefold()

    hero.quest_flags["bandit_shrine_evidence"] = True
    after = location_arrival_atmosphere(hero)
    assert "drill-yard is empty" in after.casefold()
    assert "drills recruits" not in after.casefold()


def test_return_travel_narrates_post_evidence_camp():
    game, hero = _hero("The Goblin Market", bandit_shrine_evidence=True)
    hero.visited_locations = ["The Goblin Market", "The Bandit Camp"]
    result, _ = game._travel(hero, "travel to The Bandit Camp")
    assert result.state_changed
    assert hero.location == "The Bandit Camp"
    assert any("drill-yard is empty" in line.casefold() for line in result.events)
    assert not any("drills recruits" in line.casefold() for line in result.events)


def test_scene_package_bandit_camp_does_not_claim_living_captain_after_ledger():
    _, hero = _hero(
        "The Bandit Camp",
        bandit_shrine_evidence=True,
    )
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "drill-yard is empty" in facts
    assert "drills recruits" not in facts


def test_shrine_atmosphere_after_bell_return():
    _, hero = _hero("The Shrine of the Forgotten", bell_quest_complete=True)
    line = location_arrival_atmosphere(hero)
    assert "brass returned" in line.casefold()
    assert "asks you to return" not in line.casefold()


def test_pit_atmosphere_after_chapter_complete():
    _, hero = _hero(
        "The Bell Warden's Pit",
        vault_unlocked=True,
        chapter_one_complete=True,
    )
    line = location_arrival_atmosphere(hero)
    assert "quiet" in line.casefold()
    assert "stirs" not in line.casefold()
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "silence marks the end" in facts
    assert "bell warden stirs" not in facts


def test_fail_forward_ready_camp_points_to_steel():
    _, hero = _hero(
        "The Bandit Camp",
        bandit_stealth_challenge_done=True,
        bandit_social_challenge_done=True,
    )
    line = location_arrival_atmosphere(hero)
    assert "steel" in line.casefold()
    assert "drills recruits" not in line.casefold()


def test_corridor_atmosphere_after_panel_and_after_chapter():
    _, hero = _hero("The Sunken Corridor", cellar_panel_opened=True, bell_quest_accepted=True)
    mid = location_arrival_atmosphere(hero)
    assert "wet footprints" in mid.casefold()
    assert "mara" not in mid.casefold()

    hero.quest_flags["chapter_one_complete"] = True
    after = location_arrival_atmosphere(hero)
    assert "already walked" in after.casefold()
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "already walked" in facts


def test_vault_atmosphere_remembers_freed_captive():
    _, hero = _hero(
        "The Vault of Echoes",
        vault_unlocked=True,
        mc_freed_prisoner=True,
    )
    line = location_arrival_atmosphere(hero)
    assert "empty shackles" in line.casefold()
    assert "captive" in line.casefold()
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "empty shackles" in facts


def test_crypt_atmosphere_after_sarcophagus_inspect():
    _, hero = _hero("The Forgotten Crypt")
    before = location_arrival_atmosphere(hero)
    assert "burial rite gone wrong" in before.casefold()

    hero.quest_flags["crypt_sarcophagus_inspected"] = True
    after = location_arrival_atmosphere(hero)
    assert "echo shard" in after.casefold()
    assert "wards" in after.casefold()
    assert "burial rite gone wrong" not in after.casefold()
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "echo shard" in facts
    assert "wards" in facts
    objects = package.get("objects") or []
    sarcophagus = next(obj for obj in objects if obj.get("object_id") == "crypt_sarcophagus")
    assert sarcophagus.get("state") == "warded"


def test_crypt_return_after_relic_claimed_empty_niche():
    _, hero = _hero(
        "The Forgotten Crypt",
        crypt_sarcophagus_inspected=True,
        crypt_relic_claimed=True,
    )
    hero.inventory.append("Echo shard")
    line = location_arrival_atmosphere(hero)
    assert "empty niche" in line.casefold() or "already" in line.casefold()
    assert "burial rite gone wrong" not in line.casefold()
    package = build_scene_package(hero)
    facts = " ".join(package.get("description_facts") or []).casefold()
    assert "already in your pack" in facts
    objects = package.get("objects") or []
    sarcophagus = next(obj for obj in objects if obj.get("object_id") == "crypt_sarcophagus")
    assert sarcophagus.get("state") == "claimed"


def test_return_travel_narrates_inspected_crypt():
    game, hero = _hero(
        "The Vault of Echoes",
        crypt_sarcophagus_inspected=True,
        vault_unlocked=True,
    )
    hero.visited_locations = ["The Vault of Echoes", "The Forgotten Crypt"]
    result, _ = game._travel(hero, "travel to The Forgotten Crypt")
    assert result.state_changed
    assert hero.location == "The Forgotten Crypt"
    assert any("echo shard" in line.casefold() for line in result.events)
    assert not any("burial rite gone wrong" in line.casefold() for line in result.events)


def test_crypt_survey_after_inspect_does_not_claim_untouched():
    from app.engine.discoveries import clue_flag, exhausted_revisit_guidance, location_slug, track_flag

    _, hero = _hero(
        "The Forgotten Crypt",
        crypt_sarcophagus_inspected=True,
    )
    slug = location_slug("The Forgotten Crypt")
    hero.quest_flags[track_flag(slug)] = True
    hero.quest_flags[clue_flag(slug)] = True
    text = exhausted_revisit_guidance(hero).casefold()
    assert "wards" in text or "study" in text
    assert "still waits for a careful investigation" not in text


def test_atmosphere_before_silt_naming_points_at_maras_deeper_pulse():
    flags = dict(
        chapter_one_complete=True,
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
    )
    _, corridor = _hero("The Sunken Corridor", **flags)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "deeper pulse" in corridor_line.casefold()
    assert "mara" in corridor_line.casefold()
    assert "chapter's question" not in corridor_line.casefold()
    assert "already walked" not in corridor_line.casefold()

    _, shrine = _hero("The Shrine of the Forgotten", **flags)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "deeper pulse" in shrine_line.casefold()
    assert "warning died" not in shrine_line.casefold()

    _, market = _hero("The Goblin Market", **flags)
    market_line = location_arrival_atmosphere(market)
    assert "deeper pulse" in market_line.casefold()
    assert "scavengers whisper" not in market_line.casefold()

    _, crypt = _hero("The Forgotten Crypt", **flags)
    crypt_line = location_arrival_atmosphere(crypt)
    assert "deeper pulse" in crypt_line.casefold()
    assert "mara" in crypt_line.casefold()
    assert "binding rope" in crypt_line.casefold()

    _, river = _hero("The Underground River", **flags)
    river_line = location_arrival_atmosphere(river)
    assert "deeper pulse" in river_line.casefold()
    assert "mara" in river_line.casefold()
    assert "back toward caldus" not in river_line.casefold()

    corridor.quest_flags["waterway_silt_heart_named"] = True
    named = location_arrival_atmosphere(corridor)
    assert "mara named the silt-heart" in named.casefold()
    assert "can still name" not in named.casefold()
    river.quest_flags["waterway_silt_heart_named"] = True
    named_river = location_arrival_atmosphere(river)
    assert "still hears a deeper pulse" not in named_river.casefold()
    assert "can still name" not in named_river.casefold()


def test_silt_heart_continuation_replaces_stale_chapter_question_atmosphere():
    _, corridor = _hero(
        "The Sunken Corridor",
        chapter_one_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
    )
    settled = location_arrival_atmosphere(corridor)
    assert "silt-heart is still" in settled.casefold()
    assert "chapter's question" not in settled.casefold()
    assert "already walked" not in settled.casefold()

    corridor.quest_flags["waterway_river_ledger_closed"] = True
    corridor.quest_flags["waterway_pilgrim_watch_named"] = True
    watch = location_arrival_atmosphere(corridor)
    assert "pilgrim watch" in watch.casefold()
    assert "chapter's question" not in watch.casefold()

    _, shrine = _hero(
        "The Shrine of the Forgotten",
        chapter_one_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
    )
    open_ledger = location_arrival_atmosphere(shrine)
    assert "river ledger open" in open_ledger.casefold()
    assert "warning died" not in open_ledger.casefold()


def test_atmosphere_after_ferry_report_names_the_quiet_watch():
    flags = dict(
        chapter_one_complete=True,
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
    )
    _, shrine = _hero("The Shrine of the Forgotten", **flags)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "honest watch" in shrine_line.casefold()
    assert "warning died" not in shrine_line.casefold()

    _, corridor = _hero("The Sunken Corridor", **flags)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "quiet ferry" in corridor_line.casefold()
    assert "kobold claws scratch" not in corridor_line.casefold()

    _, market = _hero("The Goblin Market", **flags)
    market_line = location_arrival_atmosphere(market)
    assert "claw rumor lost its heat" in market_line.casefold()
    assert "still fear claws" not in market_line.casefold()


def test_atmosphere_after_ferry_watch_names_the_remaining_hawker_and_closed_road():
    base = dict(
        chapter_one_complete=True,
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
    )
    _, shrine = _hero("The Shrine of the Forgotten", **base)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "hawker" in shrine_line.casefold()
    assert "warning died" not in shrine_line.casefold()

    _, corridor = _hero("The Sunken Corridor", **base)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "hawker" in corridor_line.casefold()
    assert "kobold claws scratch" not in corridor_line.casefold()

    _, market = _hero("The Goblin Market", **base)
    market_line = location_arrival_atmosphere(market)
    assert "rumor tax" in market_line.casefold()

    invent_flags = dict(base, waterway_ferry_rumormonger_stung=True)
    _, shrine = _hero("The Shrine of the Forgotten", **invent_flags)
    assert "honest scheme" in location_arrival_atmosphere(shrine).casefold()
    _, market = _hero("The Goblin Market", **invent_flags)
    assert "brass chalk ghosts" in location_arrival_atmosphere(market).casefold()

    closed_flags = dict(invent_flags, waterway_brass_invent_scheme_done=True)
    _, shrine = _hero("The Shrine of the Forgotten", **closed_flags)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "brass road closed" in shrine_line.casefold()
    assert "warning died" not in shrine_line.casefold()

    _, corridor = _hero("The Sunken Corridor", **closed_flags)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "empty ferry chains" in corridor_line.casefold()
    assert "kobold claws scratch" not in corridor_line.casefold()

    _, market = _hero("The Goblin Market", **closed_flags)
    assert "brass road is closed" in location_arrival_atmosphere(market).casefold()

    _, river = _hero("The Underground River", **closed_flags)
    river_line = location_arrival_atmosphere(river)
    assert "closed road" in river_line.casefold()
    assert "already quit" in river_line.casefold()

    leftover_partial = dict(
        closed_flags,
        waterway_pilgrim_fear_named=True,
        waterway_post_brass_buyers_read=True,
    )
    _, shrine = _hero("The Shrine of the Forgotten", **leftover_partial)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "still wants a leftover gossip case" in shrine_line.casefold()
    assert "empty ferry chains" not in shrine_line.casefold()

    leftover_flags = dict(leftover_partial, waterway_post_brass_fence_cased=True)
    _, shrine = _hero("The Shrine of the Forgotten", **leftover_flags)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "snapped ferry lantern" in shrine_line.casefold()
    assert "still wants a buyer search" not in shrine_line.casefold()

    _, river = _hero("The Underground River", **leftover_flags)
    river_line = location_arrival_atmosphere(river)
    assert "snapped lantern hook" in river_line.casefold()
    assert "search still names" not in river_line.casefold()

    _, crypt = _hero("The Forgotten Crypt", **leftover_flags)
    crypt_line = location_arrival_atmosphere(crypt)
    assert "brass road is closed" in crypt_line.casefold()
    assert "not binding rope" not in crypt_line.casefold()

    hung_flags = dict(leftover_flags, waterway_ferry_lantern_hung=True)
    _, corridor = _hero("The Sunken Corridor", **hung_flags)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "quiet ferry lantern" in corridor_line.casefold()
    assert "empty ferry chains after the brass road closed" not in corridor_line.casefold()

    _, market = _hero("The Goblin Market", **hung_flags)
    market_line = location_arrival_atmosphere(market)
    assert "quiet ferry lantern" in market_line.casefold()
    assert "leftover chalk ghosts" not in market_line.casefold()

    _, crypt = _hero("The Forgotten Crypt", **hung_flags)
    crypt_line = location_arrival_atmosphere(crypt)
    assert "quiet ferry lantern" in crypt_line.casefold()
    assert "leftover pilgrim fear" not in crypt_line.casefold()


def test_atmosphere_after_gossip_seal_names_the_ferry_breach():
    flags = dict(
        chapter_one_complete=True,
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
    )
    _, shrine = _hero("The Shrine of the Forgotten", **flags)
    shrine_line = location_arrival_atmosphere(shrine)
    assert "ferry stones" in shrine_line.casefold()
    assert "warning died" not in shrine_line.casefold()

    _, market = _hero("The Goblin Market", **flags)
    market_line = location_arrival_atmosphere(market)
    assert "ferry pilgrims" in market_line.casefold()
    assert "haunt you broke in steel" not in market_line.casefold()

    _, corridor = _hero("The Sunken Corridor", **flags)
    corridor_line = location_arrival_atmosphere(corridor)
    assert "kobold claws" in corridor_line.casefold()
    assert "nib's fence" not in corridor_line.casefold()

    _, river = _hero("The Underground River", **flags)
    river_line = location_arrival_atmosphere(river)
    assert "kobold claws" in river_line.casefold()
    assert "green hand gossip" not in river_line.casefold()


def test_market_atmosphere_after_pilgrim_watch_names_fence_rumors():
    _, hero = _hero(
        "The Goblin Market",
        chapter_one_complete=True,
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_fought=True,
        silt_heart_echo_settled=True,
        silt_heart_echo_steel=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
    )
    line = location_arrival_atmosphere(hero)
    assert "wet brass rumors" in line.casefold()
    assert "haunt you broke in steel" not in line.casefold()


def test_return_travel_narrates_post_chapter_corridor():
    game, hero = _hero(
        "The Whispering Cellar",
        cellar_panel_opened=True,
        chapter_one_complete=True,
    )
    hero.visited_locations = ["The Whispering Cellar", "The Sunken Corridor"]
    result, _ = game._travel(hero, "travel to The Sunken Corridor")
    assert result.state_changed
    assert hero.location == "The Sunken Corridor"
    assert any("already walked" in line.casefold() for line in result.events)


def test_river_atmosphere_distinguishes_crossing_methods_and_failure():
    cases = (
        ("river_chain_secured", "chain you secured"),
        ("river_acrobatics_crossed", "found your footing"),
        ("river_shard_parted", "echo shard"),
        ("river_acrobatics_slipped", "where you slipped"),
    )
    for flag, expected in cases:
        _, hero = _hero("The Underground River", **{flag: True})
        before = dict(hero.quest_flags)
        assert expected in location_arrival_atmosphere(hero).casefold()
        assert expected in " ".join(build_scene_package(hero)["description_facts"]).casefold()
        assert hero.quest_flags == before


def test_successful_river_crossing_takes_priority_over_old_failure():
    _, hero = _hero("The Underground River", river_acrobatics_slipped=True, river_chain_secured=True)
    line = location_arrival_atmosphere(hero).casefold()
    assert "chain you secured" in line
    assert "out of reach" not in line


def test_crypt_claimed_but_spent_relic_does_not_reappear_in_description():
    _, hero = _hero(
        "The Forgotten Crypt",
        crypt_sarcophagus_inspected=True,
        crypt_relic_claimed=True,
        warden_bell_weakness=True,
    )
    before = (list(hero.inventory), dict(hero.quest_flags))
    assert "no longer in your pack" in location_arrival_atmosphere(hero)
    facts = " ".join(build_scene_package(hero)["description_facts"]).casefold()
    assert "no longer in your pack" in facts
    assert "already in your pack" not in facts
    assert "take the echo shard to the vault bells" not in facts
    assert before == (hero.inventory, hero.quest_flags)


def test_completed_chapter_does_not_complete_unclaimed_crypt_relic():
    _, hero = _hero("The Forgotten Crypt", chapter_one_complete=True)
    assert "burial rite gone wrong" in location_arrival_atmosphere(hero)
    hero.quest_flags["crypt_sarcophagus_inspected"] = True
    assert "study them before you take it" in location_arrival_atmosphere(hero)
    package = build_scene_package(hero)
    assert any(row["interaction_id"] == "crypt.investigate_relic" for row in package["interactions"])
