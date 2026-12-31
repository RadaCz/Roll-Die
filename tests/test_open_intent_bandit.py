"""Open Intent Phase 2 — Bandit Camp stealth/social free text → skill challenges."""

from __future__ import annotations

import pytest

from app.director.bandit_open_intent import (
    bandit_open_intent_proposal,
    classify_bandit_approach,
    classify_fallout_approach,
)
from tests.test_bandit_camp_fallout import _camp_ready
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from app.engine.models import CharacterState
from app.engine.service import GameEngine
from app.engine.skill_challenges import FLAG_EVIDENCE, FLAG_STEALTH_DONE, try_skill_challenge


def _hero_at_camp() -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Bandit Intent", "human", "rogue")
    hero.location = "The Bandit Camp"
    return game, hero


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Zkusím se kolem nich proplížit.", "stealth"),
        ("Počkám, až stráž odvrátí zrak.", "stealth"),
        ("Najdu slabé místo v jejich obraně a proklouznu.", "stealth"),
        ("Proplížím se mezi stany.", "stealth"),
        ("Odvedu pozornost hlídek a proklouznu.", "stealth"),
        ("I'll sneak past them quietly.", "stealth"),
        ("I slip between the tents without a sound.", "stealth"),
        ("I'll distract the sentries and slip through.", "stealth"),
        ("I wait until the guard looks away, then creep past.", "stealth"),
        ("Zkusím ho přesvědčit, aby nás pustil.", "social"),
        ("Oklamu velitele, že jsem posel z trhu.", "social"),
        ("Pokusím se domluvit se strážemi.", "social"),
        ("I'll bluff the captain into letting us through.", "social"),
        ("I try to talk my way past the bandits.", "social"),
        ("I persuade them to let me pass.", "social"),
        ("Zkusím s nimi něco udělat.", "ambiguous"),
        ("What should I do about the camp?", "ambiguous"),
        ("inspect the room", None),
        ("travel to The Goblin Market", None),
    ],
)
def test_classify_bandit_approaches_cs_en(phrase, approach):
    assert classify_bandit_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("Zkusím se kolem nich proplížit.", "bandit.sneak_sentries"),
        ("Počkám, až stráž odvrátí zrak.", "bandit.sneak_sentries"),
        ("Odvedu pozornost hlídek a proklouznu.", "bandit.sneak_sentries"),
        ("I'll sneak past them quietly.", "bandit.sneak_sentries"),
        ("I'll distract the sentries and slip through.", "bandit.sneak_sentries"),
        ("Zkusím ho přesvědčit, aby nás pustil.", "bandit.bluff_captain"),
        ("I'll bluff the captain into letting us through.", "bandit.bluff_captain"),
        ("I persuade them to let me pass.", "bandit.bluff_captain"),
    ],
)
def test_lite_maps_bandit_open_intent(phrase, interaction_id):
    _, hero = _hero_at_camp()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs" if any(ord(c) > 127 for c in phrase) else "en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False
    assert "sneak past the bandit sentries" in proposal.normalized_action or (
        "bluff the bandit captain" in proposal.normalized_action
        or "persuade the bandit captain" in proposal.normalized_action
        or "intimidate the bandit captain" in proposal.normalized_action
    )


@pytest.mark.parametrize(
    "phrase,expect_id",
    [
        ("scout the bounty notice", "bandit.read_bounty"),
        ("look around camp", "explore.survey"),
        ("read the wanted poster", "bandit.read_bounty"),
    ],
)
def test_bandit_pre_fallout_scout_and_bounty_phrases_bind(phrase, expect_id):
    _, hero = _hero_at_camp()
    hero.quest_flags["vault_unlocked"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == expect_id
    assert proposal.narrative_only is False
    assert not proposal.needs_clarification


def test_bandit_pre_fallout_pay_heat_clarifies_not_narrative_only():
    _, hero = _hero_at_camp()
    hero.quest_flags["vault_unlocked"] = True
    pkg = build_scene_package(hero)
    proposal = lite_interpret("pay heat gold", pkg, language="en")
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None


def test_ambiguous_bandit_intent_asks_without_mutation():
    game, hero = _hero_at_camp()
    before_flags = dict(hero.quest_flags)
    before_gold = hero.gold
    pkg = build_scene_package(hero)
    proposal = bandit_open_intent_proposal("Zkusím s nimi něco udělat.", pkg, language="cs")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    # Clarification must not touch world state.
    assert hero.quest_flags == before_flags
    assert hero.gold == before_gold
    assert not hero.quest_flags.get(FLAG_STEALTH_DONE)
    assert not hero.quest_flags.get(FLAG_EVIDENCE)
    assert game is not None


@pytest.mark.parametrize(
    "phrase,interaction_id",
    [
        ("negotiate a deal about the Green Hand brass", "bandit.fallout_deal"),
        ("pay camp heat gold", "bandit.fallout_pay"),
        ("attack the captain's second", "bandit.fallout_fight"),
        ("persuade the camp to share the Green Hand runner purse", "bandit.fallout_deal"),
        ("bribe them to forget the pier brass", "bandit.fallout_pay"),
        ("draw steel on the captain's second", "bandit.fallout_fight"),
        ("Vyjednáme podíl na Green Hand mosazi v táboře.", "bandit.fallout_deal"),
        ("Zaplatím camp heat, ať tábor utichne.", "bandit.fallout_pay"),
        (
            "intimidate the camp into sharing the Green Hand brass purse",
            "bandit.fallout_deal",
        ),
    ],
)
def test_lite_maps_bandit_fallout_paraphrases(phrase, interaction_id):
    import random

    game = GameEngine(random.Random(2))
    hero = _camp_ready(game, mercy=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs" if any(ord(c) > 127 for c in phrase) else "en")
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert not proposal.narrative_only
    assert not proposal.needs_clarification


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("persuade the camp to share the Green Hand runner purse", "deal"),
        ("bribe them to forget the pier brass", "pay"),
        ("draw steel on the captain's second", "fight"),
    ],
)
def test_classify_fallout_approach(phrase, approach):
    assert classify_fallout_approach(phrase) == approach


def test_fallout_deal_intimidate_binds_not_captain_bluff():
    import random

    game = GameEngine(random.Random(2))
    hero = _camp_ready(game, mercy=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(
        "intimidate the camp into sharing the Green Hand brass purse",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "bandit.fallout_deal"
    assert proposal.ability == "Intimidation"
    assert proposal.interaction_id != "bandit.bluff_captain"


def test_engine_resolves_normalized_sneak_from_open_intent():
    """Natural CS phrase → Lite proposal → engine skill_check path (no narrative-only)."""
    game, hero = _hero_at_camp()
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Zkusím se kolem nich proplížit.", pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id == "bandit.sneak_sentries"
    action = proposal.normalized_action
    result = try_skill_challenge(game, hero, action)
    assert result is not None
    events = " ".join(result.events)
    assert "Stealth" in events
    assert hero.quest_flags.get(FLAG_STEALTH_DONE) or hero.quest_flags.get(FLAG_EVIDENCE)


@pytest.mark.parametrize(
    "phrase,interaction_id,ability",
    [
        (
            "I use the tent shadows to get past the sentries.",
            "bandit.sneak_sentries",
            "Stealth",
        ),
        (
            "Odvedu pozornost hlídek a proklouznu kolem stanů.",
            "bandit.sneak_sentries",
            "Stealth",
        ),
        (
            "I'll distract the sentries and slip between the tents.",
            "bandit.sneak_sentries",
            "Stealth",
        ),
        (
            "Chci projít kolem hlídek v krytu.",
            "bandit.sneak_sentries",
            "Stealth",
        ),
        (
            "I want to deceive the captain to let us through.",
            "bandit.bluff_captain",
            "Deception",
        ),
    ],
)
def test_bandit_creative_pass_watch_binds_skill_method(phrase, interaction_id, ability):
    _, hero = _hero_at_camp()
    pkg = build_scene_package(hero)
    lang = "cs" if any(ord(c) > 127 for c in phrase) else "en"
    proposal = lite_interpret(phrase, pkg, language=lang)
    assert proposal is not None
    assert proposal.interaction_id == interaction_id
    assert proposal.ability == ability
    assert not proposal.needs_clarification
