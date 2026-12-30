"""Chapter Two spine — post–Echo Ward main quest stays open through the river continuation."""

from app.engine.quests import main_quest_step_id, quest_step_is_open


def _post_echo_flags() -> dict:
    return {
        "chapter_one_complete": True,
        "caldus_warden_victory_reported": True,
        "green_hand_quest_accepted": True,
        "green_hand_quest_complete": True,
        "green_hand_courier_met": True,
        "green_hand_north_yard_known": True,
        "green_hand_adventure_complete": True,
        "broken_moon_wharf_complete": True,
        "green_hand_camp_fallout_complete": True,
        "river_brass_scavenge_complete": True,
        "green_hand_coda_ready": True,
        "green_hand_campaign_complete": True,
        "echo_ward_quest_accepted": True,
        "echo_ward_complete": True,
    }


def test_main_quest_opens_pilgrim_epilogue_after_echo_ward():
    flags = _post_echo_flags()
    assert main_quest_step_id(flags) == "chapter_two_pilgrim_epilogue"
    assert quest_step_is_open("chapter_two_pilgrim_epilogue", flags)


def test_main_quest_closes_after_river_ledger():
    flags = _post_echo_flags()
    flags["waterway_river_ledger_closed"] = True
    assert main_quest_step_id(flags) == "chapter_two_pilgrim_epilogue"
    assert quest_step_is_open("chapter_two_pilgrim_epilogue", flags)


def test_main_quest_closes_only_after_the_existing_ferry_lantern_arc():
    flags = _post_echo_flags()
    flags.update(
        {
            "waterway_river_ledger_closed": True,
            "silt_heart_echo_settled": True,
            "waterway_market_gossip_sealed": True,
            "waterway_silt_breach_complete": True,
            "waterway_ferry_quiet_standing_acknowledged": True,
            "waterway_ferry_rumormonger_stung": True,
            "waterway_brass_invent_scheme_done": True,
            "waterway_pilgrim_fear_named": True,
            "waterway_post_brass_fence_cased": True,
            "waterway_post_brass_buyers_read": True,
            "waterway_ferry_lantern_hung": True,
        }
    )
    assert main_quest_step_id(flags) is None
    assert not quest_step_is_open("chapter_two_pilgrim_epilogue", flags)
