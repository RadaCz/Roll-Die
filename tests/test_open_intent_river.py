"""Location-scoped Open Intent — Underground River free text → existing handlers."""

from __future__ import annotations

import asyncio

import pytest

from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.river_open_intent import classify_river_approach, river_open_intent_proposal
from app.director.scene_package import build_scene_package
from app.engine.discoveries import FLAG_RIVER_CHAIN_GUIDANCE_RETRY_USED
from app.engine.models import CharacterState
from app.engine.river_brass_scavenge import FLAG_RIVER_KNOWN
from app.engine.service import GameEngine
from app.settings import get_settings

RIVER = "The Underground River"
CLUE = "disc_clue_underground_river"


def _hero_at_river(**flags: bool) -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "River Intent", "human", "wizard")
    hero.location = RIVER
    for key, value in flags.items():
        hero.quest_flags[key] = value
    return game, hero


def _hero_with_pending_ferry_lantern() -> tuple[GameEngine, CharacterState]:
    return _hero_at_river(
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_silenced=True,
        silt_heart_echo_settled=True,
        waterway_river_ledger_closed=True,
        waterway_pilgrim_watch_complete=True,
        soft_ledger_silt_market_hush_collected=True,
        waterway_market_fence_line_heard=True,
        waterway_fence_chalk_secured=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
        waterway_ferry_rumormonger_stung=True,
        waterway_brass_invent_scheme_done=True,
        waterway_pilgrim_fear_named=True,
        waterway_post_brass_fence_cased=True,
        waterway_post_brass_buyers_read=True,
    )


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Prohlédnu si zlomený řetěz přívozu.", "inspect"),
        ("I'll inspect the broken ferry chain.", "inspect"),
        ("Examine the ferry chain.", "inspect"),
        ("Zajistím řetěz k kameni.", "secure"),
        ("Secure the ferry chain.", "secure"),
        ("Lash the chain tight.", "secure"),
        ("Opatrně přejdu po řetězu.", "balance"),
        ("Carefully balance along the ferry chain.", "balance"),
        ("balance across the wet stones", "balance"),
        ("I balance across the slick stones", "balance"),
        ("Přejdu po kluzkých kamenech", "balance"),
        ("Přejdu po kluzkém řetězu", "balance"),
        ("Přiložím útržek echa k vodě.", "echo_shard"),
        ("Přiložím střep ozvěny k vodě.", "echo_shard"),
        ("Použiji střep ozvěny na vodu.", "echo_shard"),
        ("Use the echo shard to part the water.", "echo_shard"),
        ("Půjdu do Zapomenuté krypty.", "travel_crypt"),
        ("Travel to The Forgotten Crypt", "travel_crypt"),
        ("Zkusím tu něco udělat.", "ambiguous"),
        ("What should I do about the ferry?", "ambiguous"),
        ("travel to The Goblin Market", None),
        ("sneak past the bandits", None),
    ],
)
def test_classify_river_approaches_cs_en(phrase, approach):
    assert classify_river_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase",
    [
        "Zaútočím na vlnu siltového srdce.",
        "Bojuju se siltovým srdcem.",
        "Udeřím do siltového srdce.",
    ],
)
def test_czech_silt_heart_attack_variants_bind_to_fight_intent(phrase):
    _, hero = _hero_at_river(
        echo_ward_complete=True,
        waterway_silt_heart_named=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    proposal = river_open_intent_proposal(phrase, build_scene_package(hero), language="cs")

    assert proposal is not None
    assert proposal.interaction_id == "river.fight_silt_heart_echo"
    assert proposal.intent_kind == "explore"
    assert proposal.needs_clarification is False


def test_negated_silt_heart_attack_clarifies_without_binding_to_fight():
    _, hero = _hero_at_river(
        echo_ward_complete=True,
        waterway_silt_heart_named=True,
        river_brass_scavenge_known=True,
        river_brass_scavenge_complete=True,
    )
    proposal = river_open_intent_proposal(
        "Nechci zaútočit na vlnu siltového srdce.",
        build_scene_package(hero),
        language="cs",
    )

    assert proposal is not None
    assert proposal.interaction_id is None
    assert proposal.needs_clarification


def test_lite_maps_inspect_when_chain_available():
    _, hero = _hero_at_river()
    pkg = build_scene_package(hero)
    inspect = lite_interpret("Prohlédnu si zlomený řetěz přívozu.", pkg, language="cs")
    assert inspect is not None
    assert inspect.interaction_id == "river.inspect_chain"
    assert inspect.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("travel to The Shrine of the Forgotten", "en"),
        ("cesta do Svatyně zapomenutých", "cs"),
    ],
)
def test_river_travel_to_shrine_is_not_mistaken_for_crypt_crossing(phrase, language):
    """A route containing 'Forgotten' must still reach the normal travel engine."""
    game, hero = _hero_at_river(
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        echo_ward_bound=True,
    )
    package = build_scene_package(hero)

    proposal = lite_interpret(phrase, package, language=language)
    assert proposal is not None
    assert proposal.needs_clarification is False
    assert proposal.interaction_id is None
    assert proposal.intent_kind == "travel"

    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language=language,
        )
    )
    assert interpreted.kind == "passthrough"
    result, _ = game.resolve_action(hero, interpreted.action_text, None)

    assert hero.location == "The Sunken Corridor"
    assert any("The Sunken Corridor" in event for event in result.events)
    assert result.state_changed is True


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("hang a lantern on the snapped ferry hook", "en"),
        ("hang the lamp on the hook", "en"),
        ("repair the snapped ferry hook with scrap", "en"),
        ("fix the ferry hook with scrap", "en"),
        ("opravím zlomený hák lucerny šrotem", "cs"),
        ("zavěsím lucernu na hák", "cs"),
    ],
)
def test_lite_maps_ferry_lantern_hang_and_repair_variants(phrase, language):
    _, hero = _hero_with_pending_ferry_lantern()
    proposal = lite_interpret(phrase, build_scene_package(hero), language=language)
    assert proposal is not None
    assert proposal.interaction_id == "river.hang_ferry_lantern"
    assert proposal.normalized_action == phrase
    assert not proposal.needs_clarification
    assert not proposal.narrative_only


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("don't hang the lantern", "en"),
        ("I don't want to repair the hook", "en"),
        ("nechci zavěsit lucernu", "cs"),
        ("odmítám opravit hák", "cs"),
    ],
)
def test_lite_does_not_bind_refused_ferry_lantern_hang(phrase, language):
    _, hero = _hero_with_pending_ferry_lantern()
    proposal = lite_interpret(phrase, build_scene_package(hero), language=language)
    assert proposal is None or proposal.interaction_id is None


def test_open_intent_repair_variant_reaches_survival_consequence(monkeypatch):
    from types import SimpleNamespace

    from app.engine.waterway_silt_breach import FLAG_FERRY_LANTERN_HUNG

    game, hero = _hero_with_pending_ferry_lantern()
    seen: list[tuple[str, int]] = []

    def _always_pass(self, character, skill, dc):
        seen.append((skill, dc))
        return SimpleNamespace(total=20), True, ""

    monkeypatch.setattr(game, "skill_check", _always_pass.__get__(game, GameEngine))
    proposal = lite_interpret(
        "repair the snapped ferry hook with scrap",
        build_scene_package(hero),
        language="en",
    )
    assert proposal and proposal.interaction_id == "river.hang_ferry_lantern"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert hero.quest_flags.get(FLAG_FERRY_LANTERN_HUNG)
    assert seen == [("Survival", 13)]
    assert result.state_changed


def test_lite_maps_secure_and_balance_after_clue():
    _, hero = _hero_at_river(**{CLUE: True})
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "river.secure_chain" in ids
    assert "river.balance_chain" in ids

    secure = lite_interpret("Secure the ferry chain.", pkg, language="en")
    assert secure is not None
    assert secure.interaction_id == "river.secure_chain"

    balance = lite_interpret("Opatrně přejdu po řetězu.", pkg, language="cs")
    assert balance is not None
    assert balance.interaction_id == "river.balance_chain"


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Carefully balance along the ferry chain.", "en"),
        ("balance across the wet stones", "en"),
        ("I balance across the slick stones", "en"),
        ("Walk carefully across the wet stones", "en"),
        ("Opatrně přejdu po řetězu.", "cs"),
        ("Přejdu po kluzkých kamenech", "cs"),
        ("Přejdu po kluzkém řetězu", "cs"),
    ],
)
def test_natural_balance_wet_stones_binds(phrase, language):
    _, hero = _hero_at_river(**{CLUE: True})
    pkg = build_scene_package(hero)
    assert "river.balance_chain" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "river.balance_chain"
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


def test_lite_maps_echo_shard_when_held():
    _, hero = _hero_at_river(**{CLUE: True})
    hero.inventory.append("Echo shard")
    pkg = build_scene_package(hero)
    assert "river.use_echo_shard" in {row["interaction_id"] for row in pkg["interactions"]}

    use = lite_interpret("Use the echo shard to part the water.", pkg, language="en")
    assert use is not None
    assert use.interaction_id == "river.use_echo_shard"

    cs = lite_interpret("Přiložím střep ozvěny k vodě.", pkg, language="cs")
    assert cs is not None
    assert cs.interaction_id == "river.use_echo_shard"
    assert cs.needs_clarification is False


def test_secure_before_inspect_clarifies_without_mutation():
    game, hero = _hero_at_river()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = river_open_intent_proposal("Secure the ferry chain.", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Secure the ferry chain again.", "en"),
        ("Zajistím řetěz znovu.", "cs"),
    ],
)
def test_failed_athletics_approach_cannot_be_rerolled_as_free_text(phrase, language):
    _, hero = _hero_at_river(**{CLUE: True, "river_chain_slipped": True})
    hero.inventory.append("Echo shard")
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "river.secure_chain" not in ids
    assert "river.balance_chain" in ids
    assert "river.use_echo_shard" in ids

    proposal = river_open_intent_proposal(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.needs_clarification
    assert proposal.interaction_id is None
    assert "balance" in (proposal.clarification_question or "").casefold() or "přejdi" in (proposal.clarification_question or "").casefold()
    assert "echo" in (proposal.clarification_question or "").casefold() or "echa" in (proposal.clarification_question or "").casefold()


def test_ambiguous_river_intent_asks_without_mutation():
    game, hero = _hero_at_river(**{CLUE: True})
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = river_open_intent_proposal("Zkusím tu něco udělat.", pkg, language="cs")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


@pytest.mark.parametrize("phrase,expected", [
    ("Zajistím řetěz s Guidance.", "river.secure_chain_guidance"),
    ("Carefully cross the chain using Guidance.", "river.balance_chain_guidance"),
])
def test_river_guidance_preserves_explicit_spell(phrase, expected):
    game = GameEngine()
    hero = game.create_character(1, "Guide", "human", "cleric")
    hero.location = RIVER
    hero.quest_flags[CLUE] = True
    proposal = lite_interpret(phrase, build_scene_package(hero))
    assert proposal and proposal.interaction_id == expected
    assert "Guidance" in proposal.normalized_action
    fighter = game.create_character(2, "Fighter", "human", "fighter")
    fighter.location = RIVER
    fighter.quest_flags[CLUE] = True
    denied = lite_interpret(phrase, build_scene_package(fighter))
    assert denied and denied.needs_clarification


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Secure the ferry chain with Guidance.", "en"),
        ("Zajistím řetěz s Guidance.", "cs"),
    ],
)
def test_post_slip_guidance_retry_accepts_free_text_once(phrase, language):
    game = GameEngine()
    hero = game.create_character(1, "Guide", "human", "cleric")
    hero.location = RIVER
    hero.quest_flags[CLUE] = True
    hero.quest_flags["river_chain_slipped"] = True

    retry = river_open_intent_proposal(
        phrase,
        build_scene_package(hero),
        language=language,
    )
    assert retry and not retry.needs_clarification
    assert retry.interaction_id == "river.secure_chain_guidance"
    assert "Guidance" in retry.normalized_action

    hero.quest_flags[FLAG_RIVER_CHAIN_GUIDANCE_RETRY_USED] = True
    spent = river_open_intent_proposal(
        phrase,
        build_scene_package(hero),
        language=language,
    )
    assert spent and spent.needs_clarification
    assert spent.interaction_id is None
    question = (spent.clarification_question or "").casefold()
    assert ("vyčerpaná" in question or "spent" in question)
    assert ("zranění" in question or "1d6" in question)


def _hero_river_scavenge() -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Reclaim", "human", "rogue")
    hero.location = RIVER
    hero.quest_flags = {
        "chapter_one_complete": True,
        FLAG_RIVER_KNOWN: True,
        "green_hand_camp_fallout_complete": True,
    }
    return game, hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("pay the scavengers off with gold", "river.pay_scavengers"),
        ("Vyjednám s vykradači mosazi u řeky.", "river.bargain_scavengers"),
        ("recover the river seals for Caldus", "river.recover_seals"),
        ("attack the scavengers blocking the silt", "river.fight_scavengers"),
    ],
)
def test_river_brass_scavenge_open_intent_maps(phrase, interaction_id):
    _, hero = _hero_river_scavenge()
    proposal = lite_interpret(phrase, build_scene_package(hero))
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.needs_clarification


def _hero_silt_heart_pulse() -> CharacterState:
    from app.engine.river_brass_scavenge import FLAG_RIVER_COMPLETE
    from app.engine.silt_heart_echo import FLAG_SETTLED

    _, hero = _hero_river_scavenge()
    hero.quest_flags.update(
        {
            "echo_ward_complete": True,
            "echo_ward_bound": True,
            "waterway_silt_heart_named": True,
            FLAG_RIVER_COMPLETE: True,
        }
    )
    hero.quest_flags.pop(FLAG_SETTLED, None)
    hero.inventory = ["Echo warning charm"]
    return hero


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("listen to the silt-heart pulse", "river.listen_silt_heart_echo"),
        ("Naslouchám pulzu siltového srdce u řeky.", "river.listen_silt_heart_echo"),
        ("attack the silt-heart surge", "river.fight_silt_heart_echo"),
        ("Zaútočím na vlnu siltového srdce.", "river.fight_silt_heart_echo"),
    ],
)
def test_silt_heart_open_intent_maps(phrase, interaction_id):
    hero = _hero_silt_heart_pulse()
    pkg = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(
        phrase,
        pkg,
        language="cs" if "Naslouch" in phrase or "Zaútoč" in phrase else "en",
    )
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.needs_clarification


def _hero_scout_breach_objective() -> CharacterState:
    from app.engine.river_brass_scavenge import FLAG_RIVER_COMPLETE, FLAG_RIVER_KNOWN
    from app.engine.waterway_silt_coda import FLAG_CHALK_SECURED, FLAG_GOSSIP_SEALED
    from app.engine.waterway_silt_breach import FLAG_BREACH_KNOWN

    _, hero = _hero_at_river()
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "echo_ward_bound": True,
            "silt_heart_echo_settled": True,
            "waterway_river_ledger_closed": True,
            "waterway_pilgrim_watch_complete": True,
            "soft_ledger_silt_market_hush_collected": True,
            "waterway_market_fence_line_heard": True,
            FLAG_CHALK_SECURED: True,
            FLAG_GOSSIP_SEALED: True,
            FLAG_BREACH_KNOWN: True,
            FLAG_RIVER_KNOWN: True,
            FLAG_RIVER_COMPLETE: True,
        }
    )
    return hero


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("listen to the heartbeat in the silt", "en"),
        ("listen to the heartbeat under the ferry silt breach", "en"),
        ("Naslouchám srdci v siltu u převozu.", "cs"),
        ("hide in the chain shadow and listen at the ferry silt breach", "en"),
        (
            "study the arcane resonance at the ferry silt breach and listen for what moves below",
            "en",
        ),
        ("pull and wrench the ferry chain to scout the silt breach under the hooks", "en"),
    ],
)
def test_lite_maps_listen_breach_when_scout_objective(phrase, language):
    hero = _hero_scout_breach_objective()
    pkg = build_scene_package(hero)
    assert build_scene_package(hero)["quest_context"]["objective_label"] == "Scout the ferry silt breach"
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "river.scout_silt_breach"
    assert not proposal.narrative_only
    norm = proposal.normalized_action.casefold()
    assert (
        "listen" in norm
        or "naslouch" in norm
        or "arcane" in norm
        or "resonance" in norm
        or "pull" in norm
        or "scout" in norm
    )


def test_lite_maps_listen_breach_without_scout_chip_visible():
    """Objective may bind before the scout chip is filtered into the interaction list."""
    from app.director.validator import validate_proposal

    hero = _hero_scout_breach_objective()
    from app.engine.river_brass_scavenge import FLAG_RIVER_KNOWN

    hero.quest_flags.pop(FLAG_RIVER_KNOWN, None)
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    phrase = "listen to the heartbeat in the silt"
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "river.scout_silt_breach"
    if "river.scout_silt_breach" not in ids:
        validated = validate_proposal(proposal, pkg, hero)
        assert validated.interaction_id == "river.scout_silt_breach"
        assert not validated.unsupported


def test_scout_breach_listen_text_survives_chip_validation():
    """Chip validation must not replace typed listen with scout-only suggested text."""
    from app.director.models import StructuredActionProposal
    from app.director.validator import validate_proposal
    from app.engine.river_brass_scavenge import FLAG_RIVER_COMPLETE
    from app.engine.waterway_silt_breach import FLAG_BREACH_KNOWN

    _, hero = _hero_at_river()
    hero.quest_flags.update(
        {
            "waterway_market_gossip_sealed": True,
            FLAG_BREACH_KNOWN: True,
            "echo_ward_bound": True,
            FLAG_RIVER_COMPLETE: True,
            "echo_ward_complete": True,
            "waterway_silt_heart_named": True,
        }
    )
    pkg = build_scene_package(hero)
    phrase = "listen to the heartbeat under the ferry silt breach"
    proposal = StructuredActionProposal(
        interaction_id="river.scout_silt_breach",
        normalized_action=phrase,
        intent_kind="explore",
        confidence=0.9,
    )
    validated = validate_proposal(proposal, pkg, hero)
    assert "listen" in validated.normalized_action.casefold()
    assert "heartbeat" in validated.normalized_action.casefold()


def test_silenced_breach_negotiate_clarifies_not_scavenger_bargain():
    _, hero = _hero_at_river()
    hero.quest_flags.update(
        {
            "green_hand_campaign_complete": True,
            "echo_ward_complete": True,
            "silt_heart_echo_settled": True,
            "waterway_market_gossip_sealed": True,
            "waterway_silt_breach_known": True,
            "waterway_silt_breach_scouted": True,
            "echo_ward_silenced": True,
            "silt_heart_echo_quiet": True,
        }
    )
    pkg = build_scene_package(hero)
    proposal = river_open_intent_proposal(
        "negotiate with the kobolds about the silt breach",
        pkg,
        language="en",
    )
    assert proposal is not None and proposal.needs_clarification
    question = (proposal.clarification_question or "").casefold()
    assert "will not bargain" in question
    assert "scavenger" not in question


@pytest.mark.parametrize(
    "phrase, interaction_id, language",
    [
        ("negotiate with the kobolds about the silt breach", "river.bargain_silt_breach", "en"),
        ("Vyjednám s koboldy o bahenním průlomu.", "river.bargain_silt_breach", "cs"),
        ("pay off the kobolds at the silt breach", "river.pay_silt_breach", "en"),
        ("Zaplatím koboldům u bahenního tunelu.", "river.pay_silt_breach", "cs"),
        ("fight the kobolds at the silt breach", "river.fight_silt_breach", "en"),
        ("Bojuj s koboldy v tunelu.", "river.fight_silt_breach", "cs"),
    ],
)
def test_typed_silt_breach_choices_map_to_the_visible_engine_interactions(
    phrase, interaction_id, language
):
    _, hero = _hero_at_river(
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    package = build_scene_package(hero)
    proposal = river_open_intent_proposal(phrase, package, language=language)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase, interaction_id, language",
    [
        ("negotiate with the kobolds about the silt breach", "river.bargain_silt_breach", "en"),
        ("Vyjednám s koboldy o bahenním průlomu.", "river.bargain_silt_breach", "cs"),
        ("pay off the kobolds at the silt breach", "river.pay_silt_breach", "en"),
        ("Zaplatím koboldům u bahenního tunelu.", "river.pay_silt_breach", "cs"),
        ("fight the kobolds at the silt breach", "river.fight_silt_breach", "en"),
        ("Bojuj s koboldy v tunelu.", "river.fight_silt_breach", "cs"),
    ],
)
def test_typed_silt_breach_choices_survive_the_full_player_text_pipeline(
    phrase, interaction_id, language
):
    _, hero = _hero_at_river(
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_known=True,
        waterway_silt_breach_scouted=True,
    )
    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=get_settings(),
            language=language,
        )
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == interaction_id
    assert interpreted.proposal.needs_clarification is False
