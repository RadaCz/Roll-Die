"""Structured combat/turn resolution beats for API clients (Combat V2, task 16)."""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from .models import CharacterState, MonsterState, RollResult, TurnResult


def roll_beat(roll: RollResult | dict) -> dict[str, Any]:
    if isinstance(roll, RollResult):
        return {
            "dice": roll.dice,
            "rolls": list(roll.values),
            "modifier": roll.modifier,
            "total": roll.total,
            "critical": roll.critical,
        }
    return dict(roll)


def roll_facts(result: RollResult) -> dict[str, Any]:
    """Spell/effect journal facts without resolution beat envelope."""
    return {
        "dice": result.dice,
        "rolls": list(result.values),
        "modifier": result.modifier,
        "total": result.total,
    }


def attack_outcome(*, natural: int, hit: bool) -> str:
    if natural == 1:
        return "critical_miss"
    if natural == 20:
        return "critical_hit" if hit else "miss"
    if hit:
        return "hit"
    return "miss"


_COMBAT_CHIP_BEAT_KINDS = frozenset(
    {
        "attack",
        "spell_damage",
        "spell_effect",
        "healing",
        "defend",
        "flee",
        "disengage",
        "movement",
        "dash_action",
        "cunning_dash",
        "hide",
        "action_surge",
        "preserve_life",
        "turn_undead",
        "arcane_recovery",
        "saving_throw",
        "damage",
        "reaction",
        "check",
    }
)


def _pins_combat_beat_focus(beat: dict[str, Any]) -> bool:
    """Whether this beat should update ``combat_beat_focus`` hero/enemy indices."""
    if beat.get("kind") not in _COMBAT_CHIP_BEAT_KINDS:
        return False
    # OA preamble is recorded after the swing (hero) or before it (enemy step-back);
    # CombatMoment must pin the attack/swing beat, not the label-only reaction row.
    if beat.get("kind") == "reaction" and beat.get("name") == "opportunity_attack":
        return False
    return True


def combat_beat_focus(beats: list[dict[str, Any]]) -> dict[str, int]:
    """Pin hero/enemy beat indices for CombatMoment chip selection on combined turns."""
    last_hero: int | None = None
    last_enemy: int | None = None
    for index, beat in enumerate(beats):
        if not _pins_combat_beat_focus(beat):
            continue
        actor = beat.get("actor")
        if actor == "hero":
            last_hero = index
        elif actor == "enemy":
            last_enemy = index
    focus: dict[str, int] = {}
    if last_hero is not None:
        focus["last_hero_beat_index"] = last_hero
    if last_enemy is not None:
        focus["last_enemy_beat_index"] = last_enemy
    return focus


def attach_participant_hp(
    beat: dict[str, Any],
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    """Snapshot HP the engine already tracks — after the beat's mechanical effect."""
    if character is not None:
        beat["hero"] = {"hp_current": character.hp, "hp_max": character.max_hp}
    if monster is not None:
        beat["enemy"] = {
            "hp_current": monster.hp,
            "hp_max": monster.max_hp,
            "name": monster.name,
        }
    return beat


def beat_attack(
    *,
    actor: str,
    actor_name: str,
    natural: int,
    attack_modifier: int,
    attack_total: int,
    target_ac: int,
    outcome: str,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
    weapon: str | None = None,
    spell_name: str | None = None,
    damage: RollResult | None = None,
    damage_dice: str | None = None,
    damage_type: str | None = None,
    opportunity: bool = False,
    item_bonus: int = 0,
    item_damage_bonus: int = 0,
    item_damage_name: str | None = None,
    dueling_bonus: int = 0,
    second_d20: int | None = None,
    advantage: bool = False,
    disadvantage: bool = False,
    advantage_sources: list[str] | None = None,
    ray_frost_slow: bool = False,
    chill_touch_healing_blocked: bool = False,
    shocking_grasp_no_reactions: bool = False,
    beam_index: int | None = None,
    beam_total: int | None = None,
) -> dict[str, Any]:
    attack_roll: dict[str, Any] = {
        "natural": natural,
        "modifier": attack_modifier,
        "total": attack_total,
    }
    if second_d20 is not None:
        attack_roll["second_d20"] = second_d20
    if advantage:
        attack_roll["advantage"] = True
    if disadvantage:
        attack_roll["disadvantage"] = True
    beat: dict[str, Any] = {
        "kind": "attack",
        "actor": actor,
        "actor_name": actor_name,
        "attack_roll": attack_roll,
        "target_ac": target_ac,
        "outcome": outcome,
    }
    if item_bonus:
        beat["item_attack_bonus"] = item_bonus
    if item_damage_bonus:
        beat["item_damage_bonus"] = item_damage_bonus
        if item_damage_name:
            beat["item_damage_name"] = item_damage_name
    if dueling_bonus:
        beat["dueling_bonus"] = dueling_bonus
    if advantage_sources:
        beat["advantage_sources"] = list(advantage_sources)
    if ray_frost_slow:
        beat["ray_frost_slow"] = True
    if chill_touch_healing_blocked:
        beat["chill_touch_healing_blocked"] = True
    if shocking_grasp_no_reactions:
        beat["shocking_grasp_no_reactions"] = True
    if beam_index is not None and beam_total is not None and beam_total > 1:
        beat["beam_index"] = beam_index
        beat["beam_total"] = beam_total
    if spell_name:
        beat["spell_name"] = spell_name
    elif weapon:
        beat["weapon"] = weapon
    if opportunity:
        beat["opportunity_attack"] = True
    if damage is not None:
        beat["damage"] = roll_beat(damage)
        if damage_dice:
            beat["damage"]["dice"] = damage_dice
        if damage_type:
            beat["damage"]["damage_type"] = damage_type
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_enemy_attack_roll(
    *,
    monster_name: str,
    natural: int,
    attack_modifier: int,
    attack_total: int,
    target_ac: int,
    outcome: str,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
    label: str = "attack",
) -> dict[str, Any]:
    beat = {
        "kind": "attack",
        "actor": "enemy",
        "actor_name": monster_name,
        "attack_label": label,
        "attack_roll": {
            "natural": natural,
            "modifier": attack_modifier,
            "total": attack_total,
        },
        "target_ac": target_ac,
        "outcome": outcome,
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_damage_to_player(
    *,
    monster_name: str,
    attack_total: int,
    natural: int,
    target_ac: int,
    damage: RollResult,
    damage_dice: str,
    character: CharacterState,
    monster: MonsterState | None = None,
    label: str = "attack",
    outcome: str = "hit",
    damage_applied: int | None = None,
) -> dict[str, Any]:
    damage_payload = {**roll_beat(damage), "dice": damage_dice}
    # Keep roll total for audit; applied is what HP actually lost (e.g. Uncanny Dodge).
    if damage_applied is not None:
        damage_payload["applied"] = int(damage_applied)
    beat = {
        "kind": "attack",
        "actor": "enemy",
        "actor_name": monster_name,
        "attack_label": label,
        "attack_roll": {
            "natural": natural,
            "modifier": attack_total - natural,
            "total": attack_total,
        },
        "target_ac": target_ac,
        "outcome": outcome,
        "damage": damage_payload,
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_bonus_damage(
    *,
    source: str,
    roll: RollResult | dict,
    applied: int,
    dice: str | None = None,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
    spell_name: str | None = None,
    damage_type: str | None = None,
) -> dict[str, Any]:
    """Record extra damage that is part of an attack, such as an enchantment or class feature."""
    roll_payload = roll_beat(roll)
    beat: dict[str, Any] = {
        "kind": "damage",
        "actor": "hero",
        "source": source,
        "damage": int(applied),
        "damage_rolled": int(roll_payload.get("total", applied)),
        "roll": roll_payload,
    }
    if dice:
        beat["roll"]["dice"] = dice
    if spell_name:
        beat["spell_name"] = spell_name
    if damage_type:
        beat["damage_type"] = damage_type
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_movement(
    *,
    actor: str,
    distance_ft: dict[str, int],
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
    provokes_opportunity_attack: bool | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {"kind": "movement", "actor": actor, "distance_ft": distance_ft}
    if provokes_opportunity_attack is not None:
        beat["provokes_opportunity_attack"] = provokes_opportunity_attack
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_spell_effect(
    *,
    spell_name: str,
    character: CharacterState,
    monster: MonsterState | None = None,
    **fields: object,
) -> dict:
    """One beat for every migrated spell. Facts come from the shared fields.

    ``srd`` is the extract (level, school, time, range, duration), not a
    second rules engine. Callers record this once, after the spell's own
    state change and before the enemy acts.
    """
    from .srd_catalog import srd_spell_facts

    beat: dict = {
        "kind": "spell_effect",
        "actor": "hero",
        "spell_name": spell_name,
    }
    srd = srd_spell_facts(spell_name)
    if srd:
        beat["srd"] = srd
    for key, value in fields.items():
        if value is not None:
            beat[key] = value
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_healing(
    *,
    actor: str,
    amount: int,
    character: CharacterState,
    monster: MonsterState | None = None,
    spell_name: str = "",
    source: str | None = None,
    roll: RollResult | dict | None = None,
    resource_id: str | None = None,
    resource_available_after: bool | None = None,
    max_hp_bonus: int | None = None,
    already_active: bool = False,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "healing",
        "actor": actor,
        "healing": amount,
    }
    if spell_name:
        beat["spell_name"] = spell_name
    if source:
        beat["source"] = source
    if roll is not None:
        beat["roll"] = roll_beat(roll)
    if resource_id:
        beat["resource_id"] = resource_id
    if resource_available_after is not None:
        beat["resource_available_after"] = resource_available_after
    if max_hp_bonus is not None:
        beat["max_hp_bonus"] = max_hp_bonus
    if already_active:
        beat["already_active"] = True
    return attach_participant_hp(beat, character=character, monster=monster)


def _saving_throw_roll(save_facts: dict) -> dict[str, Any]:
    """Keep the resolver's actual die selection and total modifier intact."""
    natural = save_facts.get("d20_roll")
    total = save_facts.get("total")
    automatic_failure = bool(save_facts.get("automatic_failure"))
    modifier = save_facts.get("modifier")
    if modifier is None:
        if natural is not None and total is not None and not automatic_failure:
            modifier = int(total) - int(natural)
        else:
            modifier = int(save_facts.get("ability_modifier", 0)) + int(save_facts.get("proficiency_bonus", 0))

    roll: dict[str, Any] = {
        "natural": natural,
        "modifier": int(modifier),
        "total": total,
    }
    second_d20 = save_facts.get("second_d20")
    if second_d20 is not None:
        roll["second_d20"] = second_d20
    for key in ("advantage", "disadvantage", "automatic_failure"):
        if save_facts.get(key):
            roll[key] = True
    breakdown = save_facts.get("modifier_breakdown")
    if isinstance(breakdown, list):
        roll["modifier_breakdown"] = breakdown
    return roll


def beat_saving_throw(
    save_facts: dict,
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any] | None:
    if not save_facts:
        return None
    actor_type = save_facts.get("actor_type") or "player"
    actor = "enemy" if actor_type == "enemy" else "hero"
    beat = {
        "kind": "saving_throw",
        "actor": actor,
        "actor_name": save_facts.get("actor_name") or "",
        "ability": save_facts.get("ability"),
        "dc": save_facts.get("dc"),
        "roll": _saving_throw_roll(save_facts),
        "success": save_facts.get("succeeded", save_facts.get("success")),
        "source": save_facts.get("source"),
        "source_id": save_facts.get("source_id"),
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_reaction_shield(
    *,
    cast: bool,
    declined: bool,
    ac: int | None = None,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "reaction",
        "actor": "hero",
        "name": "shield",
        "cast": cast,
        "declined": declined,
    }
    if ac is not None:
        beat["ac"] = ac
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_reaction_uncanny_dodge(
    *,
    used: bool,
    declined: bool,
    damage_rolled: int | None = None,
    damage_applied: int | None = None,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "reaction",
        "actor": "hero",
        "name": "uncanny_dodge",
        "used": used,
        "declined": declined,
    }
    if damage_rolled is not None:
        beat["damage_rolled"] = int(damage_rolled)
    if damage_applied is not None:
        beat["damage_applied"] = int(damage_applied)
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_reaction_opportunity(
    *,
    actor: str,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat = {"kind": "reaction", "actor": actor, "name": "opportunity_attack"}
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_defend(
    *,
    character: CharacterState,
    monster: MonsterState | None = None,
    action: str = "dodge",
) -> dict[str, Any]:
    beat = {"kind": "defend", "actor": "hero", "action": action}
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_disengage(
    *,
    character: CharacterState,
    monster: MonsterState | None = None,
    bonus_action: bool = False,
) -> dict[str, Any]:
    beat: dict[str, Any] = {"kind": "disengage", "actor": "hero", "action": "disengage"}
    if bonus_action:
        beat["bonus_action"] = True
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_movement_granted(
    *,
    variant: str,
    movement_granted_ft: int,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    """Combat Dash / Cunning Action Dash — movement budget, not distance_ft change."""
    beat: dict[str, Any] = {
        "kind": variant,
        "actor": "hero",
        "movement_granted_ft": int(movement_granted_ft),
    }
    return attach_participant_hp(beat, character=character, monster=monster)


HIDE_IN_COMBAT_STEALTH_DC = 12


def beat_combat_hide(
    *,
    stealth_total: int,
    success: bool,
    cunning_action: bool = False,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    """Rogue Hide bonus action — Stealth vs fixed DC (Ch1 house rule)."""
    beat: dict[str, Any] = {
        "kind": "hide",
        "actor": "hero",
        "stealth_total": int(stealth_total),
        "dc": HIDE_IN_COMBAT_STEALTH_DC,
        "success": bool(success),
        "cunning_action": bool(cunning_action),
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_action_surge(
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    """Fighter Action Surge — restores main action budget this turn."""
    beat: dict[str, Any] = {
        "kind": "action_surge",
        "actor": "hero",
        "extra_action": True,
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_preserve_life(
    *,
    healing: int,
    pool_hp: int,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "preserve_life",
        "actor": "hero",
        "healing": int(healing),
        "pool_hp": int(pool_hp),
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_turn_undead(
    *,
    dc: int,
    roll_total: int,
    save_succeeded: bool,
    target: str,
    turned: bool = False,
    destroyed: bool = False,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "turn_undead",
        "actor": "hero",
        "ability": "wisdom",
        "dc": int(dc),
        "roll_total": int(roll_total),
        "save_succeeded": bool(save_succeeded),
        "target": target,
    }
    if turned:
        beat["turned"] = True
    if destroyed:
        beat["destroyed"] = True
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_arcane_recovery(
    *,
    slots_restored: dict[int, int],
    slot_levels_total: int,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "arcane_recovery",
        "actor": "hero",
        "slots_restored": dict(slots_restored),
        "slot_levels_total": int(slot_levels_total),
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_flee(
    *,
    success: bool,
    ability: str,
    dc: int,
    check: RollResult,
    character: CharacterState,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat = {
        "kind": "flee",
        "actor": "hero",
        "success": success,
        "ability": ability,
        "dc": dc,
        "roll": {
            "natural": check.values[0] if check.values else check.total - check.modifier,
            "modifier": check.modifier,
            "total": check.total,
        },
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_spell_auto_hit(
    *,
    spell_name: str,
    damage: int,
    darts: list[dict],
    character: CharacterState,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "spell_damage",
        "subtype": "auto_hit",
        "actor": "hero",
        "spell_name": spell_name,
        "auto_hit": True,
        "damage": damage,
        "darts": darts,
    }
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_spell_save_damage(
    *,
    spell_name: str,
    save_facts: dict,
    damage: int,
    rolled_total: int | None = None,
    half_on_success: bool = False,
    splash_secondary: bool = False,
    mockery_disadvantage: bool = False,
    poison_spray: bool = False,
    character: CharacterState,
    monster: MonsterState | None = None,
) -> dict[str, Any]:
    beat: dict[str, Any] = {
        "kind": "spell_damage",
        "subtype": "saving_throw",
        "actor": "hero",
        "spell_name": spell_name,
        "damage": damage,
        "roll": _saving_throw_roll(save_facts),
        "ability": save_facts.get("ability"),
        "dc": save_facts.get("dc"),
        "success": save_facts.get("succeeded", save_facts.get("success")),
    }
    if splash_secondary:
        beat["splash_secondary"] = True
    if mockery_disadvantage:
        beat["mockery_disadvantage"] = True
    if poison_spray:
        beat["poison_spray"] = True
    if rolled_total is not None:
        beat["damage_rolled"] = rolled_total
    if half_on_success:
        beat["half_damage_on_success"] = True
    return attach_participant_hp(beat, character=character, monster=monster)


def beat_skill_check(
    skill_facts: dict,
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> dict[str, Any] | None:
    """Structured beat for skill challenges (Stealth/Athletics/social/etc.)."""
    skill = skill_facts.get("skill")
    if not skill:
        return None
    total = skill_facts.get("total")
    dc = skill_facts.get("dc")
    success = bool(skill_facts.get("success"))
    suffix = skill_facts.get("mechanic_suffix") or ""
    beat: dict[str, Any] = {
        "kind": "check",
        "actor": "hero",
        "skill": skill,
        "ability": skill_facts.get("ability"),
        "dc": dc,
        "success": success,
        "outcome": "success" if success else "failure",
        "challenge_id": skill_facts.get("challenge_id"),
        "roll": {
            "natural": skill_facts.get("natural") or skill_facts.get("d20_roll"),
            "modifier": skill_facts.get("modifier", 0),
            "total": total,
        },
        "message": (
            f"{skill} check: {total} vs DC {dc} — {'success' if success else 'failure'}.{suffix}"
            if total is not None and dc is not None
            else None
        ),
    }
    if beat["message"] is None:
        beat.pop("message")
    return attach_participant_hp(beat, character=character, monster=monster)


def beats_from_save_facts(
    save_facts: dict,
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> list[dict[str, Any]]:
    beats: list[dict[str, Any]] = []
    skill_inner = save_facts.get("skill")
    if isinstance(skill_inner, dict):
        beat = beat_skill_check(skill_inner, character=character, monster=monster)
        if beat:
            beats.append(beat)
    inner = save_facts.get("save")
    if isinstance(inner, dict):
        # Spell saves are emitted as spell_damage beats in _cast_spell.
        if inner.get("source") == "spell":
            return beats
        beat = beat_saving_throw(inner, character=character, monster=monster)
        if beat:
            beats.append(beat)
    elif isinstance(save_facts, dict) and save_facts.get("ability") and not skill_inner:
        beat = beat_saving_throw(save_facts, character=character, monster=monster)
        if beat:
            beats.append(beat)
    return beats


class TurnResolutionSession:
    """Per-turn beat buffer owned by GameEngine — journal/API resolution authority."""

    __slots__ = ("beats",)

    def __init__(self) -> None:
        self.beats: list[dict[str, Any]] = []

    def begin(self) -> None:
        self.beats = []

    def record(self, beat: dict[str, Any]) -> None:
        self.beats.append(beat)

    def commit_spell_effect(
        self,
        character: CharacterState,
        monster: MonsterState | None,
        spell_name: str,
        fields: dict[str, Any],
    ) -> None:
        self.record(
            beat_spell_effect(
                spell_name=spell_name,
                character=character,
                monster=monster,
                **fields,
            )
        )

    def finalize(
        self,
        result: TurnResult,
        *,
        character: CharacterState | None = None,
        monster: MonsterState | None = None,
    ) -> TurnResult:
        finalized = finalize_turn_resolution(
            result,
            self.beats,
            character=character,
            monster=monster,
        )
        self.beats = []
        return finalized


def finalize_turn_resolution(
    result: TurnResult,
    captured_beats: list[dict[str, Any]],
    *,
    character: CharacterState | None = None,
    monster: MonsterState | None = None,
) -> TurnResult:
    """Attach merged resolution + action-outcome envelope without changing journal strings."""
    from .action_outcome import attach_action_outcome

    existing_beats = list((result.resolution or {}).get("beats") or [])
    if not captured_beats and existing_beats:
        return attach_action_outcome(result, beats=existing_beats)

    beats = deepcopy(captured_beats)
    # Keep one authoritative save beat: resolvers may both record immediately and
    # leave save_facts for legacy callers. Prefer the already-captured beat.
    recorded_save_ids = {
        beat.get("source_id")
        for beat in beats
        if beat.get("kind") == "saving_throw" and beat.get("source_id")
    }
    for extra in beats_from_save_facts(result.save_facts or {}, character=character, monster=monster):
        if (
            extra.get("kind") == "saving_throw"
            and extra.get("source_id")
            and extra.get("source_id") in recorded_save_ids
        ):
            continue
        beats.append(extra)
    if result.class_facts.get("reaction_shield"):
        shield = result.class_facts["reaction_shield"]
        beats.append(
            beat_reaction_shield(
                cast=bool(shield.get("cast")),
                declined=bool(shield.get("declined")),
                ac=shield.get("ac"),
                character=character,
                monster=monster,
            )
        )
    if result.class_facts.get("uncanny_dodge"):
        uncanny = result.class_facts["uncanny_dodge"]
        if uncanny.get("used") or uncanny.get("declined"):
            beats.append(
                beat_reaction_uncanny_dodge(
                    used=bool(uncanny.get("used")),
                    declined=bool(uncanny.get("declined")),
                    damage_rolled=uncanny.get("damage_rolled"),
                    damage_applied=uncanny.get("damage_applied"),
                    character=character,
                    monster=monster,
                )
            )
    dash_kind = result.class_facts.get("kind")
    if dash_kind in ("dash_action", "cunning_dash"):
        granted = result.class_facts.get("movement_granted_ft")
        if granted is not None:
            beats.append(
                beat_movement_granted(
                    variant=str(dash_kind),
                    movement_granted_ft=int(granted),
                    character=character,
                    monster=monster,
                )
            )
    if result.class_facts.get("kind") == "hide":
        hide_facts = result.class_facts
        stealth_total = hide_facts.get("stealth_total")
        if stealth_total is not None:
            beats.append(
                beat_combat_hide(
                    stealth_total=int(stealth_total),
                    success=bool(hide_facts.get("success")),
                    cunning_action=bool(hide_facts.get("cunning_action")),
                    character=character,
                    monster=monster,
                )
            )
    if result.class_facts.get("kind") == "action_surge":
        beats.append(
            beat_action_surge(character=character, monster=monster),
        )
    cf_kind = result.class_facts.get("kind")
    if cf_kind == "preserve_life" and result.class_facts.get("healing") is not None:
        beats.append(
            beat_preserve_life(
                healing=int(result.class_facts["healing"]),
                pool_hp=int(result.class_facts.get("pool_hp") or 0),
                character=character,
                monster=monster,
            )
        )
    elif cf_kind == "turn_undead":
        facts = result.class_facts
        if facts.get("dc") is not None and facts.get("roll_total") is not None:
            beats.append(
                beat_turn_undead(
                    dc=int(facts["dc"]),
                    roll_total=int(facts["roll_total"]),
                    save_succeeded=bool(facts.get("save_succeeded")),
                    target=str(facts.get("target") or ""),
                    turned=bool(facts.get("turned")),
                    destroyed=bool(facts.get("destroyed")),
                    character=character,
                    monster=monster,
                )
            )
    elif cf_kind == "arcane_recovery":
        restored = result.class_facts.get("slots_restored")
        total = result.class_facts.get("slot_levels_total")
        if isinstance(restored, dict) and restored and total is not None:
            beats.append(
                beat_arcane_recovery(
                    slots_restored={int(k): int(v) for k, v in restored.items()},
                    slot_levels_total=int(total),
                    character=character,
                    monster=monster,
                )
            )
    # Always attach the versioned outcome envelope — including empty-beat rejections
    # such as range denial — so clients never receive a void resolution.
    if beats:
        existing = dict(result.resolution or {})
        existing["beats"] = beats
        beat_focus = combat_beat_focus(beats)
        if beat_focus:
            existing["combat_beat_focus"] = beat_focus
        result.resolution = existing
    return attach_action_outcome(result, beats=beats or None)
