"""Open Intent Phase 3 — natural NPC talk → existing talk handlers."""

from __future__ import annotations

import pytest

from app.director.chapter_one_catalog import CORRIDOR, MARKET, SHRINE
from app.director.interpret import interpret_player_text
from app.director.lite_interpreter import lite_interpret
from app.director.npc_open_intent import classify_npc_open_intent, npc_open_intent_proposal
from app.director.scene_package import build_scene_package
from app.engine.npc_interactions import npc_id_from_action
from app.engine.service import GameEngine
from app.settings import Settings


def _hero(location: str, **flags):
    game = GameEngine()
    hero = game.create_character(1, "Npc Intent", "human", "fighter")
    hero.location = location
    hero.quest_flags.update(flags)
    return game, hero


@pytest.mark.parametrize(
    "phrase,kind",
    [
        ("Zeptám se Mary na nebezpečí ve vodě", "talk"),
        ("Varuji Maru před tím, co sleduje vodu", "talk"),
        ("Promluvím s Marou o řece", "talk"),
        ("Ask Mara about the waterway danger", "talk"),
        ("Warn Mara what I saw on the water", "talk"),
        ("I want to hear Mara's advice about the flooded path", "talk"),
        ("What do you remember about the waterway, Mara?", "talk"),
        ("Maro, co si pamatuješ?", "talk"),
        ("Mara, what do the wet footprints mean?", "talk"),
        ("Caldusi, co víš o zvonu?", "talk"),
        ("Caldusi co víš o zvonu?", "talk"),
        ("co ví Caldus o zvonu?", "talk"),
        ("what does Caldus know about the bell?", "talk"),
        ("Caldus, what do you know about the bell?", "talk"),
        ("Mara, can you explain what the wet footprints mean?", "talk"),
        ("Mara — why are the footprints wet?", "talk"),
        ("talk to Caldus", "talk"),
        ("Ask Caldus about the shrine bell", "talk"),
        ("přistoupit k Maře", "talk"),
        ("jít k Maře", "talk"),
        ("jít za Caldusem", "talk"),
        ("walk up to Nib", "talk"),
        ("Something with Mara", "ambiguous"),
        ("Co mám říct Maře?", "ambiguous"),
        ("inspect the wet footprints", None),
        ("travel to The Goblin Market", None),
        ("don't talk to Caldus", None),
        ("nechci se ptát Mary", None),
        ("if Caldus tells me where the bell is, I will go look", "ambiguous"),
        ("když mi Caldus řekne, kde je zvon, půjdu ho hledat", "ambiguous"),
    ],
)
def test_classify_npc_open_intent(phrase, kind):
    assert classify_npc_open_intent(phrase) == kind


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Zeptám se Mary na nebezpečí ve vodě", "cs"),
        ("Varuji Maru před tím, co sleduje vodu", "cs"),
        ("Promluvím s Marou o řece", "cs"),
        ("Ask Mara about the waterway danger", "en"),
        ("Warn Mara what I saw on the water", "en"),
        ("I want to hear Mara's advice about the flooded path", "en"),
    ],
)
def test_corridor_mara_topical_maps_to_talk(phrase, language):
    _, hero = _hero(CORRIDOR)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "corridor.talk_mara"
    assert proposal.needs_clarification is False
    assert proposal.narrative_only is False
    assert proposal.normalized_action == phrase


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "location, phrase",
    [
        (CORRIDOR, "Can I talk to Mara?"),
        (SHRINE, "Can I talk to Caldus?"),
    ],
)
async def test_npc_capability_question_does_not_bind_talk_or_quest(location, phrase):
    _, hero = _hero(location)
    result = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(),
        language="en",
    )

    assert result.kind == "clarification"
    assert result.proposal is not None
    assert result.proposal.interaction_id is None
    assert result.proposal.needs_clarification is True


def test_refusing_npc_talk_holds_back_instead_of_asking_what_to_say():
    import asyncio

    game, hero = _hero(SHRINE)
    before = dict(hero.quest_flags)
    for phrase, language in (
        ("don't talk to Caldus", "en"),
        ("nechci mluvit s Caldusem", "cs"),
    ):
        interpreted = asyncio.run(
            interpret_player_text(
                phrase,
                hero,
                narration_tier="lite",
                settings=Settings(),
                language=language,
            )
        )
        assert interpreted.kind != "clarification"
        result, _ = game.resolve_action(hero, phrase, None)
        assert not result.state_changed
        assert hero.quest_flags == before
        joined = " ".join(result.events).casefold()
        assert "hold back" in joined or "decide not" in joined or "unchanged" in joined


def test_ambiguous_mara_intent_clarifies_without_mutation():
    game, hero = _hero(CORRIDOR)
    before_flags = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = npc_open_intent_proposal("Something with Mara", pkg, language="en")
    assert proposal is not None
    assert proposal.needs_clarification is True
    assert proposal.interaction_id is None
    assert hero.quest_flags == before_flags
    assert game is not None


@pytest.mark.parametrize(
    "location,phrase,language,fragment",
    [
        (SHRINE, "talk to Mara", "en", "Sunken Corridor"),
        (SHRINE, "Ask Mara about the river", "en", "Sunken Corridor"),
        (SHRINE, "Zeptám se Mary na nebezpečí", "cs", "Potopen"),
        (CORRIDOR, "talk to Caldus", "en", "Shrine"),
        (CORRIDOR, "Ask Caldus about the bell", "en", "Shrine"),
        (MARKET, "Warn Mara about the water", "en", "Sunken Corridor"),
    ],
)
def test_absent_npc_clarifies_instead_of_inventing(location, phrase, language, fragment):
    _, hero = _hero(location)
    before = dict(hero.quest_flags)
    pkg = build_scene_package(hero)
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id is None
    assert proposal.needs_clarification is True
    assert fragment.casefold() in (proposal.clarification_question or "").casefold()
    assert hero.quest_flags == before


def test_engine_resolves_open_intent_mara_warning():
    game, hero = _hero(CORRIDOR)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Ask Mara about the waterway danger", pkg, language="en")
    assert proposal is not None
    assert proposal.interaction_id == "corridor.talk_mara"
    result, _ = game.resolve_action(hero, proposal.normalized_action, None)
    assert result is not None
    assert hero.quest_flags.get("mara_warned")
    assert hero.quest_flags.get("heard_waterway_danger")
    events = " ".join(result.events).casefold()
    assert "mara" in events
    assert "water" in events or "danger" in events or "river" in events


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("přistoupit k Maře", "cs"),
        ("jít k Maře", "cs"),
    ],
)
@pytest.mark.asyncio
async def test_unauthored_mara_approach_phrases_bind_talk_mara(phrase, language):
    game, hero = _hero(CORRIDOR)
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language=language,
    )
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.talk_mara"
    assert not interpreted.proposal.narrative_only
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.quest_flags.get("mara_warned") is True
    assert turn.state_changed is True


@pytest.mark.parametrize(
    "location,phrase,language,expected",
    [
        (SHRINE, "jít za Caldusem", "cs", "shrine.talk_caldus_bell"),
        (SHRINE, "přistoupit k Caldusovi", "cs", "shrine.talk_caldus_bell"),
        (MARKET, "jít za Nibem", "cs", "market.speak_nib"),
        (MARKET, "walk up to Nib", "en", "market.speak_nib"),
    ],
)
@pytest.mark.asyncio
async def test_npc_approach_phrases_bind_generic_talk(
    location, phrase, language, expected
):
    _, hero = _hero(location)
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language=language,
    )
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == expected
    assert not interpreted.proposal.narrative_only


@pytest.mark.asyncio
async def test_director_preserves_question_and_binds_the_validated_npc_target():
    game, hero = _hero(CORRIDOR)
    phrase = "Ask Mara about Caldus's shrine bell."

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="en",
    )

    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.talk_mara"
    assert interpreted.proposal.target_refs == ("mara",)
    assert phrase in interpreted.proposal.normalized_action
    assert interpreted.action_text.startswith("talk to mara: ")
    assert phrase in interpreted.action_text
    assert npc_id_from_action(interpreted.action_text) == "mara"

    before_unrelated_flags = {
        key: value for key, value in hero.quest_flags.items()
        if key not in {"mara_warned", "heard_waterway_danger"}
    }
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.quest_flags.get("mara_warned") is True
    assert hero.quest_flags.get("heard_waterway_danger") is True
    assert {
        key: value for key, value in hero.quest_flags.items()
        if key not in {"mara_warned", "heard_waterway_danger"}
    } == before_unrelated_flags
    assert any("Mara" in line for line in turn.events)
    assert not hero.quest_flags.get("bell_acquired")
    assert not hero.quest_flags.get("bell_quest_complete")


@pytest.mark.asyncio
async def test_czech_mara_question_about_studied_tracks_uses_generic_talk_resolver():
    game, hero = _hero(CORRIDOR, disc_track_sunken_corridor=True)
    phrase = "Zeptám se Mary na mokré stopy."

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="cs",
    )

    assert interpreted.kind == "normalized"
    assert interpreted.proposal is not None
    assert interpreted.proposal.interaction_id == "corridor.talk_mara"
    assert interpreted.proposal.target_refs == ("mara",)
    assert phrase in interpreted.action_text
    before_unrelated_flags = {
        key: value for key, value in hero.quest_flags.items()
        if key not in {"mara_warned", "heard_waterway_danger"}
    }
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert any("Mara nods at the wet trail" in line for line in turn.events)
    assert turn.events[0].startswith("Mara nods at the wet trail")
    assert turn.resolution["npc_line_roles"] == ["reply", "reply", "reply", "memory"]
    assert "New discovery:" in turn.events[2]
    assert "footprints" in turn.events[3]
    from app.api import build_narration_context

    context = build_narration_context(hero, phrase, tuple(turn.events), [], resolution=turn.resolution)
    assert context.scene_kind == "talk"
    again, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert again.events[0] == turn.events[0]
    assert again.resolution["npc_line_roles"] == ["reply", "memory", "memory", "memory"]
    assert "secure the ferry" in again.events[2]
    assert not again.state_changed
    assert hero.quest_flags.get("mara_warned") is True
    assert hero.quest_flags.get("heard_waterway_danger") is True
    assert {
        key: value for key, value in hero.quest_flags.items()
        if key not in {"mara_warned", "heard_waterway_danger"}
    } == before_unrelated_flags


def test_npc_recollections_never_replace_a_reply_or_a_requested_memory():
    game, hero = _hero(CORRIDOR, mara_warned=True, cellar_panel_opened=True)
    answer, _ = game.resolve_action(hero, "talk to mara: ask about the waterway", None)
    assert answer.resolution["npc_line_roles"] == ["reply", "reply", "memory"]
    assert "secure the ferry" in answer.events[1]
    assert "cellar passage" in answer.events[-1]
    recalled, _ = game.resolve_action(hero, "talk to mara: what do you remember?", None)
    assert recalled.events[0] == answer.events[-1]
    assert set(recalled.resolution["npc_line_roles"]) == {"reply"}

    game, hero = _hero(SHRINE, bell_quest_accepted=True, mc_took_altar_gold=True)
    talk, _ = game.resolve_action(hero, "talk to Caldus", None)
    assert talk.resolution["npc_line_roles"] == ["memory", "reply"]
    assert "Goblin Market" in talk.events[1]
    absent, _ = game.resolve_action(hero, "talk to Mara", None)
    assert "npc_line_roles" not in absent.resolution
    assert absent.resolution.get("intent_kind") != "talk"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "location,phrase",
    [
        (SHRINE, "Ask Mara about the river."),
        (CORRIDOR, "Ask Mara and Caldus about the footprints."),
    ],
)
async def test_director_clarifies_negated_absent_or_multiple_npc_requests(location, phrase):
    _, hero = _hero(location)
    before_flags = dict(hero.quest_flags)
    before_facts = list(hero.campaign_facts)

    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="en",
    )

    assert interpreted.kind == "clarification"
    assert interpreted.proposal is not None
    assert interpreted.proposal.needs_clarification
    assert interpreted.proposal.interaction_id is None
    assert hero.quest_flags == before_flags
    assert hero.campaign_facts == before_facts


@pytest.mark.asyncio
async def test_director_does_not_talk_or_inspect_when_player_refuses_mara():
    game, hero = _hero(CORRIDOR)
    before_flags = dict(hero.quest_flags)
    interpreted = await interpret_player_text(
        "Don't ask Mara about the wet footprints.",
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="en",
    )
    assert interpreted.kind != "normalized"
    assert interpreted.proposal is None or interpreted.proposal.interaction_id is None
    result, _ = game.resolve_action(hero, "Don't ask Mara about the wet footprints.", None)
    assert not result.state_changed
    assert hero.quest_flags == before_flags


def test_clarification_path_does_not_warn_mara():
    game, hero = _hero(CORRIDOR)
    pkg = build_scene_package(hero)
    proposal = lite_interpret("Something with Mara", pkg, language="en")
    assert proposal and proposal.needs_clarification
    # Clarification proposals must not be executed as talk; flags stay clean.
    assert not hero.quest_flags.get("mara_warned")
    assert game is not None


def _post_chapter_shrine_hero(**extra_flags):
    flags = {
        "bell_quest_accepted": True,
        "bell_quest_complete": True,
        "bell_found": True,
        "bell_acquired": True,
        "vault_hint_given": True,
        "vault_unlocked": True,
        "chapter_one_complete": True,
    }
    flags.update(extra_flags)
    return _hero(SHRINE, **flags)


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Tell Caldus the Warden fell", "en"),
        ("talk to Caldus about the Bell Warden", "en"),
        ("report the Warden victory to Caldus", "en"),
        ("tell Caldus about the pit", "en"),
        ("Ohlásím Caldusovi, že Strážce padl", "cs"),
        ("Řekni Caldusovi o Bell Wardenovi", "cs"),
        ("Promluvím s Caldusem o jámě", "cs"),
    ],
)
def test_post_chapter_warden_report_maps_from_natural_wording(phrase, language):
    _, hero = _post_chapter_shrine_hero()
    pkg = build_scene_package(hero)
    ids = {row["interaction_id"] for row in pkg["interactions"]}
    assert "shrine.report_warden_victory" in ids
    assert "shrine.speak_caldus" not in ids
    proposal = lite_interpret(phrase, pkg, language=language)
    assert proposal is not None
    assert proposal.interaction_id == "shrine.report_warden_victory"
    assert proposal.needs_clarification is False
    normalized = proposal.normalized_action.casefold()
    assert "bell warden" in normalized or phrase.casefold() in normalized


@pytest.mark.asyncio
async def test_natural_warden_report_sets_flag_and_clarification_does_not():
    from app.campaign_facts import fact_recall_line

    game, hero = _post_chapter_shrine_hero()
    pkg = build_scene_package(hero)
    interpreted = await interpret_player_text(
        "Tell Caldus the Warden fell",
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="en",
    )
    proposal = interpreted.proposal
    assert proposal and proposal.interaction_id == "shrine.report_warden_victory"
    result, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert result.state_changed is True
    assert hero.quest_flags.get("caldus_warden_victory_reported") is True
    events = " ".join(result.events).casefold()
    assert "warden" in events
    report_fact = next(
        row for row in hero.campaign_facts if row["fact_id"] == "story:caldus:warden_victory_reported"
    )
    assert fact_recall_line(report_fact) == "Caldus remembers you brought word that the Bell Warden fell."

    game2, hero2 = _post_chapter_shrine_hero()
    before = dict(hero2.quest_flags)
    pkg2 = build_scene_package(hero2)
    clarify = lite_interpret("Something with Caldus", pkg2, language="en")
    assert clarify and clarify.needs_clarification
    assert clarify.interaction_id is None
    assert hero2.quest_flags == before
    assert not hero2.quest_flags.get("caldus_warden_victory_reported")
    assert not any(
        row.get("fact_id") == "story:caldus:warden_victory_reported"
        for row in hero2.campaign_facts
    )


@pytest.mark.parametrize(
    "phrase,language,expected",
    [
        ("Zeptám se Mary na mokré stopy.", "cs", "corridor.talk_mara"),
        ("Ask Mara about the wet footprints.", "en", "corridor.talk_mara"),
        ("Prohlédnu mokré stopy.", "cs", "corridor.inspect_tracks"),
        ("Inspect the wet footprints.", "en", "corridor.inspect_tracks"),
        ("Promluvím s Marou a Caldusem.", "cs", None),
        ("Talk to Mara and Caldus.", "en", None),
        ("Nechci mluvit s Marou.", "cs", None),
        ("Don't ask Mara about the footprints.", "en", None),
    ],
)
def test_corridor_talk_and_exploration_do_not_steal_each_others_intents(phrase, language, expected):
    _, hero = _hero(CORRIDOR)
    before = dict(hero.quest_flags)
    proposal = lite_interpret(phrase, build_scene_package(hero), language=language)
    if phrase.casefold().startswith(("nechci", "don't", "dont")):
        assert proposal is None or proposal.interaction_id is None
        assert proposal is None or not proposal.interaction_id
        result, _ = GameEngine().resolve_action(hero, phrase, None)
        assert not result.state_changed
        assert hero.quest_flags == before
        return
    assert proposal is not None
    assert proposal.interaction_id == expected
    assert proposal.needs_clarification is (expected is None)
    assert hero.quest_flags == before


def test_roster_names_do_not_match_inside_other_words():
    assert classify_npc_open_intent("Ask about the nightmare") is None


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("Ask Mara about Caldus.", "en"),
        ("Talk to Mara about Nib.", "en"),
        ("Zeptám se Mary na Calduse.", "cs"),
        ("Promluvím s Marou o Nibovi.", "cs"),
    ],
)
def test_dialogue_topic_npc_is_not_a_second_addressee(phrase, language):
    _, hero = _hero(CORRIDOR)
    proposal = lite_interpret(phrase, build_scene_package(hero), language=language)
    assert proposal and not proposal.needs_clarification
    assert proposal.interaction_id == "corridor.talk_mara"
    assert proposal.target_refs == ("mara",)


@pytest.mark.parametrize("phrase", [
    "Ask Mara and Caldus about the footprints.",
    "Zeptám se Mary a Calduse na stopy.",
    "Ask Caldus about Mara.",
])
def test_dialogue_does_not_choose_present_npc_over_actual_addressee(phrase):
    _, hero = _hero(CORRIDOR)
    proposal = lite_interpret(phrase, build_scene_package(hero))
    assert proposal and proposal.needs_clarification
    assert proposal.interaction_id is None


@pytest.mark.parametrize("phrase", [
    "Inspect the footprints near Mara.",
    "Inspect the note about Mara.",
    "Prohlédnu stopy u Mary.",
    "Prozkoumám zápis o Caldusovi.",
])
def test_npc_reference_alone_does_not_turn_exploration_into_dialogue(phrase):
    assert classify_npc_open_intent(phrase) is None


@pytest.mark.parametrize("phrase", ["Mara about the waterway", "Mara o řece"])
def test_npc_topic_shorthand_remains_available(phrase):
    assert classify_npc_open_intent(phrase) == "talk"


def test_corridor_inspection_near_mara_is_not_dialogue():
    _, hero = _hero(CORRIDOR)
    proposal = lite_interpret("Inspect the footprints near Mara.", build_scene_package(hero))
    assert proposal and not proposal.needs_clarification
    assert proposal.interaction_id == "corridor.inspect_tracks"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phrase,language",
    [
        ("talk to Caldus", "en"),
        ("promluvím s Caldusem", "cs"),
    ],
)
async def test_generic_caldus_talk_does_not_accept_the_bell_quest(phrase, language):
    game, hero = _hero(SHRINE)
    interpreted = await interpret_player_text(
        phrase,
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language=language,
    )
    assert interpreted.kind == "normalized"
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert not hero.quest_flags.get("bell_quest_accepted")
    assert not turn.state_changed
    joined = " ".join(turn.events).casefold()
    assert "agree to recover" not in joined


@pytest.mark.asyncio
async def test_topical_czech_caldus_ask_still_accepts_the_bell_quest():
    game, hero = _hero(SHRINE)
    interpreted = await interpret_player_text(
        "Chci se Calduse zeptat, co ví o ukradeném zvonu.",
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="cs",
    )
    assert interpreted.kind == "normalized"
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert hero.quest_flags.get("bell_quest_accepted")
    assert turn.state_changed


@pytest.mark.asyncio
async def test_generic_caldus_talk_does_not_sanction_market_rumor():
    game, hero = _hero(
        SHRINE,
        disc_clue_sunken_corridor=True,
        corridor_brass_moon_pressed_on_nib=True,
        bell_market_rumor=True,
    )
    interpreted = await interpret_player_text(
        "talk to Caldus",
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="en",
    )
    assert interpreted.kind == "normalized"
    turn, _ = game.resolve_action(hero, interpreted.action_text, None)
    assert not hero.quest_flags.get("bell_quest_accepted")
    assert not turn.state_changed


@pytest.mark.parametrize(
    "phrase,language",
    [
        ("if Caldus tells me where the bell is, I will go look", "en"),
        ("když mi Caldus řekne, kde je zvon, půjdu ho hledat", "cs"),
    ],
)
def test_conditional_caldus_ask_clarifies_without_accepting_the_bell(phrase, language):
    import asyncio

    from app.director.interpret import interpret_player_text

    game, hero = _hero(SHRINE)
    interpreted = asyncio.run(
        interpret_player_text(
            phrase,
            hero,
            narration_tier="lite",
            settings=Settings(_env_file=None),
            language=language,
        )
    )
    assert interpreted.kind == "clarification"
    if language == "cs":
        assert "Caldusovi" in (interpreted.player_message or "")
        assert "Caldus," not in (interpreted.player_message or "")
    assert not hero.quest_flags.get("bell_quest_accepted")
    turn, _ = game.resolve_action(hero, phrase, None)
    assert not hero.quest_flags.get("bell_quest_accepted")
    assert not turn.state_changed


@pytest.mark.asyncio
async def test_absent_mara_czech_clarification_uses_local_place_name():
    game, hero = _hero("The Forgotten Crypt")
    interpreted = await interpret_player_text(
        "zeptám se Mary na hlubší tep",
        hero,
        narration_tier="lite",
        settings=Settings(_env_file=None),
        language="cs",
    )
    assert interpreted.kind == "clarification"
    message = interpreted.player_message or ""
    assert "Potopené chodbě" in message
    assert "The Sunken Corridor" not in message


def test_direct_address_question_stays_with_mara_instead_of_inspecting_tracks():
    _, hero = _hero(CORRIDOR)
    for phrase in (
        "Mara, what do the wet footprints mean?",
        "Mara, can you explain what the wet footprints mean?",
        "Mara — why are the footprints wet?",
    ):
        proposal = lite_interpret(phrase, build_scene_package(hero), language="en")
        assert proposal is not None
        assert proposal.interaction_id == "corridor.talk_mara"
        assert proposal.target_refs == ("mara",)
        assert proposal.normalized_action == phrase


@pytest.mark.parametrize("question,expected", [
    ("ask Mara about the brass token", "Look for a brass token"),
    ("ask Mara about the wet footprints", "Study them first"),
])
def test_mara_answers_undiscovered_clue_without_granting_it(question, expected):
    game, hero = _hero(CORRIDOR, mara_warned=True, heard_waterway_danger=True)
    before = dict(hero.quest_flags)
    turn, _ = game.resolve_action(hero, "talk to mara: " + question, None)
    assert expected in turn.events[0]
    assert hero.quest_flags == before
    assert not turn.state_changed
