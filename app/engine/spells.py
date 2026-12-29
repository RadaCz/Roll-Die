"""SRD spell lists and the MVP's deterministic spell mechanics."""
from __future__ import annotations

import random
import re
from typing import TYPE_CHECKING

from .chapter_one_srd_data import (
    CHAPTER_ONE_P0_FULL_CASTER_L1_SLOTS,
    CHAPTER_ONE_P0_SPELLCASTING_CLASS_KEYS,
)
from .reference import SPELLS

if TYPE_CHECKING:
    from .models import CharacterState


SPELLCASTING_ABILITIES = {
    "bard": "cha",
    "cleric": "wis",
    "druid": "wis",
    "paladin": "cha",
    "ranger": "wis",
    "sorcerer": "cha",
    "warlock": "cha",
    "wizard": "int",
}

FULL_CASTERS = frozenset({"bard", "cleric", "druid", "sorcerer", "wizard"})
HALF_CASTERS = frozenset({"paladin", "ranger"})
PACT_CASTERS = frozenset({"warlock"})
PREPARED_CASTERS = frozenset({"cleric", "druid", "paladin", "ranger"})
# Wizard: known_spells = spellbook; prepared_spells = daily prepared (SRD 5.1).
SPELLBOOK_CASTERS = frozenset({"wizard"})
CASTER_CLASSES = frozenset(SPELLCASTING_ABILITIES)

# SRD 5.1: Fighter (Champion) and Rogue (Thief) have no spell list.
# Eldritch Knight and Arcane Trickster are not in this SRD and would start at level 3.
LEVEL_ONE_NONCASTERS = frozenset({"fighter", "rogue"})
# Read-only P0 spine casters + L1 slot pin (authority: chapter_one_srd_data).
P0_CHAPTER_ONE_SPELLCASTING_CLASSES = CHAPTER_ONE_P0_SPELLCASTING_CLASS_KEYS
P0_CHAPTER_ONE_FULL_CASTER_L1_SLOTS = CHAPTER_ONE_P0_FULL_CASTER_L1_SLOTS

CLASS_SPELL_LISTS: dict[str, dict[int, tuple[str, ...]]] = {
    "bard": {
        0: ("Dancing Lights", "Light", "Mage Hand", "Mending", "Message", "Minor Illusion", "Prestidigitation", "Vicious Mockery"),
        1: ("Animal Friendship", "Bane", "Charm Person", "Comprehend Languages", "Cure Wounds", "Detect Magic", "Disguise Self", "Faerie Fire", "Feather Fall", "Healing Word", "Heroism", "Hideous Laughter", "Identify", "Illusory Script", "Longstrider", "Silent Image", "Sleep", "Speak with Animals", "Thunderwave", "Unseen Servant"),
    },
    "cleric": {
        0: ("Guidance", "Light", "Mending", "Resistance", "Sacred Flame", "Spare the Dying", "Thaumaturgy"),
        1: ("Bane", "Bless", "Command", "Create or Destroy Water", "Cure Wounds", "Detect Evil and Good", "Detect Magic", "Detect Poison and Disease", "Guiding Bolt", "Healing Word", "Inflict Wounds", "Protection from Evil and Good", "Purify Food and Drink", "Sanctuary", "Shield of Faith"),
    },
    "druid": {
        0: ("Druidcraft", "Guidance", "Mending", "Poison Spray", "Produce Flame", "Resistance", "Shillelagh"),
        1: ("Animal Friendship", "Charm Person", "Create or Destroy Water", "Cure Wounds", "Detect Magic", "Detect Poison and Disease", "Entangle", "Faerie Fire", "Fog Cloud", "Goodberry", "Healing Word", "Jump", "Longstrider", "Purify Food and Drink", "Speak with Animals", "Thunderwave"),
    },
    "paladin": {
        0: (),
        1: ("Bless", "Command", "Cure Wounds", "Detect Evil and Good", "Detect Magic", "Detect Poison and Disease", "Divine Favor", "Heroism", "Protection from Evil and Good", "Purify Food and Drink", "Shield of Faith"),
    },
    "ranger": {
        0: (),
        1: ("Alarm", "Animal Friendship", "Cure Wounds", "Detect Magic", "Detect Poison and Disease", "Fog Cloud", "Goodberry", "Hunter's Mark", "Jump", "Longstrider", "Speak with Animals"),
    },
    "sorcerer": {
        0: ("Acid Splash", "Chill Touch", "Dancing Lights", "Fire Bolt", "Light", "Mage Hand", "Mending", "Message", "Minor Illusion", "Poison Spray", "Prestidigitation", "Ray of Frost", "Shocking Grasp", "True Strike"),
        1: ("Burning Hands", "Charm Person", "Color Spray", "Comprehend Languages", "Detect Magic", "Disguise Self", "Expeditious Retreat", "False Life", "Feather Fall", "Fog Cloud", "Jump", "Mage Armor", "Magic Missile", "Shield", "Silent Image", "Sleep", "Thunderwave"),
    },
    "warlock": {
        0: ("Chill Touch", "Eldritch Blast", "Mage Hand", "Minor Illusion", "Poison Spray", "Prestidigitation", "True Strike"),
        1: ("Charm Person", "Comprehend Languages", "Expeditious Retreat", "Hellish Rebuke", "Illusory Script", "Protection from Evil and Good", "Unseen Servant"),
    },
    "wizard": {
        0: ("Acid Splash", "Chill Touch", "Dancing Lights", "Fire Bolt", "Light", "Mage Hand", "Mending", "Message", "Minor Illusion", "Poison Spray", "Prestidigitation", "Ray of Frost", "Shocking Grasp", "True Strike"),
        1: ("Alarm", "Burning Hands", "Charm Person", "Color Spray", "Comprehend Languages", "Detect Magic", "Disguise Self", "Expeditious Retreat", "False Life", "Feather Fall", "Find Familiar", "Floating Disk", "Fog Cloud", "Grease", "Hideous Laughter", "Identify", "Illusory Script", "Jump", "Longstrider", "Mage Armor", "Magic Missile", "Protection from Evil and Good", "Shield", "Silent Image", "Sleep", "Thunderwave", "Unseen Servant"),
    },
}

LEVEL_THREE_SPELL_LISTS: dict[str, tuple[str, ...]] = {
    "bard": ("Mass Healing Word",),
    "cleric": ("Mass Healing Word",),
    "druid": ("Call Lightning",),
    "paladin": (),
    "ranger": (),
    "sorcerer": ("Fireball", "Lightning Bolt"),
    "warlock": ("Hunger of Hadar",),
    "wizard": ("Fireball", "Lightning Bolt"),
}

# Honest modeled subset for L7–L10 slots. Other 4th/5th names stay catalog-only.
LEVEL_FOUR_SPELL_LISTS: dict[str, tuple[str, ...]] = {
    "cleric": ("Death Ward",),
    "wizard": ("Blight", "Greater Invisibility"),
}

LEVEL_FIVE_SPELL_LISTS: dict[str, tuple[str, ...]] = {
    "cleric": ("Mass Cure Wounds",),
    "wizard": ("Cone of Cold",),
}

# A small number of modeled engine effects are intentionally outside the
# pinned 2014 reference dump. Keep their level explicit rather than letting a
# manual effect override become an uncastable name at the service boundary.
ENGINE_ONLY_SPELL_LEVELS: dict[str, int] = {
    "hunger of hadar": 3,
}

LEVEL_TWO_SPELL_LISTS: dict[str, tuple[str, ...]] = {
    "bard": ("Invisibility",),
    "cleric": ("Prayer of Healing", "Aid"),
    "druid": (),
    "paladin": (),
    "ranger": (),
    "sorcerer": ("Invisibility", "Misty Step", "Scorching Ray"),
    "warlock": ("Invisibility", "Misty Step"),
    "wizard": ("Invisibility", "Misty Step", "Scorching Ray"),
}

STARTING_SPELLS = {
    "bard": ("Dancing Lights", "Vicious Mockery", "Cure Wounds", "Healing Word", "Faerie Fire", "Sleep"),
    "cleric": ("Guidance", "Sacred Flame", "Spare the Dying", "Cure Wounds", "Healing Word", "Bless"),
    "druid": ("Druidcraft", "Produce Flame", "Cure Wounds", "Healing Word", "Goodberry"),
    "paladin": ("Bless", "Cure Wounds", "Divine Favor", "Shield of Faith"),
    "ranger": ("Cure Wounds", "Fog Cloud", "Goodberry"),
    "sorcerer": ("Fire Bolt", "Ray of Frost", "Mage Hand", "Prestidigitation", "Magic Missile", "Burning Hands"),
    "warlock": ("Eldritch Blast", "Chill Touch", "Hellish Rebuke", "Charm Person"),
    "wizard": ("Fire Bolt", "Mage Hand", "Light", "Magic Missile", "Burning Hands", "Shield", "Detect Magic", "Mage Armor", "Sleep"),
}

from .srd_spell_effects import MODELED_SPELL_EFFECTS

# Detect Magic is scene-modeled in Chapter One even though it has no global
# MODELED_SPELL_EFFECTS tuple. Auto-learn/prepare may still grant it.
SCENE_PLAYABLE_SPELLS = frozenset({"Detect Magic"})


# Life Domain spells are always prepared and do not consume the cleric prepare budget.
LIFE_DOMAIN_ALWAYS_PREPARED = frozenset({"Bless", "Cure Wounds"})


def cantrips_known_limit(character_class: str, level: int) -> int | None:
    """SRD 5.1 cantrips known for the two playable casters."""
    if character_class not in {"cleric", "wizard"}:
        return None
    if level >= 10:
        return 5
    if level >= 4:
        return 4
    return 3


def _life_domain_prepared_names(character: CharacterState) -> set[str]:
    if character.character_class != "cleric":
        return set()
    domain = str(getattr(character, "divine_domain", "") or "").strip().casefold()
    if domain and domain != "life":
        return set()
    return set(LIFE_DOMAIN_ALWAYS_PREPARED)


def prepared_budget_count(character: CharacterState) -> int:
    """Leveled prepares that consume the SRD budget; domain spells stay free."""
    domain = _life_domain_prepared_names(character)
    return sum(
        1
        for spell in (character.prepared_spells or [])
        if (spell_level(spell) or 0) > 0 and spell not in domain
    )


def spell_preparation_facts(character: CharacterState) -> dict:
    """Return the bounded, player-facing daily preparation contract.

    The list intentionally contains only spells the current engine can resolve.
    Cantrips and cleric domain spells are not selectable daily slots: they stay
    available as part of the class rules already implemented by the engine.
    """
    character_class = str(character.character_class or "").casefold()
    can_prepare = character_class in PREPARED_CASTERS | SPELLBOOK_CASTERS and bool(
        character.max_spell_slots
    )
    if not can_prepare:
        return {
            "can_prepare": False,
            "class": character_class,
            "available": [],
            "selected": [],
            "budget": 0,
            "domain_always_prepared": [],
        }

    domain = _life_domain_prepared_names(character)
    if character_class in SPELLBOOK_CASTERS:
        pool = list(character.known_spells or [])
        available = [
            name for name in pool
            if (spell_level(name) or 0) > 0 and spell_is_auto_playable(name)
        ]
        budget = wizard_prepared_limit(character)
    else:
        available = [
            name for name in unlocked_auto_spell_candidates(character)
            if (spell_level(name) or 0) > 0 and name not in domain
        ]
        budget = _prepared_spell_limit(character)

    available = list(dict.fromkeys([*available, *(
        name for name in (character.prepared_spells or [])
        if (
            (spell_level(name) or 0) > 0
            and name not in domain
            and spell_is_auto_playable(name)
        )
    )]))
    selected = list(dict.fromkeys(
        name for name in (character.prepared_spells or [])
        if (
            (spell_level(name) or 0) > 0
            and name not in domain
            and spell_is_auto_playable(name)
        )
    ))
    return {
        "can_prepare": True,
        "class": character_class,
        "available": available,
        "selected": selected,
        "budget": budget,
        "domain_always_prepared": sorted(domain),
    }


def apply_prepared_spell_choice(
    character: CharacterState,
    choices: tuple[str, ...],
) -> tuple[bool, str, dict]:
    """Validate and persist a complete prepared list without spending a turn."""
    facts = spell_preparation_facts(character)
    if not facts["can_prepare"]:
        return False, "This class does not prepare spells at a refuge.", facts

    by_name = {str(name).casefold(): str(name) for name in facts["available"]}
    canonical = [by_name.get(str(choice).casefold()) for choice in choices]
    if any(name is None for name in canonical):
        return False, "Choose only modeled spells from the available preparation list.", facts
    if len(canonical) != int(facts["budget"]):
        return (
            False,
            f"Choose exactly {facts['budget']} leveled spell(s) for this day's preparation.",
            facts,
        )
    if len(set(canonical)) != len(canonical):
        return False, "Each prepared spell can be chosen only once.", facts

    cantrips = [name for name in (character.prepared_spells or []) if (spell_level(name) or 0) == 0]
    desired = list(dict.fromkeys([
        *cantrips,
        *facts["domain_always_prepared"],
        *(name for name in canonical if name is not None),
    ]))
    if desired == list(character.prepared_spells or []):
        return False, "Those spells are already prepared.", facts

    character.prepared_spells = desired
    updated = spell_preparation_facts(character)
    return True, "Your prepared spells are set for the next adventure.", updated


def grant_srd_cantrips(character: CharacterState) -> list[str]:
    """Grant remaining modeled cantrips at cleric/wizard levels 4 and 10."""
    limit = cantrips_known_limit(character.character_class, character.level)
    if not limit:
        return []
    if character.character_class == "wizard":
        pool = list(character.known_spells or [])
    else:
        pool = list(character.prepared_spells or [])
    current = [name for name in pool if (spell_level(name) or 0) == 0]
    if len(current) >= limit:
        return []
    additions: list[str] = []
    have = set(current)
    for name in CLASS_SPELL_LISTS.get(character.character_class, {}).get(0, ()):
        if len(current) + len(additions) >= limit:
            break
        if name in have or not spell_is_auto_playable(name):
            continue
        additions.append(name)
        have.add(name)
    if not additions:
        return []
    if character.character_class == "wizard":
        character.known_spells = list(character.known_spells or []) + additions
        character.prepared_spells = list(
            dict.fromkeys([*(character.prepared_spells or []), *additions])
        )
    else:
        character.prepared_spells = list(
            dict.fromkeys([*(character.prepared_spells or []), *additions])
        )
    return additions


def spell_is_auto_playable(spell_name: str) -> bool:
    """True when auto-learn/prepare may grant a spell the player can actually use."""
    if spell_name in MODELED_SPELL_EFFECTS:
        return True
    return _normalize_spell_name(spell_name) in {
        _normalize_spell_name(name) for name in SCENE_PLAYABLE_SPELLS
    }


def resolve_modeled_spell_effect(
    name: str,
    caster_level: int = 1,
    slot_level: int | None = None,
) -> tuple[str, str, str | None, str | None] | None:
    """Resolve spell effect tuples from the SRD pin (plus manual pin gaps)."""
    from .srd_spell_effects import srd_spell_effect_tuple

    return srd_spell_effect_tuple(
        name, caster_level=caster_level, slot_level=slot_level
    )


SPELL_UNMAPPED_RIDERS: dict[str, tuple[str, ...]] = {
    "Guidance": (
        "the d4 is rolled when cast, then spent on the next ability or skill check",
    ),
    "Resistance": (
        "the d4 is rolled when cast, then spent on the next saving throw",
    ),
    "Light": (
        "no darkness system; the next Perception check has advantage instead of a 20-foot light",
    ),
    "Mage Hand": (
        "no remote inventory; the next Dexterity check to manipulate an object has advantage",
    ),
    "Spare the Dying": (
        "no death-save window; a conscious caster is unchanged, and 0 HP becomes stable without healing",
    ),
}

SPELL_CASTING_META: dict[str, dict[str, bool | str]] = {
    "Bless": {"concentration": True, "casting_time": "action"},
    "Shield of Faith": {"concentration": True, "casting_time": "bonus"},
    "Mage Armor": {"concentration": False, "casting_time": "action"},
    "Shield": {"concentration": False, "casting_time": "reaction"},
    "Healing Word": {"concentration": False, "casting_time": "bonus"},
    "Mass Healing Word": {"concentration": False, "casting_time": "bonus"},
    "Call Lightning": {"concentration": True, "casting_time": "action"},
    "Misty Step": {"concentration": False, "casting_time": "bonus"},
    "Invisibility": {"concentration": True, "casting_time": "action"},
    # SRD 5.1: Prayer of Healing takes 10 minutes; it is not a combat action.
    "Prayer of Healing": {"concentration": False, "casting_time": "10 minutes"},
    "Aid": {"concentration": False, "casting_time": "action"},
    "Guidance": {"concentration": True, "casting_time": "action"},
    "Resistance": {"concentration": True, "casting_time": "action"},
    "Spare the Dying": {"concentration": False, "casting_time": "action"},
    "Light": {"concentration": False, "casting_time": "action"},
    "Mage Hand": {"concentration": False, "casting_time": "action"},
    "True Strike": {"concentration": True, "casting_time": "action"},
    "Faerie Fire": {"concentration": True, "casting_time": "action"},
    "Charm Person": {"concentration": False, "casting_time": "action"},
    # Hunger of Hadar is an engine-only level-three extension because the
    # pinned 5e-bits dump does not contain this warlock spell. Its concentration
    # contract still follows the SRD spell rules.
    "Hunger of Hadar": {"concentration": True, "casting_time": "action"},
    "Blight": {"concentration": False, "casting_time": "action"},
    "Cone of Cold": {"concentration": False, "casting_time": "action"},
    "Mass Cure Wounds": {"concentration": False, "casting_time": "action"},
    "Death Ward": {"concentration": False, "casting_time": "action"},
    "Greater Invisibility": {"concentration": True, "casting_time": "action"},
}

_SPELL_NAMES = {re.sub(r"\s+", " ", spell["name"].strip()).casefold(): spell for spell in SPELLS}


def spell_level(name: str) -> int | None:
    spell = _SPELL_NAMES.get(re.sub(r"\s+", " ", name.strip()).casefold())
    if spell:
        return int(spell["level"])
    return ENGINE_ONLY_SPELL_LEVELS.get(re.sub(r"\s+", " ", name.strip()).casefold())


def _full_caster_slots(level: int) -> dict[int, int]:
    progression = (
        {1: 2}, {1: 3}, {1: 4, 2: 2}, {1: 4, 2: 3},
        {1: 4, 2: 3, 3: 2}, {1: 4, 2: 3, 3: 3},
        {1: 4, 2: 3, 3: 3, 4: 1}, {1: 4, 2: 3, 3: 3, 4: 2},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 1}, {1: 4, 2: 3, 3: 3, 4: 3, 5: 2},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1, 9: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1, 7: 1, 8: 1, 9: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 1, 8: 1, 9: 1},
        {1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1},
    )
    return dict(progression[max(1, min(20, level)) - 1])


def spell_slot_progression(character_class: str, level: int) -> dict[int, int]:
    level = max(1, min(20, level))
    if character_class in FULL_CASTERS:
        return _full_caster_slots(level)
    if character_class in HALF_CASTERS:
        return _full_caster_slots((level + 1) // 2) if level >= 2 else {}
    if character_class == "warlock":
        if level == 1:
            return {1: 1}
        slot_level = min(5, (level + 1) // 2)
        slot_count = 2 if level < 11 else 3 if level < 17 else 4
        return {slot_level: slot_count}
    return {}


def _ability_modifier(character: CharacterState, ability_code: str) -> int:
    ability = {"int": "intelligence", "wis": "wisdom", "cha": "charisma"}[ability_code]
    score = int((character.abilities or {}).get(ability, 10) or 10)
    return (score - 10) // 2


def wizard_prepared_limit(character: CharacterState) -> int:
    """SRD 5.1: prepare wizard level + INT modifier level-1+ spells (min 1)."""
    from .class_features import wizard_prepared_count

    return wizard_prepared_count(character)


def _normalize_spell_name(spell_name: str) -> str:
    return re.sub(r"\s+", " ", (spell_name or "").casefold()).strip()


_WIZARD_LEVELED_PREPARE_PRIORITY: tuple[str, ...] = (
    "Magic Missile",
    "Mage Armor",
    "Shield",
    "Detect Magic",
)


def select_wizard_leveled_prepared(leveled: list[str], limit: int) -> list[str]:
    """Pick leveled prepares: identity spells first, then higher-level modeled book spells."""
    if limit <= 0:
        return []
    leveled = [name for name in leveled if spell_is_auto_playable(name)]
    picked: list[str] = []
    by_norm = {_normalize_spell_name(name): name for name in leveled}
    for pref in _WIZARD_LEVELED_PREPARE_PRIORITY:
        norm = _normalize_spell_name(pref)
        if norm in by_norm and len(picked) < limit:
            picked.append(by_norm[norm])
    remaining = [name for name in leveled if name not in picked]
    remaining.sort(key=lambda name: (-(spell_level(name) or 0), leveled.index(name)))
    for name in remaining:
        if len(picked) >= limit:
            break
        picked.append(name)
    return picked


def _prepare_wizard_from_spellbook(character: CharacterState) -> None:
    """Fill prepared_spells from the spellbook (known_spells) up to the SRD limit."""
    book = list(character.known_spells or [])
    cantrips = [name for name in book if spell_level(name) == 0]
    leveled = [name for name in book if (spell_level(name) or 0) > 0]
    limit = wizard_prepared_limit(character) if character.spell_slots else 0
    character.prepared_spells = cantrips + select_wizard_leveled_prepared(leveled, limit)


def apply_creation_spell_choices(
    character: CharacterState,
    cantrips: list[str],
    level_one_spells: list[str],
) -> None:
    """Replace auto starters when the player chose spells at creation."""
    if not cantrips and not level_one_spells:
        return
    if character.character_class in PREPARED_CASTERS:
        character.prepared_spells = list(cantrips) + list(level_one_spells)
        character.known_spells = []
    elif character.character_class in SPELLBOOK_CASTERS:
        character.known_spells = list(cantrips) + list(level_one_spells)
        _prepare_wizard_from_spellbook(character)
    else:
        character.known_spells = list(cantrips) + list(level_one_spells)
        character.prepared_spells = []


def initialize_spellcasting(character: CharacterState) -> None:
    """Set class-appropriate starting spells and slot capacity."""
    character.spellcasting_ability = SPELLCASTING_ABILITIES.get(character.character_class, "")
    character.spell_slots = spell_slot_progression(character.character_class, character.level)
    character.max_spell_slots = dict(character.spell_slots)
    character.known_spells = []
    character.prepared_spells = []
    if character.character_class not in CASTER_CLASSES:
        return

    starter = STARTING_SPELLS[character.character_class]
    if character.character_class in PREPARED_CASTERS:
        ability_mod = _ability_modifier(character, character.spellcasting_ability)
        prepared_limit = max(1, (character.level if character.character_class in {"cleric", "druid"} else character.level // 2) + ability_mod)
        if not character.spell_slots:
            prepared_limit = 0
        character.prepared_spells = [
            name for name in starter if spell_level(name) == 0
        ] + [
            name for name in starter if spell_level(name) == 1
        ][:prepared_limit]
    elif character.character_class in SPELLBOOK_CASTERS:
        character.known_spells = list(starter)
        _prepare_wizard_from_spellbook(character)
    else:
        character.known_spells = list(starter)


def spell_is_castable(character: CharacterState, spell_name: str) -> bool:
    """True when the class-appropriate list holds the spell (prepared vs known).

    Prepared casters (cleric/druid/paladin/ranger) must have it prepared.
    Wizard: spellbook (known) + prepared for leveled; cantrips always castable from book.
    Known casters (sorcerer/bard/warlock/…) must have learned it.
    """
    needle = _normalize_spell_name(spell_name)
    if not needle:
        return False

    def _in_pool(pool) -> bool:
        return any(_normalize_spell_name(str(s)) == needle for s in (pool or []))

    if character.character_class in PREPARED_CASTERS:
        return _in_pool(character.prepared_spells)
    if character.character_class in SPELLBOOK_CASTERS:
        if not _in_pool(character.known_spells):
            return False
        if spell_level(spell_name) == 0:
            return True
        return _in_pool(character.prepared_spells)
    return _in_pool(character.known_spells)


def castable_spell_pool(character: CharacterState) -> list[str]:
    """Spells the hero may legally cast right now (prepared or known by class)."""
    if character.character_class in PREPARED_CASTERS:
        return list(character.prepared_spells or [])
    if character.character_class in SPELLBOOK_CASTERS:
        book = list(character.known_spells or [])
        prepared = {_normalize_spell_name(s) for s in (character.prepared_spells or [])}
        out: list[str] = []
        for name in book:
            level = spell_level(name)
            if level == 0 or _normalize_spell_name(name) in prepared:
                out.append(name)
        return out
    return list(character.known_spells or [])


def ensure_spellcasting(character: CharacterState) -> None:
    """Hydrate a legacy payload only when it predates every spellcasting field."""
    if character.character_class not in CASTER_CLASSES:
        return
    character.spell_slots = {
        int(level): int(count) for level, count in character.spell_slots.items()
    }
    character.max_spell_slots = {
        int(level): int(count) for level, count in character.max_spell_slots.items()
    }
    if not character.spellcasting_ability:
        initialize_spellcasting(character)
        return
    # Older persisted payloads could lose lower, fully-spent slot levels while
    # retaining the higher levels.  Keep current spend untouched, but restore
    # the authoritative capacity map so long-rest recovery and Arcane Recovery
    # still know that those levels exist.
    expected_max = spell_slot_progression(character.character_class, character.level)
    if expected_max:
        character.max_spell_slots = {
            level: max(int(character.max_spell_slots.get(level, 0)), int(capacity))
            for level, capacity in expected_max.items()
        }
    if not character.max_spell_slots and character.spell_slots:
        character.max_spell_slots = dict(character.spell_slots)
    # Legacy wizards stored the whole book in known_spells with empty prepared.
    if (
        character.character_class in SPELLBOOK_CASTERS
        and (character.known_spells or [])
        and not (character.prepared_spells or [])
    ):
        _prepare_wizard_from_spellbook(character)


def advance_spellcasting(character: CharacterState) -> None:
    """Add newly gained slot capacity at level-up without restoring spent slots."""
    old_max = {int(level): count for level, count in character.max_spell_slots.items()}
    current = {int(level): count for level, count in character.spell_slots.items()}
    new_max = spell_slot_progression(character.character_class, character.level)
    for level, capacity in new_max.items():
        gained = max(0, capacity - old_max.get(level, 0))
        current[level] = min(capacity, current.get(level, 0) + gained)
    character.max_spell_slots = new_max
    character.spell_slots = {level: count for level, count in current.items() if count > 0}


def unlocked_auto_spell_candidates(character: CharacterState) -> list[str]:
    """Playable spells unlocked by the caster's current slot tier."""
    character_class = character.character_class
    if character_class not in CASTER_CLASSES:
        return []
    max_spell_level = max((int(level) for level in (character.max_spell_slots or {})), default=0)
    available = [
        spell
        for level, names in CLASS_SPELL_LISTS[character_class].items()
        if 0 < level <= max_spell_level
        for spell in names
    ]
    available.extend(
        spell for spell in LEVEL_TWO_SPELL_LISTS[character_class]
        if max_spell_level >= 2
    )
    available.extend(
        spell for spell in LEVEL_THREE_SPELL_LISTS.get(character_class, ())
        if max_spell_level >= 3
    )
    available.extend(
        spell for spell in LEVEL_FOUR_SPELL_LISTS.get(character_class, ())
        if max_spell_level >= 4
    )
    available.extend(
        spell for spell in LEVEL_FIVE_SPELL_LISTS.get(character_class, ())
        if max_spell_level >= 5
    )
    return [spell for spell in available if spell_is_auto_playable(spell)]


def offer_wizard_level_up_spells(character: CharacterState, rng: random.Random) -> list[str]:
    """Persist a bounded spellbook offer instead of silently randomising it.

    Wizards learn two spells per level in this MVP. The engine chooses four
    usable candidates (prioritising the newly unlocked tier) and persists the
    offer so a reload cannot reroll the player's decision.
    """
    if character.character_class not in SPELLBOOK_CASTERS:
        return []
    known = {_normalize_spell_name(spell) for spell in character.known_spells}
    candidates = [
        spell for spell in unlocked_auto_spell_candidates(character)
        if _normalize_spell_name(spell) not in known
    ]
    if not candidates:
        character.pending_spell_choice = False
        character.pending_spell_choice_options = []
        character.pending_spell_choice_count = 0
        return []

    highest_level = max((spell_level(spell) or 0) for spell in candidates)
    priority = [spell for spell in candidates if (spell_level(spell) or 0) == highest_level]
    # Keep the offer deterministic and independent from combat RNG. A level-up
    # choice must not change later attack/save rolls merely because the modal
    # was opened; persistence stores the exact list anyway.
    options = list(priority[:4])
    if len(options) < 4:
        remaining = [spell for spell in candidates if spell not in options]
        options.extend(remaining[: 4 - len(options)])

    character.pending_spell_choice = True
    character.pending_spell_choice_options = options
    character.pending_spell_choice_count = min(2, len(options))
    return options


def learn_level_up_spells(character: CharacterState, rng: random.Random) -> list[str]:
    """Apply the class's level-up spell learning/preparation at its new level."""
    character_class = character.character_class
    if character_class not in CASTER_CLASSES:
        return []

    cantrip_adds = grant_srd_cantrips(character)
    max_spell_level = max((int(level) for level in (character.max_spell_slots or {})), default=0)
    available = unlocked_auto_spell_candidates(character)

    if character_class in PREPARED_CASTERS:
        ability_mod = _ability_modifier(character, character.spellcasting_ability)
        if character_class in {"cleric", "druid"}:
            prepared_limit = max(1, character.level + ability_mod)
        else:
            prepared_limit = max(1, character.level // 2 + ability_mod)
        if not max_spell_level:
            prepared_limit = 0
        prepared = list(character.prepared_spells)
        candidates = [spell for spell in available if spell not in prepared]
        prepared_count = prepared_budget_count(character)
        room = max(0, prepared_limit - prepared_count)
        additions: list[str] = []
        for unlock_level in (5, 4, 3, 2, 1):
            if room <= 0 or max_spell_level < unlock_level:
                continue
            tier = [
                spell
                for spell in candidates
                if (spell_level(spell) or 0) == unlock_level
            ]
            take = tier[:room]
            additions.extend(take)
            room -= len(take)
            if take:
                taken = set(take)
                candidates = [spell for spell in candidates if spell not in taken]
        if room:
            additions.extend(candidates[:room])
        character.prepared_spells.extend(additions)
        return [*cantrip_adds, *additions]

    known = set(character.known_spells)
    candidates = [spell for spell in available if spell not in known]
    count = 2 if character_class == "wizard" else 1
    # A level-up must make the newly unlocked tier reachable.  Sampling from
    # the entire historical list could leave a level-5 wizard with only old
    # level-1 spells despite having level-3 slots and no spell-choice UI to
    # correct that dead end.  Keep the existing random choice within the
    # highest available tier, then fill any remaining picks from older tiers.
    additions: list[str] = []
    if candidates:
        highest_level = max((spell_level(spell) or 0) for spell in candidates)
        priority = [spell for spell in candidates if (spell_level(spell) or 0) == highest_level]
        take = min(count, len(priority))
        additions.extend(rng.sample(priority, take))
        if len(additions) < count:
            remaining = [spell for spell in candidates if spell not in additions]
            additions.extend(rng.sample(remaining, min(count - len(additions), len(remaining))))
    character.known_spells.extend(additions)
    if character_class in SPELLBOOK_CASTERS:
        _prepare_wizard_from_spellbook(character)
    return [*cantrip_adds, *additions]


def backfill_modeled_high_level_spells(character: CharacterState) -> list[str]:
    """Grant newly modeled 4th/5th names to existing casters who already have the slots."""
    character_class = character.character_class
    if character_class not in CASTER_CLASSES:
        return []
    max_spell_level = max((int(level) for level in (character.max_spell_slots or {})), default=0)
    additions: list[str] = []
    known = list(character.known_spells or [])
    prepared = list(character.prepared_spells or [])
    unlocks = (
        (4, LEVEL_FOUR_SPELL_LISTS.get(character_class, ())),
        (5, LEVEL_FIVE_SPELL_LISTS.get(character_class, ())),
    )
    for need, names in unlocks:
        if max_spell_level < need:
            continue
        for spell in names:
            if character_class in PREPARED_CASTERS:
                if spell not in prepared:
                    prepared.append(spell)
                    additions.append(spell)
            else:
                if spell not in known:
                    known.append(spell)
                    additions.append(spell)
                if character_class in SPELLBOOK_CASTERS and spell not in prepared:
                    prepared_leveled = sum(
                        1 for name in prepared if (spell_level(name) or 0) > 0
                    )
                    if prepared_leveled < wizard_prepared_limit(character):
                        prepared.append(spell)
    character.known_spells = known
    character.prepared_spells = prepared
    return additions


def _prepared_spell_limit(character: CharacterState) -> int:
    ability_mod = _ability_modifier(character, character.spellcasting_ability or "wis")
    if character.character_class in {"cleric", "druid"}:
        return max(1, character.level + ability_mod)
    return max(1, character.level // 2 + ability_mod)


def _fill_prepared_room(character: CharacterState, room: int) -> None:
    if room <= 0 or not character.max_spell_slots:
        return
    prepared = set(character.prepared_spells or [])
    additions: list[str] = []
    max_spell_level = max((int(level) for level in (character.max_spell_slots or {})), default=0)
    candidates = [
        spell for spell in unlocked_auto_spell_candidates(character) if spell not in prepared
    ]
    for unlock_level in (5, 4, 3, 2, 1):
        if room <= 0 or max_spell_level < unlock_level:
            continue
        tier = [
            spell
            for spell in candidates
            if (spell_level(spell) or 0) == unlock_level
        ]
        take = tier[:room]
        additions.extend(take)
        room -= len(take)
        if take:
            taken = set(take)
            candidates = [spell for spell in candidates if spell not in taken]
    if room:
        additions.extend(candidates[:room])
    character.prepared_spells.extend(additions)


def fill_default_cleric_prepare_budget(character: CharacterState) -> None:
    """Fill the SRD prepare budget only for the stock creation list."""
    if character.character_class != "cleric" or not character.max_spell_slots:
        return
    room = max(0, _prepared_spell_limit(character) - prepared_budget_count(character))
    _fill_prepared_room(character, room)


def reconcile_auto_prepared_spells(character: CharacterState) -> None:
    """Drop catalog-only auto-prepares and replace only those vacated slots."""
    character_class = character.character_class
    grant_srd_cantrips(character)
    if character_class in SPELLBOOK_CASTERS:
        # A non-empty prepared list is already the player's persisted active
        # spell set. Rebuilding it on every reload silently changes the
        # character without an action. Only hydrate genuinely legacy saves
        # that have a spellbook but no prepared list at all.
        if character.known_spells and not character.prepared_spells:
            _prepare_wizard_from_spellbook(character)
        return
    if character_class not in PREPARED_CASTERS:
        return
    original_leveled = [
        name for name in (character.prepared_spells or []) if (spell_level(name) or 0) > 0
    ]
    cantrips = [
        name for name in (character.prepared_spells or []) if (spell_level(name) or 0) == 0
    ]
    kept = [
        name
        for name in original_leveled
        if spell_is_auto_playable(name)
    ]
    dropped = len(original_leveled) - len(kept)
    character.prepared_spells = list(dict.fromkeys([*cantrips, *kept]))
    if not character.max_spell_slots:
        return
    prepared_count = prepared_budget_count(character)
    if prepared_count == 0:
        _fill_prepared_room(character, _prepared_spell_limit(character))
        return
    if dropped:
        room = min(dropped, max(0, _prepared_spell_limit(character) - prepared_count))
        _fill_prepared_room(character, room)
