"""Locked MVP ruleset scope (SRD 5.1 compatible). Etapa 3.

Mechanical outcomes are **not** defined here — only MVP boundaries and public summary.
Authority stack (SRD pin → Ruleset v1 → engine): ``docs/RULESET_AUTHORITY.md``.
Intentional house rules: ``design/GDD.md`` § CONTRADICTIONS.
"""

from __future__ import annotations

RULESET_EDITION = "SRD 5.1"
RULESET_LABEL = "DoupěDraka Ruleset v1"
# MVP play reaches levels 1–10. Subclass features stay flavor-only.
MAX_MVP_LEVEL = 10

MVP_RACES: frozenset[str] = frozenset({"human", "elf", "dwarf", "halfling"})
MVP_CLASSES: frozenset[str] = frozenset({"fighter", "rogue", "cleric", "wizard"})

# Chapter One playtest tuning (L1 defaults via standard array + default kit).
# Wizard: +2 max HP (8→10) vs early Bell Warden / kobold swings; Fighter: default Dueling
# style in character_creation (AC 18 chain+shield, not 19 Defense); wizard cantrips always
# include Fire Bolt for cellar kobold range.
MVP_CHAPTER_ONE_L1_HP_BONUS: dict[str, int] = {"wizard": 2}


def race_mvp_playable(key: str) -> bool:
    return key in MVP_RACES


def class_mvp_playable(key: str) -> bool:
    return key in MVP_CLASSES


def validate_mvp_creation(race: str, character_class: str) -> None:
    if not race_mvp_playable(race):
        raise ValueError(
            f"Race '{race}' is reference-only in Ruleset v1. "
            f"Playable: {', '.join(sorted(MVP_RACES))}."
        )
    if not class_mvp_playable(character_class):
        raise ValueError(
            f"Class '{character_class}' is reference-only in Ruleset v1. "
            f"Playable: {', '.join(sorted(MVP_CLASSES))}."
        )


def public_summary() -> dict:
    from .engine_constants import XP_THRESHOLD

    return {
        "edition": RULESET_EDITION,
        "label": RULESET_LABEL,
        "max_level": MAX_MVP_LEVEL,
        "xp_per_level": XP_THRESHOLD,
        "mvp_races": sorted(MVP_RACES),
        "mvp_classes": sorted(MVP_CLASSES),
        "notes": (
            "Reference catalogs may list additional SRD entries; only mvp_* options "
            "are fully supported in play. Subclass and lineage picks are flavor text; "
            "feats are unsupported. Levels 1–10 are playable. Experience no longer advances past level 10. "
            "ASI: all classes at 4 and 8; Fighter also at 6; Rogue also at 10 "
            "(+2 one ability or +1 two; max 20). "
            "L5: Extra Attack (Fighter), Uncanny Dodge (Rogue), "
            "Destroy Undead / 3rd-level slots (Cleric/Wizard). "
            "L7: Rogue Evasion; full casters gain 4th-level slots. "
            "L8: Cleric Destroy Undead improves to CR 1. "
            "L9: Fighter Indomitable (house rule: a failed save automatically rerolls "
            "and the second result stands). Full casters gain 5th-level slots. "
            "L10: Cleric Divine Intervention (house rule: d100 ≤ level restores full HP "
            "and turns a current undead foe; success locks the feature for seven long rests). "
            "Full casters gain SRD slot tables through level 10. Modeled native spells "
            "include Blight, Death Ward, and Greater Invisibility at 4th level and "
            "Cone of Cold / Mass Cure Wounds at 5th; "
            "other 4th–5th names stay catalog-only. Higher slots also upcast modeled spells. "
            "Level-up auto-learn and auto-prepare grant only spells with modeled effects, "
            "plus Detect Magic for Chapter One scene utility. "
            "Wizard creation HP is 6 + CON + 2 (Chapter One house rule). "
            "Cleric Channel Divinity: 1 use at L2, 2 uses at L6, restored on a short rest. "
            "Life Domain Disciple of Life adds 2 + slot level whenever a modeled healing spell restores HP. "
            "Life Domain spells Bless and Cure Wounds stay always prepared and do not consume the cleric prepare budget. "
            "Cleric creation prepares four other 1st-level spells from the modeled list plus Detect Magic. "
            "Cleric and wizard cantrips known: 3 at L1, 4 at L4, 5 at L10, granting only modeled cantrips. "
            "Cleric level 10 grants Resistance as the fifth modeled cantrip. "
            "Damage cantrips scale with character level (2 dice at L5 within the L10 cap). "
            "Rogue Expertise: two proficient skills at creation, two more at level 6. "
            "Unsupported in this MVP: Martial Archetype, Roguish Archetype, "
            "Arcane Tradition, feats, and most native 4th–5th level spell effects."
        ),
    }
