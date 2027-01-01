"""Ferry silt breach — linked adventure after market gossip is sealed."""

import pytest

from app.engine.quests import chapter_one_objective_overlay
from app.engine.service import GameEngine
from app.engine.waterway_silt_breach import (
    FLAG_BREACH_COMPLETE,
    FLAG_BREACH_FIGHT_ENGAGED,
    FLAG_BREACH_FOUGHT,
    FLAG_BREACH_HUSHED,
    FLAG_BREACH_KNOWN,
    FLAG_BREACH_REPORTED,
    FLAG_BREACH_SCOUTED,
    CORRIDOR,
    FLAG_FERRY_STANDING,
    FLAG_GOSSIP_SEALED,
    FLAG_INVENT_SCHEME_DONE,
    FLAG_PILGRIM_FEAR_NAMED,
    FLAG_POST_BRASS_BUYERS_READ,
    FLAG_POST_BRASS_FENCE_CASED,
    FLAG_RUMORMONGER_STUNG,
    MARKET,
    RIVER,
    try_post_brass_creative_intent,
    try_hush_silt_breach,
    INVENT_SCHEME_GP,
    STING_GP,
    try_invent_post_brass_scheme,
    try_mara_brief_silt_breach,
    try_name_silt_breach_at_caldus,
    try_quiet_ferry_standing,
    try_report_silt_breach_at_caldus,
    try_sting_ferry_rumormonger,
    scout_breach_dc,
    scout_breach_skill,
    try_scout_silt_breach,
    try_waterway_silt_breach_arc,
)
from app.engine.waterway_silt_coda import try_seal_waterway_gossip_at_caldus
from app.engine.waterway_silt_coda import (
    FLAG_CHALK_SECURED,
    try_search_waterway_fence_chalk,
)


def _post_gossip_hero(**extra):
    game = GameEngine()
    hero = game.create_character(1, "Vela", "halfling", "rogue")
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "echo_ward_silenced": True,
            "silt_heart_echo_settled": True,
            "waterway_river_ledger_closed": True,
            "waterway_pilgrim_watch_complete": True,
            "soft_ledger_silt_market_hush_collected": True,
            "waterway_market_fence_line_heard": True,
            FLAG_CHALK_SECURED: True,
            FLAG_GOSSIP_SEALED: True,
        }
    )
    hero.quest_flags.update(extra)
    return game, hero


def test_seal_sets_breach_known_and_objective(monkeypatch):
    from app.engine.waterway_silt_coda import FLAG_GOSSIP_SEALED as SEALED

    game, hero = _post_gossip_hero()
    hero.quest_flags.pop(FLAG_GOSSIP_SEALED, None)
    hero.quest_flags.pop(FLAG_BREACH_KNOWN, None)
    hero.location = "The Shrine of the Forgotten"
    seal = try_seal_waterway_gossip_at_caldus(
        hero,
        "tell Caldus to seal the market gossip with the wet brass chalk",
        engine=game,
    )
    assert seal is not None and hero.quest_flags.get(SEALED)
    assert hero.quest_flags.get(FLAG_BREACH_KNOWN)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Scout the ferry silt breach"


def test_retroactive_caldus_naming_for_legacy_saves():
    _game, hero = _post_gossip_hero()
    hero.location = "The Shrine of the Forgotten"
    named = try_name_silt_breach_at_caldus(
        hero, "ask Caldus about the kobold threat under the ferry"
    )
    assert named is not None and hero.quest_flags.get(FLAG_BREACH_KNOWN)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Scout the ferry silt breach"


@pytest.mark.parametrize(
    "action",
    [
        "řeknu Caldusovi o hrozbě pod přívozem",
        "zeptám se Calduse, co probudilo pod přívozem",
        "promluvím s Caldusem o koboldích drápech u přívozu",
    ],
)
def test_caldus_naming_accepts_common_czech_ferry_threat_reports(action):
    _game, hero = _post_gossip_hero()
    hero.location = "The Shrine of the Forgotten"
    named = try_name_silt_breach_at_caldus(hero, action)
    assert named is not None and hero.quest_flags.get(FLAG_BREACH_KNOWN)
    assert "Scout the breach" in named.events[1]


def test_bargain_chip_hidden_after_silt_deal_failed():
    from app.director.green_hand_catalog import river_brass_interactions
    from app.director.preconditions import preconditions_met

    def _survey_ix(loc, exhausted=False):
        return {
            "interaction_id": f"explore.survey.{loc}",
            "label": "Survey the area",
            "category": "explore_survey",
            "suggested_action_text": f"search {loc}",
        }

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        waterway_silt_breach_deal_failed=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    hero.location = "The Underground River"
    interactions = river_brass_interactions(hero, survey_ix=_survey_ix)
    visible = [
        row
        for row in interactions
        if preconditions_met(hero, row.get("preconditions") or {})
    ]
    ids = {row["interaction_id"] for row in visible}
    assert "river.bargain_silt_breach" not in ids
    assert "river.pay_silt_breach" in ids


def test_bargain_and_hush_chips_follow_echo_silt_outcome():
    from app.director.green_hand_catalog import river_brass_interactions
    from app.director.preconditions import preconditions_met

    def _survey_ix(loc, exhausted=False):
        return {
            "interaction_id": f"explore.survey.{loc}",
            "label": "Survey the area",
            "category": "explore_survey",
            "suggested_action_text": f"search {loc}",
        }

    def _visible_ids(extra):
        game, hero = _post_gossip_hero(
            waterway_silt_breach_known=True,
            waterway_silt_breach_scouted=True,
            river_brass_scavenge_known=True,
            river_brass_scavenge_complete=True,
            **extra,
        )
        hero.quest_flags.update(extra)
        hero.location = "The Underground River"
        interactions = river_brass_interactions(hero, survey_ix=_survey_ix)
        visible = [
            row
            for row in interactions
            if preconditions_met(hero, row.get("preconditions") or {})
        ]
        return {row["interaction_id"] for row in visible}

    silenced = _visible_ids({})
    assert "river.bargain_silt_breach" not in silenced
    assert "river.hush_silt_breach" in silenced

    bound = _visible_ids(
        {
            "echo_ward_silenced": False,
            "echo_ward_bound": True,
            "silt_heart_echo_memory": True,
        }
    )
    assert "river.bargain_silt_breach" in bound
    assert "river.ward_silt_breach" in bound

    steel = _visible_ids(
        {
            "echo_ward_silenced": False,
            "echo_ward_fought": True,
            "silt_heart_echo_steel": True,
        }
    )
    assert "river.hush_silt_breach" not in steel
    assert "river.fight_silt_breach" in steel


def test_scene_package_shows_ward_chip_for_bound_post_scout():
    from app.director.scene_package import build_scene_package

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags["echo_ward_bound"] = True
    hero.quest_flags["silt_heart_echo_memory"] = True
    hero.location = "The Underground River"
    pkg = build_scene_package(hero)
    ids = {ix.get("interaction_id") for ix in (pkg.get("interactions") or [])}
    assert "river.ward_silt_breach" in ids
    assert "river.bargain_silt_breach" in ids


def test_scene_package_explains_every_silt_breach_choice_before_commitment():
    from app.director.scene_package import build_scene_package

    _game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags["echo_ward_bound"] = True
    hero.quest_flags["silt_heart_echo_memory"] = True
    hero.location = "The Underground River"

    interactions = {
        row["interaction_id"]: row
        for row in (build_scene_package(hero) or {}).get("interactions", [])
    }
    for interaction_id in (
        "river.bargain_silt_breach",
        "river.pay_silt_breach",
        "river.ward_silt_breach",
        "river.hush_silt_breach",
        "river.fight_silt_breach",
    ):
        assert interactions[interaction_id].get("outcomes_summary"), interaction_id
    assert "7 gp" in interactions["river.bargain_silt_breach"]["outcomes_summary"]
    assert "14 gp" in interactions["river.pay_silt_breach"]["outcomes_summary"]
    assert "real kobold fight" in interactions["river.fight_silt_breach"]["outcomes_summary"]


def test_ward_silt_breach_religion_completes_without_coin(monkeypatch):
    from app.engine.waterway_silt_breach import (
        FLAG_BREACH_COMPLETE,
        FLAG_BREACH_WARDED,
        try_ward_silt_breach,
    )

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags["echo_ward_bound"] = True
    hero.quest_flags["silt_heart_echo_memory"] = True
    hero.inventory = ["Echo warning charm"]
    hero.location = "The Underground River"
    gold_before = int(hero.gold or 0)

    def _religion(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == "Religion"
        assert dc == 10
        return SimpleNamespace(total=19), True, ""

    monkeypatch.setattr(game, "skill_check", _religion.__get__(game, GameEngine))
    result = try_ward_silt_breach(
        game, hero, "bind the echo ward on the ferry silt breach"
    )
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_BREACH_WARDED)
    assert hero.quest_flags.get(FLAG_BREACH_COMPLETE)
    assert int(hero.gold or 0) > gold_before
    assert any("Religion check:" in line for line in result.events)


def test_typed_bargain_clarifies_when_echo_silenced():
    from app.engine.waterway_silt_breach import try_waterway_silt_breach_arc

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    hero.quest_flags["echo_ward_silenced"] = True
    hero.location = "The Underground River"
    result, monster = try_waterway_silt_breach_arc(
        game,
        hero,
        "negotiate with the kobolds about the silt breach",
        None,
    )
    assert monster is None
    assert result is not None and not result.state_changed
    joined = " ".join(result.events).casefold()
    assert "will not bargain" in joined
    assert "persuasion" not in joined


def test_typed_hush_clarifies_when_echo_steel():
    from app.engine.waterway_silt_breach import try_waterway_silt_breach_arc

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    hero.quest_flags["echo_ward_fought"] = True
    hero.quest_flags["silt_heart_echo_steel"] = True
    hero.location = "The Underground River"
    result, monster = try_waterway_silt_breach_arc(
        game,
        hero,
        "hush the kobold tunnel with stealth at the silt breach",
        None,
    )
    assert monster is None
    assert result is not None and not result.state_changed
    joined = " ".join(result.events).casefold()
    assert "steel already woke" in joined
    assert "stealth check" not in joined


def test_stealth_hush_not_misrouted_as_pay_quote(monkeypatch):
    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))

    hero.location = "The Underground River"
    result, _ = try_waterway_silt_breach_arc(
        game,
        hero,
        "hush the kobold tunnel with stealth at the silt breach",
        None,
    )
    assert result is not None
    assert hero.quest_flags.get(FLAG_BREACH_HUSHED) or hero.quest_flags.get(FLAG_BREACH_COMPLETE)
    assert not any("want" in line and "gp" in line for line in result.events)


def test_fight_chip_opens_story_combat_and_quells_on_victory():
    """Mini App fight chip (attack intent) must not one-shot a stray kobold without breach flags."""
    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    hero.location = "The Underground River"
    chip_text = "attack the kobolds at the silt breach"
    result, monster = game.resolve_action(hero, chip_text, None)
    assert monster is not None
    assert hero.in_combat
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_BREACH_FIGHT_ENGAGED)
    joined = " ".join(result.events).casefold()
    assert "no enemy is in front of you" not in joined
    assert monster is not None
    monster.hp = 0
    events: list[str] = []
    game._on_monster_killed_in_combat(hero, monster, events)
    assert hero.quest_flags.get(FLAG_BREACH_COMPLETE)
    assert hero.quest_flags.get(FLAG_BREACH_FOUGHT)
    assert not hero.quest_flags.get(FLAG_BREACH_FIGHT_ENGAGED)


def test_scout_breach_uses_religion_when_echo_bound_and_listening():
    game, hero = _post_gossip_hero(waterway_silt_breach_known=True)
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags["echo_ward_bound"] = True
    hero.location = "The Underground River"
    seen: list[tuple[str, int]] = []

    def _check(self, character, skill, dc):
        seen.append((skill, dc))
        from types import SimpleNamespace

        return SimpleNamespace(total=18), True, ""

    game.skill_check = _check.__get__(game, GameEngine)
    result = try_scout_silt_breach(
        game, hero, "listen to the heartbeat under the ferry silt breach"
    )
    assert result is not None and result.state_changed
    assert seen and seen[0][0] == "Religion"
    assert seen[0][1] == scout_breach_dc(hero.quest_flags)


def test_echo_bound_lowers_scout_dc_and_uses_religion_on_listen():
    base = scout_breach_dc({FLAG_BREACH_KNOWN: True})
    bound = scout_breach_dc(
        {
            FLAG_BREACH_KNOWN: True,
            "echo_ward_bound": True,
        }
    )
    steel = scout_breach_dc(
        {
            FLAG_BREACH_KNOWN: True,
            "echo_ward_fought": True,
        }
    )
    assert bound < base
    assert steel > base
    folded = "listen to the silt heartbeat under the ferry chain breach"
    assert scout_breach_skill({"echo_ward_bound": True}, folded) == "Religion"
    assert scout_breach_skill({"echo_ward_bound": True}, "scout the ferry breach") == "Survival"


def test_scout_breach_rogue_hide_listens_with_stealth():
    folded = "hide in the chain shadow and listen at the ferry silt breach"
    assert scout_breach_skill({}, folded, character_class="rogue") == "Stealth"
    assert scout_breach_skill({}, folded, character_class="cleric") == "Stealth"


def test_scout_breach_wizard_arcane_resonance_uses_arcana():
    folded = "study the arcane resonance at the ferry silt breach"
    assert scout_breach_skill({}, folded, character_class="wizard") == "Arcana"
    assert scout_breach_skill({}, folded, character_class="fighter") == "Arcana"


def test_scout_breach_fighter_chain_pull_uses_athletics():
    folded = "pull the ferry chain aside and inspect the silt breach"
    assert scout_breach_skill({}, folded, character_class="fighter") == "Athletics"
    assert scout_breach_skill({}, folded, character_class="wizard") == "Athletics"


def test_echo_bound_fighter_pull_still_uses_athletics_not_religion():
    folded = "pull and wrench the ferry chain to scout the silt breach under the hooks"
    flags = {"echo_ward_bound": True, "silt_heart_echo_memory": True}
    assert scout_breach_skill(flags, folded, character_class="fighter") == "Athletics"


def test_waterway_coda_methods_ignore_character_class():
    from app.engine.waterway_silt_breach import (
        _invent_scheme_skill_dc,
        _pilgrim_fear_skill_dc,
        _rumormonger_skill_dc,
    )

    game, hero = _post_gossip_hero()
    hero.character_class = "fighter"
    assert _rumormonger_skill_dc(hero, {}, "study the claw marks")[0] == "Investigation"
    assert _pilgrim_fear_skill_dc(hero, {}, "ask about the sacred fear")[0] == "Religion"
    assert _invent_scheme_skill_dc(hero, {}, "trace the chalk with arcane study")[0] == "Arcana"
    hero.character_class = "wizard"
    assert _rumormonger_skill_dc(hero, {}, "study the claw marks")[0] == "Investigation"
    assert _pilgrim_fear_skill_dc(hero, {}, "ask about the sacred fear")[0] == "Religion"
    assert _invent_scheme_skill_dc(hero, {}, "trace the chalk with arcane study")[0] == "Arcana"


def test_preferred_scout_chip_fighter_pull_when_echo_bound():
    from app.engine.models import CharacterState
    from app.engine.waterway_silt_breach import preferred_scout_silt_breach_action

    hero = CharacterState(
        id="x",
        owner_id="y",
        name="T",
        race="human",
        character_class="fighter",
        location="The Underground River",
    )
    flags = {"echo_ward_bound": True}
    text = preferred_scout_silt_breach_action(hero, flags)
    assert "pull" in text.casefold()
    assert "listen" not in text.casefold()


def test_wizard_arcane_scout_routes_through_resolve_action(monkeypatch):
    game, hero = _post_gossip_hero(waterway_silt_breach_known=True)
    hero.location = "The Underground River"
    hero.character_class = "wizard"
    action = "study the arcane resonance at the ferry silt breach"

    def _arcana_scout(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == "Arcana"
        return SimpleNamespace(total=17), True, ""

    monkeypatch.setattr(game, "skill_check", _arcana_scout.__get__(game, GameEngine))
    result, monster = game.resolve_action(hero, action, None)
    assert monster is None
    assert any("Arcana check:" in line for line in result.events)
    assert hero.quest_flags.get(FLAG_BREACH_SCOUTED)


@pytest.mark.parametrize(
    "action,expected_skill",
    [
        ("prozkoumám přívoz pod řetězem", "Investigation"),
        ("prohlédnu řetěz a hledám koboldí tunel", "Investigation"),
        ("naslouchám siltu pod přívozem", "Survival"),
    ],
)
def test_common_czech_scout_phrases_reach_the_breach_engine(monkeypatch, action, expected_skill):
    game, hero = _post_gossip_hero(waterway_silt_breach_known=True)
    hero.location = "The Underground River"

    def _scout(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == expected_skill
        return SimpleNamespace(total=18), True, ""

    monkeypatch.setattr(game, "skill_check", _scout.__get__(game, GameEngine))
    result, monster = game.resolve_action(hero, action, None)
    assert monster is None
    assert any("check:" in line for line in result.events)
    assert hero.quest_flags.get(FLAG_BREACH_SCOUTED)


@pytest.mark.parametrize(
    "action,expected_skill,extra,combat",
    [
        (
            "vyjednám s koboldy o klidném průchodu u přívozu",
            "Persuasion",
            {},
            False,
        ),
        ("uspím koboldí tunel plížením", "Stealth", {}, False),
        (
            "přivážu echo ward na řetěz přívozu",
            "Religion",
            {"echo_ward_bound": True},
            False,
        ),
        ("zaplatím koboldům za klidný přívoz", None, {}, False),
        ("zaútočím na koboldy v tunelu", None, {}, True),
    ],
)
def test_common_czech_breach_resolutions_reach_the_authoritative_engine(
    monkeypatch, action, expected_skill, extra, combat
):
    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        **extra,
    )
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags.pop("silt_heart_echo_quiet", None)
    hero.location = "The Underground River"
    hero.gold = 30

    def _resolution_check(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == expected_skill
        return SimpleNamespace(total=18), True, ""

    monkeypatch.setattr(game, "skill_check", _resolution_check.__get__(game, GameEngine))
    result, monster = game.resolve_action(hero, action, None)
    assert result is not None and result.state_changed
    if combat:
        assert monster is not None
        assert hero.quest_flags.get(FLAG_BREACH_FIGHT_ENGAGED)
    else:
        assert monster is None
        assert hero.quest_flags.get(FLAG_BREACH_COMPLETE)


@pytest.mark.parametrize(
    "action",
    [
        "řeknu Caldusovi, že koboldí tunel utichl",
        "ohlásím Caldusovi utišení průlomu u přívozu",
        "řeknu Caldusovi o tom, že přívoz je bezpečný",
        "promluvím s Caldusem o klidném přívozu",
    ],
)
def test_common_czech_breach_report_phrases_reach_the_engine(action):
    game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=False,
    )
    hero.location = "The Shrine of the Forgotten"
    result, monster = game.resolve_action(hero, action, None)
    assert monster is None
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_BREACH_REPORTED)


def test_common_czech_ferry_watch_phrase_reaches_the_engine():
    game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
    )
    hero.location = "The Underground River"
    result, monster = game.resolve_action(hero, "ohlídám přechod pro poutníky", None)
    assert monster is None
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_FERRY_STANDING)


@pytest.mark.parametrize(
    "action,expected_skill",
    [
        ("proplížím se kolem šiřitele drbů a použiju mastnotu z řetězu", "Stealth"),
        ("zastraším šiřitele drápových drbů u Nibova plotu", "Intimidation"),
        ("odhalím prodavače falešných drápů poutníkům", "Persuasion"),
        ("dokážu, že drápy z přívozu jsou falešné", "Investigation"),
    ],
)
def test_common_czech_rumormonger_phrases_reach_the_engine(monkeypatch, action, expected_skill):
    game, hero = _post_gossip_hero(
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
    )
    hero.location = "The Goblin Market"

    def _sting_check(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == expected_skill
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _sting_check.__get__(game, GameEngine))
    result, monster = game.resolve_action(hero, action, None)
    assert monster is None
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_RUMORMONGER_STUNG)


def test_rogue_hide_listen_at_ferry_routes_to_stealth_scout_not_combat_hide(monkeypatch):
    """Hide phrasing must not hit Cunning Action Hide while the ferry scout arc is active."""
    game, hero = _post_gossip_hero(waterway_silt_breach_known=True)
    hero.location = "The Underground River"
    action = "I hide in the shadows and listen to the silt heartbeat"

    def _stealth_scout(self, character, skill, dc):
        from types import SimpleNamespace

        assert skill == "Stealth"
        return SimpleNamespace(total=16), True, ""

    monkeypatch.setattr(game, "skill_check", _stealth_scout.__get__(game, GameEngine))
    result, monster = game.resolve_action(hero, action, None)
    assert monster is None
    assert any("Stealth check:" in line for line in result.events)
    assert not any("only Hide during combat" in line for line in result.events)
    assert hero.quest_flags.get(FLAG_BREACH_SCOUTED)


def test_scout_hush_completes_breach(monkeypatch):
    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
    )
    hero.location = "The Underground River"

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))

    hero.location = "The Sunken Corridor"
    mara = try_mara_brief_silt_breach(hero, "ask Mara about the kobold claws on the ferry chain")
    assert mara is not None and hero.quest_flags.get("waterway_silt_breach_mara_briefed")

    hero.location = "The Underground River"
    scout = try_scout_silt_breach(game, hero, "scout the ferry silt breach under the chain")
    assert scout is not None and hero.quest_flags.get(FLAG_BREACH_SCOUTED)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Quell the ferry silt breach"

    hush = try_hush_silt_breach(
        game, hero, "hush the kobold tunnel with stealth at the silt breach"
    )
    assert hush is not None and hero.quest_flags.get(FLAG_BREACH_COMPLETE)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Tell Caldus the ferry is quiet"

    hero.location = "The Shrine of the Forgotten"
    report = try_report_silt_breach_at_caldus(
        game,
        hero,
        "tell Caldus how you quelled the ferry silt breach with stealth",
    )
    assert report is not None and hero.quest_flags.get(FLAG_BREACH_REPORTED)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Stand watch at the quiet ferry"

    hero.location = "The Underground River"
    watch = try_quiet_ferry_standing(game, hero, "stand watch at the quiet ferry crossing")
    assert watch is not None and hero.quest_flags.get(FLAG_FERRY_STANDING)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Sting the ferry rumormonger"

    hero.level = 5
    hero.location = "The Goblin Market"
    sting = try_sting_ferry_rumormonger(
        game,
        hero,
        "sting the rumormonger with the claw grease scrape from the ferry chain",
    )
    assert sting is not None and hero.quest_flags.get(FLAG_RUMORMONGER_STUNG)
    from tests.combat_turn_helpers import resolve_pending_expertise_choice_for_test

    resolve_pending_expertise_choice_for_test(game, hero)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Invent your next move"
    assert "scheme" in overlay["objective_hint"].casefold()
    assert "nib" in overlay["objective_hint"].casefold()
    assert overlay["objective_location"] == "The Goblin Market"

    from app.director.chapter_one_catalog import build_available_interactions

    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "market.invent_brass_scheme" in chip_ids
    assert "market.sting_ferry_rumormonger" not in chip_ids

    invent = try_invent_post_brass_scheme(
        game,
        hero,
        "trace the brass chalk smugglers at Nib's fence using my ferry grease read",
    )
    assert invent is not None and hero.quest_flags.get(FLAG_INVENT_SCHEME_DONE)
    assert hero.gold >= STING_GP + INVENT_SCHEME_GP - 5
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Ask Mara what pilgrims still fear"
    assert "Mara" in overlay["objective_hint"]


def test_market_routes_toward_river_when_ferry_breach_needs_scout():
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(**{FLAG_BREACH_KNOWN: True})
    hero.location = "The Goblin Market"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "waterway.travel_ferry_breach_route" in ids
    route = next(
        ix for ix in build_available_interactions(hero) if ix["interaction_id"] == "waterway.travel_ferry_breach_route"
    )
    assert route["suggested_action_text"] == "travel to The Shrine of the Forgotten"


def test_shrine_routes_toward_river_when_ferry_watch_is_pending():
    """The living watch objective keeps a route chip after the breach was reported."""
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
        },
    )
    hero.location = "The Shrine of the Forgotten"
    route = next(
        ix
        for ix in build_available_interactions(hero)
        if ix["interaction_id"] == "waterway.travel_ferry_breach_route"
    )
    assert route["suggested_action_text"] == "travel to The Sunken Corridor"
    assert "ferry crossing" in route["label"].casefold()


def test_post_brass_market_read_defers_until_invent_one_shot_done():
    """Repeatable market reads must not swallow the one-shot invent scheme beat."""
    from app.engine.waterway_silt_breach import try_post_brass_creative_intent

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
        },
    )
    hero.character_class = "wizard"
    hero.level = 5
    hero.location = "The Goblin Market"
    assert try_post_brass_creative_intent(
        game,
        hero,
        "trace the brass chalk smugglers at Nib's fence using my ferry grease read",
    ) is None


def test_post_brass_mara_read_accepts_czech_ui_wording(monkeypatch):
    """The Czech objective wording must resolve as the same Mara free-text read."""
    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Sunken Corridor"

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    result = try_post_brass_creative_intent(
        game,
        hero,
        "zeptej se Mary, čeho se poutníci pořád bojí",
    )
    assert result is not None and result.state_changed
    assert hero.quest_flags.get(FLAG_PILGRIM_FEAR_NAMED)


def test_invent_scheme_class_skill_wizard(monkeypatch):
    """Non-rogue invent path must hit Investigation, not a narration dead end."""
    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
        },
    )
    hero.character_class = "wizard"
    hero.level = 5
    hero.location = "The Goblin Market"
    captured: list[str] = []

    def _capture(self, character, skill, dc):
        captured.append(skill)
        from types import SimpleNamespace

        return SimpleNamespace(total=18), True, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    result = try_invent_post_brass_scheme(
        game,
        hero,
        "trace the brass chalk smugglers at Nib's fence with arcane study",
    )
    assert result is not None and captured == ["Arcana"]
    assert hero.quest_flags.get(FLAG_INVENT_SCHEME_DONE)


def test_river_brass_intent_wrong_location_fail_forwards():
    """River buyer reads at Market must clarify travel — not offline variety filler."""
    from app.engine.waterway_silt_breach import try_post_brass_creative_intent

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Goblin Market"
    result = try_post_brass_creative_intent(
        game,
        hero,
        "search the river crossing for leftover brass buyers",
    )
    assert result is not None
    assert not result.state_changed
    joined = "\n".join(result.events)
    assert "Underground River" in joined
    assert "Travel to the Underground River" in joined
    assert " check:" not in joined.casefold()


def test_post_brass_creative_intent_after_invent_one_shot(monkeypatch):
    """Second free-text intents still resolve mechanically once the invent scheme flag is set."""
    from app.engine.waterway_silt_breach import try_post_brass_creative_intent

    game, hero = _post_gossip_hero(
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.level = 5

    def _always_pass(self, character, skill, dc):
        from types import SimpleNamespace

        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))

    hero.location = "The Underground River"
    river = try_post_brass_creative_intent(
        game, hero, "search the river for leftover brass buyers"
    )
    assert river is not None and river.state_changed
    assert any(" check:" in line.casefold() for line in river.events)
    cs_river = try_post_brass_creative_intent(
        game, hero, "prohledám řeku kvůli zbylým kupcům mosazi"
    )
    assert cs_river is not None and cs_river.state_changed
    assert any(" check:" in line.casefold() for line in cs_river.events)

    hero.location = "The Goblin Market"
    market = try_post_brass_creative_intent(
        game, hero, "case Nib's fence for another runner angle"
    )
    assert market is not None and market.state_changed
    assert hero.quest_flags.get(FLAG_POST_BRASS_FENCE_CASED)
    assert not any("bounty notice" in line for line in market.events)

    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Ask Mara what pilgrims still fear"
    assert "Mara" in overlay["objective_hint"]
    assert hero.quest_flags.get(FLAG_POST_BRASS_BUYERS_READ)
    assert "search the river" not in overlay["objective_hint"].casefold()
    assert "nib's fence" not in overlay["objective_hint"].casefold()


def test_post_brass_leftover_overlay_drops_finished_reads():
    _game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Hang a lantern on the quiet ferry"
    hint = overlay["objective_hint"].casefold()
    assert "caldus" in hint
    assert "ask mara" not in hint
    assert "search the river" not in hint


def test_post_brass_leftover_overlay_points_to_first_unresolved_read():
    """The objective route follows the first remaining beat, not the current room."""
    _game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = MARKET

    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Ask Mara what pilgrims still fear"
    assert overlay["objective_location"] == CORRIDOR

    hero.quest_flags[FLAG_PILGRIM_FEAR_NAMED] = True
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Search for leftover brass buyers"
    assert overlay["objective_location"] == RIVER

    hero.quest_flags[FLAG_POST_BRASS_BUYERS_READ] = True
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "Case Nib's fence for runner gossip"
    assert overlay["objective_location"] == MARKET


def test_shrine_hides_stale_warden_report_while_breach_report_pending():
    """Post-warden coda chips must not compete with the living ferry report beat."""
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{FLAG_BREACH_COMPLETE: True},
    )
    hero.location = "The Shrine of the Forgotten"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "shrine.report_silt_breach_quelled" in ids
    assert "shrine.report_warden_victory" not in ids


def test_shrine_hides_stale_warden_report_while_rumormonger_pending():
    """Warden coda must not outrank the living ferry rumormonger beat."""
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
        },
    )
    hero.location = "The Shrine of the Forgotten"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "shrine.report_warden_victory" not in ids


def test_shrine_hides_stale_warden_report_while_ferry_standing_pending():
    """Warden coda must not compete with the living ferry watch beat at the shrine."""
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
        },
    )
    hero.location = "The Shrine of the Forgotten"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "shrine.report_warden_victory" not in ids


def test_shrine_hides_stale_warden_during_brass_invent_retention():
    """Invent-your-next-move retention must keep travel chips ahead of the Warden coda."""
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Shrine of the Forgotten"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "shrine.report_warden_victory" not in ids
    assert any(ix.startswith("travel.") for ix in ids)


def test_corridor_surfaces_mara_pilgrims_fear_chip_post_brass(monkeypatch):
    from app.director.chapter_one_catalog import build_available_interactions

    game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Sunken Corridor"
    rows = build_available_interactions(hero)
    by_id = {ix["interaction_id"]: ix for ix in rows}
    assert "corridor.ask_mara_pilgrims_fear" in by_id
    assert "pilgrim" in by_id["corridor.ask_mara_pilgrims_fear"]["suggested_action_text"].casefold()

    from types import SimpleNamespace

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    chip_text = by_id["corridor.ask_mara_pilgrims_fear"]["suggested_action_text"]
    result = try_post_brass_creative_intent(game, hero, chip_text)
    assert result is not None and result.state_changed
    assert any("Mara names what pilgrims still fear" in line for line in result.events)
    assert any(" check:" in line.casefold() for line in result.events)
    assert hero.quest_flags.get(FLAG_PILGRIM_FEAR_NAMED)
    assert "corridor.ask_mara_pilgrims_fear" not in {
        ix["interaction_id"] for ix in build_available_interactions(hero)
    }

    game2, hero2 = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero2.location = "The Sunken Corridor"
    hero2.character_class = "cleric"
    monkeypatch.setattr(game2, "skill_check", _always_pass.__get__(game2, GameEngine))
    captured: dict[str, str] = {}

    def _capture(self, _character, skill, _dc):
        captured["skill"] = skill
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game2, "skill_check", _capture.__get__(game2, GameEngine))
    result_free = try_post_brass_creative_intent(
        game2, hero2, "ask Mara what still frightens pilgrims near the ferry"
    )
    assert result_free is not None and any(" check:" in line.casefold() for line in result_free.events)
    assert captured.get("skill") == "Religion"


def test_mara_pilgrim_fear_success_eases_post_brass_river_read_dc(monkeypatch):
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Sunken Corridor"

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    fear, _ = game.resolve_action(
        hero, "ask Mara what pilgrims still fear on the shrine road", None
    )
    assert fear.state_changed
    assert hero.quest_flags.get(FLAG_PILGRIM_FEAR_NAMED)

    hero.location = "The Underground River"
    seen: list[int] = []

    def _capture(self, _character, skill, dc):
        seen.append(dc)
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    scout, _ = game.resolve_action(hero, "scout the river bank for brass runners", None)
    assert scout.state_changed
    assert seen == [10]


def test_cleric_rumormonger_chip_uses_persuasion(monkeypatch):
    """Authored cleric sting action mentions pilgrims — must not fall through to Insight."""
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
        },
    )
    hero.character_class = "cleric"
    hero.level = 5
    hero.location = "The Goblin Market"
    captured: dict[str, str] = {}

    def _capture(self, _character, skill, _dc):
        captured["skill"] = skill
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    sting = try_sting_ferry_rumormonger(
        game,
        hero,
        "expose the claw rumor hawker to pilgrims at Nib's stall",
    )
    assert sting is not None and captured.get("skill") == "Persuasion"


def test_rogue_rumormonger_chip_uses_stealth_from_ferry_grease_read(monkeypatch):
    """The Rogue chip must take the promised Expertise route, not fall back to Investigation."""
    from types import SimpleNamespace
    from app.engine.waterway_silt_breach import preferred_ferry_rumormonger_action

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
        },
    )
    hero.character_class = "rogue"
    hero.level = 5
    hero.location = "The Goblin Market"
    captured: dict[str, str] = {}

    def _capture(self, _character, skill, _dc):
        captured["skill"] = skill
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    action = preferred_ferry_rumormonger_action(hero)
    sting = try_sting_ferry_rumormonger(
        game,
        hero,
        action,
    )

    assert sting is not None and captured.get("skill") == "Stealth"


def test_post_brass_fence_cased_eases_river_read_dc(monkeypatch):
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
        },
    )
    hero.location = "The Goblin Market"

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    market, _ = game.resolve_action(hero, "case Nib's fence for another runner angle", None)
    assert market.state_changed and hero.quest_flags.get(FLAG_POST_BRASS_FENCE_CASED)

    hero.location = "The Underground River"
    seen: list[int] = []

    def _capture(self, _character, skill, dc):
        seen.append(dc)
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    scout, _ = game.resolve_action(hero, "scout the river bank for brass runners", None)
    assert scout.state_changed
    assert seen == [10]


def test_market_post_brass_chip_hidden_after_fence_cased():
    from app.director.chapter_one_catalog import build_available_interactions

    _game, hero = _post_gossip_hero(
        chapter_one_complete=True,
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
        },
    )
    hero.location = "The Goblin Market"
    ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "market.post_brass_fence_read" not in ids


def test_echo_fought_raises_post_brass_market_read_dc(monkeypatch):
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            "echo_ward_fought": True,
        },
    )
    hero.character_class = "cleric"
    hero.level = 5
    hero.location = "The Goblin Market"
    hero.quest_flags.pop("echo_ward_silenced", None)
    hero.quest_flags.pop("waterway_market_fence_line_heard", None)
    seen: list[int] = []

    def _capture(self, _character, skill, dc):
        seen.append(dc)
        return SimpleNamespace(total=18), False, ""

    monkeypatch.setattr(game, "skill_check", _capture.__get__(game, GameEngine))
    result = try_post_brass_creative_intent(
        game, hero, "case Nib's fence for another runner angle",
    )
    assert result is not None and seen == [15]


def test_ferry_lantern_buy_then_hang_closes_leftover_fear(monkeypatch):
    from app.director.chapter_one_catalog import build_available_interactions
    from app.engine.waterway_silt_breach import (
        FLAG_FERRY_LANTERN_ASKED,
        FLAG_FERRY_LANTERN_BOUGHT,
        FLAG_FERRY_LANTERN_HUNG,
        LANTERN_GP,
        LANTERN_ITEM,
        try_ferry_lantern_arc,
    )
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    hero.gold = 20
    hero.location = "The Shrine of the Forgotten"
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "shrine.ask_ferry_lantern" in chip_ids
    asked = try_ferry_lantern_arc(game, hero, "ask Caldus about the snapped ferry lantern")
    assert asked is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_ASKED)

    hero.location = "The Goblin Market"
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "market.buy_ferry_lantern" in chip_ids
    bought = try_ferry_lantern_arc(game, hero, "buy a ferry lantern from Nib")
    assert bought is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_BOUGHT)
    assert hero.gold == 20 - LANTERN_GP
    assert LANTERN_ITEM in hero.inventory

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    hero.location = "The Underground River"
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "river.hang_ferry_lantern" in chip_ids
    hung = try_ferry_lantern_arc(game, hero, "hang a lantern on the snapped ferry hook")
    assert hung is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_HUNG)
    assert LANTERN_ITEM not in hero.inventory
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "The brass road is closed"
    assert "ferry lantern holds" in overlay["objective_hint"].casefold()
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "river.post_brass_buyer_read" not in chip_ids
    assert "river.inspect_chain" not in chip_ids
    assert "river.secure_chain" not in chip_ids
    from app.engine.discoveries import try_focused_inspect

    inspect = try_focused_inspect(hero, "inspect the broken ferry chain")
    assert inspect is not None
    joined = " ".join(inspect.events).casefold()
    assert "quiet lantern hangs" in joined
    assert "dragged it into the dark" not in joined

    def _always_fail(self, character, skill, dc):
        return SimpleNamespace(total=3), False, ""

    monkeypatch.setattr(game, "skill_check", _always_fail.__get__(game, GameEngine))
    repeat = try_post_brass_creative_intent(
        game, hero, "search the river for leftover brass buyers"
    )
    assert repeat is not None
    repeat_joined = " ".join(repeat.events).casefold()
    assert "hung ferry lantern still holds" in repeat_joined
    assert "ask mara" not in repeat_joined


def test_echo_complete_river_does_not_reopen_chapter_one_chain():
    from app.director.chapter_one_catalog import build_available_interactions
    from app.engine.discoveries import try_focused_inspect

    game, hero = _post_gossip_hero()
    hero.location = "The Underground River"
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "river.inspect_chain" not in chip_ids
    assert "river.secure_chain" not in chip_ids
    inspect = try_focused_inspect(hero, "inspect the broken ferry chain")
    assert inspect is not None
    joined = " ".join(inspect.events).casefold()
    assert "already crossed" in joined or "crypt side remains open" in joined
    assert "dragged it into the dark" not in joined


def test_echo_bind_residue_still_secures_ferry_after_river_seals():
    from app.director.chapter_one_catalog import build_available_interactions
    from app.engine.discoveries import RIVER_CHAIN_ATHLETICS_DC, clue_flag, location_slug
    from app.engine.models import RollResult
    from app.engine.waterway_arc import river_approach_dc, river_chain_puzzle_closed

    game, hero = _post_gossip_hero()
    hero.quest_flags.pop("silt_heart_echo_settled", None)
    hero.quest_flags.pop("waterway_river_ledger_closed", None)
    hero.quest_flags["echo_ward_silenced"] = False
    hero.quest_flags["echo_ward_bound"] = True
    hero.quest_flags["river_brass_scavenge_complete"] = True
    hero.quest_flags["mara_pilgrim_pier_tip"] = True
    hero.location = "The Underground River"
    hero.quest_flags[clue_flag(location_slug("The Underground River"))] = True
    assert not river_chain_puzzle_closed(hero.quest_flags)
    chip_ids = {ix["interaction_id"] for ix in build_available_interactions(hero)}
    assert "river.secure_chain" in chip_ids
    seen: list[int] = []

    def fake_check(_character, skill, dc, **kwargs):
        assert skill == "Athletics"
        seen.append(dc)
        return RollResult("1d20", (14,), 2, 16), True, ""

    game.skill_check = fake_check  # type: ignore[method-assign]
    secure, _ = game.resolve_action(hero, "secure the ferry chain", None)
    assert secure.state_changed
    assert seen == [river_approach_dc(hero.quest_flags, RIVER_CHAIN_ATHLETICS_DC)]
    assert hero.quest_flags.get("river_chain_secured")


def test_ferry_lantern_l10_hang_does_not_claim_discarded_xp(monkeypatch):
    from app.engine.waterway_silt_breach import FLAG_FERRY_LANTERN_HUNG, try_ferry_lantern_arc
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    hero.level = 10
    hero.location = "The Underground River"

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    hung = try_ferry_lantern_arc(game, hero, "repair the snapped ferry hook with scrap")
    assert hung is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_HUNG)
    assert not any("XP" in line for line in hung.events)

    hero.quest_flags["chapter_one_complete"] = True
    hero.location = "The Shrine of the Forgotten"
    caldus, _ = game.resolve_action(hero, "speak with Caldus", None)
    assert any("quiet ferry lantern" in line.casefold() for line in caldus.events)
    hero.location = "The Sunken Corridor"
    mara, _ = game.resolve_action(hero, "talk to Mara", None)
    assert any("quiet ferry lantern" in line.casefold() for line in mara.events)
    hero.location = "The Goblin Market"
    nib, _ = game.resolve_action(hero, "speak with Nib", None)
    assert any("quiet lantern now hangs" in line.casefold() for line in nib.events)


def test_ferry_lantern_refuse_leaves_empty_chains():
    from app.engine.waterway_silt_breach import (
        FLAG_FERRY_LANTERN_REFUSED,
        try_ferry_lantern_arc,
    )

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    hero.location = "The Shrine of the Forgotten"
    refused = try_ferry_lantern_arc(
        game, hero, "tell Caldus pilgrims can walk without a lantern"
    )
    assert refused is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_REFUSED)
    overlay = chapter_one_objective_overlay(hero)
    assert overlay["objective_label"] == "The brass road is closed"
    assert "unlit" in overlay["objective_hint"].casefold()
    assert "ferry lantern holds" not in overlay["objective_hint"].casefold()
    hero.quest_flags["chapter_one_complete"] = True
    caldus, _ = game.resolve_action(hero, "speak with Caldus", None)
    assert any("left the snapped ferry lantern unlit" in line.casefold() for line in caldus.events)
    hero.location = "The Sunken Corridor"
    mara, _ = game.resolve_action(hero, "talk to Mara", None)
    assert any("left the lantern unlit" in line.casefold() for line in mara.events)
    hero.location = "The Goblin Market"
    nib, _ = game.resolve_action(hero, "speak with Nib", None)
    assert any("left the snapped ferry lantern unlit" in line.casefold() for line in nib.events)


def _lantern_pending_hero():
    return _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )


def test_ferry_lantern_refuse_intent_order_cs_en_and_reload():
    from dataclasses import asdict

    from app.engine.equipment import load_character_state
    from app.engine.waterway_silt_breach import (
        FLAG_FERRY_LANTERN_ASKED,
        FLAG_FERRY_LANTERN_BOUGHT,
        FLAG_FERRY_LANTERN_HUNG,
        FLAG_FERRY_LANTERN_REFUSED,
    )

    refuse_cases = (
        ("The Shrine of the Forgotten", "I refuse the lantern"),
        ("The Shrine of the Forgotten", "I don't want a lantern"),
        ("The Shrine of the Forgotten", "odmítám lucernu"),
        ("The Shrine of the Forgotten", "Řeknu Caldusovi, že odmítám lucernu"),
        ("The Shrine of the Forgotten", "nechci lucernu"),
        ("The Goblin Market", "I refuse the lantern"),
        ("The Underground River", "odmítám lucernu"),
    )
    for location, phrase in refuse_cases:
        game, hero = _lantern_pending_hero()
        hero.location = location
        result, _ = game.resolve_action(hero, phrase, None)
        joined = " ".join(result.events).casefold()
        assert hero.quest_flags.get(FLAG_FERRY_LANTERN_REFUSED), phrase
        assert not hero.quest_flags.get(FLAG_FERRY_LANTERN_ASKED), phrase
        assert "caldus names what leftover fear" not in joined, phrase
        assert "without a lantern" in joined, phrase
        reloaded = load_character_state(asdict(hero))
        assert reloaded.quest_flags.get(FLAG_FERRY_LANTERN_REFUSED), phrase
        overlay = chapter_one_objective_overlay(reloaded)
        assert overlay["objective_label"] == "The brass road is closed"
        assert "unlit" in overlay["objective_hint"].casefold()

    hold_cases = (
        ("The Goblin Market", "I refuse to buy Nib's lantern", FLAG_FERRY_LANTERN_BOUGHT),
        ("The Goblin Market", "odmítám koupit lucernu", FLAG_FERRY_LANTERN_BOUGHT),
        ("The Goblin Market", "nechci koupit lucernu", FLAG_FERRY_LANTERN_BOUGHT),
        ("The Underground River", "don't hang the lantern", FLAG_FERRY_LANTERN_HUNG),
        ("The Underground River", "I refuse to hang a lantern", FLAG_FERRY_LANTERN_HUNG),
        ("The Underground River", "nechci zavěsit lucernu", FLAG_FERRY_LANTERN_HUNG),
        ("The Underground River", "odmítám zavěsit lucernu", FLAG_FERRY_LANTERN_HUNG),
        ("The Shrine of the Forgotten", "don't ask Caldus about the lantern", FLAG_FERRY_LANTERN_ASKED),
        ("The Shrine of the Forgotten", "nechci se ptát Calduse na lucernu", FLAG_FERRY_LANTERN_ASKED),
    )
    for location, phrase, blocked_flag in hold_cases:
        game, hero = _lantern_pending_hero()
        hero.location = location
        gold_before = hero.gold
        result, _ = game.resolve_action(hero, phrase, None)
        assert not result.state_changed, phrase
        assert hero.gold == gold_before, phrase
        assert not hero.quest_flags.get(blocked_flag), phrase
        assert not hero.quest_flags.get(FLAG_FERRY_LANTERN_REFUSED), phrase
        reloaded = load_character_state(asdict(hero))
        assert not reloaded.quest_flags.get(blocked_flag), phrase
        assert not reloaded.quest_flags.get(FLAG_FERRY_LANTERN_REFUSED), phrase


def test_ferry_lantern_scrap_repair_without_buying(monkeypatch):
    from app.engine.waterway_silt_breach import FLAG_FERRY_LANTERN_HUNG, try_ferry_lantern_arc
    from types import SimpleNamespace

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    hero.location = "The Underground River"
    seen: list[tuple[str, int]] = []

    def _always_pass(self, character, skill, dc):
        seen.append((skill, dc))
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    hung = try_ferry_lantern_arc(
        game, hero, "repair the snapped ferry hook with scrap"
    )
    assert hung is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_HUNG)
    assert seen == [("Survival", 13)]


def test_ferry_lantern_accepts_common_czech_finite_verbs(monkeypatch):
    from app.engine.waterway_silt_breach import (
        FLAG_FERRY_LANTERN_ASKED,
        FLAG_FERRY_LANTERN_BOUGHT,
        FLAG_FERRY_LANTERN_HUNG,
        try_ferry_lantern_arc,
    )
    from types import SimpleNamespace

    def _always_pass(self, character, skill, dc):
        return SimpleNamespace(total=20), True, ""

    game, hero = _lantern_pending_hero()
    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))

    hero.location = "The Shrine of the Forgotten"
    asked = try_ferry_lantern_arc(game, hero, "řekni Caldusovi o lucerně u přívozu")
    assert asked is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_ASKED)

    hero.location = "The Goblin Market"
    bought = try_ferry_lantern_arc(game, hero, "koupím lucernu od Niba")
    assert bought is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_BOUGHT)

    hero.location = "The Underground River"
    hung = try_ferry_lantern_arc(game, hero, "zavěs lucernu na zlomený hák")
    assert hung is not None and hero.quest_flags.get(FLAG_FERRY_LANTERN_HUNG)


def test_ferry_lantern_buy_refuses_without_gold():
    from app.engine.waterway_silt_breach import (
        FLAG_FERRY_LANTERN_BOUGHT,
        LANTERN_GP,
        try_ferry_lantern_arc,
    )

    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
            FLAG_INVENT_SCHEME_DONE: True,
            FLAG_PILGRIM_FEAR_NAMED: True,
            FLAG_POST_BRASS_FENCE_CASED: True,
            FLAG_POST_BRASS_BUYERS_READ: True,
        },
    )
    hero.gold = LANTERN_GP - 1
    hero.location = "The Goblin Market"
    bought = try_ferry_lantern_arc(game, hero, "buy a ferry lantern from Nib")
    assert bought is not None
    assert not hero.quest_flags.get(FLAG_FERRY_LANTERN_BOUGHT)
    assert hero.gold == LANTERN_GP - 1


def test_czech_leftover_and_invent_match_english_free_text():
    game, hero = _post_gossip_hero(
        **{
            FLAG_BREACH_COMPLETE: True,
            FLAG_BREACH_REPORTED: True,
            FLAG_FERRY_STANDING: True,
            FLAG_RUMORMONGER_STUNG: True,
        },
    )
    hero.location = "The Goblin Market"
    invent = try_invent_post_brass_scheme(
        game,
        hero,
        "vymyslím plán, jak vystopovat pašeráky mosazné křídy u Nibova plotu",
    )
    assert invent is not None
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags[FLAG_INVENT_SCHEME_DONE] = True
    shrine, _ = game.resolve_action(
        hero, "prohledám řeku kvůli zbylým kupcům mosazi", None
    )
    joined = " ".join(shrine.events).casefold()
    assert "no shop here" not in joined
    assert "underground river" in joined
