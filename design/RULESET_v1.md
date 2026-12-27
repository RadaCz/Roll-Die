# Ruleset v1 — SRD 5.1, kapitola 1 (closed beta)

> **Level-cap update:** engine contract is now `MAX_MVP_LEVEL = 10` (`app/engine/ruleset_v1.py`). The 2026-11-20 “ends at level 3” product decision below is **historical**. Bell Warden pit access remains a **separate** minimum character **level 3** gate — not the MVP cap. See [`docs/RULESET_v1.md`](../docs/RULESET_v1.md) and [`docs/REPO_STATUS_CURRENT.md`](../docs/REPO_STATUS_CURRENT.md).

**Historické rozhodnutí (DoupěDraka Designer, 20. 11. 2026):** tehdy Ruleset v1 končil na **úrovni 3** (důvody ASI / Extra Attack / Uncanny Dodge / Destroy Undead / L3 slots — část z toho je dnes v enginu částečně modelovaná; Uncanny Dodge UI/engine mismatch stále platí).

**Ověřeno proti (historický SHA):** `main` @ `b46f85e` (CI run #98 zelený) — ne aktuální HEAD.
**Autorita:** o pravidlech a výsledcích rozhoduje engine. AI vypravěč smí jen vyprávět výsledky enginu, nesmí si domýšlet hody, zásahy, poškození ani efekty.
**Kód:** `app/engine/ruleset_v1.py` (`MAX_MVP_LEVEL = 10`, `MVP_RACES`, `MVP_CLASSES`, `validate_mvp_creation`, `public_summary`); `/reference` vrací `mvp_playable` / `ruleset.max_level`.

## 1. Hratelné volby postavy

| Volba | Hratelné | Zdroj v kódu |
|---|---|---|
| Rasy | Human, Elf, Dwarf, Halfling | `MVP_RACES` |
| Povolání | Fighter, Rogue, Cleric, Wizard | `MVP_CLASSES` |
| Úrovně | 1–10 (MVP cap) | `MAX_MVP_LEVEL = 10`; Bell Warden access min L3 separately |
| Fighting Style | Defense, Dueling | `class_features.py` |
| Cleric doména | jen Life | `class_features.py` |
| Rogue Expertise | 2 dovednosti z profesí při tvorbě, další 2 na úrovni 6 | `class_features.py` |
| Vlastnosti | standard array | `docs/RULESET_v1.md` (Sprint 20) |

Ostatní rasy a povolání z katalogu SRD jsou jen referenční (`mvp_playable: false`). Subclass (Martial Archetype, Roguish Archetype, Arcane Tradition) a lineage na L3 jsou **jen popisné**, bez mechaniky.

## 2. Postup úrovní

- Prahy XP dle `XP_THRESHOLD`; XP se může přenést přes více úrovní (cap dnes L10).
- HP při level-upu: průměr kostky životů zaokrouhlený nahoru + CON, minimálně 1 (`level_progression.py`).
- Proficiency bonus dle úrovně (+2 na L1–4, +3 na L5–8, +4 na L9–10).
- Na `MAX_MVP_LEVEL` (10) se XP zastaví pod dalším prahem; sheet podle `docs/RULESET_v1.md` XP na stropu skrývá.
- ASI: všechny třídy na 4 a 8; Fighter také na 6; Rogue také na 10. Featy nejsou podporované.

## 3. Schopnosti povolání (modelované)

| Povolání | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| Fighter | Fighting Style, Second Wind (bonusová akce, 1d10 + level) | Action Surge (obnova na krátký odpočinek) | archetyp jen popisně | Hráč rozdělí 2 body vlastností: +2 jedné, nebo +1 dvěma různým (strop 20) | Extra Attack |
| Rogue | Expertise, Sneak Attack (výhoda nebo skrytí), **Hide (bonusová akce, house rule)** | Cunning Action: Dash, Disengage; Hide přejmenováno na **Cunning Action: Hide** | archetyp jen popisně; Sneak Attack dle `sneak_attack_dice` | Hráč rozdělí 2 body vlastností: +2 jedné, nebo +1 dvěma různým (strop 20) | Uncanny Dodge (reakce; UI cesta omezená) |
| Cleric | Life doména (doménová kouzla Bless, Cure Wounds), Disciple of Life (+2 + úroveň slotu u modelovaných léčivých kouzel) | Channel Divinity: Turn Undead, Preserve Life; **připravená L2 kouzla Aid, Prayer of Healing** | sloty 4×1. + 2×2. úroveň | Hráč rozdělí 2 body vlastností: +2 jedné, nebo +1 dvěma různým (strop 20) | Destroy Undead (CR ½) |
| Wizard | kniha kouzel vs. připravená kouzla, Arcane Recovery | Arcane Tradition jen popisně (bez mechaniky) | sloty 4×1. + 2×2. úroveň | Hráč rozdělí 2 body vlastností: +2 jedné, nebo +1 dvěma různým (strop 20) | sloty 3. úrovně |

**Hide v boji (Rogue):** `try_hide_in_combat` — **bonusová akce od L1** (úmyslná odchylka od SRD; viz `design/GDD.md` § CONTRADICTIONS). **Úspěch:** Stealth celkem **≥ 12** (ne soutěž s passive Perception). **Neúspěch:** `attack_disadvantage` („vystavený“), ne ležící/strach.

## 4. Souboj

- **Ekonomika tahu:** akce, bonusová akce, reakce (`combat_action_economy.py`). Volné akce bez nákladu.
- **Reakce:** opportunity attack při dobrovolném opuštění dosahu; Disengage jej ruší; nepřítel má jednu reakci za kolo. Vynucený pohyb a teleport OA nespouští (`combat_reactions.py`).
- **Pozice a dosah:** zjednodušený model (`combat_positioning.py`, `combat_range.py`, `combat_move.py`); podrobnosti neověřeny v tomto auditu.
- **Iniciativa:** zjednodušená, v boji je jeden aktivní protivník.
- **Záchranné hody:** `saving_throws.py`, `spell_saves.py`.
- **Stavy:** jen `paralyzed` (ghoul; opakovaný CON hod DC 10 na konci tahu postiženého; max. 10 kol; automatický neúspěch STR/DEX hodů; útoky proti mají výhodu), `turned` (Turn Undead) a jednorázová nevýhoda na další útok (Vicious Mockery).
- **Koncentrace:** Bless, Shield of Faith, Invisibility, Guidance, True Strike, Faerie Fire, Call Lightning, Hunger of Hadar. Po zásahu CON hod DC max(10, ½ poškození); končí při neschopnosti, 0 HP, pádu a dlouhém odpočinku (`concentration.py`).

## 5. Kouzla

Hratelná jsou **jen** kouzla registrovaná v `MODELED_SPELL_EFFECTS` (**44** jmen; zdroj `app/engine/srd_spell_effects.py`):

- Triky: Acid Splash, Chill Touch, Eldritch Blast, Fire Bolt, Guidance, Light, Mage Hand, Poison Spray, Ray of Frost, Resistance, Sacred Flame, Shocking Grasp, Spare the Dying, Vicious Mockery
- 1. úroveň: Bless, Burning Hands, Cure Wounds, Guiding Bolt, Healing Word, Inflict Wounds, Mage Armor, Magic Missile, Shield (reakce), Shield of Faith, Sleep, Thunderwave
- 2. úroveň: Aid, Invisibility, Misty Step (bonus), Prayer of Healing, Scorching Ray
- 3. úroveň (modeled těla; L5 sloty u full casterů): Call Lightning, Fireball, Hunger of Hadar, Lightning Bolt, Mass Healing Word
- 4. úroveň: Blight, Death Ward, Greater Invisibility
- 5. úroveň: Cone of Cold, Mass Cure Wounds

Část jmen (např. Guidance, Light, Sleep) slouží i jako startovní / sheet výběry — UI musí respektovat `effect_modeled` z API; ne-modelované efekty nesmí utratit slot.

Level-up auto-learn a auto-prepare (`learn_level_up_spells`, `reconcile_auto_prepared_spells`) přidělují jen kouzla s modelovaným efektem plus Detect Magic pro scénovou utilitu Kapitoly 1. Katalogová jména nesmí zabírat prepared sloty.

Cleric Life: Bless a Cure Wounds jsou vždy připravené a nezabírají prepared rozpočet WIS + úroveň. Cleric i wizard mají 3 cantripy na L1, 4 na L4 a 5 na L10; engine přidá jen modelované cantripy. Poškozující cantripy škálují s úrovní postavy (2 kostky od L5). Wizard kniha na tvorbě zůstává G-09: 4 kouzla 1. úrovně, ne SRD 6.

Ostatní kouzla v seznamech povolání a v pin katalogu (~284 bez tuple) jsou **jen katalog**.

## 6. Odpočinek, inventář, svět

- Krátký a dlouhý odpočinek; obnova schopností dle tabulky výše.
- Výbava a zbroj přes instance předmětů (`equipment.py`), obchod v Goblin Market.
- Cestování po grafu lokací, questové flagy (zvon, vault, kapitola 1), Bell Warden vyžaduje L3.

## 7. Neslibovat hráči (co engine ještě nemá nebo UI neprodává)

- Úrovně **> 10** (`MAX_MVP_LEVEL`), featy, plné subclass mechaniky (Martial Archetype, Roguish Archetype, Arcane Tradition)
- L6–L10: subclass (Martial Archetype, Roguish Archetype, Arcane Tradition) zůstává jen popisná. Rogue má Evasion od L7. Cleric Destroy Undead na L8 ničí i CR 1 (ghoul). Fighter má Indomitable od L9 (house rule: neúspěšný hod se automaticky opakuje a platí druhý výsledek). Cleric má Divine Intervention na L10 (house rule: d100 ≤ úroveň obnoví plné HP a zažene aktuálního nemrtvého; úspěch zamkne schopnost na sedm dlouhých odpočinků, protože engine nemá kalendář ani lidského DM). Full caster sloty do L10 existují. Nativní modelovaná kouzla: Blight, Death Ward a Greater Invisibility (4.), Cone of Cold a Mass Cure Wounds (5.); ostatní jména 4.–5. úrovně zůstávají katalog. Vyšší sloty umí modelované efekty upcastovat. Cleric má 2 použití Channel Divinity od L6. Rogue na L6 volí další 2 Expertise dovednosti.
- Další Cleric domény mimo Life
- Plná iniciativa s více protivníky současně, death saves, většina SRD stavů mimo MVP sadu
- Kouzla mimo `MODELED_SPELL_EFFECTS` jako **hrané efekty**
- Multiplayer

**L4–L10 jsou v enginu částečně modelované** (hráčem zvolená ASI včetně Fighter L6 a Rogue L10, Extra Attack, Uncanny Dodge, Destroy Undead, sloty podle SRD tabulky) — viz `ruleset_v1.public_summary()` a `apply_level_up_class_features`. Volba ASI používá stejný engine action resolver, ukládá se do payloadu postavy a musí být dokončena před dalším tahem. Existující Fighter L6+ / Rogue L10 uložení dostanou chybějící ASI při načtení. Nepředstírej plné subclass pokrytí. Bell Warden gate zůstává min L3.

## 8. Zjištěné mezery k rozhodnutí (návrh, neověřeno v UI)

1. **Startovní / sheet kouzla vs. boj:** část startovních jmen je v `MODELED_SPELL_EFFECTS`, část jen v katalogu (např. Detect Magic). UI musí držet `effect_modeled` — viz [`docs/RULESET_AUTHORITY.md`](../docs/RULESET_AUTHORITY.md) § Mechanical follow-ups.
2. **Uncanny Dodge / Destroy Undead:** engine granty na L5; play copy a reakční UX nemusí být stejně viditelné jako Second Wind na L1.
3. **Zjednodušený boj** (solo aktivní nepřítel, zkrácená iniciativa) — záměr, ne mezera k „SRD opravě“ bez rozhodnutí vlastníka.
