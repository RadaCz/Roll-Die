"""Location-scoped Open Intent — Forgotten Crypt free text → existing handlers."""

from __future__ import annotations

import pytest

from app.director.crypt_open_intent import classify_crypt_approach, crypt_open_intent_proposal
from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.settings import get_settings
from app.director.scene_package import build_scene_package
from app.engine.models import CharacterState
from app.engine.service import GameEngine

CRYPT = "The Forgotten Crypt"


def _hero_at_crypt(**flags: bool) -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Crypt Intent", "human", "wizard")
    hero.location = CRYPT
    for key, value in flags.items():
        hero.quest_flags[key] = value
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("podívat se na sarkofág", "inspect"),
        ("Prohlédnu si prasklý sarkofág.", "inspect"),
        ("Prozkoumám tu hrobku.", "inspect"),
        ("Prohlédnu rakev ozvěny", "inspect"),
        ("Prozkoumám rakev", "inspect"),
        ("Otevřu rakev", "inspect"),
        ("I'll inspect the cracked sarcophagus.", "inspect"),
        ("Examine the niche in the crypt.", "inspect"),
        ("Examine the echo-touched coffin.", "inspect"),
        ("Look inside the coffin.", "inspect"),
        ("Studuju echo relikvii za ochranami.", "investigate"),
        ("Zkusím získat útržek echa.", "investigate"),
        ("Získám střep ozvěny ze sarkofágu", "investigate"),
        ("Seberu střep ozvěny", "investigate"),
        ("I'll investigate the relic wards.", "investigate"),
        ("Study the echo shard with History.", "investigate"),
        ("take the echo shard from the relic", "investigate"),
        ("Grab the Echo shard", "investigate"),
        ("Decipher the warding on the relic.", "investigate"),
        ("Zkusím tu něco udělat.", "ambiguous"),
        ("What should I do about the relic?", "ambiguous"),
        ("Nechci sahat na sarkofág.", "ambiguous"),
        ("travel to The Underground River", None),
        ("talk to Caldus", None),
        ("search the collapsed biers", None),
        ("prohledej máry", None),
    ],
)
def test_classify_crypt_approaches_cs_en(phrase, approach):
    assert classify_crypt_approach(phrase) == approach


def test_lite_maps_inspect_when_sarcophagus_available():
    _, hero = _hero_at_crypt()
    pkg = build_scene_package(hero)
    inspect = lite_interpret("Prohlédnu si prasklý sarkofág.", pkg, language="cs")
    assert inspect is not None
    assert inspect.interaction_id == "crypt.inspect_sarcophagus"
    assert inspect.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,interaction_id,method",
    [
        ("bind the Echo Ward with Religion", "crypt.bind_echo_religion", "Religion"),
        ("bind the Echo Ward with History", "crypt.bind_echo_history", "History"),
        ("silence the Echo Ward with Arcana", "crypt.silence_echo_arcana", "Arcana"),
        ("silence the Echo Ward with Intimidation", "crypt.silence_echo_intimidation", "Intimidation"),
    ],
)
def test_echo_open_intent_keeps_explicit_player_method(phrase, interaction_id, method):
    _, hero = _hero_at_crypt(
        green_hand_campaign_complete=True,
        echo_ward_quest_offered=True,
        echo_ward_quest_accepted=True,
        echo_ward_trap_disarmed=True,
    )
    package = build_scene_package(hero)
    assert interaction_id in {row["interaction_id"] for row in package["interactions"]}
    proposal = lite_interpret(phrase, package, language="en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert method in proposal.normalized_action


@pytest.mark.parametrize(
    "phrase,interaction_id,method",
    [
        ("svážu ozvěnu s Religion", "crypt.bind_echo_religion", "Religion"),
        ("umlčím ozvěnu s Arcana", "crypt.silence_echo_arcana", "Arcana"),
        ("zaútočím na mosazný stín", "crypt.fight_echo_ward", None),
    ],
)
def test_czech_echo_open_intent_keeps_the_player_path(phrase, interaction_id, method):
    """Czech free text must select the same authored Echo Ward choices as English."""
    _, hero = _hero_at_crypt(
        green_hand_campaign_complete=True,
        echo_ward_quest_offered=True,
        echo_ward_quest_accepted=True,
        echo_ward_trap_disarmed=True,
    )
    package = build_scene_package(hero)
    proposal = lite_interpret(phrase, package, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    if method:
        assert method in proposal.normalized_action


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Examine the echo-touched coffin.", "en"),
        ("Look inside the coffin.", "en"),
        ("Prohlédnu rakev ozvěny", "cs"),
        ("Prozkoumám rakev", "cs"),
        ("Otevřu rakev", "cs"),
    ],
)
def test_natural_coffin_rakev_binds_inspect(phrase, language):
    """Coffin/rakev wording must bind the sarcophagus chip, not narrate away."""
    _, hero = _hero_at_crypt()
    pkg = build_scene_package(hero)
    assert "crypt.inspect_sarcophagus" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "crypt.inspect_sarcophagus"
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


def test_lite_maps_investigate_after_inspect_flag():
    _, hero = _hero_at_crypt(crypt_sarcophagus_inspected=True)
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "crypt.investigate_relic" in ids

    study = lite_interpret("I'll investigate the relic wards.", pkg, language="en")
    assert study is not None
    assert study.interaction_id == "crypt.investigate_relic"


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("take the echo shard from the relic", "en"),
        ("Grab the Echo shard", "en"),
        ("claim the echo relic", "en"),
        ("Získám střep ozvěny ze sarkofágu", "cs"),
        ("Seberu střep ozvěny", "cs"),
        ("Vezmu relikvii", "cs"),
    ],
)
def test_natural_claim_echo_shard_binds_after_inspect(phrase, language):
    _, hero = _hero_at_crypt(crypt_sarcophagus_inspected=True)
    pkg = build_scene_package(hero)
    assert "crypt.investigate_relic" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "crypt.investigate_relic"
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False


def test_investigate_before_inspect_clarifies_without_mutation():
    game, hero = _hero_at_crypt()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = crypt_open_intent_proposal("Study the echo relic.", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


def test_ambiguous_crypt_intent_asks_without_mutation():
    game, hero = _hero_at_crypt()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = crypt_open_intent_proposal("Zkusím tu něco udělat.", pkg, language="cs")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


def test_claimed_relic_clarifies_without_mutation():
    game, hero = _hero_at_crypt(crypt_relic_claimed=True, crypt_sarcophagus_inspected=True)
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = crypt_open_intent_proposal("I'll inspect the cracked sarcophagus.", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


@pytest.mark.parametrize("phrase,skill", [
    ("Study the echo shard with History.", "History"),
    ("Study the relic with Arcana.", "Arcana"),
    ("Study the relic with Religion.", "Religion"),
])
def test_explicit_relic_skill_survives_validation(phrase, skill):
    from app.director.validator import validate_proposal

    _, hero = _hero_at_crypt(crypt_sarcophagus_inspected=True)
    package = build_scene_package(hero)
    proposal = lite_interpret(phrase, package)
    assert proposal and proposal.ability == skill
    validated = validate_proposal(proposal, package, hero)
    assert validated.ability == skill
    from app.engine.crypt_relic import _skill_for_action
    assert _skill_for_action(validated.normalized_action.casefold()) == skill


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("podívat se na škrábance na víku", "cs"),
        ("look at the claw marks on the lid", "en"),
        ("Prozkoumat škrábance na víku", "cs"),
    ],
)
def test_crypt_claw_marks_natural_look_phrases(phrase, language):
    _, hero = _hero_at_crypt()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "crypt.inspect_claw_marks"
    assert not proposal.narrative_only


@pytest.mark.asyncio
async def test_interpret_crypt_infinitive_scratch_look_on_lid():
    _, hero = _hero_at_crypt()
    result = await interpret_player_text(
        "podívat se na škrábance na víku",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert result.kind == "normalized"
    assert result.proposal is not None
    assert result.proposal.interaction_id == "crypt.inspect_claw_marks"
    assert not result.proposal.narrative_only


def test_echo_aftermath_revisit_claw_marks_paraphrase():
    _, hero = _hero_at_crypt(echo_ward_complete=True)
    pkg = build_scene_package(hero)
    assert "crypt.revisit_claw_marks_after_echo" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    for phrase in (
        "study the claw marks left after the Echo Ward",
        "look at the claw scratches on the lid again",
        "podívat se na škrábance na víku",
    ):
        proposal = lite_interpret(phrase, pkg, language="en")
        assert proposal is not None
        assert proposal.interaction_id == "crypt.revisit_claw_marks_after_echo"
        assert not proposal.needs_clarification
        assert not proposal.narrative_only


def test_echo_aftermath_revisit_sarcophagus_paraphrase():
    _, hero = _hero_at_crypt(echo_ward_complete=True)
    pkg = build_scene_package(hero)
    assert "crypt.revisit_sarcophagus_after_echo" in {
        row["interaction_id"] for row in pkg["interactions"]
    }
    for phrase, language in (
        ("confirm the empty niche in the cracked sarcophagus", "en"),
        ("look at the sarcophagus after the echo ward", "en"),
        ("podívám se na sarkofág po echo ward", "cs"),
        ("prohlédnu prasklý sarkofág", "cs"),
        ("inspect the cracked sarcophagus", "en"),
    ):
        proposal = lite_interpret(phrase, pkg, language=language)
        assert proposal is not None
        assert proposal.interaction_id == "crypt.revisit_sarcophagus_after_echo"
        assert not proposal.needs_clarification
        assert not proposal.narrative_only


def test_detect_magic_on_crypt_wards_does_not_fall_back_to_skill_check():
    game = GameEngine()
    hero = game.create_character(1, "Caster", "human", "wizard")
    hero.location = CRYPT
    hero.quest_flags["crypt_sarcophagus_inspected"] = True
    from tests.test_spells import grant_wizard_spell

    grant_wizard_spell(hero, "Detect Magic")
    hero.spell_slots = {1: 1}
    proposal = lite_interpret("Study the wards using Detect Magic.", build_scene_package(hero))
    assert proposal and proposal.interaction_id == "crypt.detect_magic_wards"
    result, monster = game.resolve_action(hero, proposal.normalized_action, None)
    assert result.state_changed and monster is None
    assert hero.spell_slots.get(1, 0) == 0
    assert hero.quest_flags.get("crypt_relic_claimed")
