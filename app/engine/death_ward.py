"""SRD Death Ward: the first drop to 0 HP or instant-death effect leaves 1 HP."""

from __future__ import annotations

from .models import CharacterState

DEATH_WARD_SAVE_NOTE = (
    "Death Ward flares: you drop to 1 hit point instead of 0. The ward ends."
)
DEATH_WARD_INSTANT_NOTE = (
    "Death Ward flares: the killing effect fails and you remain at 1 hit point. The ward ends."
)


def death_ward_active(character: CharacterState) -> bool:
    return bool(getattr(character, "death_ward_active", False))


def apply_incoming_player_damage(character: CharacterState, damage: int) -> list[str]:
    """Subtract damage. Death Ward converts a drop to 0 HP into 1 HP, then ends."""
    dealt = max(0, int(damage or 0))
    if dealt <= 0:
        return []
    remaining = int(character.hp) - dealt
    if remaining <= 0 and death_ward_active(character):
        character.death_ward_active = False
        character.hp = 1
        return [DEATH_WARD_SAVE_NOTE]
    character.hp = max(0, remaining)
    return []


def apply_instant_death(character: CharacterState) -> list[str]:
    """Resolve an effect that would kill without damage, such as Strength 0."""
    if death_ward_active(character):
        character.death_ward_active = False
        character.hp = 1
        return [DEATH_WARD_INSTANT_NOTE]
    character.hp = 0
    return []


def clear_death_ward(character: CharacterState, *, reason: str) -> list[str]:
    if not death_ward_active(character):
        return []
    character.death_ward_active = False
    return [f"Death Ward ends ({reason})."]


def keep_greater_invisibility_on_attack(character: CharacterState) -> bool:
    """Greater Invisibility stays until concentration ends; ordinary Invisibility does not."""
    return getattr(character, "concentration_effect", "") == "greater_invisible"


def drop_invisibility_unless_greater(character: CharacterState) -> None:
    if keep_greater_invisibility_on_attack(character):
        return
    character.invisible = False
