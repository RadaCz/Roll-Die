"""Class feature and combat reaction dispatch for GameEngine."""

from __future__ import annotations

from typing import TYPE_CHECKING

from .models import CharacterState, MonsterState, TurnResult, combat_action_denied

if TYPE_CHECKING:
    from .service import GameEngine


class ClassFeatureSurface:
    __slots__ = ("_engine",)

    def __init__(self, engine: GameEngine) -> None:
        self._engine = engine

    def resolve_class_feature(
        self,
        character: CharacterState,
        action: str,
        feature: str,
        monster: MonsterState | None,
    ) -> tuple[TurnResult, MonsterState | None]:
        from .class_features import (
            divine_intervention_validation_error,
            preserve_life_validation_error,
            try_hide_in_combat,
            turn_undead_validation_error,
            use_action_surge,
            use_arcane_recovery,
            use_divine_intervention,
            use_preserve_life,
            use_second_wind,
            use_turn_undead,
        )
        from .combat_action_economy import reserve_combat_cost
        from .intent import (
            ACTION_SURGE_PATTERN,
            ARCANE_RECOVERY_PATTERN,
            DASH_COMBAT_PATTERN,
            HIDE_COMBAT_PATTERN,
            PRESERVE_LIFE_PATTERN,
            SECOND_WIND_PATTERN,
            SPRINT_COMBAT_PATTERN,
            TURN_UNDEAD_PATTERN,
            UNCANNY_DODGE_PATTERN,
            DIVINE_INTERVENTION_PATTERN,
        )

        game = self._engine
        text = action.casefold()
        if feature == "uncanny_dodge" or UNCANNY_DODGE_PATTERN.search(text):
            return game._resolve_uncanny_dodge_reaction(character, action, monster)
        if feature == "dash_action" or SPRINT_COMBAT_PATTERN.search(text):
            return game._resolve_sprint(character, action, monster)
        if feature == "cunning_dash" or DASH_COMBAT_PATTERN.search(text):
            return game._resolve_dash(character, action, monster)

        if character.in_combat:
            blocked = game._require_player_combat_turn(character, action)
            if blocked:
                return blocked, monster
            blocked_turn = game._begin_player_combat_action(character, action)[1]
            if blocked_turn:
                return game._finish_paralyzed_player_turn(character, action, monster)

        class_facts: dict = {}
        events: list[str] = []
        changed = False

        if feature == "second_wind" or SECOND_WIND_PATTERN.search(text):
            ok, lines, class_facts = use_second_wind(game, character)
            events.extend(lines)
            if not ok:
                return TurnResult(
                    action,
                    events,
                    False,
                    class_facts=class_facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            if monster and character.in_combat:
                events, enemy_save = game._maybe_advance_enemy_after_player_action(
                    character, monster, events
                )
                if enemy_save:
                    return TurnResult(
                        action,
                        events,
                        True,
                        class_facts=class_facts,
                        save_facts=enemy_save,
                        costs_adventure_mana=False,
                    ), monster if character.in_combat else None
            return TurnResult(
                action, events, True, class_facts=class_facts, costs_adventure_mana=False
            ), monster

        if feature == "arcane_recovery" or ARCANE_RECOVERY_PATTERN.search(text):
            ok, lines, class_facts = use_arcane_recovery(character)
            events.extend(lines)
            changed = ok
            return TurnResult(
                action,
                events,
                changed,
                class_facts=class_facts,
                costs_adventure_mana=False,
                action_rejected=not changed,
            ), monster

        if feature == "divine_intervention" or DIVINE_INTERVENTION_PATTERN.search(text):
            validation_error = divine_intervention_validation_error(character)
            if validation_error:
                return TurnResult(
                    action,
                    [validation_error],
                    False,
                    class_facts=class_facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            if character.in_combat:
                cost_ok, cost_reason = reserve_combat_cost(character, "action")
                if not cost_ok:
                    return combat_action_denied(action, cost_reason), monster
            ok, lines, class_facts = use_divine_intervention(game, character, monster)
            events.extend(lines)
            if not ok:
                return TurnResult(
                    action,
                    events,
                    False,
                    class_facts=class_facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            if monster and character.in_combat:
                if monster.hp <= 0:
                    level_facts = game._on_monster_killed_in_combat(character, monster, events)
                    return TurnResult(
                        action, events, True, True, level_up_facts=level_facts, class_facts=class_facts,
                    ), None
                events, enemy_save = game._maybe_advance_enemy_after_player_action(
                    character, monster, events
                )
                if enemy_save:
                    return TurnResult(
                        action,
                        events,
                        True,
                        class_facts=class_facts,
                        save_facts=enemy_save,
                    ), monster if character.in_combat else None
            return TurnResult(
                action, events, True, class_facts=class_facts, costs_adventure_mana=False
            ), monster if character.in_combat else None

        if feature == "action_surge" or ACTION_SURGE_PATTERN.search(text):
            ok, lines, class_facts = use_action_surge(character)
            events.extend(lines)
            if not ok:
                # Preserve the specific validation contract from the feature
                # resolver; do not fall through to the generic unknown-feature
                # response and hide the actionable reason from the player.
                return TurnResult(
                    action,
                    events,
                    False,
                    class_facts=class_facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            return TurnResult(
                action,
                events,
                True,
                class_facts=class_facts,
                costs_adventure_mana=False,
            ), monster

        channel_feature = feature in ("preserve_life", "turn_undead") or (
            PRESERVE_LIFE_PATTERN.search(text) and feature != "turn_undead"
        ) or TURN_UNDEAD_PATTERN.search(text)
        if channel_feature:
            if feature == "turn_undead" or TURN_UNDEAD_PATTERN.search(text):
                validation_error = turn_undead_validation_error(character, monster)
            else:
                validation_error = preserve_life_validation_error(character)
            if validation_error:
                return TurnResult(
                    action,
                    [validation_error],
                    False,
                    class_facts=class_facts,
                    costs_adventure_mana=False,
                    action_rejected=True,
                ), monster
            if character.in_combat:
                cost_ok, cost_reason = reserve_combat_cost(character, "action")
                if not cost_ok:
                    return combat_action_denied(action, cost_reason), monster
            if feature == "turn_undead" or TURN_UNDEAD_PATTERN.search(text):
                ok, lines, class_facts = use_turn_undead(game, character, monster)
            else:
                ok, lines, class_facts = use_preserve_life(game, character)
            events.extend(lines)
            changed = ok
            if ok and monster and character.in_combat:
                if monster.hp <= 0:
                    level_facts = game._on_monster_killed_in_combat(character, monster, events)
                    return TurnResult(
                        action, events, True, True, level_up_facts=level_facts, class_facts=class_facts,
                    ), None
                events, enemy_save = game._maybe_advance_enemy_after_player_action(character, monster, events)
                if enemy_save:
                    return TurnResult(
                        action, events, changed, class_facts=class_facts, save_facts=enemy_save,
                    ), monster if character.in_combat else None
            return TurnResult(
                action,
                events,
                changed,
                class_facts=class_facts,
                costs_adventure_mana=False,
                action_rejected=not changed,
            ), (
                None if not character.in_combat or (monster and monster.hp <= 0) else monster
            )

        if feature == "hide" or HIDE_COMBAT_PATTERN.search(text):
            ok, lines, class_facts = try_hide_in_combat(game, character)
            events.extend(lines)
            changed = ok
            if ok and character.in_combat and monster:
                events, enemy_save = game._maybe_advance_enemy_after_player_action(character, monster, events)
                if enemy_save:
                    return TurnResult(
                        action,
                        events,
                        changed,
                        class_facts=class_facts,
                        save_facts=enemy_save,
                    ), monster if character.in_combat else None
            return TurnResult(
                action,
                events,
                changed,
                class_facts=class_facts,
                action_rejected=not changed,
            ), monster

        return TurnResult(
            action,
            ["That class feature cannot be used here."],
            False,
            costs_adventure_mana=False,
            action_rejected=True,
        ), monster
