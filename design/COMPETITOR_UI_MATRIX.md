# Competitor UI matrix (reference folder: `ruská konkurence fotky ui/`)

**Purpose:** Map competitor screenshots to Roll&Die today vs this UI sprint. **Copy IA and density**, not competitor purple/IP — Roll&Die tokens: `--fantasy-gold`, `--fantasy-stone-*`, Manrope/Literata (`design/FANTASY_PLAY_VISUAL_SYSTEM.md`).

| # | Reference | Oblast | Competitor pattern | Roll&Die today | This sprint |
|---|-----------|--------|-------------------|----------------|-------------|
| 1 | `photo_48` | Combat / play hub | Kompaktní Lv·HP·AC·sloty; taby Weapons/Spells/Items/Abilities; 5-item bottom nav | Fantasy Play HUD + composer chips; 4-tab quiet nav | Taby combat deck = **PAK**; stat strip polish **PAK** |
| 2 | `photo_49` | Spell quick pick | Tab Spells + pill grid se sparkly ikonou a cenou slotu | Composer menu → sheet; bez skupin | **TEĎ** — řádkový sheet + Cantrips/Leveled |
| 3 | `photo_11` | Spell detail | Serif název, „Cantrip · School“, 2×2 meta grid | `SpellDetailSheet` v Tools | Sdílet subtitle pattern v picker row |
| 4 | `photo_9` / `photo_7` | Character spells | Chip skupiny Cantrips / Known spells | `CharacterScreen` chip grid + details popisy | **TEĎ** — `CharacterSpellChipGrid` (Cantrips / Known spells) |
| 5 | `photo_12` | List picker | Řádek + damage vpravo + chevron/check | `spellbook-row` v Tools bez chevronu | **TEĎ** chevron na Play pickeru (+ volitelně Tools) |
| 6 | `photo_22` | Creation flow | Horizontální step chips + karty | `CharacterWizard` | Out of scope (ne kopírovat flow) |
| 7 | `photo_28` | Class catalog | Karty + tag chips | Reference katalog MVP | Ne |
| 8 | `photo_52` | Inventory | Slot labels + Unequip v řádku | Inventory V2 částečně | **PAK** |
| 9 | `photo_4` | Campaign empty | Ilustrace + jeden CTA | Overview/campaign home fantasy | **PAK** |
| 10 | `photo_51` | Quest modal | Karta quest + badge Active | Journal/quest v Play | **PAK** |

**Sprint focus (owner 2025-12-24):** řádek **2** + **5** — Play composer **Pick a spell** sheet (`SpellPickerRow`, skupiny Cantrips / Leveled spells). **FREEZE:** cantrip E2E harness, Poison/Eldritch riders, coaching micro-slices, 5-tab hub nav.