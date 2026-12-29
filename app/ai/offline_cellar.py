"""Fact-bound prose for the first cellar decision; no mechanical mutations."""

_OUTCOMES = (
    (
        "The stone panel slides aside without a sound, revealing a narrow crawl toward the corridor.",
        "Kamenná deska se tiše odsune bokem. Za ní se otevírá úzký průchod do Potopené chodby.",
    ),
    (
        "The panel grinds open with a shudder — dust and noise roll through the Whispering Cellar.",
        "Deska s rachotem povolí. Průchod je otevřený, ale skřípění kamene se rozléhá sklepem — další průzkum může přilákat hrozbu.",
    ),
    (
        "The panel does not budge; the stone remains sealed. That approach is spent.",
        "Deska se ani nehne. Silou už ji tentokrát neotevřeš; zkus jiný přístup nebo prozkoumej stopy ve sklepě.",
    ),
    (
        "The pins slip back into place — the panel remains closed. That approach is spent.",
        "Pojistky sklouznou zpátky a deska zůstává zavřená. Tento postup už nepomůže; zkus jiný přístup nebo prozkoumej stopy ve sklepě.",
    ),
    (
        "You press an ear to the crack. Beyond the stone: hollow space, a faint draft, and distant dripping — a narrow passage, not a solid wall.",
        "Přiložíš ucho ke spáře. Zpoza kamene doléhá vzdálené kapání a táhne slabý průvan. Za deskou je úzký průchod, ne plná zeď.",
    ),
    (
        "Through the open gap you hear the damp corridor beyond — water drips somewhere ahead, and air moves freely now.",
        "Otevřeným průchodem proudí vlhký vzduch. Někde vpředu v chodbě kape voda.",
    ),
)


def cellar_outcome_prose(events: tuple[str, ...], *, language: str) -> str | None:
    for event, czech in _OUTCOMES:
        if event in events:
            return czech if language == "cs" else event
    return None
