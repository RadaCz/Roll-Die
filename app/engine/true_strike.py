"""True Strike cantrip — concentration until your next turn, then first attack advantage (SRD 5.1)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from .concentration import EFFECT_TRUE_STRIKE, clear_concentration, concentration_active

if TYPE_CHECKING:
    from .models import CharacterState, MonsterState

FLAG_TRUE_STRIKE_PENDING = "true_strike_pending"
FLAG_TRUE_STRIKE_TARGET_KEY = "true_strike_target_key"


def _clear_true_strike_flags(character: CharacterState) -> None:
    character.combat_flags.pop(FLAG_TRUE_STRIKE_PENDING, None)
    character.combat_flags.pop(FLAG_TRUE_STRIKE_TARGET_KEY, None)


def begin_true_strike(character: CharacterState, monster: MonsterState) -> None:
    from .encounters import monster_template_key

    _clear_true_strike_flags(character)
    character.combat_flags[FLAG_TRUE_STRIKE_PENDING] = True
    character.combat_flags[FLAG_TRUE_STRIKE_TARGET_KEY] = monster_template_key(monster)


def arm_true_strike_at_player_turn_start(character: CharacterState) -> None:
    """Apply next-attack advantage when the player's turn begins after the cast."""
    if not concentration_active(character) or character.concentration_effect != EFFECT_TRUE_STRIKE:
        return
    if not character.combat_flags.get(FLAG_TRUE_STRIKE_PENDING):
        return
    character.combat_flags[FLAG_TRUE_STRIKE_PENDING] = False
    target_key = character.combat_flags.get(FLAG_TRUE_STRIKE_TARGET_KEY)
    if not target_key:
        clear_concentration(character, reason="True Strike lost its target")
        _clear_true_strike_flags(character)
        return
    from .combat_reactions import monster_from_combat_dict, sync_monster_to_combatant
    from .encounters import monster_template_key
    from .conditions import ADVANTAGE_NEXT_ATTACK, apply_monster_condition

    monster = monster_from_combat_dict(character.combatant)
    if monster is None or monster_template_key(monster) != target_key:
        clear_concentration(character, reason="True Strike target is gone")
        _clear_true_strike_flags(character)
        return
    apply_monster_condition(
        monster,
        ADVANTAGE_NEXT_ATTACK,
        "true_strike",
        applied_at_round=character.combat_round,
    )
    sync_monster_to_combatant(character, monster)


def end_true_strike_after_attack(character: CharacterState, source_id: str | None) -> None:
    if source_id != "true_strike":
        return
    if concentration_active(character) and character.concentration_effect == EFFECT_TRUE_STRIKE:
        clear_concentration(character, reason="True Strike spent")
    _clear_true_strike_flags(character)


def clear_true_strike_on_concentration_end(character: CharacterState) -> None:
    _clear_true_strike_flags(character)