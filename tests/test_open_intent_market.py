"""Location-scoped Open Intent — Goblin Market free text → existing handlers."""

from __future__ import annotations

import pytest

from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.market_open_intent import classify_market_approach, market_open_intent_proposal
from app.director.scene_package import build_scene_package
from app.engine.models import CharacterState
from app.engine.service import GameEngine
from app.settings import get_settings

MARKET = "The Goblin Market"


def _hero_at_market(**flags: bool) -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Market Intent", "human", "rogue")
    hero.location = MARKET
    for key, value in flags.items():
        hero.quest_flags[key] = value
    return game, hero


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("survey the market", "en"),
        ("look around", "en"),
        ("what can I see here", "en"),
    ],
)
def test_market_survey_phrases_bind_explore_chip(phrase, language):
    _, hero = _hero_at_market(mc_helped_bandit=True)
    pkg = build_scene_package(hero)
    assert "explore.survey" in {row["interaction_id"] for row in pkg["interactions"]}
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "explore.survey"
    assert proposal.narrative_only is False


@pytest.mark.asyncio
async def test_buy_question_is_held_before_shop_passthrough():
    _, hero = _hero_at_market()
    gold_before = hero.gold
    result = await interpret_player_text(
        "can I buy a potion?",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="en",
    )

    assert result.kind == "clarification"
    assert result.proposal is not None
    assert result.proposal.interaction_id is None
    assert result.proposal.needs_clarification is True
    assert hero.gold == gold_before


@pytest.mark.parametrize(
    "phrase,approach",
    [
        ("Zeptám se Niba na ukradený zvon.", "ask_bell"),
        ("Where did the shrine bell go, Nib?", "ask_bell"),
        ("Ask Nib about the shrine bell.", "ask_bell"),
        ("podívat se na Nibův stánek", "inspect_stall"),
        ("Prohlédnu si Nibův stánek.", "inspect_stall"),
        ("I'll inspect Nib's stall carefully.", "inspect_stall"),
        ("Look over the wares on the counter.", "inspect_stall"),
        ("Předložím Nibovi banditský doklad.", "confront_ledger"),
        ("I'll confront Nib with the bandit ledger.", "confront_ledger"),
        ("Chci po něm 5 gp odškodné.", "demand_gold"),
        ("Demand 5 gp compensation from Nib.", "demand_gold"),
        ("Vyjednám slevu na léčivý lektvar.", "potion_discount"),
        ("Negotiate a cheaper healing potion with Nib.", "potion_discount"),
        ("Promluvím s Nibem.", "talk_nib"),
        ("Talk to Nib.", "talk_nib"),
        ("Zkusím tu něco udělat.", "ambiguous"),
        ("What should I do about Nib?", "ambiguous"),
        ("travel to The Shrine of the Forgotten", None),
        ("sneak past the bandits", None),
        ("search the junk behind the stalls", None),
        ("prohledej harampádí", None),
        ("trade the ledger for the shrine bell", "ledger_trade_bell"),
        ("Vyměním ledger za zvon.", "ledger_trade_bell"),
        ("demand the bell in exchange for the ledger", "ledger_trade_bell"),
        ("wave the ledger and demand the bell from Nib", "ledger_trade_bell"),
        ("get the shrine bell back from Nib", "ask_bell"),
        ("talk to Nib about the stolen bell", "ask_bell"),
        ("recover the stolen shrine bell from Nib", "ask_bell"),
        ("chci zpět ukradený zvon od Niba", "ask_bell"),
    ],
)
def test_classify_market_approaches_cs_en(phrase, approach):
    assert classify_market_approach(phrase) == approach


@pytest.mark.parametrize(
    "phrase",
    [
        "get the shrine bell back from Nib",
        "I need Nib to return the shrine bell",
        "promluvit s Nibem o kradeném zvonu",
    ],
)
def test_lite_maps_natural_nib_bell_phrases(phrase):
    _, hero = _hero_at_market(bell_quest_accepted=True)
    pkg = build_scene_package(hero)
    lang = "cs" if any(c in phrase for c in "ěščřžýáíéúůďťň") else "en"
    proposal = lite_interpret(phrase, pkg, language=lang)
    assert proposal is not None
    assert proposal.interaction_id is None
    assert proposal.needs_clarification is True
    assert proposal.clarification_question
    assert "persuade" in proposal.clarification_question.casefold() or "přesvěd" in proposal.clarification_question.casefold()


def test_lite_generic_ask_bell_routes_to_honor_when_proof_pressed():
    _, hero = _hero_at_market(
        bell_quest_accepted=True,
        disc_clue_sunken_corridor=True,
        corridor_brass_moon_pressed_on_nib=True,
        nib_bell_persuasion_failed=True,
    )
    pkg = build_scene_package(hero)
    proposal = lite_interpret("ask Nib about the shrine bell", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.ask_nib_bell"
    assert proposal.needs_clarification is False

    vague = lite_interpret("Zeptám se Niba na ukradený zvon.", pkg, language="cs")
    assert vague is not None
    assert vague.interaction_id == "market.ask_nib_bell"
    assert vague.needs_clarification is False
    assert vague.normalized_action == "ask Nib about the shrine bell"

    recover = lite_interpret("Znovu požádám Niba o chrámový zvon.", pkg, language="cs")
    assert recover is not None
    assert recover.interaction_id == "market.ask_nib_bell"
    assert recover.normalized_action == "ask Nib about the shrine bell"


def test_lite_browse_stall_binds_inspect_not_narrative_only():
    _, hero = _hero_at_market(bell_quest_accepted=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("browse Nib stall", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "market.inspect_stall"
    assert proposal.narrative_only is False


@pytest.mark.asyncio
async def test_api_browse_stall_normalized_action_reaches_engine():
    game, hero = _hero_at_market(bell_quest_accepted=True)
    flags_before = dict(hero.quest_flags)
    interpreted = await interpret_player_text(
        "browse Nib stall",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="en",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "market.inspect_stall"
    result, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert result.state_changed is True
    assert hero.quest_flags != flags_before or result.events


@pytest.mark.parametrize(
    "phrase,skill,interaction_id",
    [
        ("Persuade Nib", "Persuasion", "market.ask_nib_bell"),
        ("bluff Nib", "Deception", "market.bluff_nib_bell"),
        ("threaten Nib", "Intimidation", "market.intimidate_nib_bell"),
        ("Přesvědčit Niba", "Persuasion", "market.ask_nib_bell"),
        ("Obelhat Niba", "Deception", "market.bluff_nib_bell"),
        ("Zastrašit Niba", "Intimidation", "market.intimidate_nib_bell"),
    ],
)
def test_lite_maps_nib_social_chip_labels_not_narrative_only(phrase, skill, interaction_id):
    """Chip label typed verbatim must roll / clarify — not Lite narrative_only."""
    _, hero = _hero_at_market(bell_quest_accepted=True)
    pkg = build_scene_package(hero)
    lang = "cs" if any(c in phrase for c in "ěščřžýáíéúůďťň") else "en"
    proposal = lite_interpret(phrase, pkg, language=lang)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.interaction_id == interaction_id
    assert proposal.ability == skill
    assert proposal.needs_clarification is False
    assert "ask Nib about the shrine bell" in proposal.normalized_action


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Show Nib the broken-moon token", "en"),
        ("Ukaž Nibovi žeton s rozlomeným měsícem", "cs"),
        ("Confront Nib with the broken-moon token", "en"),
        ("Konfrontovat Niba žetonem zlomeného měsíce", "cs"),
        ("předlož Nibovi mosazný žeton", "cs"),
        ("present the brass token to Nib", "en"),
    ],
)
def test_lite_maps_live_broken_moon_token_chip_labels(phrase, language):
    """Visible token chip text must press brass moon — same as clicking the chip."""
    _, hero = _hero_at_market(
        bell_quest_accepted=True,
        disc_clue_sunken_corridor=True,
    )
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "market.press_brass_moon_token"
    assert proposal.normalized_action == "confront Nib with the broken-moon brass token"


@pytest.mark.asyncio
async def test_interpret_player_text_natural_brass_token_press():
    _, hero = _hero_at_market(
        bell_quest_accepted=True,
        disc_clue_sunken_corridor=True,
    )
    interpreted = await interpret_player_text(
        "předlož Nibovi mosazný žeton",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "market.press_brass_moon_token"
    assert interpreted.proposal.narrative_only is False


@pytest.mark.asyncio
async def test_czech_brass_invent_is_not_read_as_moon_token():
    _, hero = _hero_at_market(
        green_hand_campaign_complete=True,
        echo_ward_complete=True,
        silt_heart_echo_settled=True,
        waterway_market_gossip_sealed=True,
        waterway_silt_breach_complete=True,
        waterway_silt_breach_reported_caldus=True,
        waterway_ferry_quiet_standing_acknowledged=True,
        waterway_ferry_rumormonger_stung=True,
    )
    interpreted = await interpret_player_text(
        "vymyslím plán, jak vystopovat pašeráky mosazné křídy u Nibova plotu",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "market.invent_brass_scheme"
    assert interpreted.proposal.needs_clarification is False


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Ask Nib to honor the proof", "en"),
        ("Požádat Niba, aby uznal důkaz", "cs"),
    ],
)
def test_lite_maps_live_honor_proof_chip_labels(phrase, language):
    """After token press, visible honor chip must grant bell without clarifying to speak_nib."""
    _, hero = _hero_at_market(
        bell_quest_accepted=True,
        disc_clue_sunken_corridor=True,
        corridor_brass_moon_pressed_on_nib=True,
    )
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "market.ask_nib_bell"
    assert proposal.normalized_action == "ask Nib about the shrine bell"


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Ask Nib to honor the proof", "en"),
        ("Požádat Niba, aby uznal důkaz", "cs"),
    ],
)
def test_lite_honor_proof_chip_before_proof_does_not_persuade(phrase, language):
    """Honor chip wording before Nib recognizes proof must not bind '; persuade'."""
    _, hero = _hero_at_market(bell_quest_accepted=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert "; persuade" not in (proposal.normalized_action or "").casefold()
    assert "persuade" not in (proposal.normalized_action or "").casefold()


def test_lite_maps_ask_bell_and_inspect_when_available():
    _, hero = _hero_at_market(bell_quest_accepted=True)
    pkg = build_scene_package(hero)
    ask = lite_interpret("Zeptám se Niba na ukradený zvon.", pkg, language="cs")
    assert ask is not None
    assert ask.needs_clarification is True
    assert ask.interaction_id is None

    persuade = lite_interpret(
        "Přesvědčím Niba, aby vrátil chrámový zvon.",
        pkg,
        language="cs",
    )
    assert persuade is not None
    assert persuade.interaction_id == "market.ask_nib_bell"
    assert persuade.needs_clarification is False

    inspect = lite_interpret("I'll inspect Nib's stall carefully.", pkg, language="en")
    assert inspect is not None
    assert inspect.interaction_id == "market.inspect_stall"


def test_lite_maps_ledger_bargains_when_evidence_present():
    _, hero = _hero_at_market(bandit_shrine_evidence=True)
    hero.inventory.append("Shrine goods ledger")
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "market.confront_ledger" in ids

    confront = lite_interpret("I'll confront Nib with the bandit ledger.", pkg, language="en")
    assert confront is not None
    assert confront.interaction_id == "market.confront_ledger"

    discount = lite_interpret("Vyjednám slevu na léčivý lektvar.", pkg, language="cs")
    assert discount is not None
    assert discount.interaction_id == "market.ledger_potion_discount"


def test_lite_maps_natural_ledger_trade_phrasing():
    _, hero = _hero_at_market(bandit_shrine_evidence=True, bell_quest_accepted=True)
    hero.inventory.append("Shrine goods ledger")
    pkg = build_scene_package(hero)
    trade = lite_interpret("trade the ledger for the shrine bell", pkg, language="en")
    assert trade is not None
    assert trade.interaction_id == "market.ledger_trade_bell"
    assert trade.needs_clarification is False


def test_ask_bell_unavailable_clarifies_without_mutation():
    game, hero = _hero_at_market()
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = market_open_intent_proposal("Ask Nib about the shrine bell.", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


def test_ambiguous_market_intent_asks_without_mutation():
    game, hero = _hero_at_market(bell_quest_accepted=True)
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = market_open_intent_proposal("Zkusím tu něco udělat.", pkg, language="cs")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before
    assert game is not None


SHRINE = "The Shrine of the Forgotten"


def _hero_market_take_rumor_live() -> tuple[GameEngine, CharacterState]:
    return _hero_at_market(
        disc_clue_sunken_corridor=True,
        corridor_brass_moon_pressed_on_nib=True,
        bell_market_rumor=True,
    )


def _hero_at_shrine(**flags: bool) -> tuple[GameEngine, CharacterState]:
    game = GameEngine()
    hero = game.create_character(1, "Shrine Intent", "human", "rogue")
    hero.location = SHRINE
    for key, value in flags.items():
        hero.quest_flags[key] = value
    return game, hero


def _hero_shrine_sanction_live() -> tuple[GameEngine, CharacterState]:
    return _hero_at_shrine(
        disc_clue_sunken_corridor=True,
        corridor_brass_moon_pressed_on_nib=True,
        bell_market_rumor=True,
    )


@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("vezmu ty mosazné klepy k Caldusovi", "cs"),
        ("Vznést mosazné klepy k Caldusovi o požehnání", "cs"),
        ("Take the brass rumor to Caldus for sanction", "en"),
    ],
)
def test_lite_maps_take_brass_rumor_to_caldus_natural_phrases(phrase, language):
    _, hero = _hero_market_take_rumor_live()
    pkg = build_scene_package(hero)
    ix_ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "market.take_rumor_to_caldus" in ix_ids

    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "market.take_rumor_to_caldus"
    assert proposal.normalized_action == "travel to The Shrine of the Forgotten"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("vezmu ty mosazné klepy k Caldusovi", "cs"),
        ("Take the brass rumor to Caldus for sanction", "en"),
    ],
)
async def test_take_brass_rumor_travels_via_shrine_hop(phrase, language):
    from dataclasses import asdict

    from app.db import decode_character_state, encode_character_state
    from app.engine.equipment import load_character_state

    game, hero = _hero_market_take_rumor_live()
    before_location = hero.location

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language=language,
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "market.take_rumor_to_caldus"
    assert interpreted.action_text == "travel to The Shrine of the Forgotten"

    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert turn.state_changed
    assert before_location == MARKET
    assert hero.location == SHRINE
    assert SHRINE in hero.visited_locations

    restored = load_character_state(decode_character_state(encode_character_state(asdict(hero))))
    assert restored.location == SHRINE


@pytest.mark.parametrize(
    ("phrase", "language"),
    [
        ("požádám Calduse o požehnání tržních mosazných klepů", "cs"),
        ("Požádat Calduse o požehnání tržních mosazných klepů", "cs"),
        ("Ask Caldus to sanction the market brass rumor", "en"),
        ("zeptám se Calduse na mosazné klepy z trhu", "cs"),
    ],
)
def test_lite_maps_caldus_sanction_natural_phrases(phrase, language):
    _, hero = _hero_shrine_sanction_live()
    pkg = build_scene_package(hero)
    assert "shrine.talk_caldus_bell" in {row["interaction_id"] for row in pkg["interactions"]}

    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.narrative_only is False
    assert proposal.needs_clarification is False
    assert proposal.interaction_id == "shrine.talk_caldus_bell"
    assert proposal.normalized_action


@pytest.mark.asyncio
async def test_caldus_sanction_natural_phrase_accepts_quest_via_play_path():
    game, hero = _hero_shrine_sanction_live()
    before_flags = dict(hero.quest_flags)

    interpreted = await interpret_player_text(
        "požádám Calduse o požehnání tržních mosazných klepů",
        hero,
        narration_tier="lite",
        settings=get_settings(),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "shrine.talk_caldus_bell"
    assert "brass rumor" in interpreted.action_text.casefold() or "klep" in interpreted.action_text.casefold()

    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert turn.state_changed
    assert hero.quest_flags.get("bell_quest_accepted")
    assert before_flags.get("bell_quest_accepted") is not True


@pytest.mark.parametrize(
    "phrase",
    [
        "řeknu Caldusovi, že Nib uznal pečeť zlomeného měsíce",
        "půjdu za Caldusem s tím, co Nib přiznal",
        "zeptám se Niba, kde je ukradený zvon",
    ],
)
def test_take_rumor_ambiguous_phrases_still_clarify_or_reject(phrase):
    _, hero = _hero_market_take_rumor_live()
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language="cs")
    assert proposal is not None
    assert proposal.interaction_id != "market.take_rumor_to_caldus"
    if proposal.needs_clarification:
        assert proposal.narrative_only is False
    else:
        assert proposal.narrative_only is True or proposal.interaction_id is None
