"""Map visible UI chip labels (EN label_key + CS i18n) onto scene interactions."""

from __future__ import annotations

import re
from typing import Any

from app.display_localization import _embed_location_names_in_label, display_ui_chip_label

from .models import StructuredActionProposal

def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()

# Players type the translated chip text, not always suggested_action_text (e.g. search <loc>).
_SURVEY_CHIP_LABELS = frozenset(
    {
        "survey the area",
        "prozkoumat okolí",
        "look around again",
        "prohlédnout znovu",
    }
)

# EN scene label_key and CS i18n → engine travel phrase (matches suggested_action_text).
_TRAVEL_CHIP_LABEL_TO_ACTION: dict[str, str] = {
    _fold("Travel to The Sunken Corridor"): "travel to The Sunken Corridor",
    _fold("Cesta do Potopené chodby"): "travel to The Sunken Corridor",
    _fold("Travel to The Shrine of the Forgotten"): "travel to The Shrine of the Forgotten",
    _fold("Cesta ke Svatyni zapomenutých"): "travel to The Shrine of the Forgotten",
    _fold("Travel to The Goblin Market"): "travel to The Goblin Market",
    _fold("Cesta na Gobliní trh"): "travel to The Goblin Market",
    _fold("Travel to The Vault of Echoes"): "travel to The Vault of Echoes",
    _fold("Cesta do Komnaty ozvěn"): "travel to The Vault of Echoes",
    _fold("Travel to The Bell Warden's Pit"): "travel to The Bell Warden's Pit",
    _fold("Cesta do Jámy strážce zvonu"): "travel to The Bell Warden's Pit",
    _fold("Travel to The Whispering Cellar"): "travel to The Whispering Cellar",
    _fold("Cesta do Šeptajícího sklepa"): "travel to The Whispering Cellar",
    _fold("Travel to The Forgotten Crypt"): "travel to The Forgotten Crypt",
    _fold("Cesta do Zapomenuté krypty"): "travel to The Forgotten Crypt",
    _fold("Travel to The Underground River"): "travel to The Underground River",
    _fold("Cesta k Podzemní řece"): "travel to The Underground River",
    # Catalog label_key uses short place names (no "The") — CS may fall back to mixed EN+CS.
    _fold("Travel to Sunken Corridor"): "travel to The Sunken Corridor",
    _fold("Travel to Potopená chodba"): "travel to The Sunken Corridor",
    _fold("Travel to Shrine of the Forgotten"): "travel to The Shrine of the Forgotten",
    _fold("Travel to Svatyně zapomenutých"): "travel to The Shrine of the Forgotten",
    _fold("Travel to Goblin Market"): "travel to The Goblin Market",
    _fold("Travel to Gobliní trh"): "travel to The Goblin Market",
    _fold("Travel to Whispering Cellar"): "travel to The Whispering Cellar",
    _fold("Travel to Šeptající sklep"): "travel to The Whispering Cellar",
    _fold("Travel to Forgotten Crypt"): "travel to The Forgotten Crypt",
    _fold("Travel to Zapomenutá krypta"): "travel to The Forgotten Crypt",
    _fold("Travel to Vault of Echoes"): "travel to The Vault of Echoes",
    _fold("Travel to Underground River"): "travel to The Underground River",
    _fold("Travel to Podzemní řeka"): "travel to The Underground River",
    _fold("Travel to Bell Warden's Pit"): "travel to The Bell Warden's Pit",
    # Green Hand / post–Chapter One catalog travel chips (EN + CS fallbacks).
    _fold("Travel to the Moonbroken Landing"): "travel to The Moonbroken Landing",
    _fold("Travel to Moonbroken Landing"): "travel to The Moonbroken Landing",
    _fold("Cesta do Přístaviště zlomeného měsíce"): "travel to The Moonbroken Landing",
    _fold("Travel to Přístaviště zlomeného měsíce"): "travel to The Moonbroken Landing",
    _fold("Travel to the Soft Ledger Cut"): "travel to The Soft Ledger Cut",
    _fold("Travel to Soft Ledger Cut"): "travel to The Soft Ledger Cut",
    _fold("Cesta do Výřezu měkké účetní knihy"): "travel to The Soft Ledger Cut",
    _fold("Travel to Výřez měkké účetní knihy"): "travel to The Soft Ledger Cut",
    _fold("Travel to the Broken Moon Wharf"): "travel to The Broken Moon Wharf",
    _fold("Travel to Broken Moon Wharf"): "travel to The Broken Moon Wharf",
    _fold("Cesta na Molo zlomeného měsíce"): "travel to The Broken Moon Wharf",
    _fold("Travel to Molo zlomeného měsíce"): "travel to The Broken Moon Wharf",
    _fold("Travel to the North Brass Yard"): "travel to The North Brass Yard",
    _fold("Travel to North Brass Yard"): "travel to The North Brass Yard",
    _fold("Cesta na Severní mosazný dvůr"): "travel to The North Brass Yard",
    _fold("Travel to Severní mosazný dvůr"): "travel to The North Brass Yard",
    _fold("Travel to Bandit Camp"): "travel to The Bandit Camp",
    _fold("Cesta do Tábora loupežníků"): "travel to The Bandit Camp",
    _fold("Travel to Tábor loupežníků"): "travel to The Bandit Camp",
}

# Visible chip label (EN label_key + CS gameDisplay) → interaction_id when present in scene.
_EXACT_CHIP_LABEL_TO_INTERACTION: dict[str, str] = {
    _fold("Follow the wet tracks to the shrine"): "corridor.follow_tracks_to_shrine",
    _fold("Sledovat mokré stopy ke svatyni"): "corridor.follow_tracks_to_shrine",
    _fold("Follow the waterway to the Underground River"): "corridor.follow_waterway",
    _fold("Následovat tok vody do Podzemní řeky"): "corridor.follow_waterway",
    _fold("Follow the stalker's trail toward the shrine"): "corridor.follow_stalker_trail",
    _fold("Sledovat stopu otravce ke svatyni"): "corridor.follow_stalker_trail",
    # Label text ≠ destination phrase — bind by visible chip copy.
    _fold("Travel to the Bandit Camp fallout"): "market.travel_bandit_camp_fallout",
    _fold("Cesta do Tábora loupežníků — dopady"): "market.travel_bandit_camp_fallout",
    _fold("Travel to Tábor loupežníků fallout"): "market.travel_bandit_camp_fallout",
    _fold("Travel toward the Underground River"): "shrine.travel_underground_river",
    _fold("Směr k Podzemní řece"): "shrine.travel_underground_river",
    _fold("Travel toward Podzemní řeka"): "shrine.travel_underground_river",
    _fold("Reach the Underground River via the shrine"): "market.travel_shrine_for_river",
    _fold("K Podzemní řece přes svatyni"): "market.travel_shrine_for_river",
    _fold("Return to the shrine to tell Caldus the Warden fell"): "coda.return_report_caldus",
    _fold("Vrať se do svatyně a řekni Caldusovi, že Strážce padl"): "coda.return_report_caldus",
    _fold("Return toward the shrine via Goblin Market"): "coda.return_report_caldus",
    _fold("Zpět ke svatyni přes Gobliní trh"): "coda.return_report_caldus",
    _fold("Return toward the shrine via Sunken Corridor"): "coda.return_report_caldus",
    _fold("Zpět ke svatyni přes Potopenou chodbu"): "coda.return_report_caldus",
    _fold("Return toward the shrine via Underground River"): "coda.return_report_caldus",
    _fold("Zpět ke svatyni přes Podzemní řeku"): "coda.return_report_caldus",
    _fold("Return toward the shrine via Vault of Echoes"): "coda.return_report_caldus",
    _fold("Zpět ke svatyni přes Komnatu ozvěn"): "coda.return_report_caldus",
    # Soft Ledger GH handoff — CS Mini App label (i18n.tsx) differs from location-embed fallback.
    _fold("Zpět na Gobliní trh k cestě na Molo zlomeného měsíce"): "soft_ledger.travel_market",
}

# Nib stall buy/sell chips (Mini App ``resolveMarketShopChips`` — not ScenePackage rows).
_SHOP_CHIP_LABEL_TO_ACTION: dict[str, str] = {
    _fold("Buy healing potion"): "buy healing potion",
    _fold("Koupit lečivý lektvar"): "buy healing potion",
    _fold("Buy Shortsword +1"): "buy shortsword +1",
    _fold("Koupit krátký meč +1"): "buy shortsword +1",
    _fold("Sell healing potion"): "sell healing potion",
    _fold("Prodat lečivý lektvar"): "sell healing potion",
    _fold("Sell Shortsword"): "sell shortsword",
    _fold("Prodat Shortsword"): "sell shortsword",
    _fold("Prodat krátký meč"): "sell shortsword",
    _fold("Sell Chain mail"): "sell chain mail",
    _fold("Prodat Chain mail"): "sell chain mail",
    _fold("Prodat kroužkovou zbroj"): "sell chain mail",
    _fold("Sell Shield"): "sell shield",
    _fold("Prodat Shield"): "sell shield",
    _fold("Prodat štít"): "sell shield",
}


def _visible_chip_label_variants(en_label: str) -> set[str]:
    """EN label_key, CS i18n, and mixed CS fallback players may type."""
    if not en_label.strip():
        return set()
    en = en_label.strip()
    cs = display_ui_chip_label(en, "cs")
    embedded = _embed_location_names_in_label(en)
    variants = {en, cs, embedded}
    return {_fold(v) for v in variants if v}


def _chip_label_bindable(row: dict[str, Any]) -> bool:
    """Any visible scene-package chip with a label (players type label text verbatim)."""
    if not str(row.get("label") or "").strip():
        return False
    iid = str(row.get("interaction_id") or "")
    # Survey handled by explicit frozenset above — still bindable here.
    if iid.startswith("object."):
        return False
    return True


def _intent_kind_for_chip_row(row: dict[str, Any]) -> str | None:
    resolution = row.get("resolution") or {}
    if isinstance(resolution, dict) and resolution.get("intent_kind"):
        return str(resolution["intent_kind"])
    category = str(row.get("category") or "").casefold()
    iid = str(row.get("interaction_id") or "")
    if category == "travel" or iid.startswith("travel.") or ".travel_" in iid or iid.startswith("prep."):
        return "travel"
    if iid in {"corridor.follow_tracks_to_shrine", "corridor.follow_waterway", "coda.return_report_caldus"}:
        return "travel"
    if category in {"inspect", "investigate", "explore"}:
        return "explore"
    if category in {"talk", "quest"}:
        return "talk"
    if category == "combat":
        return "attack"
    if category == "rest":
        return "rest"
    return None


_NAMED_CHIP_ABILITY: dict[str, str] = {
    _fold("Persuade Nib"): "Persuasion",
    _fold("Přesvědčit Niba"): "Persuasion",
    _fold("Bluff Nib"): "Deception",
    _fold("Obelhat Niba"): "Deception",
    _fold("Threaten Nib"): "Intimidation",
    _fold("Zastrašit Niba"): "Intimidation",
    _fold("Talk Rell down from the false toll"): "Persuasion",
    _fold("Přemluvit Rella, ať pustí falešné mýto"): "Persuasion",
}


def _ability_for_chip_row(row: dict[str, Any], *, folded_label: str) -> str | None:
    folded_en = _fold(str(row.get("label") or ""))
    cs_label = display_ui_chip_label(str(row.get("label") or ""), "cs")
    folded_cs = _fold(cs_label)
    if folded_label in {folded_en, folded_cs}:
        return _NAMED_CHIP_ABILITY.get(folded_en) or _NAMED_CHIP_ABILITY.get(folded_cs)
    return None


def _proposal_for_chip_row(row: dict[str, Any], *, text: str, folded_label: str) -> StructuredActionProposal:
    iid = str(row.get("interaction_id") or "")
    kind = _intent_kind_for_chip_row(row)
    ability = _ability_for_chip_row(row, folded_label=folded_label)
    normalized = row.get("suggested_action_text") or text.strip()
    if ability and iid == "market.ask_nib_bell":
        verb = {"Persuasion": "persuade", "Deception": "bluff", "Intimidation": "threaten"}[ability]
        normalized = f"ask Nib about the shrine bell; {verb}"
    return StructuredActionProposal(
        interaction_id=iid,
        normalized_action=normalized,
        intent_kind=kind,
        ability=ability,
        confidence=0.98,
    )


def _match_scene_visible_chip_label(
    folded: str,
    interactions: list[dict[str, Any]],
) -> StructuredActionProposal | None:
    for row in interactions:
        if not _chip_label_bindable(row):
            continue
        label = str(row.get("label") or "")
        if folded not in _visible_chip_label_variants(label):
            continue
        return _proposal_for_chip_row(row, text=folded, folded_label=folded)
    return None


def _row_for_travel_action(
    interactions: list[dict[str, Any]],
    travel_action: str,
) -> dict[str, Any] | None:
    target = _fold(travel_action)
    for row in interactions:
        action = _fold(str(row.get("suggested_action_text") or ""))
        if action == target:
            return row
    for row in interactions:
        iid = str(row.get("interaction_id") or "")
        if not iid.startswith("travel."):
            continue
        action = _fold(str(row.get("suggested_action_text") or ""))
        if action == target:
            return row
    return None


def match_live_ui_chip_label(
    text: str,
    interactions: list[dict[str, Any]],
) -> StructuredActionProposal | None:
    """Bind verbatim chip labels onto interactions available in this scene."""
    folded = _fold(text)
    if not folded:
        return None

    if folded in _SURVEY_CHIP_LABELS:
        survey = next(
            (row for row in interactions if row.get("interaction_id") == "explore.survey"),
            None,
        )
        if survey:
            return StructuredActionProposal(
                interaction_id=survey["interaction_id"],
                normalized_action=survey.get("suggested_action_text") or text.strip(),
                confidence=0.98,
            )

    shop_action = _SHOP_CHIP_LABEL_TO_ACTION.get(folded)
    if shop_action:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=shop_action,
            intent_kind="shop",
            confidence=0.98,
        )

    scene_chip = _match_scene_visible_chip_label(folded, interactions)
    if scene_chip:
        return scene_chip

    target_iid = _EXACT_CHIP_LABEL_TO_INTERACTION.get(folded)
    if target_iid:
        row = next(
            (r for r in interactions if r.get("interaction_id") == target_iid),
            None,
        )
        if row:
            kind = (
                "travel"
                if str(target_iid).startswith("travel.")
                or target_iid in {
                    "corridor.follow_tracks_to_shrine",
                    "corridor.follow_waterway",
                    "coda.return_report_caldus",
                }
                else None
            )
            return StructuredActionProposal(
                interaction_id=target_iid,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind=kind,
                confidence=0.98,
            )

    travel_action = _TRAVEL_CHIP_LABEL_TO_ACTION.get(folded)
    if travel_action:
        row = _row_for_travel_action(interactions, travel_action)
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=row.get("suggested_action_text") or travel_action,
                intent_kind="travel",
                confidence=0.98,
            )

    from app.engine.background_features import feature_for_action

    spec = feature_for_action(text.strip())
    if spec:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=spec.chip_action,
            intent_kind="background_feature",
            confidence=0.95,
        )
    return None