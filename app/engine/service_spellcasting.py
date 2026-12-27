"""Spellcasting validation, slots, and effect resolution for GameEngine."""

from __future__ import annotations

import re
import unicodedata
from typing import TYPE_CHECKING

from .srd_chapter_one_facts import BANDIT_CAPTAIN_FULL_TEMPLATE_KEY
from .encounters import build_monster, monster_allowed_for_character, monster_key_from_phrase
from .models import CharacterState, MonsterState, TurnResult, combat_action_denied
from .saving_throws import spell_save_dc
from .spell_saves import resolve_spell_save_damage
from .spells import (
    CASTER_CLASSES,
    CLASS_SPELL_LISTS,
    SPELLCASTING_ABILITIES,
    resolve_modeled_spell_effect,
    spell_level,
)

if TYPE_CHECKING:
    from .service import GameEngine


class SpellcastingPipeline:
    """Cast-spell entry and helpers — owned by GameEngine."""

    __slots__ = ("_engine",)

    def __init__(self, engine: GameEngine) -> None:
        self._engine = engine

    @staticmethod
    def spellcasting_modifier(character: CharacterState) -> int:
        ability = character.spellcasting_ability or SPELLCASTING_ABILITIES[character.character_class]
        ability_name = {"int": "intelligence", "wis": "wisdom", "cha": "charisma"}[ability]
        from .service import GameEngine

        return GameEngine.modifier(character.abilities[ability_name])

    @staticmethod
    def spell_attack_bonus(character: CharacterState) -> int:
        from .concentration import bless_attack_bonus

        proficiency = 2 + max(0, (character.level - 1) // 4)
        return proficiency + SpellcastingPipeline.spellcasting_modifier(character) + bless_attack_bonus(character)

    @staticmethod
    def cantrip_dice_count(level: int) -> int:
        return 1 + sum(level >= threshold for threshold in (5, 11, 17))

    @staticmethod
    def spell_action_parts(text: str) -> tuple[str, str | None]:
        action = re.sub(r"\s+", " ", text.strip())
        from .intent import is_spare_the_dying_action

        if is_spare_the_dying_action(action):
            return "Spare the Dying", None
        match = re.match(
            r"^(?:cast|kouzl(?!em\b)\w*|sesl\w*|ses[ií]l\w*|zakl\w*)\b\s*(.*)$",
            action,
            re.IGNORECASE,
        )
        if not match:
            return "", None
        spell_and_target = match.group(1).strip()
        target_match = re.search(r"\s+(?:at|na|do|proti)\s+", spell_and_target, re.IGNORECASE)
        if target_match:
            return spell_and_target[: target_match.start()].strip(), spell_and_target[target_match.end() :].strip()
        return spell_and_target, None

    @staticmethod
    def enemy_matches_target(monster: MonsterState, target: str) -> bool:
        target_key = re.sub(r"\s+", " ", target.strip()).casefold()
        enemy_name = re.sub(r"\s+", " ", monster.name.strip()).casefold()
        return target_key in {enemy_name, enemy_name.split(" ", 1)[0]}

    @staticmethod
    def spell_name_matches(player_name: str, canonical_name: str) -> bool:
        """Match an English engine id or the localized Czech name in normal inflection."""
        normalize = lambda value: re.sub(r"\s+", " ", value).strip().casefold()
        if normalize(player_name) == normalize(canonical_name):
            return True
        from app.display_localization import display_spell

        localized = display_spell(canonical_name, "cs")
        if normalize(player_name) == normalize(localized):
            return True
        # Players naturally write the accusative ("kouzelnou střelu") while the
        # catalog stores the nominative ("kouzelná střela"). Compare conservative
        # Czech stems only for the localized display name; English ids stay exact.
        def stem(token: str) -> str:
            folded = "".join(
                char
                for char in unicodedata.normalize("NFD", token)
                if unicodedata.category(char) != "Mn"
            )
            for suffix in ("ami", "emi", "ymi", "ou", "om", "em", "um", "u", "a", "e", "i", "o", "y"):
                if len(folded) > len(suffix) + 2 and folded.endswith(suffix):
                    return folded[: -len(suffix)]
            return folded

        raw_tokens = normalize(player_name).split(" ")
        localized_tokens = normalize(localized).split(" ")
        return len(raw_tokens) == len(localized_tokens) and all(
            stem(raw) == stem(expected)
            for raw, expected in zip(raw_tokens, localized_tokens)
        )


    def named_spell_target(self, character: CharacterState, target: str) -> MonsterState | None:
        key = monster_key_from_phrase(target)
        if key and monster_allowed_for_character(character, key):
            if key == BANDIT_CAPTAIN_FULL_TEMPLATE_KEY:
                from .encounters import resolve_bandit_captain_encounter_key

                key = resolve_bandit_captain_encounter_key(character)
            return build_monster(character.difficulty, key)
        return None

    @staticmethod
    def named_npc_target(character: CharacterState, target: str) -> str | None:
        """Resolve a Charm Person target against an NPC present at this location."""
        from .npc_interactions import NPC_HOME
        from .skill_challenges import BANDIT_CAMP

        target_key = re.sub(r"\s+", " ", target.strip()).casefold()
        if target_key in {"captain", "bandit captain", "bandit commander"}:
            if str(character.location or "").casefold() == BANDIT_CAMP.casefold():
                return "bandit_captain"
        for npc_id, home in NPC_HOME.items():
            if target_key == npc_id or target_key == home.casefold():
                if str(character.location or "").casefold() == home.casefold():
                    return npc_id
        return None

    def cast_spell(
        self, character: CharacterState, action: str, monster: MonsterState | None
    ) -> tuple[TurnResult, MonsterState | None]:
        from .reactive_spells import REACTION_TURN, has_pending_reaction
    
        spell_name, target_name = SpellcastingPipeline.spell_action_parts(action)
        if character.in_combat and character.combat_turn == REACTION_TURN:
            if not self.spell_name_matches(spell_name, "Shield"):
                return (
                    TurnResult(
                        action,
                        ["During a reaction window you may only cast Shield or decline the reaction."],
                        False,
                        costs_adventure_mana=False,
                        action_rejected=True,
                    ),
                    monster,
                )
            return self._engine._resolve_shield_reaction_cast(character, action, monster)
        if character.in_combat:
            blocked = self._engine._require_player_combat_turn(character, action)
            if blocked:
                return blocked, monster
            blocked_turn = self._engine._begin_player_combat_action(character, action)[1]
            if blocked_turn:
                return self._engine._finish_paralyzed_player_turn(character, action, monster)
        if not spell_name:
            return TurnResult(
                action,
                ["Name a spell to cast. No spell slot was spent."],
                False,
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        if character.character_class not in CASTER_CLASSES:
            return TurnResult(
                action,
                [f"{character.character_class.title()}s cannot cast spells in this MVP. No spell slot was spent."],
                False,
                spell_facts={
                    "spell_name": spell_name,
                    "spell_level": spell_level(spell_name),
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "unavailable"},
                    "target_hp_after": monster.hp if monster else None,
                    "save_result": None,
                },
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        if (
            character.character_class in {"paladin", "ranger"}
            and character.level < 2
            and re.sub(r"\s+", " ", spell_name).casefold()
            in {name.casefold() for name in CLASS_SPELL_LISTS[character.character_class][1]}
        ):
            return TurnResult(
                action,
                ["You have no spell slots yet. Paladins and rangers gain their first slots at level 2."],
                False,
                spell_facts={
                    "spell_name": spell_name,
                    "spell_level": 1,
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "unavailable"},
                    "target_hp_after": monster.hp if monster else None,
                    "save_result": None,
                },
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        from .spells import castable_spell_pool

        accessible = castable_spell_pool(character)
        selected = next(
            (
                known
                for known in accessible
                if self.spell_name_matches(spell_name, known)
            ),
            None,
        )
        if selected is None:
            catalog_level = spell_level(spell_name)
            message = (
                f"You have not learned or prepared {spell_name}. No spell slot was spent."
                if catalog_level is not None
                else f"Spell '{spell_name}' is not implemented or in your spell list. No spell slot was spent."
            )
            facts = {
                "spell_name": spell_name,
                "spell_level": catalog_level,
                "slot_level": None,
                "slot_consumed": False,
                "effect": {"type": "unavailable"},
                "target_hp_after": monster.hp if monster else None,
                "save_result": None,
            }
            return TurnResult(
                action,
                [message],
                False,
                spell_facts=facts,
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        level = spell_level(selected)
        if level is None:
            return TurnResult(
                action,
                [f"{selected} is not in the SRD spell catalog. No spell slot was spent."],
                False,
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
        modeled = resolve_modeled_spell_effect(selected, character.level)
        if modeled is None and selected.casefold() == "detect magic" and not character.in_combat:
            # Scene-modeled utility: Echo Ward / crypt relic / vault bells — spend inside scene.
            from .detect_magic_chapter_one import resolve_detect_magic_scene
            from .srd_catalog import srd_spell_facts

            scene = resolve_detect_magic_scene(
                self._engine,
                character,
                action,
                level_up=self._engine._level_up,
                consume_slot_inline=True,
            )
            if scene is not None:
                srd = srd_spell_facts(selected)
                spent = bool(scene.state_changed)
                effect_facts = {"type": "utility", **scene.effect_facts}
                if spent:
                    from .concentration import EFFECT_DETECT_MAGIC, start_concentration

                    concentration_events = start_concentration(
                        character,
                        spell_name=selected,
                        effect=EFFECT_DETECT_MAGIC,
                    )
                else:
                    concentration_events = []
                effect_facts["concentration"] = selected if spent else None
                facts = {
                    "spell_name": selected,
                    "spell_level": level,
                    "slot_level": 1 if spent else None,
                    "slot_consumed": spent,
                    "effect": effect_facts,
                    "target_hp_after": None,
                    "save_result": None,
                }
                if srd:
                    facts["srd"] = srd
                if scene.state_changed:
                    self._engine._commit_spell_effect(
                        character, monster, selected, dict(scene.effect_facts)
                    )
                return (
                    TurnResult(
                        action,
                        list(scene.events) + concentration_events,
                        scene.state_changed,
                        spell_facts=facts,
                        level_up_facts=scene.level_up_facts,
                        costs_adventure_mana=False,
                    ),
                    scene.monster if scene.monster is not None else monster,
                )
        if modeled is None:
            from .srd_catalog import srd_spell_facts
    
            facts = {
                "spell_name": selected,
                "spell_level": level,
                "slot_level": None,
                "slot_consumed": False,
                "effect": {"type": "not_modeled"},
                "target_hp_after": monster.hp if monster else None,
                "save_result": None,
            }
            srd = srd_spell_facts(selected)
            if srd:
                facts["srd"] = srd
            self._engine._commit_spell_effect(
                character, monster, selected, {"utility_effect": "not_modeled"}
            )
            return TurnResult(
                action,
                [f"Spell resolved, effect not yet modeled: {selected}. No spell slot was spent."],
                False,
                spell_facts=facts,
            ), monster
    
        kind, dice, save_ability, save_on_success = modeled
        # Casting time is an engine rule, not a UI hint.  Validate it before
        # any no-op branch (full-health healing, standing Spare the Dying, ...)
        # so a slow spell cannot appear usable in combat merely because it
        # would have had no effect.
        from .spell_cast_rules import validate_spell_turn_pairing

        ok_pair, pair_reason = validate_spell_turn_pairing(character, selected)
        if not ok_pair:
            pair_facts = {
                "spell_name": selected,
                "spell_level": level,
                "slot_level": None,
                "slot_consumed": False,
                "effect": {"type": "action_denied"},
                "target_hp_after": monster.hp if monster else None,
                "save_result": None,
            }
            return combat_action_denied(action, pair_reason, spell_facts=pair_facts), monster

        if selected == "Shield":
            return (
                TurnResult(
                    action,
                    ["Shield is a reaction spell — cast it when an enemy attack opens the reaction window."],
                    False,
                    spell_facts={
                        "spell_name": selected,
                        "spell_level": level,
                        "slot_level": None,
                        "slot_consumed": False,
                        "effect": {"type": "reaction_only"},
                        "target_hp_after": monster.hp if monster else None,
                        "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ),
                monster,
            )
        if kind == "escape" and monster is None and not character.in_combat:
            facts = {
                "spell_name": selected,
                "spell_level": level,
                "slot_level": None,
                "slot_consumed": False,
                "effect": {"type": "no_destination"},
                "target_hp_after": None,
                "save_result": None,
            }
            return TurnResult(
                action,
                [f"{selected} has no modeled destination outside combat. No spell slot was spent."],
                False,
                spell_facts=facts,
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
        # Call Lightning creates one concentration storm.  Later turns call
        # lightning from that storm as an action; they do not spend another
        # level-3 slot or restart concentration.  Keep this distinction in the
        # engine so the UI can expose the same legal action when the slot is 0.
        call_lightning_continuation = bool(
            character.in_combat
            and selected == "Call Lightning"
            and character.concentration_spell == "Call Lightning"
            and character.concentration_effect == "call_lightning"
        )
        slot_level = None
        if level > 0 and not call_lightning_continuation:
            available_slots = {
                int(slot): count for slot, count in character.spell_slots.items()
            }
            slot_level = next(
                (slot for slot in sorted(available_slots) if slot >= level and available_slots[slot] > 0),
                None,
            )
            if slot_level is None:
                facts = {
                    "spell_name": selected, "spell_level": level, "slot_level": None,
                    "slot_consumed": False, "effect": {"type": "unavailable"},
                    "target_hp_after": monster.hp if monster else None, "save_result": None,
                }
                denial = f"You have no level {level} spell slots available. No slot was spent."
                if character.in_combat:
                    return combat_action_denied(action, denial, spell_facts=facts), monster
                return TurnResult(
                    action,
                    [denial],
                    False,
                    spell_facts=facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
        slot_level_for_effect = slot_level
        if level > 0 and slot_level_for_effect is not None:
            remodeled = resolve_modeled_spell_effect(
                selected, character.level, slot_level_for_effect
            )
            if remodeled is not None:
                kind, dice, save_ability, save_on_success = remodeled
    
        damage_kind = kind in {"spell_attack", "multi_attack", "auto_damage", "save_damage", "sleep", "faerie_fire"}
        enemy_aimed_kind = kind in {"true_strike"}
        npc_id: str | None = None
        if damage_kind or enemy_aimed_kind:
            if monster and target_name and not SpellcastingPipeline.enemy_matches_target(monster, target_name):
                facts = {
                    "spell_name": selected, "spell_level": level, "slot_level": None,
                    "slot_consumed": False, "effect": {"type": "unavailable"},
                    "target_hp_after": monster.hp, "save_result": None,
                }
                return TurnResult(
                    action,
                    [f"{target_name} is not the active enemy. No spell slot was spent."],
                    False,
                    spell_facts=facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            if monster is None and target_name:
                monster = self.named_spell_target(character, target_name)
                if monster is None:
                    return TurnResult(
                        action,
                        [f"No known enemy matches {target_name}. No spell slot was spent."],
                        False,
                        spell_facts={
                            "spell_name": selected, "spell_level": level, "slot_level": None,
                            "slot_consumed": False, "effect": {"type": "unavailable"},
                            "target_hp_after": None, "save_result": None,
                        },
                        costs_adventure_mana=False,
                        action_rejected=True,
                    ), None
            if monster is None:
                return TurnResult(
                    action,
                    [f"{selected} needs a target. Explore first or name an enemy. No spell slot was spent."],
                    False,
                    spell_facts={
                        "spell_name": selected, "spell_level": level, "slot_level": None,
                        "slot_consumed": False, "effect": {"type": "unavailable"},
                        "target_hp_after": None, "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), None
        elif kind == "charm_person":
            if not target_name:
                return TurnResult(
                    action,
                    ["Charm Person needs a named NPC target. No spell slot was spent."],
                    False,
                    spell_facts={
                        "spell_name": selected, "spell_level": level, "slot_level": None,
                        "slot_consumed": False, "effect": {"type": "unavailable"},
                        "target_hp_after": None, "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            npc_id = self.named_npc_target(character, target_name)
            if npc_id is None:
                return TurnResult(
                    action,
                    ["Charm Person needs a named NPC present here. No spell slot was spent."],
                    False,
                    spell_facts={
                        "spell_name": selected, "spell_level": level, "slot_level": None,
                        "slot_consumed": False, "effect": {"type": "unavailable"},
                        "target_hp_after": None, "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
        elif target_name and target_name.casefold() not in {
            "self", "you", "me", "myself", character.name.casefold()
        }:
            return TurnResult(
                action,
                [f"{selected} can only target you in this solo adventure. No spell slot was spent."],
                False,
                spell_facts={
                    "spell_name": selected, "spell_level": level, "slot_level": None,
                    "slot_consumed": False, "effect": {"type": "unavailable"},
                    "target_hp_after": None, "save_result": None,
                },
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        if kind == "heal" and character.hp >= character.max_hp:
            return TurnResult(
                action,
                ["You are already at full health. No spell slot was spent."],
                False,
                spell_facts={
                    "spell_name": selected, "spell_level": level, "slot_level": None,
                    "slot_consumed": False, "effect": {"type": "heal", "healing": 0},
                    "target_hp_after": None, "save_result": None,
                },
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster

        if kind == "mage_armor":
            from .equipment import equipped_armor_instance

            if equipped_armor_instance(character):
                return TurnResult(
                    action,
                    [
                        "Mage Armor has no effect while you wear armor. "
                        "No spell slot was spent."
                    ],
                    False,
                    spell_facts={
                        "spell_name": selected,
                        "spell_level": level,
                        "slot_level": None,
                        "slot_consumed": False,
                        "effect": {"type": "mage_armor", "applied": False},
                        "target_hp_after": None,
                        "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            from .concentration import mage_armor_applies

            if mage_armor_applies(character):
                return TurnResult(
                    action,
                    [
                        "Mage Armor is already protecting you. "
                        "No spell slot was spent."
                    ],
                    False,
                    spell_facts={
                        "spell_name": selected,
                        "spell_level": level,
                        "slot_level": None,
                        "slot_consumed": False,
                        "effect": {"type": "mage_armor", "applied": False, "already_active": True},
                        "target_hp_after": None,
                        "save_result": None,
                    },
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
    
        if kind == "spare_dying" and character.hp > 0 and character.death_state != "fallen":
            self._engine._commit_spell_effect(
                character, monster, selected, {"utility_effect": "standing"}
            )
            return TurnResult(
                action,
                [
                    "Spare the Dying only steadies a creature at 0 hit points. "
                    "You are still standing, so nothing changes."
                ],
                False,
                spell_facts={
                    "spell_name": selected,
                    "spell_level": level,
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "spare_dying", "stabilized": False},
                    "target_hp_after": character.hp,
                    "save_result": None,
                },
                costs_adventure_mana=False,
                action_rejected=True,
            ), monster
    
        if character.in_combat and monster and (damage_kind or enemy_aimed_kind):
            from .combat_spell_range import evaluate_spell_enemy_range
    
            range_ctx = evaluate_spell_enemy_range(character, selected)
            if not range_ctx.allowed:
                out_of_range_facts = {
                    "spell_name": selected,
                    "spell_level": level,
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "spell_out_of_range"},
                    "target_hp_after": monster.hp if monster else None,
                    "save_result": None,
                }
                return combat_action_denied(
                    action, range_ctx.denial, spell_facts=out_of_range_facts
                ), monster

        # Validate this no-op before reserving the combat action.  A second
        # Aid has no effect and spends no slot; it must not still consume the
        # player's main action just because the cast was attempted in combat.
        if kind == "aid_hp" and character.quest_flags.get("aid_hp_bonus"):
            self._engine._commit_spell_effect(
                character,
                monster,
                selected,
                {"healing": 0, "already_active": True},
            )
            return TurnResult(
                action,
                ["Aid is already bolstering you. No spell slot was spent."],
                False,
                spell_facts={
                    "spell_name": selected,
                    "spell_level": level,
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "aid_hp", "already_active": True},
                    "target_hp_after": character.hp,
                    "save_result": None,
                },
            ), monster
    
        opening_events: list[str] = []
        if (damage_kind or enemy_aimed_kind) and monster and not character.in_combat:
            opening_events = self._engine._open_combat_encounter(character, monster)
    
        if character.in_combat:
            from .combat_action_economy import reserve_combat_cost, spell_combat_cost
    
            combat_cost = spell_combat_cost(selected)
            ok, reason = reserve_combat_cost(character, combat_cost)
            if not ok:
                denied_facts = {
                    "spell_name": selected,
                    "spell_level": level,
                    "slot_level": None,
                    "slot_consumed": False,
                    "effect": {"type": "action_denied"},
                    "target_hp_after": monster.hp if monster else None,
                    "save_result": None,
                }
                return combat_action_denied(action, reason, spell_facts=denied_facts), monster
    
        ability_bonus = SpellcastingPipeline.spell_attack_bonus(character)
        upcast = max(0, (slot_level or level) - level)
        effect_facts: dict = {"type": kind}
        save_result = None
        merged_save_facts: dict = {}
        events: list[str] = list(opening_events)
        damage = 0
        # Filled by the migrated spell branches. Recorded once, below, before
        # the enemy turn — not inside each branch and not after the foe acts.
        spell_outcome: dict | None = None
    
        if kind == "heal":
            extra_dice = upcast
            from .class_features import disciple_of_life_bonus
    
            life_bonus = disciple_of_life_bonus(character, selected, slot_level or level)
            die_parts = dice.lower().split("d", 1)
            if len(die_parts) == 2 and die_parts[0].isdigit():
                heal_dice = f"{int(die_parts[0]) + extra_dice}d{die_parts[1]}"
            else:
                heal_dice = f"{1 + extra_dice}d{die_parts[1]}"
            healing = self._engine.roll(
                heal_dice,
                SpellcastingPipeline.spellcasting_modifier(character) + life_bonus,
            )
            before = character.hp
            character.hp = min(character.max_hp, character.hp + max(0, healing.total))
            amount = character.hp - before
            effect_facts.update({"dice_result": self._engine._roll_facts(healing), "healing": amount})
            if life_bonus:
                effect_facts["disciple_of_life"] = life_bonus
            if selected in {"Healing Word", "Mass Healing Word"}:
                effect_facts["action_cost"] = "bonus"
                events.append(
                    f"{selected} restores {amount} HP (bonus action). Your HP: {character.hp}/{character.max_hp}."
                )
            else:
                events.append(f"{selected} restores {amount} HP. Your HP: {character.hp}/{character.max_hp}.")
            spell_outcome = {"healing": amount}
        elif kind == "aid_hp":
            boost = int(dice)
            character.quest_flags["aid_hp_bonus"] = boost
            before_hp = character.hp
            character.max_hp += boost
            character.hp = min(character.max_hp, character.hp + boost)
            amount = character.hp - before_hp
            effect_facts.update({"aid_hp_bonus": boost, "healing": amount})
            spell_outcome = {"healing": amount, "max_hp_bonus": boost}
            events.append(
                f"{selected} bolsters you (+{boost} max HP). "
                f"Your HP: {character.hp}/{character.max_hp} (lasts until a long rest)."
            )
        elif kind == "auto_damage":
            from .srd_spell_effects import parse_auto_damage_dice
    
            darts, per_dart, flat_bonus = parse_auto_damage_dice(dice)
            if upcast and level > 0:
                # Pin tables add one dart die + 1 damage per slot above minimum (Magic Missile).
                darts = darts + upcast
                flat_bonus = flat_bonus + upcast
            # Aggregate pin dice (e.g. ``3d4+3``) encode per-dart +1 in flat_bonus — do not add it twice.
            dart_modifier = 0
            rolls = [self._engine.roll(per_dart, dart_modifier) for _ in range(darts)]
            damage = sum(roll.total for roll in rolls) + flat_bonus
            effect_facts.update({
                "darts": [self._engine._roll_facts(roll) for roll in rolls],
                "flat_bonus": flat_bonus,
                "damage": damage,
                "srd_dice": dice,
            })
            if flat_bonus:
                events.append(
                    f"{selected} hits automatically with {darts} darts for {damage} damage (+{flat_bonus} from the spell)."
                )
            else:
                events.append(
                    f"{selected} hits automatically with {darts} darts for {damage} damage."
                )
        elif kind in {"spell_attack", "multi_attack"}:
            if selected == "Scorching Ray":
                beams = 3 + upcast
            elif selected == "Eldritch Blast":
                beams = SpellcastingPipeline.cantrip_dice_count(character.level)
            else:
                beams = 1
            dice_prefix_text, damage_die = dice.split("d", 1)
            dice_prefix = int(dice_prefix_text)
            if kind == "multi_attack":
                damage_count = dice_prefix
            elif level == 0 and selected != "Eldritch Blast":
                # SRD cantrips gain a damage die at 5th, 11th, and 17th level.
                damage_count = SpellcastingPipeline.cantrip_dice_count(character.level)
            else:
                # Leveled spell attacks use the listed dice (Guiding Bolt 4d6) plus one die per upcast slot.
                damage_count = dice_prefix + upcast
            from .turn_resolution import attack_outcome, beat_attack
    
            from .class_features import attack_advantage_roll
            from .combat_range import spell_ranged_disadvantage
    
            spell_range_disadv = spell_ranged_disadvantage(character, monster, selected)
            from .conditions import (
                monster_advantage_next_attack_source,
                monster_grants_advantage_to_attackers,
                monster_next_attack_advantage,
            )
            from .encounters import monster_template_key, monster_wears_metal_armor

            next_attack_adv_source = (
                monster_advantage_next_attack_source(monster) if monster is not None else None
            )
            metal_armor_advantage = (
                selected == "Shocking Grasp"
                and monster is not None
                and monster_wears_metal_armor(monster_template_key(monster))
            )
            if metal_armor_advantage:
                effect_facts["metal_armor_advantage"] = True
                events.append(
                    f"Shocking Grasp leaps to {monster.name}'s metal — advantage on the attack."
                )

            attacks = []
            total_damage = 0
            for beam_no in range(1, beams + 1):
                attack_roll, natural, roll_note = attack_advantage_roll(
                    self._engine,
                    character,
                    ability_bonus,
                    range_disadvantage=spell_range_disadv,
                    target_advantage=(
                        monster_next_attack_advantage(monster)
                        or monster_grants_advantage_to_attackers(monster)
                        or metal_armor_advantage
                    ),
                    monster=monster,
                )
                hit = natural == 20 or (
                    natural != 1 and attack_roll.total >= monster.armor_class
                )
                attack_facts = {"roll": self._engine._roll_facts(attack_roll), "hit": hit}
                if spell_range_disadv:
                    attack_facts["disadvantage"] = True
                    if roll_note.strip():
                        attack_facts["roll_note"] = roll_note.strip()
                roll_values = tuple(getattr(attack_roll, "values", ()) or ())
                second_d20: int | None = None
                if len(roll_values) >= 2:
                    if roll_values[0] == natural:
                        second_d20 = int(roll_values[1])
                    elif roll_values[1] == natural:
                        second_d20 = int(roll_values[0])
                    else:
                        second_d20 = int(roll_values[1])
                note_fold = roll_note.casefold()
                roll_disadvantage = len(roll_values) >= 2 and "disadvantage" in note_fold
                roll_advantage = (
                    len(roll_values) >= 2 and "advantage" in note_fold and not roll_disadvantage
                )
                advantage_sources: list[str] = []
                if metal_armor_advantage and roll_advantage:
                    advantage_sources.append("shocking_grasp_metal")
                if next_attack_adv_source == "true_strike" and roll_advantage:
                    advantage_sources.append("true_strike")
                if next_attack_adv_source == "guiding_bolt" and roll_advantage:
                    advantage_sources.append("guiding_bolt")
                rolled = None
                if hit:
                    critical = natural == 20
                    rolled = self._engine.roll(
                        f"{damage_count}d{damage_die}",
                        critical=critical,
                    )
                    dealt = rolled.total
                    from .encounters import apply_damage_type_modifiers
                    from .spell_saves import spell_damage_type
    
                    dtype = spell_damage_type(selected)
                    if dtype and dealt > 0:
                        dealt, type_lines, type_extras = apply_damage_type_modifiers(
                            monster, dealt, dtype
                        )
                        events.extend(type_lines)
                        if type_extras:
                            effect_facts.update(type_extras)
                    total_damage += dealt
                    attack_facts["damage_roll"] = self._engine._roll_facts(rolled)
                    if dealt > 0:
                        from .conditions import wake_monster_on_damage

                        events.extend(wake_monster_on_damage(monster, dealt))
                    monster.hp = max(0, monster.hp - max(0, dealt))
                attacks.append(attack_facts)
                surviving_hit = (
                    hit
                    and rolled is not None
                    and monster is not None
                    and monster.hp > 0
                )
                frost_slow = selected == "Ray of Frost" and surviving_hit
                chill_heal_block = selected == "Chill Touch" and surviving_hit
                shocking_no_rx = selected == "Shocking Grasp" and surviving_hit
                multi_beam = beams > 1
                self._engine._record_resolution_beat(
                    beat_attack(
                        actor="hero",
                        actor_name=character.name,
                        natural=natural,
                        attack_modifier=ability_bonus,
                        attack_total=attack_roll.total,
                        target_ac=monster.armor_class,
                        outcome=attack_outcome(natural=natural, hit=hit),
                        character=character,
                        monster=monster,
                        spell_name=selected,
                        damage=rolled,
                        damage_dice=f"{damage_count}d{damage_die}" if rolled else None,
                        second_d20=second_d20,
                        advantage=roll_advantage,
                        disadvantage=roll_disadvantage,
                        advantage_sources=advantage_sources or None,
                        ray_frost_slow=frost_slow,
                        chill_touch_healing_blocked=chill_heal_block,
                        shocking_grasp_no_reactions=shocking_no_rx,
                        beam_index=beam_no if multi_beam else None,
                        beam_total=beams if multi_beam else None,
                    )
                )
                if next_attack_adv_source:
                    from .conditions import consume_monster_advantage
                    from .true_strike import end_true_strike_after_attack

                    spent_source = next_attack_adv_source
                    if consume_monster_advantage(monster):
                        end_true_strike_after_attack(character, spent_source)
                    next_attack_adv_source = None
            damage = total_damage
            effect_facts.update({"attacks": attacks, "damage": damage})
            if damage:
                events.append(f"{selected} hits {monster.name} for {damage} damage.")
            else:
                events.append(f"{selected} misses {monster.name}.")
            if selected == "Guiding Bolt" and damage > 0:
                from .conditions import apply_guiding_bolt_advantage
    
                events.extend(
                    apply_guiding_bolt_advantage(monster, "guiding_bolt", character.combat_round)
                )
                effect_facts["advantage_next_attack"] = True
            if monster and monster.hp > 0 and damage > 0:
                from .combat_reactions import (
                    FLAG_ENEMY_RAY_FROST_SLOWED,
                    FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS,
                )

                if selected == "Ray of Frost":
                    character.combat_flags[FLAG_ENEMY_RAY_FROST_SLOWED] = True
                    effect_facts.update({"speed_reduction_ft": 10, "rider_applied": True})
                    events.append(
                        f"Ray of Frost slows {monster.name} by 10 ft until your next turn."
                    )
                elif selected == "Shocking Grasp":
                    character.combat_flags[FLAG_ENEMY_SHOCKING_GRASP_NO_REACTIONS] = True
                    effect_facts.update({"no_reactions_until": "your_next_turn", "rider_applied": True})
                    events.append(
                        f"Shocking Grasp cuts off {monster.name}'s reactions until your next turn."
                    )
                elif selected == "Chill Touch":
                    from .class_features import is_undead_template
                    from .conditions import (
                        CANNOT_REGAIN_HP,
                        DISADVANTAGE_NEXT_ATTACK,
                        apply_monster_condition,
                    )

                    apply_monster_condition(
                        monster,
                        CANNOT_REGAIN_HP,
                        "chill_touch",
                        applied_at_round=character.combat_round,
                    )
                    effect_facts.update(
                        {
                            "healing_blocked_until": "your_next_turn",
                            "rider_applied": True,
                        }
                    )
                    events.append(
                        f"Chill Touch chills {monster.name} — they cannot regain hit points until your next turn."
                    )
                    if is_undead_template(monster.template_key):
                        apply_monster_condition(
                            monster,
                            DISADVANTAGE_NEXT_ATTACK,
                            "chill_touch",
                            applied_at_round=character.combat_round,
                        )
                        effect_facts["undead_attack_disadvantage"] = True
                        events.append(
                            f"Chill Touch withers {monster.name}'s next attack against you with disadvantage."
                        )
        elif kind == "sleep":
            pool_faces = 5 + 2 * upcast
            pool_roll = self._engine.roll(f"{pool_faces}d8", 0)
            pool = pool_roll.total
            effect_facts.update(
                {"sleep_pool": pool, "pool_roll": self._engine._roll_facts(pool_roll), "type": "sleep"}
            )
            asleep = monster.hp <= pool
            spell_outcome = {"asleep": asleep, "sleep_pool": pool}
            if asleep:
                from .conditions import apply_sleep_unconscious
    
                events.extend(apply_sleep_unconscious(monster, "sleep", character.combat_round))
                effect_facts["asleep"] = True
                events.append(
                    f"Sleep claims {monster.name} within the {pool} HP pool of slumber."
                )
            else:
                effect_facts["asleep"] = False
                events.append(
                    f"Sleep rolls {pool} HP of slumber — not enough for {monster.name} "
                    f"({monster.hp} current HP)."
                )
        elif kind in ("escape", "teleport"):
            # SRD Misty Step: bonus-action teleport up to 30 ft — does not end the fight.
            distance_ft = 30
            try:
                distance_ft = int(dice) if dice else 30
            except (TypeError, ValueError):
                distance_ft = 30
            if character.in_combat:
                before = int(getattr(character, "combat_distance_ft", 0) or 0)
                character.combat_distance_ft = before + distance_ft
                after = int(character.combat_distance_ft)
                effect_facts.update(
                    {
                        "teleport_ft": distance_ft,
                        "combat_distance_ft": after,
                        "escaped_combat": False,
                        "provokes_opportunity_attack": False,
                    }
                )
                events.append(
                    f"{selected} blinks you {distance_ft} feet away "
                    f"(now {after} ft from the foe) — no opportunity attack."
                )
                from .turn_resolution import beat_movement

                self._engine._record_resolution_beat(
                    beat_movement(
                        actor="player",
                        distance_ft={"from": before, "to": after},
                        character=character,
                        monster=monster,
                        provokes_opportunity_attack=False,
                    )
                )
            else:
                effect_facts.update({"teleport_ft": distance_ft, "escaped_combat": False})
                events.append(
                    f"{selected} lets you briefly blink up to {distance_ft} feet through silver mist."
                )
        elif kind == "faerie_fire":
            from .conditions import apply_monster_condition
            from .concentration import EFFECT_FAERIE_FIRE, start_concentration
            from .saving_throws import SavingThrowRequest, format_saving_throw_lines, perform_monster_saving_throw

            dc = spell_save_dc(character)
            save_outcome = perform_monster_saving_throw(
                self._engine,
                monster,
                SavingThrowRequest(
                    ability="dexterity",
                    dc=dc,
                    source="spell",
                    source_id="faerie_fire",
                ),
            )
            save_result = save_outcome.to_facts()
            save_result["dc"] = dc
            events.extend(
                format_saving_throw_lines(
                    save_outcome,
                    context="You cast Faerie Fire.",
                )
            )
            events.extend(
                start_concentration(
                    character,
                    spell_name=selected,
                    effect=EFFECT_FAERIE_FIRE,
                )
            )
            if save_outcome.success:
                events.append(f"{monster.name} slips free of the Faerie Fire glow.")
            else:
                apply_monster_condition(
                    monster,
                    "faerie_fire",
                    "faerie_fire",
                    applied_at_round=character.combat_round,
                )
                events.append(
                    f"{monster.name} is outlined in Faerie Fire; attacks against it have advantage while you concentrate."
                )
            effect_facts.update({
                "condition": "faerie_fire",
                "concentration": selected,
                "target": monster.name,
                "applied": not save_outcome.success,
            })
            merged_save_facts = {"save": save_result, "spell": selected}
            spell_outcome = {
                "concentration_effect": EFFECT_FAERIE_FIRE,
                "target": monster.name,
                "applied": not save_outcome.success,
            }
        elif kind == "charm_person":
            target_label = target_name.strip()
            character.quest_flags["charm_person_ready"] = True
            character.quest_flags["charm_person_target"] = npc_id
            effect_facts.update({
                "target": target_label,
                "target_id": npc_id,
                "social_advantage": True,
            })
            spell_outcome = {
                "target": target_label,
                "target_id": npc_id,
                "social_advantage": True,
            }
            events.append(
                f"Charm Person takes hold on {target_label}. "
                "Your next Persuasion, Deception, or Intimidation check with them has advantage."
            )
        elif kind == "concentration_buff":
            from .concentration import (
                EFFECT_BLESS,
                EFFECT_SHIELD_OF_FAITH,
                start_concentration,
            )
    
            if dice == "bless":
                bless_roll = self._engine.roll("1d4", 0).total
                events.extend(
                    start_concentration(
                        character,
                        spell_name=selected,
                        effect=EFFECT_BLESS,
                        bless_roll=bless_roll,
                    )
                )
                effect_facts.update({"bless_bonus": bless_roll, "concentration": selected})
                spell_outcome = {"concentration_effect": EFFECT_BLESS, "bonus": bless_roll}
            elif dice == "shield_of_faith":
                events.extend(
                    start_concentration(
                        character,
                        spell_name=selected,
                        effect=EFFECT_SHIELD_OF_FAITH,
                    )
                )
                effect_facts.update({"ac": character.armor_class, "concentration": selected})
                spell_outcome = {
                    "concentration_effect": EFFECT_SHIELD_OF_FAITH,
                    "ac": character.armor_class,
                }
            elif dice == "invisible":
                character.invisible = True
                events.extend(
                    start_concentration(character, spell_name=selected, effect="invisible")
                )
                effect_facts.update({"condition": "invisible", "concentration": selected})
                events.append(
                    "You become invisible while you concentrate. Attacking or broken concentration ends the effect."
                )
                spell_outcome = {"concentration_effect": "invisible"}
            elif dice == "greater_invisible":
                character.invisible = True
                events.extend(
                    start_concentration(character, spell_name=selected, effect="greater_invisible")
                )
                effect_facts.update({"condition": "invisible", "concentration": selected})
                events.append(
                    "You become invisible while you concentrate. Attacks do not end Greater Invisibility."
                )
                spell_outcome = {"concentration_effect": "greater_invisible"}
            else:
                events.append(f"{selected} concentration effect is not configured.")
        elif kind == "death_ward":
            character.death_ward_active = True
            events.append(
                "Death Ward settles over you for 8 hours. "
                "The first time you would drop to 0 hit points, you drop to 1 instead, and the ward ends."
            )
            effect_facts.update({"death_ward": True})
            spell_outcome = {"utility_effect": "death_ward"}
        elif kind == "mage_armor":
            from .concentration import apply_mage_armor
    
            ma_events, applied = apply_mage_armor(character)
            events.extend(ma_events)
            effect_facts.update({"mage_armor": applied, "ac": character.armor_class})
            spell_outcome = {"applied": applied, "ac": character.armor_class}
        elif kind == "true_strike":
            from .concentration import EFFECT_TRUE_STRIKE, start_concentration
            from .true_strike import begin_true_strike

            events.extend(
                start_concentration(
                    character,
                    spell_name=selected,
                    effect=EFFECT_TRUE_STRIKE,
                )
            )
            begin_true_strike(character, monster)
            from .combat_reactions import sync_monster_to_combatant

            sync_monster_to_combatant(character, monster)
            effect_facts.update(
                {
                    "concentration": selected,
                    "rider_applied": True,
                    "advantage_on_next_turn": True,
                }
            )
            events.append(
                f"True Strike guides your aim at {monster.name} — your first attack against them on your next turn has advantage."
            )
            spell_outcome = {"utility_effect": "true_strike", "target": monster.name}
        elif kind == "resistance":
            from .concentration import EFFECT_RESISTANCE, start_concentration

            resistance_roll = self._engine.roll("1d4", 0).total
            events.extend(
                start_concentration(
                    character,
                    spell_name=selected,
                    effect=EFFECT_RESISTANCE,
                    bless_roll=resistance_roll,
                )
            )
            effect_facts.update({"resistance_bonus": resistance_roll, "concentration": selected})
            spell_outcome = {"concentration_effect": EFFECT_RESISTANCE, "bonus": resistance_roll}
        elif kind == "guidance":
            from .concentration import EFFECT_GUIDANCE, start_concentration
    
            guidance_roll = self._engine.roll("1d4", 0).total
            events.extend(
                start_concentration(
                    character,
                    spell_name=selected,
                    effect=EFFECT_GUIDANCE,
                    bless_roll=guidance_roll,
                )
            )
            effect_facts.update({"guidance_bonus": guidance_roll, "concentration": selected})
            spell_outcome = {"concentration_effect": EFFECT_GUIDANCE, "bonus": guidance_roll}
        elif kind == "spare_dying":
            character.death_state = "alive"
            events.append(
                "Spare the Dying steadies you at 0 hit points. You do not regain hit points."
            )
            effect_facts.update({"stabilized": True})
            spell_outcome = {"utility_effect": "stabilize"}
        elif kind == "light":
            character.quest_flags["light_perception_ready"] = True
            events.append(
                "Light: an object you touch sheds bright light in a 20-foot radius. "
                "There is no darkness on this map, so your next Perception check has advantage."
            )
            effect_facts.update({"light": True, "perception_advantage": True})
            spell_outcome = {"utility_effect": "perception"}
        elif kind == "mage_hand":
            character.quest_flags["mage_hand_ready"] = True
            events.append(
                "Mage Hand: a spectral hand appears within 30 feet. "
                "It cannot carry your pack, so your next Dexterity check to manipulate an object has advantage."
            )
            effect_facts.update({"mage_hand": True, "dexterity_advantage": True})
            spell_outcome = {"utility_effect": "dexterity"}
        else:
            damage_count = int(dice.split("d", 1)[0]) + upcast
            if level == 0:
                damage_count += SpellcastingPipeline.cantrip_dice_count(character.level) - 1
            damage_die = dice.split("d", 1)[1]
            damage, save_outcome, save_lines, save_extras = resolve_spell_save_damage(
                self._engine,
                character,
                monster,
                selected,
                damage_dice=dice,
                save_ability=save_ability,
                save_on_success=save_on_success,
                damage_count=damage_count,
                damage_die=damage_die,
            )
            events.extend(save_lines)
            # Vicious Mockery: na neúspěšném save dostane monster disadvantage na příští útok (SRD 5e)
            if selected == "Vicious Mockery" and monster is not None:
                save_success = save_outcome.to_facts().get("success", True)
                if not save_success:
                    from .conditions import apply_mockery_disadvantage
                    events.extend(
                        apply_mockery_disadvantage(monster, "vicious_mockery", character.combat_round)
                    )
            save_result = save_outcome.to_facts()
            save_result["dc"] = spell_save_dc(character)
            effect_facts.update({"damage": damage, **save_extras})
            if (
                selected == "Acid Splash"
                and monster is not None
                and character.in_combat
            ):
                from .combat_reactions import (
                    get_combat_adjacent_enemy,
                    sync_adjacent_enemy_to_character,
                )
                from .turn_resolution import beat_spell_save_damage

                secondary = get_combat_adjacent_enemy(character)
                if secondary is not None:
                    sec_damage, sec_outcome, sec_lines, sec_extras = resolve_spell_save_damage(
                        self._engine,
                        character,
                        secondary,
                        selected,
                        damage_dice=dice,
                        save_ability=save_ability,
                        save_on_success=save_on_success,
                        damage_count=damage_count,
                        damage_die=damage_die,
                    )
                    events.append(
                        f"Acid Splash also splashes {secondary.name} — within 5 feet of {monster.name}."
                    )
                    events.extend(sec_lines)
                    if sec_damage > 0:
                        from .conditions import wake_monster_on_damage

                        events.extend(wake_monster_on_damage(secondary, sec_damage))
                    secondary.hp = max(0, secondary.hp - sec_damage)
                    sync_adjacent_enemy_to_character(
                        character, secondary if secondary.hp > 0 else None
                    )
                    sec_save = sec_outcome.to_facts()
                    sec_save["dc"] = spell_save_dc(character)
                    effect_facts["rider_applied"] = True
                    effect_facts["secondary_splash"] = {
                        "name": secondary.name,
                        "damage": sec_damage,
                        "save": sec_save,
                        **sec_extras,
                    }
                    self._engine._record_resolution_beat(
                        beat_spell_save_damage(
                            spell_name=selected,
                            save_facts=sec_save,
                            damage=sec_damage,
                            rolled_total=sec_extras.get("damage_rolled"),
                            half_on_success=bool(sec_extras.get("half_damage_on_success")),
                            splash_secondary=True,
                            character=character,
                            monster=secondary,
                        )
                    )
            if (
                selected == "Thunderwave"
                and monster is not None
                and character.in_combat
                and not save_outcome.success
            ):
                from .combat_positioning import THUNDERWAVE_PUSH_FT, apply_forced_enemy_push_away
                from .turn_resolution import beat_movement

                before_ft, after_ft, push_lines = apply_forced_enemy_push_away(
                    character, THUNDERWAVE_PUSH_FT
                )
                events.extend(push_lines)
                effect_facts.update(
                    {
                        "forced_push_ft": THUNDERWAVE_PUSH_FT,
                        "provokes_opportunity_attack": False,
                        "combat_distance_ft": after_ft,
                    }
                )
                self._engine._record_resolution_beat(
                    beat_movement(
                        actor="enemy",
                        distance_ft={"from": before_ft, "to": after_ft},
                        character=character,
                        monster=monster,
                        provokes_opportunity_attack=False,
                    )
                )
            merged_save_facts = {"save": save_result, "spell": selected}
            if selected == "Call Lightning" and not call_lightning_continuation:
                from .concentration import EFFECT_CALL_LIGHTNING, start_concentration

                events.extend(
                    start_concentration(
                        character,
                        spell_name=selected,
                        effect=EFFECT_CALL_LIGHTNING,
                    )
                )
                effect_facts["concentration"] = selected
                spell_outcome = {"concentration_effect": EFFECT_CALL_LIGHTNING}
            elif selected == "Call Lightning" and call_lightning_continuation:
                from .concentration import EFFECT_CALL_LIGHTNING

                effect_facts.update({
                    "concentration": selected,
                    "concentration_tick": True,
                })
                spell_outcome = {"concentration_effect": EFFECT_CALL_LIGHTNING}
                events.append(
                    "Call Lightning: you call another bolt from the storm; no spell slot is spent."
                )
            elif selected == "Hunger of Hadar":
                from .concentration import EFFECT_HUNGER_OF_HADAR, start_concentration

                events.extend(
                    start_concentration(
                        character,
                        spell_name=selected,
                        effect=EFFECT_HUNGER_OF_HADAR,
                    )
                )
                effect_facts["concentration"] = selected
                spell_outcome = {"concentration_effect": EFFECT_HUNGER_OF_HADAR}
    
        if spell_outcome is not None:
            self._engine._commit_spell_effect(character, monster, selected, spell_outcome)
    
        spell_attack_hp_already_applied = kind in {"spell_attack", "multi_attack"}
        if monster and damage_kind:
            if damage > 0 and not spell_attack_hp_already_applied:
                from .conditions import wake_monster_on_damage

                events.extend(wake_monster_on_damage(monster, damage))
            if not spell_attack_hp_already_applied:
                monster.hp = max(0, monster.hp - max(0, damage))
            if monster:
                from .bell_warden_boss import maybe_bell_warden_phase_transition
                from .combat_reactions import sync_monster_to_combatant
    
                phase_events, phase_facts = maybe_bell_warden_phase_transition(self._engine, character, monster)
                events.extend(phase_events)
                sync_monster_to_combatant(character, monster)
                if phase_facts:
                    merged_save_facts = {**(merged_save_facts or {}), **phase_facts}
        slot_consumed = slot_level is not None
        if slot_consumed:
            character.spell_slots[slot_level] = max(0, character.spell_slots.get(slot_level, 0) - 1)
            if character.spell_slots[slot_level] == 0:
                del character.spell_slots[slot_level]
            events.append(f"Spell slot level {slot_level} spent; remaining slots: {character.spell_slots}.")
    
        from .spell_cast_rules import record_spell_cast_turn_flags
    
        record_spell_cast_turn_flags(character, selected)
    
        level_up_facts: dict = {}
        combat_over = bool(effect_facts.get("escaped_combat"))
        lethal_monster_for_beat: MonsterState | None = None
        if monster and monster.hp == 0:
            lethal_monster_for_beat = monster
            level_up_facts = self._engine._on_monster_killed_in_combat(character, monster, events)
            combat_over = True
            monster = None
        elif monster and character.in_combat:
            events.append(f"{monster.name} has {monster.hp}/{monster.max_hp} HP.")
            events, enemy_save = self._engine._maybe_advance_enemy_after_player_action(character, monster, events)
            if enemy_save:
                merged_save_facts = {**merged_save_facts, **enemy_save}
            monster = None if not character.in_combat else monster
    
        from .turn_resolution import beat_spell_auto_hit, beat_spell_save_damage

        monster_for_beat = monster or lethal_monster_for_beat

        if kind == "auto_damage" and effect_facts.get("damage") is not None:
            self._engine._record_resolution_beat(
                beat_spell_auto_hit(
                    spell_name=selected,
                    damage=int(effect_facts["damage"]),
                    darts=list(effect_facts.get("darts") or []),
                    character=character,
                    monster=monster_for_beat,
                )
            )
        elif save_result is not None and kind not in {"heal", "spell_attack", "multi_attack"}:
            save_succeeded = save_result.get("success", save_result.get("succeeded", True))
            mockery_disadv = selected == "Vicious Mockery" and not save_succeeded
            self._engine._record_resolution_beat(
                beat_spell_save_damage(
                    spell_name=selected,
                    save_facts=save_result,
                    damage=int(effect_facts.get("damage", damage)),
                    rolled_total=effect_facts.get("damage_rolled"),
                    half_on_success=bool(effect_facts.get("half_damage_on_success")),
                    splash_secondary=bool(effect_facts.get("secondary_splash")),
                    mockery_disadvantage=mockery_disadv,
                    poison_spray=selected == "Poison Spray",
                    character=character,
                    monster=monster_for_beat,
                )
            )
    
        facts = {
            "spell_name": selected,
            "spell_level": level,
            "slot_level": slot_level,
            "slot_consumed": slot_consumed,
            "effect": effect_facts,
            "target_hp_after": (
                character.hp if kind == "heal" else
                monster.hp if monster else (0 if combat_over and damage_kind else None)
            ),
            "save_result": save_result,
        }
        return TurnResult(
            action,
            events,
            True,
            combat_over,
            facts,
            save_facts=merged_save_facts,
            level_up_facts=level_up_facts if combat_over else {},
        ), monster
