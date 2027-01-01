"""River ledger close + pilgrim watch after silt-heart — forward campaign pull."""

from app.engine.service import GameEngine
from app.engine.quests import chapter_one_objective_overlay
from app.engine.waterway_silt_coda import (
    FLAG_LEDGER_CLOSED,
    FLAG_PILGRIM_WATCH_COMPLETE,
    try_close_waterway_ledger_at_caldus,
    try_hear_waterway_market_fence_line_at_nib,
    try_pilgrim_watch_patrol,
    try_seal_waterway_gossip_at_caldus,
)


def _post_silt_hero(**extra):
    game = GameEngine()
    hero = game.create_character(1, "Vela", "halfling", "rogue")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
            "silt_heart_echo_quiet": True,
        }
    )
    hero.quest_flags.update(extra)
    return game, hero


def test_caldus_closes_river_ledger_after_silt():
    game, hero = _post_silt_hero()
    hero.location = "The Shrine of the Forgotten"
    result, _ = try_close_waterway_ledger_at_caldus(
        game, hero, "talk to Caldus about the silt-heart stilled"
    )
    assert result is not None
    assert hero.quest_flags.get(FLAG_LEDGER_CLOSED)
    assert hero.quest_flags.get("waterway_pilgrim_watch_named")
    assert "You gain 60 XP" in " ".join(result.events)


def test_caldus_closes_river_ledger_from_common_czech_report():
    game, hero = _post_silt_hero()
    hero.location = "The Shrine of the Forgotten"
    result, _ = try_close_waterway_ledger_at_caldus(
        game, hero, "řeknu Caldusovi, že siltové srdce utichlo"
    )
    assert result is not None
    assert hero.quest_flags.get(FLAG_LEDGER_CLOSED)
    assert hero.quest_flags.get("waterway_pilgrim_watch_named")


def test_nib_hears_common_czech_market_fence_report():
    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
    )
    hero.location = "The Goblin Market"
    result = try_hear_waterway_market_fence_line_at_nib(
        hero, "řeknu Nibovi, co se šeptá o poutnících"
    )
    assert result is not None
    assert hero.quest_flags.get("waterway_market_fence_line_heard")


def test_caldus_seals_market_gossip_from_common_czech_report():
    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
    )
    hero.location = "The Shrine of the Forgotten"
    result = try_seal_waterway_gossip_at_caldus(
        hero, "řeknu Caldusovi, aby zapečetil tržní drby mokrou mosaznou křídou"
    )
    assert result is not None
    assert hero.quest_flags.get("waterway_market_gossip_sealed")


def test_pilgrim_watch_after_ledger_close():
    game, hero = _post_silt_hero(waterway_river_ledger_closed=True, waterway_pilgrim_watch_named=True)
    hero.location = "The Sunken Corridor"
    hero.abilities = dict(hero.abilities or {})
    hero.abilities["wisdom"] = 18
    result = try_pilgrim_watch_patrol(game, hero, "walk the pilgrim watch in the corridor")
    assert result is not None
    assert hero.quest_flags.get(FLAG_PILGRIM_WATCH_COMPLETE)
    assert any("Survival check" in line for line in result.events)


def test_green_hand_router_returns_pilgrim_watch_tuple():
    from app.engine.green_hand_arc import try_green_hand_arc

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
    )
    hero.location = "The Sunken Corridor"
    routed = try_green_hand_arc(game, hero, "walk the pilgrim watch in the corridor", None)
    assert routed is not None
    result, monster = routed
    assert result is not None
    assert hero.quest_flags.get(FLAG_PILGRIM_WATCH_COMPLETE)


def test_objective_chain_after_silt_settle():
    _game, hero = _post_silt_hero()
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Tell Caldus the silt-heart stilled"

    hero.quest_flags["waterway_river_ledger_closed"] = True
    hero.quest_flags["waterway_pilgrim_watch_named"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Walk the pilgrim watch"

    hero.quest_flags["waterway_pilgrim_watch_complete"] = True
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Hear the market fence line"


def test_resolve_action_hush_beats_stale_bandit_ledger_bargain():
    """Router must not let early nib_ledger_bargain swallow post-coda hush chips."""
    from app.engine.srd_chapter_one_facts import BANDIT_SHRINE_EVIDENCE_FLAG
    from app.engine.waterway_silt_coda import FLAG_HUSH_COLLECTED

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        **{BANDIT_SHRINE_EVIDENCE_FLAG: True},
    )
    hero.location = "The Goblin Market"
    hero.inventory.extend(["Shrine goods ledger", "healing potion"])
    result, _ = game.resolve_action(
        hero, "talk to Nib about the Soft Ledger hush", None
    )
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_HUSH_COLLECTED)
    assert not any("spread the Shrine goods ledger" in line for line in result.events)


def test_collect_silt_hush_via_nib_talk():
    from app.engine.npc_interactions import resolve_npc_talk
    from app.engine.waterway_silt_coda import (
        FLAG_HUSH_COLLECTED,
        try_collect_silt_market_hush_at_nib,
    )

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_named=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
    )
    hero.location = "The Goblin Market"
    hero.inventory.append("healing potion")
    result = try_collect_silt_market_hush_at_nib(
        hero, "talk to Nib about the Soft Ledger hush", level_up=game._level_up
    )
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_HUSH_COLLECTED)
    assert any("hush" in line.casefold() for line in result.events)

    routed = resolve_npc_talk(
        hero,
        "talk to Nib about the market fence line",
        "nib",
        level_up=game._level_up,
    )
    assert routed.state_changed
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Recover Nib's wet brass chalk"


def test_hear_fence_line_after_hush_collected():
    from app.engine.waterway_silt_coda import (
        FLAG_FENCE_HEARD,
        FLAG_HUSH_COLLECTED,
        try_hear_waterway_market_fence_line_at_nib,
    )

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
    )
    hero.location = "The Goblin Market"
    assert hero.quest_flags.get(FLAG_HUSH_COLLECTED)
    result = try_hear_waterway_market_fence_line_at_nib(
        hero, "talk to Nib about the market fence line", level_up=game._level_up
    )
    assert result is not None and hero.quest_flags.get(FLAG_FENCE_HEARD)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Recover Nib's wet brass chalk"


def test_fence_chalk_cleric_guidance_chip_casts_before_check(monkeypatch):
    from app.engine.spells import spell_is_castable
    from app.engine.waterway_silt_coda import FLAG_CHALK_SECURED, try_search_waterway_fence_chalk

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
    )
    hero = game.create_character(1, "Pulse", "human", "cleric")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
            "silt_heart_echo_quiet": True,
            "waterway_river_ledger_closed": True,
            "waterway_pilgrim_watch_complete": True,
            "soft_ledger_silt_crossing_hush": True,
            "soft_ledger_silt_market_hush_collected": True,
            "waterway_market_fence_line_heard": True,
        }
    )
    hero.location = "The Goblin Market"
    assert spell_is_castable(hero, "Guidance")

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, " (+1 Guidance)"

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    result = try_search_waterway_fence_chalk(
        game, hero, "search the fence board for wet brass chalk with Guidance"
    )
    assert result is not None
    joined = " ".join(result.events)
    assert "Guidance" in joined
    assert hero.quest_flags.get(FLAG_CHALK_SECURED)


def test_fence_chalk_guidance_uses_shared_cast_and_consumes():
    from dataclasses import asdict

    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state
    from app.engine.spells import spell_is_castable
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk

    game, _unused = _chalk_ready_hero(green_hand_toll_persuaded=True)
    hero = game.create_character(1, "Pulse", "human", "cleric")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
            "silt_heart_echo_quiet": True,
            "waterway_river_ledger_closed": True,
            "waterway_pilgrim_watch_complete": True,
            "soft_ledger_silt_crossing_hush": True,
            "soft_ledger_silt_market_hush_collected": True,
            "waterway_market_fence_line_heard": True,
            "green_hand_toll_persuaded": True,
        }
    )
    hero.location = "The Goblin Market"
    hero.inventory = [
        item for item in (hero.inventory or []) if "thieves" not in str(item).casefold()
    ]
    from app.engine.equipment import sync_item_instances

    sync_item_instances(hero)
    assert spell_is_castable(hero, "Guidance")
    result = try_search_waterway_fence_chalk(
        game, hero, "search the fence board for wet brass chalk with Guidance"
    )
    assert result is not None
    joined = " ".join(result.events)
    assert "Guidance" in joined
    assert "Guidance +" in joined
    assert joined.index("Guidance") < joined.index("Investigation check")
    assert result.spell_facts.get("spell_name") == "Guidance"
    assert not hero.concentration_effect
    leftover = game.skill_check(hero, "Investigation", 10)
    assert "Guidance +" not in leftover[2]
    payload = encode_character_state(asdict(hero))
    reloaded = load_character_state(decode_character_state(payload))
    assert not reloaded.concentration_effect
    assert reloaded.concentration_bonus == 0


def test_fence_chalk_search_and_gossip_seal_objectives(monkeypatch):
    from app.engine.waterway_silt_coda import (
        FLAG_CHALK_SECURED,
        FLAG_GOSSIP_SEALED,
        try_search_waterway_fence_chalk,
        try_seal_waterway_gossip_at_caldus,
    )

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
    )
    hero.location = "The Goblin Market"
    hero.inventory.append("thieves' tools")

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    result = try_search_waterway_fence_chalk(
        game, hero, "pick the fence board for wet brass chalk with thieves' tools"
    )
    assert result is not None and hero.quest_flags.get(FLAG_CHALK_SECURED)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Seal the market gossip with Caldus"

    hero.location = "The Shrine of the Forgotten"
    seal = try_seal_waterway_gossip_at_caldus(
        hero,
        "tell Caldus to seal the market gossip with the wet brass chalk",
        engine=game,
    )
    assert seal is not None and hero.quest_flags.get(FLAG_GOSSIP_SEALED)
    assert hero.quest_flags.get("waterway_silt_breach_known")
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Scout the ferry silt breach"


def _chalk_ready_hero(**extra):
    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
        **extra,
    )
    hero.location = "The Goblin Market"
    hero.inventory = [
        item for item in (hero.inventory or []) if "thieves" not in str(item).casefold()
    ]
    from app.engine.equipment import sync_item_instances

    sync_item_instances(hero)
    return game, hero


def test_fence_chalk_dc_differs_for_persuade_and_intimidate():
    from app.engine.waterway_silt_coda import fence_chalk_dc

    trusted = {
        "green_hand_toll_persuaded": True,
        "silt_heart_echo_quiet": True,
        "soft_ledger_silt_crossing_hush": True,
        "waterway_pilgrim_watch_complete": True,
    }
    frightened = {
        **trusted,
        "green_hand_toll_intimidated": True,
    }
    assert fence_chalk_dc(trusted, "investigation") == 9
    assert fence_chalk_dc(frightened, "investigation") == 11
    assert fence_chalk_dc(trusted, "investigation", showing_mark=True) == 8


def test_preferred_fence_chalk_chip_text_is_neutral_for_all_classes():
    from app.engine.waterway_silt_coda import preferred_waterway_fence_chalk_action

    game = GameEngine()
    rogue = game.create_character(1, "R", "human", "rogue")
    fighter = game.create_character(2, "F", "human", "fighter")
    cleric = game.create_character(3, "C", "human", "cleric")
    cleric.known_spells = ["Guidance"]
    neutral = "search the loose fence board for wet brass chalk"
    assert preferred_waterway_fence_chalk_action(rogue) == neutral
    assert preferred_waterway_fence_chalk_action(fighter) == neutral
    assert preferred_waterway_fence_chalk_action(cleric) == neutral


def test_fence_chalk_generic_search_does_not_auto_use_thieves_tools(monkeypatch):
    """Carrying tools must not force the thieves'-tools approach without explicit wording."""
    from app.engine.cellar_passage import carries_thieves_tools
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk

    seen: dict[str, object] = {}

    def _capture(self, character, skill, dc):
        from types import SimpleNamespace

        seen["skill"] = skill
        seen["dc"] = dc
        return SimpleNamespace(total=20), True, ""

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
    )
    hero.location = "The Goblin Market"
    assert carries_thieves_tools(hero)
    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    result = try_search_waterway_fence_chalk(
        game, hero, "search the loose fence board for wet brass chalk"
    )
    assert result is not None
    assert seen["skill"] == "Investigation"
    # Post-coda quiet + pilgrim modifiers pull Investigation DC 12 down to 10; thieves'-tools would be 8.
    assert seen["dc"] == 10

    game2, hero2 = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
    )
    hero2.location = "The Goblin Market"
    seen.clear()
    monkeypatch.setattr(game2, "skill_check", _capture.__get__(game2, GameEngine))
    try_search_waterway_fence_chalk(
        game2,
        hero2,
        "pick the fence board for wet brass chalk with thieves' tools",
    )
    assert seen["skill"] == "Investigation"
    assert seen["dc"] == 8


def test_fence_chalk_explicit_force_uses_athletics_for_any_class(monkeypatch):
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk

    seen: dict[str, object] = {}

    def _capture(self, character, skill, dc):
        from types import SimpleNamespace

        seen["skill"] = skill
        return SimpleNamespace(total=20), True, ""

    game, hero = _post_silt_hero(
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_crossing_hush=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
    )
    hero.character_class = "wizard"
    hero.location = "The Goblin Market"
    hero.inventory = [item for item in hero.inventory if "thieves" not in item.casefold()]
    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))

    result = try_search_waterway_fence_chalk(
        game, hero, "force open the fence board for wet brass chalk"
    )

    assert result is not None
    assert seen["skill"] == "Athletics"


def test_fence_chalk_search_uses_landing_dc_and_courier_mark(monkeypatch):
    from app.engine.green_hand_arc import COURIER_MARK_ITEM
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk
    from dataclasses import asdict

    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state

    seen: dict[str, int] = {}

    def _capture(self, character, skill, dc):
        from types import SimpleNamespace

        seen["dc"] = dc
        seen["skill"] = skill
        return SimpleNamespace(total=20), True, ""

    game, trusted = _chalk_ready_hero(green_hand_toll_persuaded=True)
    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    result = try_search_waterway_fence_chalk(
        game, trusted, "search the loose fence board for wet brass chalk"
    )
    assert result is not None
    assert seen["dc"] == 9
    assert "Quiet landing trust" in " ".join(result.events)

    game, frightened = _chalk_ready_hero(
        green_hand_toll_persuaded=True,
        green_hand_toll_intimidated=True,
    )
    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    scared = try_search_waterway_fence_chalk(
        game, frightened, "search the loose fence board for wet brass chalk"
    )
    assert scared is not None
    assert seen["dc"] == 11
    assert "landing steel" in " ".join(scared.events)

    game, marked = _chalk_ready_hero(green_hand_toll_persuaded=True)
    marked.inventory.append(COURIER_MARK_ITEM)
    from app.engine.equipment import sync_item_instances

    sync_item_instances(marked)
    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    shown = try_search_waterway_fence_chalk(
        game,
        marked,
        "show the courier mark and search the fence board for wet brass chalk",
    )
    assert shown is not None
    assert seen["dc"] == 8
    assert "courier mark" in " ".join(shown.events).casefold()

    payload = encode_character_state(asdict(marked))
    reloaded = load_character_state(decode_character_state(payload))
    assert reloaded.quest_flags.get("waterway_fence_chalk_secured")
    assert any(COURIER_MARK_ITEM.casefold() in item.casefold() for item in reloaded.inventory)


def test_empty_courier_mark_claim_does_not_search_fence():
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk

    game, hero = _chalk_ready_hero(green_hand_toll_persuaded=True)
    hp_before = hero.hp
    result = try_search_waterway_fence_chalk(
        game,
        hero,
        "show the courier mark and search the fence board for wet brass chalk",
    )
    assert result is not None
    assert result.action_rejected
    assert not result.state_changed
    assert hero.hp == hp_before
    assert not hero.quest_flags.get("waterway_fence_chalk_secured")


def test_fence_chalk_miss_still_costs_hp_and_keeps_board_open(monkeypatch):
    from app.engine.waterway_silt_coda import try_search_waterway_fence_chalk

    game, hero = _chalk_ready_hero(green_hand_toll_intimidated=True)

    def _always_fail(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=1), False, ""

    monkeypatch.setattr(game, "skill_check", _always_fail.__get__(game, GameEngine))
    hp_before = hero.hp
    result = try_search_waterway_fence_chalk(
        game, hero, "search the loose fence board for wet brass chalk"
    )
    assert result is not None and result.state_changed
    assert hero.hp == hp_before - 1
    assert not hero.quest_flags.get("waterway_fence_chalk_secured")
