"""SRD 5.1 weapon ranges and attack eligibility (Sprint 27)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import TYPE_CHECKING

from .equipment import WeaponDefinition
from .models import CharacterState

if TYPE_CHECKING:
    from .models import MonsterState

_THROW_PATTERN = re.compile(r"\b(?:throw|h(?:o|ů)d(?:it)?|hodit)\b", re.IGNORECASE)

RANGED_SPELL_ATTACK_DISADVANTAGE = frozenset({"Fire Bolt", "Scorching Ray", "Eldritch Blast"})


def attack_is_thrown(action: str, weapon: WeaponDefinition) -> bool:
    if weapon.thrown_normal_ft <= 0:
        return False
    return bool(_THROW_PATTERN.search(action))

MELEE_REACH_FT = 5


@dataclass(frozen=True)
class AttackRangeContext:
    allowed: bool
    disadvantage: bool
    reason: str = ""
    denial: str = ""
    attack_mode: str = "melee"
    distance_ft: int = 0
    normal_ft: int = 0
    long_ft: int = 0


def _distance_ft(character: CharacterState) -> int:
    dist = int(getattr(character, "combat_distance_ft", 0) or 0)
    return max(0, dist)


def effective_attack_ranges(weapon: WeaponDefinition, *, thrown: bool = False) -> tuple[int, int, str]:
    if thrown and weapon.thrown_normal_ft > 0:
        return weapon.thrown_normal_ft, weapon.thrown_long_ft, "thrown"
    if weapon.weapon_type == "ranged":
        return weapon.range_normal_ft, weapon.range_long_ft, "ranged"
    return MELEE_REACH_FT, MELEE_REACH_FT, "melee"


def player_attack_range_context(
    character: CharacterState,
    weapon: WeaponDefinition,
    *,
    action: str = "",
    opportunity: bool = False,
) -> tuple[AttackRangeContext, bool]:
    """Resolve-time + API preview: melee/ranged default, else infer thrown when in range."""
    thrown = attack_is_thrown(action, weapon)
    if thrown:
        return evaluate_player_attack_range(character, weapon, thrown=True), True
    if not opportunity and weapon.thrown_normal_ft > 0:
        melee_ctx = evaluate_player_attack_range(character, weapon, thrown=False)
        if not melee_ctx.allowed:
            throw_ctx = evaluate_player_attack_range(character, weapon, thrown=True)
            if throw_ctx.allowed:
                return throw_ctx, True
        return melee_ctx, False
    return evaluate_player_attack_range(character, weapon, thrown=False), False


def evaluate_player_attack_range(
    character: CharacterState,
    weapon: WeaponDefinition,
    *,
    thrown: bool = False,
) -> AttackRangeContext:
    distance = _distance_ft(character)
    normal, long_max, mode = effective_attack_ranges(weapon, thrown=thrown)

    if mode == "melee" and distance > MELEE_REACH_FT:
        return AttackRangeContext(
            allowed=False,
            disadvantage=False,
            denial=f"{weapon.name.title()} cannot reach — {distance} ft away (melee reach {MELEE_REACH_FT} ft). Move closer first.",
            attack_mode=mode,
            distance_ft=distance,
            normal_ft=normal,
            long_ft=long_max,
        )

    if mode in {"ranged", "thrown"} and distance > long_max:
        return AttackRangeContext(
            allowed=False,
            disadvantage=False,
            denial=(
                f"Target is {distance} ft away — beyond {weapon.name} maximum range "
                f"({long_max} ft)."
            ),
            attack_mode=mode,
            distance_ft=distance,
            normal_ft=normal,
            long_ft=long_max,
        )

    disadvantage = False
    reason = ""
    if mode in {"ranged", "thrown"} and distance <= MELEE_REACH_FT:
        disadvantage = True
        reason = "ranged in melee"
    elif mode in {"ranged", "thrown"} and distance > normal:
        disadvantage = True
        reason = "long range"

    return AttackRangeContext(
        allowed=True,
        disadvantage=disadvantage,
        reason=reason,
        attack_mode=mode,
        distance_ft=distance,
        normal_ft=normal,
        long_ft=long_max,
    )


def ammunition_label(weapon: WeaponDefinition) -> str:
    return (weapon.ammunition or "").strip().casefold()


def has_ammunition(character: CharacterState, weapon: WeaponDefinition) -> bool:
    label = ammunition_label(weapon)
    if not label:
        return True
    for item in character.inventory:
        lowered = item.casefold()
        if label in lowered:
            return True
        if label == "arrow" and "arrow" in lowered:
            return True
        if label == "bolt" and "bolt" in lowered:
            return True
    return False


def consume_ammunition(character: CharacterState, weapon: WeaponDefinition) -> tuple[bool, str]:
    label = ammunition_label(weapon)
    if not label:
        return True, ""
    for index, item in enumerate(character.inventory):
        lowered = item.casefold()
        if label not in lowered and not (label == "arrow" and "arrow" in lowered):
            continue
        import re

        match = re.search(r"\b(\d+)\s+(arrows?|bolts?)\b", lowered)
        if match and match.group(2).startswith(label):
            count = int(match.group(1))
            if count <= 1:
                character.inventory.pop(index)
                return True, f" (last {label} spent)"
            plural = "arrows" if label == "arrow" else "bolts"
            character.inventory[index] = f"{count - 1} {plural}"
            return True, f" (1 {label} spent)"
        character.inventory.pop(index)
        return True, f" ({item} spent)"
    return False, ""


def weapon_is_loading(weapon: WeaponDefinition) -> bool:
    return "loading" in {str(prop).casefold() for prop in weapon.properties}


def player_attack_strokes(character: CharacterState, weapon: WeaponDefinition) -> int:
    """Attack rolls resolved from one Attack action (loading weapons forbid Extra Attack)."""
    if (
        character.character_class == "fighter"
        and int(getattr(character, "level", 1) or 1) >= 5
        and getattr(character, "extra_attack_available", False)
        and not weapon_is_loading(weapon)
    ):
        return 2
    return 1


def weapon_range_display(weapon: WeaponDefinition) -> dict:
    normal, long_max, mode = effective_attack_ranges(weapon)
    return {
        "weapon_key": weapon.key,
        "weapon_type": weapon.weapon_type,
        "attack_mode": mode,
        "normal_ft": normal,
        "long_ft": long_max if long_max != normal else None,
        "properties": list(weapon.properties),
        "ammunition": weapon.ammunition or None,
        "damage_type": weapon.damage_type,
    }


def attacker_visible_to_melee_foe(character: CharacterState) -> bool:
    return not bool(character.combat_flags.get("hidden"))


def melee_ranged_disadvantage_active(
    character: CharacterState,
    monster: "MonsterState | None",
) -> bool:
    if _distance_ft(character) > MELEE_REACH_FT:
        return False
    if not attacker_visible_to_melee_foe(character):
        return False
    if monster is None:
        return True
    from .conditions import monster_incapacitated

    if monster_incapacitated(monster):
        return False
    return True


def weapon_melee_ranged_disadvantage(
    character: CharacterState,
    monster: "MonsterState | None",
    ctx: AttackRangeContext,
) -> bool:
    if not ctx.disadvantage or ctx.reason != "ranged in melee":
        return ctx.disadvantage
    return melee_ranged_disadvantage_active(character, monster)


def spell_ranged_disadvantage(
    character: CharacterState,
    monster: "MonsterState | None",
    spell_name: str,
) -> bool:
    if spell_name not in RANGED_SPELL_ATTACK_DISADVANTAGE:
        return False
    return melee_ranged_disadvantage_active(character, monster)


def combat_range_facts(character: CharacterState, weapon: WeaponDefinition | None = None) -> dict:
    from .equipment import (
        equipped_weapon,
        heavy_weapon_disadvantage,
        weapon_shield_conflict,
    )

    w = weapon or equipped_weapon(character)
    distance = _distance_ft(character)
    ctx, using_thrown = player_attack_range_context(character, w)
    allowed = ctx.allowed
    denial = ctx.denial if not allowed else ""
    disadvantage_reason = ctx.reason or None

    if allowed and weapon_shield_conflict(character, w):
        allowed = False
        denial = (
            f"You cannot attack with the two-handed {w.name} while using a shield. "
            "Stow the shield first."
        )
    elif allowed and w.weapon_type == "ranged" and not has_ammunition(character, w):
        allowed = False
        denial = f"You have no ammunition for {w.name}."
    elif (
        allowed
        and using_thrown
        and w.ammunition
        and not has_ammunition(character, w)
    ):
        allowed = False
        denial = f"You have no ammunition for {w.name}."

    if allowed and not disadvantage_reason and heavy_weapon_disadvantage(character, w):
        disadvantage_reason = "heavy weapon"

    display = weapon_range_display(w)
    if using_thrown:
        normal, long_max, mode = effective_attack_ranges(w, thrown=True)
        display = {
            **display,
            "attack_mode": mode,
            "normal_ft": normal,
            "long_ft": long_max if long_max != normal else None,
        }

    payload = {
        "distance_ft": distance,
        "can_attack": allowed,
        "disadvantage_reason": disadvantage_reason,
        "attack_strokes": player_attack_strokes(character, w),
        **display,
    }
    if not allowed and denial:
        payload["denial"] = denial
    return payload
