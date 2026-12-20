"""Map visible UI chip labels (EN label_key + CS i18n) onto scene interactions."""

from __future__ import annotations

import re
from typing import Any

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
}

# Visible chip label (EN label_key + CS gameDisplay) → interaction_id when present in scene.
_EXACT_CHIP_LABEL_TO_INTERACTION: dict[str, str] = {
    _fold("Follow the wet tracks to the shrine"): "corridor.follow_tracks_to_shrine",
    _fold("Sledovat mokré stopy ke svatyni"): "corridor.follow_tracks_to_shrine",
    _fold("Follow the waterway to the Underground River"): "corridor.follow_waterway",
    _fold("Následovat tok vody do Podzemní řeky"): "corridor.follow_waterway",
}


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
                or target_iid in {"corridor.follow_tracks_to_shrine", "corridor.follow_waterway"}
                else None
            )
            return StructuredActionProposal(
                interaction_id=target_iid,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind=kind,
                confidence=0.98,
            )

    for row in interactions:
        label = _fold(str(row.get("label") or ""))
        if label != folded:
            continue
        iid = str(row.get("interaction_id") or "")
        if iid == "explore.survey" or iid.startswith("travel."):
            return StructuredActionProposal(
                interaction_id=iid,
                normalized_action=row.get("suggested_action_text") or text.strip(),
                intent_kind="travel" if iid.startswith("travel.") else None,
                confidence=0.96,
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