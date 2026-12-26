"""SRD spell range vs combat_distance_ft (Combat P0a)."""

from __future__ import annotations

import re
from dataclasses import dataclass

from .reference import SPELLS
from .spells import resolve_modeled_spell_effect

SPELLS_SKIP_ENEMY_RANGE = frozenset(
    {
        "Bless",
        "Cure Wounds",
        "Mage Armor",
        "Invisibility",
        "Healing Word",
        "Shield of Faith",
        "Shield",
        "Misty Step",
        "Prayer of Healing",
        "Aid",
        "Mass Healing Word",
        "Mass Cure Wounds",
        "Death Ward",
        "Greater Invisibility",
    }
)

ENEMY_DAMAGE_KINDS = frozenset(
    {"spell_attack", "multi_attack", "auto_damage", "save_damage", "sleep", "faerie_fire"}
)

_SPELL_RANGE_RAW = {spell["name"]: spell.get("range", "") for spell in SPELLS}
# Engine-only spells are not part of the pinned catalog, but they still need
# the same authoritative combat range contract as every SRD-backed spell.
_ENGINE_ONLY_SPELL_RANGE_FT = {"Hunger of Hadar": 150}


@dataclass(frozen=True)
class SpellRangeContext:
    allowed: bool
    denial: str = ""
    range_ft: int | None = None
    distance_ft: int = 0


def _distance_ft(character) -> int:
    dist = int(getattr(character, "combat_distance_ft", 0) or 0)
    return max(0, dist)


def parse_srd_range_ft(range_text: str) -> int | None:
    if not range_text or not str(range_text).strip():
        return None
    lowered = str(range_text).casefold().strip()
    if lowered.startswith("self"):
        cone = re.search(r"(\d+)-foot cone", lowered)
        if cone:
            return int(cone.group(1))
        cube = re.search(r"(\d+)-foot cube", lowered)
        if cube:
            return int(cube.group(1))
        return None
    feet = re.search(r"(\d+)\s*feet", lowered)
    if feet:
        return int(feet.group(1))
    if "touch" in lowered:
        return 5
    return None


def spell_catalog_range_ft(spell_name: str) -> int | None:
    raw = _SPELL_RANGE_RAW.get(spell_name)
    if raw is None:
        return _ENGINE_ONLY_SPELL_RANGE_FT.get(spell_name)
    return parse_srd_range_ft(raw)


def spell_targets_enemy_in_combat(spell_name: str) -> bool:
    if spell_name in SPELLS_SKIP_ENEMY_RANGE:
        return False
    modeled = resolve_modeled_spell_effect(spell_name, 1)
    if modeled is None:
        return False
    kind = modeled[0]
    return kind in ENEMY_DAMAGE_KINDS


def format_spell_range_denial_en(spell_name: str, range_ft: int, distance_ft: int) -> str:
    return (
        f"{spell_name} has a range of {range_ft} ft. "
        f"The enemy is {distance_ft} ft away."
    )


def spell_turn_pairing_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time bonus/leveled spell pairing (spell_cast_rules) on combat_tactics.spells."""
    from .spell_cast_rules import validate_spell_turn_pairing

    ok, reason = validate_spell_turn_pairing(character, spell_name)
    if not ok:
        return reason
    return None


def spell_heal_cast_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time full-HP heal gate (service_spellcasting) on combat_tactics.spells."""
    modeled = resolve_modeled_spell_effect(spell_name, character.level)
    if modeled is None:
        return None
    kind = modeled[0]
    if kind != "heal":
        return None
    if int(character.hp) >= int(character.max_hp):
        return "You are already at full health."
    return None


def spell_mage_armor_cast_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time Mage Armor + worn armor gate on combat_tactics.spells."""
    if spell_name != "Mage Armor":
        return None
    from .equipment import equipped_armor_instance

    if equipped_armor_instance(character):
        return (
            "Mage Armor has no effect while you wear armor. No spell slot was spent."
        )
    from .concentration import mage_armor_applies

    if mage_armor_applies(character):
        return "Mage Armor is already protecting you. No spell slot was spent."
    return None


def spell_spare_dying_cast_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time standing Spare the Dying gate on combat_tactics.spells."""
    if spell_name != "Spare the Dying":
        return None
    modeled = resolve_modeled_spell_effect(spell_name, character.level)
    if modeled is None:
        return None
    kind = modeled[0]
    if kind != "spare_dying":
        return None
    if int(character.hp) > 0 and character.death_state != "fallen":
        return (
            "Spare the Dying only steadies a creature at 0 hit points. "
            "You are still standing, so nothing changes."
        )
    return None


def spell_aid_cast_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time repeat Aid gate (service_spellcasting) on combat_tactics.spells."""
    modeled = resolve_modeled_spell_effect(spell_name, character.level)
    if modeled is None:
        return None
    kind = modeled[0]
    if kind != "aid_hp":
        return None
    if character.quest_flags.get("aid_hp_bonus"):
        return "Aid is already bolstering you. No spell slot was spent."
    return None


def spell_slot_cast_denial(character, spell_name: str) -> str | None:
    """Mirror resolve-time slot gate (service_spellcasting) for combat_tactics.spells."""
    from .spells import spell_level

    level = spell_level(spell_name)
    if level is None or level <= 0:
        return None
    call_lightning_continuation = bool(
        character.in_combat
        and spell_name == "Call Lightning"
        and getattr(character, "concentration_spell", None) == "Call Lightning"
        and getattr(character, "concentration_effect", None) == "call_lightning"
    )
    if call_lightning_continuation:
        return None
    available_slots = {int(slot): count for slot, count in (character.spell_slots or {}).items()}
    slot_level = next(
        (
            slot
            for slot in sorted(available_slots)
            if slot >= level and available_slots[slot] > 0
        ),
        None,
    )
    if slot_level is None:
        return f"You have no level {level} spell slots available."
    return None


def evaluate_spell_enemy_range(character, spell_name: str) -> SpellRangeContext:
    distance = _distance_ft(character)
    if not spell_targets_enemy_in_combat(spell_name):
        return SpellRangeContext(allowed=True, distance_ft=distance, range_ft=None)

    range_ft = spell_catalog_range_ft(spell_name)
    if range_ft is None:
        return SpellRangeContext(allowed=True, distance_ft=distance, range_ft=None)

    if distance <= range_ft:
        return SpellRangeContext(allowed=True, distance_ft=distance, range_ft=range_ft)

    return SpellRangeContext(
        allowed=False,
        denial=format_spell_range_denial_en(spell_name, range_ft, distance),
        range_ft=range_ft,
        distance_ft=distance,
    )


def combat_spell_tactics(character) -> list[dict]:
    """Prepared + known modeled spells with in-combat range eligibility."""
    if not character.in_combat:
        return []

    from .combat_range import spell_ranged_disadvantage
    from .combat_reactions import monster_from_combat_dict

    foe = monster_from_combat_dict(character.combatant)

    seen: set[str] = set()
    names: list[str] = []
    for raw in list(character.prepared_spells) + list(character.known_spells):
        normalized = re.sub(r"\s+", " ", raw.strip())
        if not normalized or normalized in seen:
            continue
        if resolve_modeled_spell_effect(normalized, character.level) is None:
            continue
        seen.add(normalized)
        names.append(normalized)

    rows: list[dict] = []
    for spell_name in sorted(names, key=str.casefold):
        ctx = evaluate_spell_enemy_range(character, spell_name)
        range_ft = ctx.range_ft if spell_targets_enemy_in_combat(spell_name) else None
        slot_denial = spell_slot_cast_denial(character, spell_name)
        pairing_denial = spell_turn_pairing_denial(character, spell_name)
        heal_denial = spell_heal_cast_denial(character, spell_name)
        spare_denial = spell_spare_dying_cast_denial(character, spell_name)
        aid_denial = spell_aid_cast_denial(character, spell_name)
        mage_armor_denial = spell_mage_armor_cast_denial(character, spell_name)
        can_cast = (
            ctx.allowed
            and slot_denial is None
            and pairing_denial is None
            and heal_denial is None
            and spare_denial is None
            and aid_denial is None
            and mage_armor_denial is None
        )
        if heal_denial:
            denial = heal_denial
        elif spare_denial:
            denial = spare_denial
        elif mage_armor_denial:
            denial = mage_armor_denial
        elif aid_denial:
            denial = aid_denial
        elif slot_denial:
            denial = slot_denial
        elif not ctx.allowed:
            denial = ctx.denial or None
        elif pairing_denial:
            denial = pairing_denial
        else:
            denial = None
        row = {
            "name": spell_name,
            "range_ft": range_ft,
            "can_cast": can_cast,
            "denial": denial,
        }
        if can_cast and spell_ranged_disadvantage(character, foe, spell_name):
            row["disadvantage_reason"] = "ranged in melee"
        rows.append(row)
    return rows
