"""Shared social price/pay phrasing — landing toll + wharf crate hush."""

from app.engine.green_hand_arc import try_inquire_or_pay_green_hand_toll
from app.engine.social_inquiry import (
    CRATE_HUSH_SUBJECT_RE,
    TOLL_SUBJECT_RE,
    fold_social_text,
    is_ask_price_inquiry,
    is_conditional_intent,
    is_explicit_pay_consent,
    is_refuse_pay_at_scene,
    is_shared_social_attempt,
    resolve_social_skill,
)
from app.director.normal_interpreter import interpret_deterministic_normal
from app.engine.service import GameEngine
from app.engine.broken_moon_wharf import try_inquire_crate_hush_price
from app.director.lite_interpreter import lite_interpret
from app.director.scene_package import build_scene_package
from tests.test_open_intent_broken_moon_wharf import _hero_at_wharf
def test_shared_price_inquiry_landing_phrases():
    for phrase in (
        "how much does the toll cost at the pier",
        "kolik stojí mýto u přístaviště",
        "what is the price for Rell toll gold",
    ):
        folded = fold_social_text(phrase)
        assert is_ask_price_inquiry(folded, subject_re=TOLL_SUBJECT_RE)
        assert not is_explicit_pay_consent(folded, subject_re=TOLL_SUBJECT_RE)


def test_shared_pay_consent_landing_phrases():
    for phrase in (
        "pay the green hand toll in gold",
        "zaplatím mýto Rellovi",
    ):
        folded = fold_social_text(phrase)
        assert is_explicit_pay_consent(folded, subject_re=TOLL_SUBJECT_RE)
        assert not is_ask_price_inquiry(folded, subject_re=TOLL_SUBJECT_RE)


def test_conditional_pay_is_not_consent():
    folded = fold_social_text("I will pay Rell's toll if he drops the rope first")
    assert is_conditional_intent(folded)
    assert not is_explicit_pay_consent(folded, subject_re=TOLL_SUBJECT_RE)


def test_embedded_question_is_not_a_conditional_hedge():
    committed = (
        "Poslouchám u kamenné desky, jestli za ní někdo je.",
        "Podívám se do spáry, jestli tam něco uvízlo.",
        "I listen at the stone panel to see if anyone is behind it.",
        "ask Caldus if he knows where the bell is",
        "zeptám se Calduse, jestli ví o zvonu",
    )
    hedges = (
        "if the door is locked I will search the walls",
        "když jsou dveře zamčené, prohledám zdi",
        "jestli najdu stopu, půjdu dál",
        "I will pay Rell's toll if he drops the rope first",
        "look at the panel, if it is safe I will open it",
    )
    for phrase in committed:
        assert not is_conditional_intent(fold_social_text(phrase)), phrase
    for phrase in hedges:
        assert is_conditional_intent(fold_social_text(phrase)), phrase


def test_czech_refuse_pay_is_not_consent():
    folded = fold_social_text("odmítám zaplatit mýto")
    assert not is_explicit_pay_consent(folded, subject_re=TOLL_SUBJECT_RE)
    game = GameEngine()
    hero = game.create_character(0, "T", "human", "fighter")
    hero.location = "The Moonbroken Landing"
    hero.quest_flags = {
        "green_hand_quest_accepted": True,
        "moonbroken_landing_surveyed": True,
    }
    hero.gold = 40
    result = try_inquire_or_pay_green_hand_toll(hero, "odmítám zaplatit mýto")
    assert result is None or not result.state_changed
    assert hero.gold == 40
    assert not hero.quest_flags.get("green_hand_toll_paid")


def test_shared_price_inquiry_wharf_phrases():
    for phrase in (
        "how much does Sera want for crate hush",
        "kolik zlata chce Sera za umlčení bedny",
    ):
        folded = fold_social_text(phrase)
        assert is_ask_price_inquiry(folded, subject_re=CRATE_HUSH_SUBJECT_RE)


def test_landing_engine_quote_uses_shared_inquiry():
    game = GameEngine()
    hero = game.create_character(0, "T", "human", "fighter")
    hero.location = "The Moonbroken Landing"
    hero.quest_flags = {
        "green_hand_quest_accepted": True,
        "moonbroken_landing_surveyed": True,
        "silt_heart_echo_steel": True,
    }
    result = try_inquire_or_pay_green_hand_toll(
        hero, "how much does the toll cost at the pier"
    )
    assert result is not None
    assert not result.state_changed
    joined = " ".join(result.events)
    assert "gp" in joined
    assert "steel" in joined.lower() or "9" in joined


def test_wharf_open_intent_binds_price_chip():
    _, hero = _hero_at_wharf(silt_heart_echo_steel=True)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("how much does Sera want for crate hush", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "wharf.ask_crate_hush_price"
    assert not proposal.needs_clarification


def test_wharf_engine_quote_echo_steel():
    game, hero = _hero_at_wharf(silt_heart_echo_steel=True)
    result = try_inquire_crate_hush_price(hero, "how much does Sera want for crate hush")
    assert result is not None
    joined = " ".join(result.events)
    assert "gp" in joined
    assert "Persuasion" in joined or "DC" in joined


def test_shared_social_goal_method_intimidate_at_landing():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    folded = fold_social_text(
        "I fix Rell with a cold stare until he drops the false toll"
    )
    assert is_shared_social_attempt(folded, pkg)
    assert resolve_social_skill(
        "I fix Rell with a cold stare until he drops the false toll", pkg
    ) == "Intimidation"


def _hero_at_landing():
    game = GameEngine()
    hero = game.create_character(1, "Landing Intent", "human", "fighter")
    hero.location = "The Moonbroken Landing"
    hero.quest_flags["caldus_warden_victory_reported"] = True
    hero.quest_flags["green_hand_quest_accepted"] = True
    hero.quest_flags["moonbroken_landing_surveyed"] = True
    return game, hero


def test_refusing_talk_is_not_refuse_pay():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    for phrase in (
        "don't talk to Rell",
        "nechci mluvit s Reltem",
        "don't talk to Caldus",
    ):
        folded = fold_social_text(phrase)
        assert not is_refuse_pay_at_scene(folded, pkg)
        proposal = interpret_deterministic_normal(phrase, pkg, language="en")
        question = (proposal.clarification_question or "").casefold() if proposal else ""
        assert "refuse to pay" not in question
        assert "persuade, bluff, or intimidate" not in question


def test_refuse_pay_at_landing_clarifies():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    folded = fold_social_text("I won't pay Rell's toll — not a single coin")
    assert is_refuse_pay_at_scene(folded, pkg)
    proposal = interpret_deterministic_normal(
        "I won't pay Rell's toll — not a single coin", pkg, language="en"
    )
    assert proposal is not None
    assert proposal.needs_clarification


def test_normal_deterministic_goal_method_binds_persuade_chip():
    _, hero = _hero_at_landing()
    pkg = build_scene_package(hero)
    proposal = interpret_deterministic_normal(
        "I fix Rell with a cold stare until he drops the false toll",
        pkg,
        language="en",
    )
    assert proposal is not None
    assert proposal.interaction_id == "landing.persuade_rell"
    assert proposal.ability == "Intimidation"
    assert "cold stare" in (proposal.normalized_action or "").casefold()