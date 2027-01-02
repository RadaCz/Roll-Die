from app.engine.intent import (
    ABILITY_SCORE_IMPROVEMENT,
    ATTACK,
    AMBIGUOUS,
    CAST,
    CLASS_FEATURE,
    DEFEND,
    DISENGAGE,
    END_TURN,
    EQUIP,
    EXPLORE,
    FLEE,
    QUEST,
    REJECTED,
    REST,
    SPELL_CHOICE,
    SHOP,
    TALK,
    UNKNOWN,
    TRAVEL,
    USE_ITEM,
    parse_action_intent,
)


def test_intent_recognizes_attack_and_cast():
    assert parse_action_intent("attack the goblin").kind == ATTACK
    assert parse_action_intent("cast Fire Bolt").kind == CAST
    assert parse_action_intent("Sesílám Ohnivou kouli na goblina").kind == CAST
    assert parse_action_intent("cast True Strike at goblin scout").kind == CAST
    assert parse_action_intent("udeřím kobolda").kind == ATTACK
    assert parse_action_intent("rozsekám kobolda").kind == ATTACK
    assert parse_action_intent("sešlu kouzlo na kobolda").kind == CAST
    assert parse_action_intent("ukončím tah").kind == END_TURN
    assert parse_action_intent("končím tah").kind == END_TURN


def test_intent_accepts_a_single_remaining_spellbook_choice():
    intent = parse_action_intent("Learn spells: Shield")
    assert intent.kind == SPELL_CHOICE
    assert intent.spell_choices == ("shield",)


def test_intent_flags_negated_attack():
    from app.engine.intent import REJECTED

    intent = parse_action_intent("do not attack the guard")
    assert intent.kind == REJECTED


def test_czech_talk_over_negated_attack():
    intent = parse_action_intent("Nechci zaútočit, chci s ním mluvit")
    assert intent.kind == TALK


def test_conflicting_attack_and_talk_is_ambiguous():
    intent = parse_action_intent("attack the guard and ask about the bell")
    assert intent.kind == AMBIGUOUS
    assert intent.needs_clarification


def test_intent_defaults_unknown_to_check():
    assert parse_action_intent("mumble something cryptic").kind == UNKNOWN
    assert parse_action_intent("look around").kind == EXPLORE
    assert parse_action_intent("rozhlédnu se").kind == EXPLORE
    assert parse_action_intent("prohlédnu sklep").kind == EXPLORE
    assert parse_action_intent("vypiju léčivý lektvar").kind == USE_ITEM
    assert parse_action_intent("Pouzit lektvar").kind == USE_ITEM
    assert parse_action_intent("Použít léčivý lektvar").kind == USE_ITEM
    assert parse_action_intent("present the Echo warning charm").kind == USE_ITEM
    assert parse_action_intent("present the Echo warning charm to Caldus").kind == USE_ITEM
    assert parse_action_intent("prohledám zdi").kind == EXPLORE
    assert parse_action_intent("Prozkoumat").kind == EXPLORE
    assert parse_action_intent("prozkoumám okolí").kind == EXPLORE
    assert parse_action_intent("Prohledat").kind == EXPLORE
    assert parse_action_intent("Hledat další stopy").kind == EXPLORE
    assert parse_action_intent("Hledej stopy").kind == EXPLORE
    assert parse_action_intent("nechci hledat stopy").kind == REJECTED
    assert parse_action_intent("Obrana").kind == DEFEND
    assert parse_action_intent("bráním se").kind == DEFEND
    assert parse_action_intent("kryji se").kind == DEFEND
    assert parse_action_intent("uteču z boje").kind == FLEE
    assert parse_action_intent("utíkám pryč").kind == FLEE
    assert parse_action_intent("prchnu").kind == FLEE
    assert parse_action_intent("cestovat do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("Cesta do Potopené chodby").kind == TRAVEL
    assert parse_action_intent("Cesta ke Svatyni zapomenutých").kind == TRAVEL
    assert parse_action_intent("cestovat na Gobliní trh").kind == TRAVEL
    assert parse_action_intent("cestovat k Podzemní řece").kind == TRAVEL
    assert parse_action_intent("Jdu do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("Půjdu do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("Vydám se do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("Vyrazím do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("Zamířím do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("jít do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("vydat se do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("vyrazit do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("zamířit do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("zamirit do The Sunken Corridor").kind == TRAVEL
    assert parse_action_intent("travel deeper").kind == EXPLORE
    assert parse_action_intent("cestovat na Gobliní trh").kind != EXPLORE
    bare_travel = parse_action_intent("Travel")
    assert bare_travel.kind == TRAVEL
    assert bare_travel.needs_clarification
    bare_cs = parse_action_intent("Cestovat")
    assert bare_cs.kind == TRAVEL
    assert bare_cs.needs_clarification
    assert parse_action_intent("nechci prozkoumat").kind == REJECTED
    assert parse_action_intent("nechci prohledat").kind == REJECTED
    assert parse_action_intent("nechci použít lektvar").kind == REJECTED
    assert parse_action_intent("nechci cestovat do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci jít do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci se vydat do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci vyrazit do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci zamířit do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci zamirit do The Sunken Corridor").kind == REJECTED
    assert parse_action_intent("nechci obranu").kind == REJECTED
    assert parse_action_intent("nechci se bránit").kind == REJECTED
    assert parse_action_intent("nechci utéct").kind == REJECTED
    assert parse_action_intent("co tu vidím?").kind == EXPLORE
    assert parse_action_intent("co je v tomhle sklepě?").kind == EXPLORE
    assert parse_action_intent("what do I see here?").kind == EXPLORE
    assert parse_action_intent("what is in this cellar?").kind == EXPLORE
    assert parse_action_intent("what is the price?").kind != EXPLORE
    assert parse_action_intent("Caldusi, co víš o zvonu?").kind != EXPLORE
    assert parse_action_intent("take a short rest").kind == REST
    assert parse_action_intent("kratky odpocinek").kind == REST
    assert parse_action_intent("krátký odpočinek").kind == REST
    assert parse_action_intent("odpočinu si").kind == REST
    assert parse_action_intent("dám si krátký odpočinek").kind == REST
    hide = parse_action_intent("Schovat se")
    assert hide.kind == CLASS_FEATURE
    assert hide.class_feature == "hide"
    assert parse_action_intent("schovám se").class_feature == "hide"
    assert parse_action_intent("Skrýt").class_feature == "hide"
    assert parse_action_intent("zaútočím").kind == ATTACK
    assert parse_action_intent("útočit").kind == ATTACK
    surge = parse_action_intent("akční vlna")
    assert surge.kind == CLASS_FEATURE
    assert surge.class_feature == "action_surge"
    assert parse_action_intent("prival akce").class_feature == "action_surge"
    assert parse_action_intent("uhnu").kind == DEFEND
    assert parse_action_intent("odpojit se").kind == DISENGAGE
    dash = parse_action_intent("poběžím")
    assert dash.kind == CLASS_FEATURE
    assert dash.class_feature == "cunning_dash"
    assert parse_action_intent("I don't hide").kind == REJECTED
    assert parse_action_intent("nechci se schovat").kind == REJECTED
    assert parse_action_intent("nechci odpočívat").kind == REJECTED
    assert parse_action_intent("nechci krátký odpočinek").kind == REJECTED
    assert parse_action_intent("I will not take a short rest").kind == REJECTED
    assert parse_action_intent("zeptám se Mary na hlubší tep").kind == TALK
    assert parse_action_intent("když jsou dveře zamčené, prohledám zdi").kind == EXPLORE
    assert parse_action_intent("buy a healing potion").kind == SHOP
    assert parse_action_intent("search the river for leftover brass buyers").kind != SHOP
    assert parse_action_intent("prohledám řeku kvůli zbylým kupcům mosazi").kind != SHOP
    caldus = parse_action_intent("zeptám se Calduse na ukradený zvon")
    assert caldus.kind == QUEST
    assert caldus.quest_step == "accept_caldus"
    assert parse_action_intent("promluvím s Caldusem").kind == TALK
    topical_cs = parse_action_intent("promluvím s Caldusem o ukradeném zvonu")
    assert topical_cs.kind == QUEST
    assert topical_cs.quest_step == "accept_caldus"


def test_czech_first_person_travel_reaches_the_engine_graph():
    from app.engine.service import GameEngine

    for phrase in (
        "Jdu do The Sunken Corridor",
        "Půjdu do The Sunken Corridor",
        "Vydám se do The Sunken Corridor",
        "Vyrazím do The Sunken Corridor",
        "Zamířím do The Sunken Corridor",
        "Zamirim do The Sunken Corridor",
        "Cesta do Potopené chodby",
    ):
        game = GameEngine()
        hero = game.create_character(55, "TravelCs", "human", "fighter")
        hero.location = "The Whispering Cellar"
        hero.quest_flags["cellar_panel_opened"] = True
        result, _ = game.resolve_action(hero, phrase, None)
        assert result.state_changed, (phrase, result.events)
        assert hero.location == "The Sunken Corridor"


def test_czech_caldus_ask_reaches_the_same_shrine_quest_as_english():
    from app.engine.npc_interactions import npc_id_from_action
    from app.engine.service import GameEngine

    assert npc_id_from_action("zeptám se Calduse na ukradený zvon") == "caldus"
    game = GameEngine()
    hero = game.create_character(51, "CaldusAsk", "human", "cleric")
    hero.location = "The Shrine of the Forgotten"
    en, _ = game.resolve_action(hero, "ask Caldus about the stolen bell", None)
    cs_hero = game.create_character(52, "CaldusAskCs", "human", "cleric")
    cs_hero.location = "The Shrine of the Forgotten"
    cs, _ = game.resolve_action(cs_hero, "zeptám se Calduse na ukradený zvon", None)
    assert "No one here answers" not in " ".join(cs.events)
    assert en.events
    assert cs.events
    generic = game.create_character(53, "CaldusTalkCs", "human", "cleric")
    generic.location = "The Shrine of the Forgotten"
    talk, _ = game.resolve_action(generic, "promluvím s Caldusem", None)
    assert "does not understand" not in " ".join(talk.events).casefold()
    assert not generic.quest_flags.get("bell_quest_accepted")
    topical_hero = game.create_character(54, "CaldusTopicalCs", "human", "cleric")
    topical_hero.location = "The Shrine of the Forgotten"
    topical, _ = game.resolve_action(
        topical_hero, "promluvím s Caldusem o ukradeném zvonu", None
    )
    assert topical_hero.quest_flags.get("bell_quest_accepted")
    assert topical.events


def test_unequip_routes_to_equip_intent():
    assert parse_action_intent("unequip shield").kind == EQUIP
    assert parse_action_intent("unequip armor").kind == EQUIP
    assert parse_action_intent("sundat štít").kind == EQUIP


def test_ability_score_improvement_intent_accepts_bounded_english_and_czech_choices():
    single = parse_action_intent("Improve Wisdom by 2")
    assert single.kind == ABILITY_SCORE_IMPROVEMENT
    assert single.ability_changes == (("wisdom", 2),)

    split = parse_action_intent("Zvyš moudrost a obratnost o 1")
    assert split.kind == ABILITY_SCORE_IMPROVEMENT
    assert split.ability_changes == (("wisdom", 1), ("dexterity", 1))


def test_spellbook_choice_intent_accepts_english_and_czech_choices():
    en = parse_action_intent("Learn spells: Magic Missile and Shield")
    assert en.kind == SPELL_CHOICE
    assert en.spell_choices == ("magic missile", "shield")

    cs = parse_action_intent("Nauč se kouzla: Magic Missile a Shield")
    assert cs.kind == SPELL_CHOICE
    assert cs.spell_choices == ("magic missile", "shield")


def test_safe_refuge_preparation_choice_is_distinct_from_level_up_learning():
    from app.engine.intent import PREPARE_SPELLS

    en = parse_action_intent("Prepare spells: Bless and Cure Wounds")
    assert en.kind == PREPARE_SPELLS
    assert en.spell_choices == ("bless", "cure wounds")

    cs = parse_action_intent("Připrav kouzla: Bless a Cure Wounds")
    assert cs.kind == PREPARE_SPELLS
    assert cs.spell_choices == ("bless", "cure wounds")
