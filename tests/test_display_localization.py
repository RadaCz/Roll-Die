"""Backend display catalog parity with shared chapter_one JSON."""

import json
from pathlib import Path

from app.display_localization import (
    canonical_location_from_player_label,
    catalog_for_tests,
    display_arrival_beat,
    display_creature,
    display_item,
    display_location,
    display_spell,
    display_ui_chip_label,
)
from app.ai.offline_prose import combat_opening_prose
from app.ai.base import NarrationContext

_CATALOG_PATH = Path(__file__).resolve().parent.parent / "localization" / "chapter_one_display.json"


def test_catalog_file_loads():
    data = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
    corridor = data["locations"]["The Sunken Corridor"]
    assert (corridor["nom"] if isinstance(corridor, dict) else corridor) == "Potopená chodba"
    assert catalog_for_tests()["creatures"]["Goblin scout"] == "Gobliní zvěd"


def test_display_location_and_creature_cs():
    assert display_location("The Sunken Corridor", "cs") == "Potopená chodba"
    assert display_creature("Goblin scout", "cs") == "Gobliní zvěd"
    assert display_location("Unknown Place", "cs") == "Unknown Place"
    assert canonical_location_from_player_label("Potopené chodby") == "The Sunken Corridor"
    assert canonical_location_from_player_label("Gobliní trh") == "The Goblin Market"
    assert canonical_location_from_player_label("Podzemní řeky") == "The Underground River"


def test_spell_presentation_cs():
    assert display_spell("Cure Wounds", "cs") == "Léčení ran"
    assert display_spell("Fire Bolt", "en") == "Fire Bolt"


def test_spell_onboarding_copy_cs_uses_canonical_diacritics():
    assert display_ui_chip_label("Choose a known or prepared spell", "cs") == "Vyber naučené nebo připravené kouzlo"
    assert display_ui_chip_label("Choose a spell to cast", "cs") == "Vyber kouzlo k seslání"
    assert display_ui_chip_label("No spells known yet.", "cs") == "Zatím neznáš žádná kouzla."
    assert display_ui_chip_label(
        "The game engine sets your starting abilities, equipment, known or prepared spells and spell slots. Only a small set of spell effects is modeled so far.",
        "cs",
    ) == "Hra nastaví tvé počáteční vlastnosti, výbavu, naučená nebo připravená kouzla a sloty. Skutečný efekt má zatím jen malá skupina kouzel."
    assert display_ui_chip_label(
        "This spell has no modeled effect yet. It will not be sent and no spell slot will be spent.",
        "cs",
    ) == "Toto kouzlo zatím nemá herní efekt. Nebude odesláno a žádný slot se nespotřebuje."


def test_common_chapter_copy_cs_matches_frontend_wording():
    expected = {
        "Buy healing potion": "Koupit léčivý lektvar",
        "Buy narrator credits": "Koupit kredity vypravěče",
        "Defeat the Bell Warden": "Poraz Strážce zvonu",
        "Follow the deeper pulse to the Underground River": "Sledovat hlubší tep k Podzemní řece",
        "Drink a healing potion": "Vypij léčivý lektvar",
        "Give your story a tone": "Vyber tón příběhu",
        "Hard": "Těžká",
        "Head to": "Směr:",
        "Healing potion": "Léčivý lektvar",
        "Open spell rules reference": "Otevřít pravidla kouzel",
        "Opening share…": "Otevírám sdílení…",
        "Search the area for tracks or loot": "Hledej stopy nebo kořist",
        "Sharing is not available in this browser": "Sdílení v tomto prohlížeči není k dispozici",
        "Shield or buckler. Extra protection when equipped.": "Štít nebo pavéza — další ochrana, když je vybaven.",
        "The narrator is writing…": "Vypravěč píše…",
        "The shrine bell is home and the Bell Warden is defeated.": "Chrámový zvon je doma a Strážce zvonu padl.",
        "Use potion": "Použít lektvar",
        "disadvantage_next_attack": "Nevýhoda na další útok",
        "paralyzed": "Paralýza",
    }
    for source, translation in expected.items():
        assert display_ui_chip_label(source, "cs") == translation


def test_chapter_relic_item_labels_cs():
    assert display_item("Muted brass dust", "cs") == "ztlumený mosazný prach"
    assert display_item("spark residue", "cs") == "jiskrový zbytek"
    assert display_item("Shrine goods ledger", "cs") == "účetní kniha svatynního zboží"
    assert display_item("Muted brass dust", "en") == "Muted brass dust"


def test_first_session_cellar_survey_hint_cs_ui_catalog():
    hint = (
        "Survey the cellar when you are ready — tracks, coin, or danger may answer. "
        "Travel chips open the way to Caldus at the shrine."
    )
    cs = display_ui_chip_label(hint, "cs")
    assert "prozkoumej sklep" in cs.lower()
    assert "cestovní" in cs.lower()
    assert "Travel chips open" not in cs


def test_market_bell_objective_hints_cs_ui_catalog():
    press = (
        "Press Nib for the stolen shrine bell — Persuasion, bluff, threaten, "
        "or trade the ledger if you earned it."
    )
    travel = "Travel to the Goblin Market and press Nib for the stolen shrine bell."
    assert "Niba" in display_ui_chip_label(press, "cs")
    assert "Gobliní trh" in display_ui_chip_label(travel, "cs")
    assert display_ui_chip_label(press, "en") == press


def test_echo_method_chips_are_localized_cs():
    assert display_ui_chip_label("Bind the echo with Religion", "cs") == "Svázat ozvěnu pomocí Náboženství"
    assert display_ui_chip_label("Bind the echo with History", "cs") == "Svázat ozvěnu pomocí Historie"
    assert display_ui_chip_label("Silence the echo with Arcana", "cs") == "Umlčet ozvěnu pomocí Mystiky"
    assert display_ui_chip_label("Silence the echo with Intimidation", "cs") == "Umlčet ozvěnu pomocí Zastrašování"


def test_first_path_corridor_brass_object_and_silt_cs_catalog():
    label = "Brass token stamped with a broken moon"
    cs_label = display_ui_chip_label(label, "cs")
    assert "mosazný žeton" in cs_label.lower()
    assert "Brass token" not in cs_label
    assert display_ui_chip_label("silt", "cs") == "bahno"


def test_fought_silt_heart_river_arrival_beat_cs():
    beat = (
        "Brass foam gathers at the chain anchor — steel already ended one haunt, and the silt-heart "
        "tests whether blade-work is your only tongue here."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "bahenní srdce" in cs
    assert "silt-heart" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_silt_heart_settled_corridor_arrival_beat_cs():
    beat = (
        "Black water still whispers past the stone. The silt-heart is still — Caldus at "
        "the shrine still needs the river word before the ledger can close."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "bahenní srdce" in cs.casefold()
    assert "silt-heart" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_silt_heart_settled_steel_river_arrival_beat_cs():
    beat = (
        "Brass foam stains the slick stones where steel ended the echo-touched remnant — the "
        "silt-heart is still, and Green Hand gossip drifts back toward Nib's stall."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "bahenní srdce" in cs.casefold()
    assert "silt-heart" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_wet_brass_chalk_item_label_cs():
    assert display_item("Wet brass chalk scrap", "cs") == "útržek mokré mosazné křídy"
    assert display_item("Wet brass chalk scrap", "en") == "Wet brass chalk scrap"
    assert display_item("ferry lantern", "cs") == "přívozní lucerna"
    assert display_item("ferry lantern", "en") == "ferry lantern"
    assert (
        display_ui_chip_label("Take the river crossing toward the Forgotten Crypt", "cs")
        == "Vydat se přes řeku k Zapomenuté kryptě"
    )


def test_quiet_ferry_watch_arrival_beat_cs():
    beat = (
        "Caldus closed the claw rumor in the ferry ledger — he asked you to "
        "stand one honest watch at the quiet crossing."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "poctivě hlídáš" in cs
    assert "honest watch" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_ferry_breach_arrival_beat_cs():
    beat = (
        "Caldus burned Nib's rumor chalk — kobold claws still scratch silt under "
        "the ferry stones. Pilgrims need the river scouted before they cross blind."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "koboldí drápy" in cs
    assert "rumor chalk" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_market_fence_line_arrival_beat_cs():
    beat = (
        "Nib's stall still glitters, but post-war pilgrims buy wet brass rumors — "
        "shrine brass stopped moving through the silt, and his fence still sells the leftover talk."
    )
    cs = display_arrival_beat(beat, "cs")
    assert "mokré mosazné" in cs
    assert "wet brass rumors" not in cs
    assert display_arrival_beat(beat, "en") == beat


def test_closed_brass_road_arrival_beats_cs():
    beats = (
        (
            "Caldus keeps the brass road closed — Mara in the corridor can still "
            "name leftover pilgrim fear, and the river still wants a buyer search.",
            "mosaznou cestu uzavřenou",
        ),
        (
            "Nib's board only carries pilgrim fear now — the brass road is closed, "
            "and leftover chalk ghosts are not fresh runners.",
            "mosazná cesta je uzavřená",
        ),
        (
            "The corridor still breathes toward Mara — pilgrims still fear empty ferry "
            "chains after the brass road closed.",
            "prázdných přívozních řetězů",
        ),
        (
            "The ferry stones stay quiet — leftover brass buyers already quit, and a "
            "search still names the closed road.",
            "uzavřenou cestu",
        ),
        (
            "Caldus keeps the brass road closed — leftover pilgrim fear is named "
            "and the river showed no buyers. Empty ferry chains still worry pilgrims.",
            "neukázala žádné kupce",
        ),
        (
            "Caldus keeps the brass road closed — leftover fear is named and the "
            "river showed no buyers, but Nib's fence still wants a leftover gossip case.",
            "Nibův plot",
        ),
        (
            "The ferry stones stay quiet — leftover brass buyers already quit, and "
            "the snapped lantern hook still marks where runners left.",
            "zlomený hák lucerny",
        ),
        (
            "Caldus keeps the brass road closed — leftover pilgrim fear is named "
            "and the snapped ferry lantern still waits on the river hook.",
            "zlomená přívozní lucerna",
        ),
        (
            "The ferry stones stay quiet — leftover brass buyers already quit, "
            "and the snapped lantern hook still wants a quiet lamp.",
            "tichou lampu",
        ),
        (
            "A quiet lantern hangs on the snapped ferry hook — empty chains "
            "read as empty, not hiding claws.",
            "Tichá lucerna",
        ),
        (
            "Scraped brass dust still glints where the haunt fell — the brass road is "
            "closed, and leftover pilgrim fear lives on the far bank, not in this crypt.",
            "mosazná cesta je uzavřená",
        ),
        (
            "The corridor still breathes under Mara's named fear — a quiet ferry "
            "lantern now hangs on the river hook, and empty chains read as empty.",
            "tichá přívozní lucerna",
        ),
        (
            "Nib's board is quiet — the brass road is closed, and a quiet "
            "ferry lantern now hangs on the river hook.",
            "Nibova tabule je tichá",
        ),
        (
            "Scraped brass dust still glints where the haunt fell — a quiet ferry "
            "lantern hangs on the far-bank hook, not in this crypt.",
            "protějšího břehu",
        ),
        (
            "Black water still whispers past the stone. Mara in this corridor can still name "
            "the deeper pulse under the ferry stones, where Green Hand brass still washes.",
            "hlubší tep",
        ),
        (
            "Caldus rubs a nick on the returned bell — steel ended the Echo Ward, and Mara "
            "in the corridor still hears a deeper pulse under the ferry stones.",
            "hlubší tep",
        ),
        (
            "Nib's stall still glitters — muted brass from the crypt haunt you broke in steel "
            "is not his price chalk, and Mara still hears a deeper pulse at the Underground River.",
            "hlubší tep",
        ),
        (
            "Scraped brass dust glints where the haunt fell — steel stilled the Echo Ward, "
            "not binding rope or hush-rite. Mara in the corridor still hears a deeper pulse "
            "under the ferry stones.",
            "hlubší tep",
        ),
        (
            "Scraped brass dust ghosts the slick stones — steel ended the haunt below, "
            "and Mara in the corridor still hears a deeper pulse under the ferry stones.",
            "hlubší tep",
        ),
    )
    for beat, expected in beats:
        cs = display_arrival_beat(beat, "cs")
        assert expected in cs
        assert "brass road" not in cs
        assert display_arrival_beat(beat, "en") == beat


def test_corridor_mara_arrival_beat_cs_diacritics():
    beat = "Mara, a lantern-bearing scavenger, warns that something follows the waterway."
    cs = display_arrival_beat(beat, "cs")
    assert "lucernou" in cs
    assert "že" in cs
    assert "něco kráčí" in cs
    assert "ze neco sleduje" not in cs
    ui = display_ui_chip_label(beat, "cs")
    assert ui == cs


def test_combat_opening_cs_uses_localized_names():
    ctx = NarrationContext(
        action="search",
        events=(
            "An enemy appears: Goblin scout (7 HP).",
            "Initiative: you 14 (DEX), Goblin scout 11 (DEX). Your turn first.",
        ),
        location="The Sunken Corridor",
        memories=(),
        scene_kind="combat",
        scene_dossier={
            "location": {"name": "The Sunken Corridor", "atmosphere": "Damp stone."},
        },
        language="cs",
    )
    text = combat_opening_prose(ctx, language="cs") or ""
    assert "Goblin scout" not in text
    assert "Gobliní zvěd" in text
    assert "The Sunken Corridor" not in text
