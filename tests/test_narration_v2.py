"""P2 narrator quality contracts: scene kind, memory layers, NPC voice, Czech."""

from app.api import build_narration_context
from app.engine.models import CharacterState
from app.narration_dossier import narration_beats_from_journal, scene_dossier_for_character
from app.narration_scene import infer_scene_kind
from app.narrator import Narrator


def test_infer_talk_scene_for_caldus_dialogue():
    kind = infer_scene_kind("talk to Caldus about the bell", ("Charisma check: 14 vs DC 12 — success.",), in_combat=False)
    assert kind == "talk"


def test_infer_travel_scene_when_shrine_arrival_mentions_bell():
    kind = infer_scene_kind(
        "travel to The Shrine of the Forgotten",
        (
            "You travel to The Shrine of the Forgotten.",
            "A quiet caretaker named Caldus asks you to return a stolen shrine bell.",
        ),
        in_combat=False,
    )
    assert kind == "travel"


def test_infer_travel_scene_when_market_flavor_mentions_bells_plural():
    kind = infer_scene_kind(
        "travel to The Goblin Market",
        (
            "You travel to The Goblin Market.",
            "Goblin trader Nib watches from a stall of mismatched charms and stolen bells.",
        ),
        in_combat=False,
    )
    assert kind == "travel"


def test_infer_explore_scene_for_cellar_inspect_and_listen():
    inspect = infer_scene_kind(
        "inspect the stone panel",
        ("Scratches ring a heavy stone panel set into the wall.",),
        in_combat=False,
    )
    listen = infer_scene_kind(
        "poslouchám u spáry",
        ("You pause to watch and listen.",),
        in_combat=False,
    )
    assert inspect == "explore"
    assert listen == "explore"


def test_short_term_beats_exclude_mechanics_block():
    journal = "Caldus nods slowly.\n\nCharisma check: 14 vs DC 12 — success."
    beats = narration_beats_from_journal([journal])
    assert beats[0] == "Caldus nods slowly."
    assert "Charisma check" not in beats[0]


def test_npc_profiles_have_distinct_personalities():
    character = CharacterState("c1", 1, "H", "human", "fighter", location="The Goblin Market")
    dossier = scene_dossier_for_character(character)
    nib = next(n for n in dossier["npcs_present"] if n["id"] == "nib")
    character.location = "The Shrine of the Forgotten"
    caldus = next(n for n in scene_dossier_for_character(character)["npcs_present"] if n["id"] == "caldus")
    assert nib["voice"] != caldus["voice"]
    assert nib["personality"] != caldus["personality"]


def test_build_context_puts_long_term_only_in_system_field():
    character = CharacterState("c1", 1, "H", "human", "fighter", long_term_memory="Vault still locked.")
    ctx = build_narration_context(character, "look", ("You look.",), ["Prior prose beat."])
    assert "Vault still locked" in Narrator.system_prompt(ctx)
    user = Narrator()._request(ctx).user_prompt
    assert "Long-term memory" not in user
    assert "Prior prose beat" in user


def test_czech_system_prompt_includes_natural_prose_directive():
    character = CharacterState(
        "c1", 1, "H", "human", "fighter", narration_language="cs", verbose=True
    )
    ctx = build_narration_context(character, "prohledat", ("Exploration roll: 3.",), [])
    prompt = Narrator.system_prompt(ctx)
    assert "natural Czech" in prompt or "Czech fantasy" in prompt
