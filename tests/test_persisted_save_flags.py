"""Phase 1 #1 — quest_flags ↔ campaign_facts persistence spine."""

from __future__ import annotations

import random
from dataclasses import asdict

from app.campaign_facts import hydrate_campaign_facts_on_load, persist_quest_flags_to_facts
from app.db import decode_character_state, encode_character_state
from app.engine.echo_ward import (
    FLAG_ACCEPTED as ECHO_FLAG_ACCEPTED,
    FLAG_BOUND as ECHO_FLAG_BOUND,
    FLAG_COMPLETE as ECHO_FLAG_COMPLETE,
)
from app.engine.equipment import load_character_state
from app.engine.green_hand_arc import (
    FLAG_CUSTOMER_RATE,
    FLAG_LANDING_SURVEYED,
    FLAG_NAMED_FENCE,
    FLAG_NORTH_YARD_KNOWN,
    FLAG_PARTIAL_INTEL,
    FLAG_QUEST_ACCEPTED,
    FLAG_SOFT_LEDGER_READ,
)
from app.engine.persisted_save_flags import (
    ECHO_WARD_SAVE_FLAGS,
    GREEN_HAND_INTEL_SAVE_FLAGS,
    GREEN_HAND_SAVE_FLAGS,
)
from app.engine.reactive_spells import has_pending_reaction
from app.engine.service import GameEngine


def test_combat_reaction_pending_survives_encode_decode():
    game = GameEngine()
    hero = game.create_character(1, "W", "human", "wizard")
    hero.combat_turn = "reaction"
    hero.in_combat = True
    hero.combat_reaction_pending = {
        "kind": "shield_vs_attack",
        "natural": 15,
        "attack_total": 18,
        "monster_key": "goblin",
    }
    payload = encode_character_state(asdict(hero))
    reloaded = load_character_state(decode_character_state(payload))
    assert has_pending_reaction(reloaded)
    assert reloaded.combat_reaction_pending["attack_total"] == 18
    assert reloaded.combat_turn == "reaction"


def test_persisted_save_flags_covered_by_legacy_fact_backfill_map():
    """RENAME_MAP policy: flag keys stay stable; backfill is runtime via _LEGACY_FLAG_FACTS.

    No Alembic data migration is required — character quest_flags live in JSON payloads
  and ``hydrate_campaign_facts_on_load`` → ``reconcile_legacy_campaign_facts`` mirrors
    them into ``campaign_facts`` on each load.
    """
    from app.campaign_facts import _LEGACY_FLAG_FACTS

    legacy_keys = {name for name, _ in _LEGACY_FLAG_FACTS}
    missing_gh = GREEN_HAND_SAVE_FLAGS - legacy_keys
    missing_ew = ECHO_WARD_SAVE_FLAGS - legacy_keys
    assert not missing_gh, f"add GH flags to _LEGACY_FLAG_FACTS: {sorted(missing_gh)}"
    assert not missing_ew, f"add EW flags to _LEGACY_FLAG_FACTS: {sorted(missing_ew)}"


def test_hydrate_backfills_persisted_catalog_flags_from_quest_flags_only():
    """Reload safety: facts-only restore must rehydrate every persisted spine flag."""
    from app.campaign_facts import _LEGACY_FLAG_FACTS

    game = GameEngine(random.Random(3))
    hero = game.create_character(9, "Keeper", "human", "fighter")
    for flag_name in GREEN_HAND_SAVE_FLAGS | ECHO_WARD_SAVE_FLAGS:
        hero.quest_flags[flag_name] = True
    hero.campaign_facts = []
    hydrate_campaign_facts_on_load(hero)
    legacy_keys = {name for name, _ in _LEGACY_FLAG_FACTS}
    for flag_name in GREEN_HAND_SAVE_FLAGS | ECHO_WARD_SAVE_FLAGS:
        assert hero.quest_flags.get(flag_name), flag_name
        assert flag_name in legacy_keys
    fact_ids = {row.get("fact_id") for row in (hero.campaign_facts or [])}
    assert any(fid and "green_hand" in str(fid) for fid in fact_ids)
    assert any(fid and "echo_ward" in str(fid) for fid in fact_ids)


def test_green_hand_intel_catalog_matches_engine_constants():
    assert FLAG_LANDING_SURVEYED in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_SOFT_LEDGER_READ in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_NORTH_YARD_KNOWN in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_NAMED_FENCE in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_CUSTOMER_RATE in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_PARTIAL_INTEL in GREEN_HAND_INTEL_SAVE_FLAGS
    assert FLAG_QUEST_ACCEPTED in GREEN_HAND_SAVE_FLAGS
    assert ECHO_FLAG_ACCEPTED in ECHO_WARD_SAVE_FLAGS
    assert ECHO_FLAG_BOUND in ECHO_WARD_SAVE_FLAGS
    assert ECHO_FLAG_COMPLETE in ECHO_WARD_SAVE_FLAGS


def test_soft_ledger_intel_survives_encode_decode_and_fact_reload(monkeypatch):
    from app.engine.green_hand_arc import (
        FLAG_COURIER_MET,
        FLAG_QUEST_ACCEPTED,
        FLAG_TOLL_PERSUADED,
        LANDING,
        SOFT_LEDGER,
    )
    from app.engine.models import RollResult
    from tests.test_green_hand_arc import _hero_after_chapter_one_coda

    game = GameEngine(random.Random(7))
    hero = _hero_after_chapter_one_coda(game)
    hero.quest_flags[FLAG_QUEST_ACCEPTED] = True
    hero.location = LANDING
    monkeypatch.setattr(
        game,
        "skill_check",
        lambda *_a, **_k: (RollResult("1d20", (20,), 0, 20), True, ""),
    )
    game.resolve_action(hero, "persuade Rell to drop the toll", None)
    assert hero.quest_flags.get(FLAG_TOLL_PERSUADED)
    game.resolve_action(hero, "travel to The Goblin Market", None)
    game.resolve_action(hero, "ask about the green hand courier", None)
    assert hero.quest_flags.get(FLAG_COURIER_MET)
    game.resolve_action(hero, "travel to The Soft Ledger Cut", None)
    assert hero.location == SOFT_LEDGER
    result, _ = game.resolve_action(hero, "read the soft ledger", None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_SOFT_LEDGER_READ)
    assert hero.quest_flags.get(FLAG_NORTH_YARD_KNOWN)
    assert hero.quest_flags.get(FLAG_NAMED_FENCE)

    payload = encode_character_state(asdict(hero))
    reloaded = load_character_state(decode_character_state(payload))
    assert reloaded.quest_flags.get(FLAG_NAMED_FENCE)

    # Facts-only reload: strip flags, hydrate from campaign_facts.
    reloaded.quest_flags.pop(FLAG_NAMED_FENCE, None)
    reloaded.quest_flags.pop(FLAG_NORTH_YARD_KNOWN, None)
    hydrate_campaign_facts_on_load(reloaded)
    assert reloaded.quest_flags.get(FLAG_NAMED_FENCE)
    assert reloaded.quest_flags.get(FLAG_NORTH_YARD_KNOWN)


def test_echo_ward_resolution_survives_encode_decode_and_fact_reload():
    game = GameEngine(random.Random(11))
    hero = game.create_character(3, "Warden", "human", "cleric")
    hero.quest_flags[ECHO_FLAG_ACCEPTED] = True
    hero.quest_flags[ECHO_FLAG_BOUND] = True
    hero.quest_flags[ECHO_FLAG_COMPLETE] = True
    persist_quest_flags_to_facts(
        hero,
        ECHO_FLAG_ACCEPTED,
        ECHO_FLAG_BOUND,
        ECHO_FLAG_COMPLETE,
    )
    assert any(
        row.get("fact_id") == "story:hero:echo_ward_bound"
        for row in (hero.campaign_facts or [])
    )

    payload = encode_character_state(asdict(hero))
    reloaded = load_character_state(decode_character_state(payload))
    assert reloaded.quest_flags.get(ECHO_FLAG_BOUND)
    assert reloaded.quest_flags.get(ECHO_FLAG_COMPLETE)

    reloaded.quest_flags.pop(ECHO_FLAG_BOUND, None)
    reloaded.quest_flags.pop(ECHO_FLAG_COMPLETE, None)
    hydrate_campaign_facts_on_load(reloaded)
    assert reloaded.quest_flags.get(ECHO_FLAG_BOUND)
    assert reloaded.quest_flags.get(ECHO_FLAG_COMPLETE)


def test_landing_survey_mirrors_to_campaign_facts():
    from app.engine.green_hand_arc import LANDING

    game = GameEngine(random.Random(2))
    hero = game.create_character(2, "Lookout", "elf", "ranger")
    hero.location = LANDING
    result, _ = game.resolve_action(hero, "survey the moonbroken landing", None)
    assert result.state_changed
    assert hero.quest_flags.get(FLAG_LANDING_SURVEYED)
    assert any(
        row.get("fact_id") == "story:hero:moonbroken_landing_surveyed"
        for row in (hero.campaign_facts or [])
    )