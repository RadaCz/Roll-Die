"""Stable ``quest_flags`` keys for save persistence (CANONICAL Phase 1 #11).

Player-facing rename policy: keys stay snake_case in saves — see
``docs/RENAME_MAP_PLAYER_FACING.md`` and ``app.campaign_display_names``.
Mechanical reload safety: listed keys mirror into ``campaign_facts`` via
``app.campaign_facts.persist_quest_flags_to_facts`` on mutation.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Iterable

if TYPE_CHECKING:
    from .models import CharacterState

# Green Hand brass-yard intel — must round-trip quest_flags ↔ campaign_facts on reload.
GREEN_HAND_INTEL_SAVE_FLAGS: frozenset[str] = frozenset(
    {
        "moonbroken_landing_surveyed",
        "soft_ledger_cut_read",
        "soft_ledger_cut_heat",
        "green_hand_north_yard_known",
        "green_hand_named_fence",
        "green_hand_customer_rate",
        "green_hand_safe_passage",
        "green_hand_partial_intel",
    }
)

# Core Green Hand toll + campaign flags (keys stable — display rename only).
GREEN_HAND_QUEST_SAVE_FLAGS: frozenset[str] = frozenset(
    {
        "green_hand_quest_accepted",
        "green_hand_quest_complete",
        "green_hand_toll_persuaded",
        "green_hand_toll_intimidated",
        "green_hand_toll_deceived",
        "green_hand_toll_paid",
        "green_hand_toll_fought",
        "green_hand_courier_met",
        "green_hand_adventure_complete",
        "green_hand_coda_ready",
        "green_hand_campaign_complete",
    }
)

GREEN_HAND_SAVE_FLAGS: frozenset[str] = GREEN_HAND_INTEL_SAVE_FLAGS | GREEN_HAND_QUEST_SAVE_FLAGS

# Echo Ward resolution spine — must round-trip quest_flags ↔ campaign_facts on reload.
ECHO_WARD_SAVE_FLAGS: frozenset[str] = frozenset(
    {
        "echo_ward_quest_accepted",
        "echo_ward_complete",
        "echo_ward_bound",
        "echo_ward_silenced",
        "echo_ward_fought",
    }
)

# Prefix families kept stable in saves (display labels only elsewhere).
PERSISTED_FLAG_PREFIX_FAMILIES: frozenset[str] = frozenset(
    {
        "green_hand_",
        "echo_ward_",
        "moonbroken_",
        "soft_ledger_",
        "silt_heart_",
        "waterway_silt_",
        "mc_",
    }
)


def mirror_active_save_flags(character: CharacterState, flag_names: Iterable[str]) -> int:
    """Record campaign facts for flags that are true on ``character``."""
    from app.campaign_facts import persist_quest_flags_to_facts

    names = [name for name in flag_names if character.quest_flags.get(name)]
    if not names:
        return 0
    return persist_quest_flags_to_facts(character, *names)


def green_hand_intel_flags_mirror(character: CharacterState) -> int:
    """Mirror all active Green Hand intel flags into campaign_facts."""
    return mirror_active_save_flags(character, GREEN_HAND_INTEL_SAVE_FLAGS)


def green_hand_save_flags_mirror(character: CharacterState) -> int:
    """Mirror all active Green Hand quest + intel flags into campaign_facts."""
    return mirror_active_save_flags(character, GREEN_HAND_SAVE_FLAGS)


def echo_ward_flags_mirror(character: CharacterState) -> int:
    """Mirror all active Echo Ward resolution flags into campaign_facts."""
    return mirror_active_save_flags(character, ECHO_WARD_SAVE_FLAGS)