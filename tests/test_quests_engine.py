import random

from app.engine.crypt_relic import try_crypt_relic_action
from app.engine.models import CharacterState
from app.engine.quests import (
    CHAPTER_ONE,
    CONTINUATION_STEPS,
    opening_bell_objective,
    resolve_main_quest_step,
    quest_catalog,
)
from app.engine.service import GameEngine


def test_quest_catalog_matches_chapter_one_steps():
    payload = quest_catalog()
    steps = payload["campaigns"][0]["steps"]
    assert payload["campaigns"][0]["id"] == CHAPTER_ONE.id
    spine = CHAPTER_ONE.steps + CONTINUATION_STEPS
    assert [step["id"] for step in steps] == [step.id for step in spine]
    assert payload["side_quests"][0]["id"] == "crypt_echo_relic"
    vault_step = next(step for step in CHAPTER_ONE.steps if step.id == "vault_hint_given")
    assert "Caldus" in vault_step.hint
    assert "Shrine of the Forgotten" in vault_step.location
    assert "Sunken Corridor" not in vault_step.hint


def test_opening_objective_does_not_name_the_bell_before_the_shrine():
    game = GameEngine(random.Random(2))
    hero = game.create_character(1, "Arin", "human", "fighter")
    cellar = opening_bell_objective(hero)
    assert cellar["objective_label"] == "Explore the Whispering Cellar"
    assert "bell" not in cellar["objective_label"].lower()
    assert "stone panel" in cellar["objective_hint"].lower()

    hero.location = "The Sunken Corridor"
    hero.visited_locations = ["The Whispering Cellar", "The Sunken Corridor"]
    trail = opening_bell_objective(hero)
    assert trail["objective_label"] == "Follow the trail toward the shrine"
    assert "bell" not in trail["objective_label"].lower()

    hero.location = "The Shrine of the Forgotten"
    hero.visited_locations = [
        "The Whispering Cellar",
        "The Sunken Corridor",
        "The Shrine of the Forgotten",
    ]
    shrine = opening_bell_objective(hero)
    assert shrine["objective_label"] == "Ask about the stolen shrine bell"


def test_crypt_relic_pays_once_after_challenge(game=None):
    game = game or GameEngine(random.Random(2))
    hero = game.create_character(1, "Arin", "human", "fighter")
    starting_gold = hero.gold
    hero.location = "The Forgotten Crypt"
    hero.quest_flags = {}

    inspect, _ = try_crypt_relic_action(game, hero, "inspect the sarcophagus", game._level_up)
    assert inspect is not None and inspect.state_changed
    assert hero.quest_flags.get("crypt_sarcophagus_inspected")

    def pass_check(char, skill, dc, **kw):
        from app.engine.models import RollResult

        return RollResult("1d20", (18,), 0, 18), True, ""

    original = game.skill_check
    game.skill_check = pass_check  # type: ignore[method-assign]
    first, _ = try_crypt_relic_action(game, hero, "investigate the relic", game._level_up)
    game.skill_check = original  # type: ignore[method-assign]
    assert first is not None
    assert first.state_changed
    assert hero.quest_flags["crypt_relic_claimed"]
    assert hero.gold == starting_gold + 15
    assert hero.xp == 10
    assert "Echo shard" in hero.inventory

    second, _ = try_crypt_relic_action(game, hero, "investigate the relic", game._level_up)
    assert second is not None
    assert not second.state_changed
    assert hero.gold == starting_gold + 15
    assert hero.inventory.count("Echo shard") == 1


def test_bell_quest_idempotent_completion():
    game = GameEngine(random.Random(1))

    def level_up(character: CharacterState):
        return game._level_up(character)

    hero = game.create_character(1, "Arin", "human", "cleric")
    hero.location = "The Shrine of the Forgotten"
    hero.quest_flags = {"bell_found": True, "bell_acquired": True}
    hero.inventory.append("Shrine bell")

    done = resolve_main_quest_step(hero, "return bell", "return_bell", level_up)
    assert done and done.state_changed
    assert hero.quest_flags["bell_quest_complete"]

    again = resolve_main_quest_step(hero, "return bell", "return_bell", level_up)
    assert again is not None and not again.state_changed