"""Shared social price/pay phrasing — landing toll + wharf crate hush."""

from app.engine.green_hand_arc import try_inquire_or_pay_green_hand_toll
from app.engine.social_inquiry import (
    CRATE_HUSH_SUBJECT_RE,
    TOLL_SUBJECT_RE,
    fold_social_text,
    is_ask_price_inquiry,
    is_explicit_pay_consent,
)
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