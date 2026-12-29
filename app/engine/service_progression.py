"""Level-ups, XP grants, and chapter boss rewards for GameEngine."""

from __future__ import annotations

from typing import TYPE_CHECKING

from .catalog import CLASSES
from .engine_constants import XP_THRESHOLD
from .encounters import monster_allowed_for_character
from .models import CharacterState, TurnResult
from .ruleset_v1 import MAX_MVP_LEVEL
from .spells import (
    advance_spellcasting,
    ensure_spellcasting,
    grant_srd_cantrips,
    learn_level_up_spells,
    offer_wizard_level_up_spells,
    spell_is_auto_playable,
    _normalize_spell_name,
    _prepare_wizard_from_spellbook,
)

if TYPE_CHECKING:
    from .service import GameEngine


def _persist_pending_level_up_facts(character: CharacterState, facts: dict) -> None:
    """Keep the persisted explanation aligned with the choice still pending."""
    if not (
        character.pending_ability_score_improvement
        or character.pending_expertise_choice
        or character.pending_spell_choice
    ):
        character.pending_level_up_facts = {}
        return
    summary = dict(facts or character.pending_level_up_facts)
    summary.update(
        pending_ability_score_improvement=character.pending_ability_score_improvement,
        pending_expertise_choice=character.pending_expertise_choice,
        pending_spell_choice=character.pending_spell_choice,
        pending_spell_choice_options=list(character.pending_spell_choice_options),
        pending_spell_choice_count=character.pending_spell_choice_count,
    )
    character.pending_level_up_facts = summary


class ProgressionSurface:
    """XP and level-up orchestration — owned by GameEngine."""

    __slots__ = ("_engine",)

    def __init__(self, engine: GameEngine) -> None:
        self._engine = engine

    def level_up(self, character: CharacterState) -> tuple[list[str], dict]:
        from .class_features import apply_level_up_class_features
        from .level_progression import hp_gain_on_level_up

        if character.level >= MAX_MVP_LEVEL or character.xp < XP_THRESHOLD:
            if character.level >= MAX_MVP_LEVEL:
                character.xp = min(character.xp, XP_THRESHOLD - 1)
            return [], {}
        if character.hp <= 0:
            return [], {}
        if (
            character.pending_ability_score_improvement
            or character.pending_expertise_choice
            or character.pending_spell_choice
        ):
            return [], {}
        ensure_spellcasting(character)
        character.xp -= XP_THRESHOLD
        character.level += 1
        spec = CLASSES[character.character_class]
        hp_gained = hp_gain_on_level_up(character)
        character.max_hp += hp_gained
        character.hp = min(character.max_hp, character.hp + hp_gained)
        character.mana += spec.mana
        character.max_mana = character.mana
        advance_spellcasting(character)
        spell_choice_options: list[str] = []
        if character.character_class == "wizard":
            new_spells = grant_srd_cantrips(character)
            spell_choice_options = offer_wizard_level_up_spells(character, self._engine.rng)
        else:
            new_spells = learn_level_up_spells(character, self._engine.rng)
        if character.pending_spell_choice:
            spell_acquisition_mode = "spellbook"
        elif new_spells:
            if character.character_class == "wizard":
                spell_acquisition_mode = "spellbook"
            elif character.character_class in {"cleric", "druid", "paladin", "ranger"}:
                spell_acquisition_mode = "prepared"
            else:
                spell_acquisition_mode = "known"
        else:
            spell_acquisition_mode = None
        class_features_gained, class_features_deferred = apply_level_up_class_features(character)
        facts = {
            "new_level": character.level,
            "hp_gained": hp_gained,
            "current_hp": character.hp,
            "max_hp": character.max_hp,
            "spell_slots": dict(character.spell_slots),
            "max_spell_slots": dict(character.max_spell_slots),
            "new_spells": new_spells,
            "spell_acquisition_mode": spell_acquisition_mode,
            "spell_choice_options": spell_choice_options,
            "spell_choice_count": character.pending_spell_choice_count,
            "pending_spell_choice": character.pending_spell_choice,
            "class_features_gained": class_features_gained,
            "class_features_deferred": class_features_deferred,
            "pending_ability_score_improvement": character.pending_ability_score_improvement,
            "pending_expertise_choice": character.pending_expertise_choice,
        }
        # The actionable choice and its explanation are one persistent contract.
        # Keep the summary only while the player still has a decision to make;
        # completed level-ups do not create a stale modal after a later reload.
        _persist_pending_level_up_facts(character, facts)
        events = [
            f"LEVEL UP! You are now level {character.level}. Your maximum and current HP increase by {hp_gained}."
        ]
        if class_features_gained:
            events.append(f"New class features: {', '.join(class_features_gained)}.")
        if class_features_deferred:
            events.append(
                "Future progression (not yet available in combat): "
                + ", ".join(class_features_deferred)
                + "."
            )
        if character.pending_ability_score_improvement:
            events.append(
                "Choose how to use your two ability points: +2 to one ability or +1 to each of two different abilities (maximum 20)."
            )
        if character.pending_expertise_choice:
            events.append(
                "Choose two more proficient skills for Expertise. Those skills double your proficiency bonus."
            )
        if character.pending_spell_choice:
            spell_choice_label = "one spell" if character.pending_spell_choice_count == 1 else "two spells"
            events.append(
                f"Choose {spell_choice_label} for your spellbook: "
                + ", ".join(character.pending_spell_choice_options)
                + "."
            )
        elif new_spells:
            spell_label = {
                "spellbook": "New spells added to your spellbook",
                "prepared": "New spells prepared",
                "known": "New spells learned",
            }[spell_acquisition_mode]
            events.append(f"{spell_label}: {', '.join(new_spells)}.")
        return events, facts

    def choose_spellbook_spells(
        self,
        character: CharacterState,
        action: str,
        choices: tuple[str, ...],
    ) -> TurnResult:
        """Apply the wizard's persisted level-up spellbook choice."""

        def rejected(message: str) -> TurnResult:
            return TurnResult(
                action,
                [message],
                False,
                action_rejected=True,
                costs_adventure_mana=False,
            )

        if not character.pending_spell_choice or character.character_class != "wizard":
            return rejected("There is no wizard spellbook choice waiting to be assigned.")
        expected = max(1, int(character.pending_spell_choice_count or 2))
        selected = tuple(item.strip() for item in (choices or ()) if item and item.strip())
        if len(selected) != expected or len({_normalize_spell_name(item) for item in selected}) != expected:
            return rejected(f"Choose exactly {expected} different spells from the offered spellbook list.")

        known = {_normalize_spell_name(spell) for spell in character.known_spells}
        current_offer = list(character.pending_spell_choice_options)
        # A persisted offer is part of the player-facing contract, but old or
        # concurrent saves can leave an offer pointing at spells that were
        # already added to the book. Never strand the player on an impossible
        # modal: refresh the offer from authoritative known_spells and reject
        # this stale submission without spending a turn or a resource.
        if any(_normalize_spell_name(spell) in known for spell in current_offer):
            refreshed = offer_wizard_level_up_spells(character, self._engine.rng)
            if refreshed != current_offer:
                return rejected(
                    "Your spellbook offer was refreshed. Choose from the newly available spells: "
                    + ", ".join(refreshed)
                    + "."
                )

        offered = {
            _normalize_spell_name(spell): spell
            for spell in character.pending_spell_choice_options
        }
        resolved: list[str] = []
        for raw in selected:
            canonical = offered.get(_normalize_spell_name(raw))
            if canonical is None or not spell_is_auto_playable(canonical):
                return rejected(
                    "Choose only spells shown in the current spellbook offer: "
                    + ", ".join(character.pending_spell_choice_options)
                    + "."
                )
            resolved.append(canonical)

        if any(_normalize_spell_name(spell) in known for spell in resolved):
            return rejected("A spell already in your spellbook cannot be learned twice.")

        previous_level_up_facts = dict(character.pending_level_up_facts)
        character.known_spells.extend(resolved)
        _prepare_wizard_from_spellbook(character)
        character.pending_spell_choice = False
        character.pending_spell_choice_options = []
        character.pending_spell_choice_count = 0
        language = (character.narration_language or "en").lower().split("-")[0]
        if language == "cs":
            events = [f"Do grimoáru sis přidal: {', '.join(resolved)}."]
        else:
            events = [f"Added to your spellbook: {', '.join(resolved)}."]
        deferred_events, deferred_facts = self.grant_xp(character, 0)
        events.extend(deferred_events)
        # If saved XP already crossed another threshold, surface that next
        # level-up's facts and pending choice in the same response. Otherwise
        # keep the confirmation facts for this spellbook choice.
        choice_facts = {
            "new_spells": resolved,
            "spell_acquisition_mode": "spellbook",
        }
        if not deferred_facts and (
            character.pending_ability_score_improvement
            or character.pending_expertise_choice
            or character.pending_spell_choice
        ):
            choice_facts = {**previous_level_up_facts, **choice_facts}
        _persist_pending_level_up_facts(character, choice_facts)
        return TurnResult(
            action,
            events,
            True,
            level_up_facts=deferred_facts or choice_facts,
            costs_adventure_mana=False,
            counts_as_turn=False,
        )

    def choose_ability_score_improvement(
        self,
        character: CharacterState,
        action: str,
        changes: tuple[tuple[str, int], ...],
    ) -> TurnResult:
        from .class_features import ABILITY_CAP, ASI_BOOST
        from .equipment import refresh_armor_class

        def rejected(message: str) -> TurnResult:
            return TurnResult(
                action,
                [message],
                False,
                action_rejected=True,
                costs_adventure_mana=False,
            )

        if not character.pending_ability_score_improvement:
            return rejected("There is no ability improvement waiting to be assigned.")

        selected = tuple(changes or ())
        if any(not isinstance(change, tuple) or len(change) != 2 for change in selected):
            return rejected("Choose one ability twice or two different abilities from the list.")
        valid_shape = (
            len(selected) == 1 and selected[0][1] == ASI_BOOST
        ) or (
            len(selected) == 2
            and all(amount == 1 for _, amount in selected)
            and selected[0][0] != selected[1][0]
        )
        if not valid_shape or sum(amount for _, amount in selected) != ASI_BOOST:
            return rejected("Spend exactly two points: +2 to one ability, or +1 to each of two different abilities.")

        allowed = {"strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"}
        if any(ability not in allowed for ability, _ in selected):
            return rejected("Choose a listed ability: Strength, Dexterity, Constitution, Intelligence, Wisdom, or Charisma.")

        previous_level_up_facts = dict(character.pending_level_up_facts)
        before_scores = {ability: character.abilities.get(ability, 10) for ability, _ in selected}
        if any(
            not isinstance(score, int)
            or isinstance(score, bool)
            or score < 1
            or score + amount > ABILITY_CAP
            for (ability, amount), score in zip(selected, before_scores.values())
        ):
            return rejected(f"An ability score cannot exceed {ABILITY_CAP}. Choose another allocation.")

        constitution_before = character.abilities.get("constitution", 10)
        constitution_increase = sum(amount for ability, amount in selected if ability == "constitution")
        constitution_after = constitution_before + constitution_increase
        constitution_hp_gain = max(
            0,
            (self._engine.modifier(constitution_after) - self._engine.modifier(constitution_before))
            * character.level,
        )
        armor_class_before = character.armor_class
        improvements: list[dict] = []
        for ability, amount in selected:
            before = character.abilities.get(ability, 10)
            after = before + amount
            character.abilities[ability] = after
            improvements.append(
                {
                    "ability": ability,
                    "before_score": before,
                    "after_score": after,
                    "before_modifier": self._engine.modifier(before),
                    "after_modifier": self._engine.modifier(after),
                }
            )

        if constitution_hp_gain:
            character.max_hp += constitution_hp_gain
            character.hp = min(character.max_hp, character.hp + constitution_hp_gain)
        character.pending_ability_score_improvement = False
        if character.character_class == "wizard":
            from .spells import _prepare_wizard_from_spellbook

            _prepare_wizard_from_spellbook(character)
        armor_class_after = refresh_armor_class(character)

        language = (character.narration_language or "en").lower().split("-")[0]
        cs_names = {
            "strength": "Síla",
            "dexterity": "Obratnost",
            "constitution": "Odolnost",
            "intelligence": "Inteligence",
            "wisdom": "Moudrost",
            "charisma": "Charisma",
        }
        if language == "cs":
            events = [
                f"{cs_names[item['ability']]} vzrostla z {item['before_score']} na {item['after_score']}. "
                f"Bonus k hodům: {item['before_modifier']:+d} → {item['after_modifier']:+d}."
                for item in improvements
            ]
            if constitution_hp_gain:
                events.append(f"Odolnost zvýšila maximum i aktuální životy o {constitution_hp_gain}.")
            if armor_class_after != armor_class_before:
                events.append(f"Obrana se změnila z {armor_class_before} na {armor_class_after}.")
        else:
            events = [
                f"{item['ability'].capitalize()} increased from {item['before_score']} to {item['after_score']}. "
                f"Roll modifier: {item['before_modifier']:+d} → {item['after_modifier']:+d}."
                for item in improvements
            ]
            if constitution_hp_gain:
                events.append(f"Constitution increased maximum and current HP by {constitution_hp_gain}.")
            if armor_class_after != armor_class_before:
                events.append(f"Defense changed from {armor_class_before} to {armor_class_after}.")

        facts = {
            "ability_score_improvements": improvements,
            "constitution_hp_gain": constitution_hp_gain,
            "armor_class_before": armor_class_before,
            "armor_class_after": armor_class_after,
        }
        deferred_events, deferred_facts = self.grant_xp(character, 0)
        events.extend(deferred_events)
        facts = {**deferred_facts, **facts}
        if not deferred_facts and (
            character.pending_ability_score_improvement
            or character.pending_expertise_choice
            or character.pending_spell_choice
        ):
            facts = {**previous_level_up_facts, **facts}
        _persist_pending_level_up_facts(character, facts)
        return TurnResult(
            action,
            events,
            True,
            level_up_facts=facts,
            costs_adventure_mana=False,
            counts_as_turn=False,
        )

    def choose_expertise_skills(
        self,
        character: CharacterState,
        action: str,
        skills: tuple[str, ...],
    ) -> TurnResult:
        from .class_features import (
            ROGUE_EXPERTISE_LEVEL_SIX_PICKS,
            remaining_expertise_candidates,
            skill_proficiency_multiplier,
        )

        def rejected(message: str) -> TurnResult:
            return TurnResult(
                action,
                [message],
                False,
                action_rejected=True,
                costs_adventure_mana=False,
            )

        if not character.pending_expertise_choice:
            return rejected("There is no Expertise choice waiting to be assigned.")
        if character.character_class != "rogue":
            return rejected("Only a rogue chooses additional Expertise.")

        selected = tuple(skill.strip() for skill in (skills or ()) if skill and skill.strip())
        if len(selected) != ROGUE_EXPERTISE_LEVEL_SIX_PICKS or len(set(selected)) != len(selected):
            return rejected("Choose two different proficient skills that do not already have Expertise.")

        previous_level_up_facts = dict(character.pending_level_up_facts)
        candidates = remaining_expertise_candidates(character)
        resolved: list[str] = []
        for raw in selected:
            match = next((skill for skill in candidates if skill.casefold() == raw.casefold()), None)
            if match is None:
                return rejected(
                    "Expertise must use skills you are already proficient in and that are not already Expertise: "
                    + ", ".join(candidates)
                    + "."
                )
            resolved.append(match)

        before = {
            skill: skill_proficiency_multiplier(character, skill)
            for skill in resolved
        }
        character.expertise_skills = list(character.expertise_skills) + resolved
        character.pending_expertise_choice = False
        after = {
            skill: skill_proficiency_multiplier(character, skill)
            for skill in resolved
        }

        language = (character.narration_language or "en").lower().split("-")[0]
        if language == "cs":
            events = [
                f"Odbornost: {resolved[0]} a {resolved[1]}. Bonus odbornosti se u těchto dovedností zdvojnásobí."
            ]
        else:
            events = [
                f"Expertise: {resolved[0]} and {resolved[1]}. Those skills now double your proficiency bonus."
            ]
        facts = {
            "expertise_skills": list(character.expertise_skills),
            "expertise_added": resolved,
            "expertise_bonus_before": before,
            "expertise_bonus_after": after,
        }
        deferred_events, deferred_facts = self.grant_xp(character, 0)
        events.extend(deferred_events)
        facts = {**deferred_facts, **facts}
        if not deferred_facts and (
            character.pending_ability_score_improvement
            or character.pending_expertise_choice
            or character.pending_spell_choice
        ):
            facts = {**previous_level_up_facts, **facts}
        _persist_pending_level_up_facts(character, facts)
        return TurnResult(
            action,
            events,
            True,
            level_up_facts=facts,
            costs_adventure_mana=False,
            counts_as_turn=False,
        )

    def grant_xp(self, character: CharacterState, amount: int) -> tuple[list[str], dict]:
        from .chapter_one_progression import apply_xp_with_level_ups

        return apply_xp_with_level_ups(character, amount, self.level_up)

    @staticmethod
    def chapter_one_boss_rewards(character: CharacterState, monster_key: str) -> list[str]:
        from .economy_balance import CHAPTER_BOSS_GOLD_GP

        if monster_key != "bell_warden":
            return []
        if not monster_allowed_for_character(character, "bell_warden"):
            return []
        if character.quest_flags.get("chapter_one_complete"):
            return []
        character.quest_flags["chapter_one_complete"] = True
        character.gold += CHAPTER_BOSS_GOLD_GP
        from .npc_interactions import bell_warden_defeat_echo_lines

        lines = [
            "Chapter complete: the shrine's bells fall silent. "
            f"You claim {CHAPTER_BOSS_GOLD_GP} gold from the vault and earn a clear route back to the surface.",
            "Return to Caldus at the Shrine of the Forgotten — he will want to hear how the Warden fell, "
            "and what still stirs beneath the quiet.",
        ]
        lines.extend(bell_warden_defeat_echo_lines(character.quest_flags))
        return lines
