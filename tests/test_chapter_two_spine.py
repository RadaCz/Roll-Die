"""Chapter Two spine — post–Echo Ward main quest must not go empty before river ledger closes."""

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
    assert main_quest_step_id(flags) is None