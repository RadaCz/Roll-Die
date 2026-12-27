"""Opportunity attacks, Disengage, and reaction pacing (Sprint 29–30, SRD 5.1 2014 slice).

MVP constraints:
- Single active ``combatant`` per fight; ``enemy_reaction_used`` applies to that foe only.
- Modeled forced push / teleport record ``provokes_opportunity_attack: false`` on movement beats;
  voluntary step-back still provokes OA via ``resolve_action`` combat movement.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from .combat_positioning import MELEE_REACH_FT

if TYPE_CHECKING:
    from .models import CharacterState, MonsterState
    from .service import GameEngine

FLAG_DISENGAGED = "disengaged"
FLAG_ENEMY_REACTION_USED = "enemy_reaction_used"
FLAG_ENEMY_RAY_FROST_SLOWED = "enemy_ray_of_frost_slowed"
FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS = "enemy_shocking_grasp_no_reactions"
# Documented contract for forced-movement / teleport hooks (Sprint 30+).
VOLUNTARY_MOVEMENT_OA = True
FORCED_MOVEMENT_PROVOKES_OA = False


def movement_left_melee_reach(before_ft: int, after_ft: int) -> bool:
    """Voluntary movement that ends outside melee reach after being in reach."""
    return before_ft <= MELEE_REACH_FT and after_ft > MELEE_REACH_FT


def is_disengaged(character: CharacterState) -> bool:
    return bool(character.combat_flags.get(FLAG_DISENGAGED))


def set_disengaged(character: CharacterState, value: bool) -> None:
    if value:
        character.combat_flags[FLAG_DISENGAGED] = True
    else:
        character.combat_flags.pop(FLAG_DISENGAGED, None)


def clear_disengage_on_player_turn(character: CharacterState) -> None:
    set_disengaged(character, False)


def clear_enemy_spell_riders(character: CharacterState) -> None:
    """Clear one-turn enemy riders applied by the player's spells."""
    character.combat_flags.pop(FLAG_ENEMY_RAY_FROST_SLOWED, None)
    character.combat_flags.pop(FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS, None)


def reset_enemy_reaction_for_new_enemy_turn(character: CharacterState) -> None:
    """Enemy regains reaction at the start of their turn."""
    character.combat_flags[FLAG_ENEMY_REACTION_USED] = False


def enemy_reaction_spent(character: CharacterState) -> bool:
    return bool(character.combat_flags.get(FLAG_ENEMY_REACTION_USED))


def player_voluntary_retreat_opportunity_risk(character: CharacterState) -> bool:
    """Whether step-back from the current tile could provoke the active foe's OA.

    Mirrors ``maybe_opportunity_after_player_move`` preconditions for UI tactics.
    """
    from .combat_positioning import movement_remaining

    if not character.in_combat or character.combat_turn != "player":
        return False
    distance = max(0, int(getattr(character, "combat_distance_ft", 0) or 0))
    if distance > MELEE_REACH_FT or movement_remaining(character) <= 0:
        return False
    if is_disengaged(character):
        return False
    if enemy_reaction_spent(character):
        return False
    if character.combat_flags.get(FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS):
        return False
    from .chapter_one_prep import prisoner_freed_blocks_enemy_reaction

    if prisoner_freed_blocks_enemy_reaction(character):
        return False
    return True


def spend_enemy_reaction(character: CharacterState) -> tuple[bool, str]:
    from .chapter_one_prep import prisoner_freed_blocks_enemy_reaction

    block_msg = prisoner_freed_blocks_enemy_reaction(character)
    if block_msg:
        return False, block_msg
    if enemy_reaction_spent(character):
        return False, f"{_enemy_name(character)} has already used its reaction this round."
    character.combat_flags[FLAG_ENEMY_REACTION_USED] = True
    return True, ""


def _enemy_name(character: CharacterState) -> str:
    if character.combatant and character.combatant.get("name"):
        return str(character.combatant["name"])
    return "The enemy"


def opportunity_attack_preamble(*, attacker_is_player: bool, defender_name: str) -> str:
    if attacker_is_player:
        return f"Opportunity attack — you strike as {defender_name} retreats."
    return f"Opportunity attack — {defender_name} lashes out as you withdraw."


def monster_from_combat_dict(data: dict | None) -> MonsterState | None:
    if not data:
        return None
    from .models import MonsterState

    fields = MonsterState.__dataclass_fields__
    return MonsterState(**{key: data[key] for key in fields if key in data})


def sync_adjacent_enemy_to_character(
    character: CharacterState, monster: MonsterState | None
) -> None:
    if monster is None:
        character.combat_adjacent_enemy = None
    else:
        from dataclasses import asdict

        character.combat_adjacent_enemy = asdict(monster)


def get_combat_adjacent_enemy(character: CharacterState) -> MonsterState | None:
    return monster_from_combat_dict(character.combat_adjacent_enemy)


def sync_monster_to_combatant(character: CharacterState, monster: MonsterState | None) -> None:
    if monster is None:
        character.combatant = None
        character.combat_adjacent_enemy = None
    else:
        from dataclasses import asdict

        character.combatant = asdict(monster)
