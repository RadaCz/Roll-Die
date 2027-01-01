"""Sunken Corridor open-intent: natural language → existing ScenePackage handlers.

Maps free-text onto inspect tracks, listen water, stalker save, and waterway travel.
Never rolls dice or mutates world state — only proposes interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .scene_interaction_match import fold_text as _fold_scene, player_inspects_wet_tracks

CORRIDOR = "The Sunken Corridor"

_INSPECT_TRACKS = "corridor.inspect_tracks"
_LISTEN_WATER = "corridor.listen_water"
_FACE_STALKER = "corridor.face_stalker"
_FACE_STALKER_LIGHT = "corridor.face_stalker_light"
_FOLLOW_TRAIL = "corridor.follow_stalker_trail"
_FOLLOW_TRACKS = "corridor.follow_tracks_to_shrine"
_FOLLOW_WATERWAY = "corridor.follow_waterway"
_FOLLOW_BRASS_MARK = "corridor.follow_brass_token_to_market"
_PILGRIM_WATCH = "corridor.pilgrim_watch_patrol"
_MARA_PILGRIMS_FEAR = "corridor.ask_mara_pilgrims_fear"

_TRACKS_RE = re.compile(
    r"(?:footprint|track|stopy|stopa|šlépěj|slepej|otisk|"
    r"wet (?:print|mark|foot)|mokré? (?:stopy|stopa)|"
    r"inspect.{0,24}(?:print|track|stop)|"
    r"prohléd.{0,24}(?:stop|šlép)|prohled.{0,24}(?:stop|šlép)|"
    r"stud(?:y|uj).{0,24}(?:print|track|stop))",
    re.I,
)

_FOLLOW_TRACKS_RE = re.compile(
    r"(?:follow.{0,40}(?:footprints?|tracks?|wet prints?|prints?)|"
    r"(?:následuj|nasleduj|jdi|jít|jit|půjdu|pujdu|vydej se).{0,40}"
    r"(?:stopy|stopu|stopě|stope|stopách|stopach|šlépěj|slepěj|otisk))",
    re.I,
)

_LISTEN_WATER_RE = re.compile(
    r"(?:listen.{0,32}water|ear.{0,24}water|hear.{0,24}water|"
    r"peek.{0,32}(?:at |into )?water|glance.{0,32}water|look.{0,32}(?:at |into )?water|"
    r"poslouch.{0,32}vod|ucho.{0,24}vod|naslouch.{0,32}vod|"
    r"poslechni.{0,24}vod|slyš.{0,24}vod|"
    r"nahléd\w*|nahled\w*.{0,24}vod|koukn\w*.{0,24}vod)",
    re.I,
)

_CORRIDOR_AMBIENT_SURVEY_RE = re.compile(
    r"(?:prohlédn\w*|prohlíž\w*|prohl[eé]d\w*|inspect|examine|study|look around|"
    r"peek|glance|koukn\w*|podívat\w*|podivat\w*).{0,48}"
    r"(?:wet stone|mokr\w*\s+kámen\w*|mokr\w*\s+kamen\w*|flooded corridor|"
    r"old rope|star\w*\s+provaz|provaz\w*|the rope)|"
    r"(?:rope|provaz).{0,24}(?:old|star\w*)",
    re.I,
)

_STALKER_RE = re.compile(
    r"(?:stalker|pronásledovatel|pronasledovatel|shadow in (?:the )?water|"
    r"listen.{0,40}stalker|face.{0,24}stalker|"
    r"(?:poslouch|naslouch|slyš|slys).{0,40}"
    r"(?:stalker|pronásled|pronasled|nebezpeč|nebezpec)|"
    r"slyš.{0,40}(?:něco|neco).{0,24}vod)",
    re.I,
)

_FOLLOW_TRAIL_RE = re.compile(
    r"(?:follow.{0,40}trail|trail.{0,24}shrine|"
    r"sleduj.{0,32}(?:stop|trail|stopu)|"
    r"jdi.{0,24}(?:ke )?svatyn|go.{0,24}shrine|"
    r"travel.{0,40}shrine)",
    re.I,
)

_FOLLOW_WATERWAY_RE = re.compile(
    r"(?:follow.{0,32}waterway|downstream|underground river|"
    r"sleduj.{0,32}(?:vodní|vodni|tok|řek|rek)|"
    r"(?:jdi|půjdu|pujdu|jít|jit).{0,40}(?:vodní|vodni|cest).{0,24}(?:řek|rek|river)|"
    r"(?:jdi|půjdu|pujdu).{0,32}(?:k )?(?:řece|rece|river)|"
    r"travel.{0,40}(?:underground )?river|"
    r"po vodní cestě|po vodni ceste)",
    re.I,
)

_FOLLOW_BRASS_MARK_RE = re.compile(
    r"(?:follow|trace|track|sleduj\w*|následuj\w*|vydej\s+se|jdi|půjdu|pujdu).{0,64}"
    r"(?:broken.?moon|brass\s+(?:token|mark)|mosaz\w*|žeton|zeton|"
    r"pečet\w*|pecet\w*|zlomen\w*\s+m[eě]s\w*).{0,64}"
    r"(?:market|trh\w*|tržišt\w*|trzist\w*|nib|stall|stánek|stanek)|"
    r"(?:broken.?moon|brass\s+(?:token|mark)|mosaz\w*|žeton|zeton|"
    r"pečet\w*|pecet\w*|zlomen\w*\s+m[eě]s\w*).{0,64}"
    r"(?:market|trh\w*|tržišt\w*|trzist\w*|nib|stall|stánek|stanek)",
    re.I,
)

_MARA_PILGRIMS_FEAR_RE = re.compile(
    r"(?:ask|zept).{0,32}mara.{0,48}(?:pilgrim|poutník|poutnik).{0,40}"
    r"(?:fear|fright|dread|worry)|"
    r"(?:what|co).{0,32}(?:still\s+)?(?:fear|fright|frighten|dread|worry).{0,32}"
    r"(?:pilgrim|poutník|poutnik).{0,32}(?:ferry|shrine|road|řek|rece)|"
    r"(?:pilgrim|poutník|poutnik).{0,32}(?:still\s+)?(?:fear|fright|dread).{0,32}"
    r"(?:ferry|shrine|road|řek|rece)",
    re.I,
)

_PILGRIM_WATCH_RE = re.compile(
    r"(?:pilgrim watch|walk the watch|walk the pilgrim watch|patrol the corridor|"
    r"watch the corridor|listen for pilgrims|poutnick\w* hlíd|poutnick\w* hlid|"
    r"projít hlídku|projit hlidku|vyraz na hlídku|vyraz na hlidku)|"
    r"(?:projd\w*|vyraz\w*|jdi\w*|hlíd\w*|hlid\w*|ohlíd\w*|ohlid\w*|"
    r"pohlíd\w*|pohlid\w*|kontrol\w*|stráž\w*|straz\w*|naslouch\w*|"
    r"poslouch\w*).{0,40}(?:poutník\w*|poutnik\w*|poutnick\w*)|"
    r"(?:poutník\w*|poutnik\w*|poutnick\w*).{0,40}(?:hlíd\w*|hlid\w*|"
    r"stráž\w*|straz\w*|ohlíd\w*|ohlid\w*)|"
    r"(?:walk|patrol|listen).{0,40}(?:pilgrim|poutnick).{0,40}"
    r"(?:watch|patrol|corridor|chodb)|"
    r"(?:pilgrim|poutnick).{0,32}watch",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:vod|chodb|tunel)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,24}(?:corridor|water|tunnel)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,24}(?:vod|chodb))",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:listen|poslouch|inspect|prohléd|follow|sleduj|stalker)",
    re.I,
)

# Generic "listen for voices/whispers" — not water or stalker; clarify scene options.
_LISTEN_VOICES_RE = re.compile(
    r"(?:listen|poslouch|naslouch|hear|slyš|slys).{0,40}"
    r"(?:voice|voices|whisper|whispers|murmur|hlas|hlasy|šept|sept|šepot|sepot)|"
    r"(?:voice|voices|whisper|whispers|hlas|hlasy).{0,24}"
    r"(?:in|ve|v|from|z).{0,24}(?:corridor|chodb|tunnel|tunel)",
    re.I,
)

# Light + water/lurk phrasing when the Light stalker chip is on offer (wizard knows Light).
_LIGHT_SPELL_RE = re.compile(
    r"(?:\blight\b|cast light|světlo|svetlo|světlem|svetlem|"
    r"posvít|posvit|osvětl|osvetl|illuminat)",
    re.I,
)
_LIGHT_TARGET_RE = re.compile(
    r"(?:\bwater\b|waterway|flooded|vod[aěuyí]?|vody|ve vodě|ve vode|"
    r"stalker|pronásled|pronasled|číh|cih|lurk|lurks|hid|hide|skrý|skry)",
    re.I,
)


def _fold(text: str) -> str:
    return _fold_scene(text)


def _mentions_stalker(text: str) -> bool:
    return bool(re.search(r"(?:stalker|pronásledovatel|pronasledovatel)", _fold(text)))


def _wants_light_stalker_reveal(text: str) -> bool:
    folded = _fold(text)
    return bool(_LIGHT_SPELL_RE.search(folded) and _LIGHT_TARGET_RE.search(folded))


def classify_corridor_approach(text: str) -> str | None:
    """Return the requested corridor approach without turning travel into inspection."""
    folded = _fold(text)
    if not folded:
        return None
    if _NEGATE_RE.search(folded):
        return "ambiguous"

    hits: list[str] = []
    if _TRACKS_RE.search(folded) or player_inspects_wet_tracks(text):
        hits.append("tracks")
    if _FOLLOW_TRACKS_RE.search(folded):
        hits.append("follow_tracks")
    if _LISTEN_WATER_RE.search(folded):
        hits.append("listen_water")
    if _STALKER_RE.search(folded):
        hits.append("stalker")
    if _FOLLOW_TRAIL_RE.search(folded):
        hits.append("follow_trail")
    if _FOLLOW_WATERWAY_RE.search(folded):
        hits.append("follow_waterway")
    if _FOLLOW_BRASS_MARK_RE.search(folded):
        hits.append("follow_brass_mark")
    if _PILGRIM_WATCH_RE.search(folded):
        hits.append("pilgrim_watch")
    if _MARA_PILGRIMS_FEAR_RE.search(folded):
        hits.append("mara_pilgrims_fear")
    if _wants_light_stalker_reveal(folded):
        hits.append("stalker_light")

    # Post-ledger corridor beat — do not treat pilgrim watch as bare water listen.
    if "pilgrim_watch" in hits and "listen_water" in hits:
        hits = [h for h in hits if h != "listen_water"]
    # Prefer stalker over generic listen-water when both match (post-warning phrasing).
    if "stalker" in hits and "listen_water" in hits:
        hits = [h for h in hits if h != "listen_water"]
    if "stalker_light" in hits:
        hits = [h for h in hits if h not in ("stalker", "listen_water")]
    # "follow the stalker's trail" is travel, not the stalker save.
    if "follow_trail" in hits and "stalker" in hits:
        hits = [h for h in hits if h != "stalker"]
    if "follow_tracks" in hits and "follow_trail" in hits:
        preferred = "follow_trail" if _mentions_stalker(folded) else "follow_tracks"
        discarded = "follow_tracks" if preferred == "follow_trail" else "follow_trail"
        hits = [hit for hit in hits if hit != discarded]
    if "follow_tracks" in hits and "tracks" in hits:
        hits = [h for h in hits if h != "tracks"]
    if "follow_tracks" in hits and "stalker" in hits:
        hits = [h for h in hits if h != "stalker"]
    # Waterway travel phrases often mention water — keep travel, drop bare listen.
    if "follow_waterway" in hits and "listen_water" in hits:
        hits = [h for h in hits if h != "listen_water"]
    # A broken-moon route is an authored travel beat, not a generic waterway
    # listen. Keep the player's evidence target and route together.
    if "follow_brass_mark" in hits:
        hits = [h for h in hits if h not in ("listen_water", "follow_waterway")]

    if len(hits) > 1:
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    if _LISTEN_VOICES_RE.search(folded):
        return "ambiguous"
    return None


def corridor_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != CORRIDOR:
        return None

    approach = classify_corridor_approach(text)
    if approach is None:
        folded = _fold(text)
        if _CORRIDOR_AMBIENT_SURVEY_RE.search(folded):
            interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
            row = interactions.get("explore.survey")
            if row:
                return StructuredActionProposal(
                    interaction_id=row["interaction_id"],
                    normalized_action=row.get("suggested_action_text") or f"search {CORRIDOR}",
                    intent_kind="explore",
                    confidence=0.82,
                )
        return None

    cs = language == "cs"
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}

    id_by_approach = {
        "tracks": _INSPECT_TRACKS,
        "listen_water": _LISTEN_WATER,
        "stalker": _FACE_STALKER,
        "stalker_light": _FACE_STALKER_LIGHT,
        "follow_trail": _FOLLOW_TRAIL,
        "follow_tracks": _FOLLOW_TRACKS,
        "follow_waterway": _FOLLOW_WATERWAY,
        "follow_brass_mark": _FOLLOW_BRASS_MARK,
        "pilgrim_watch": _PILGRIM_WATCH,
        "mara_pilgrims_fear": _MARA_PILGRIMS_FEAR,
    }

    if approach == "ambiguous":
        options: list[str] = []
        if _INSPECT_TRACKS in interactions:
            options.append("prohlédnout mokré stopy" if cs else "study the wet footprints")
        if _LISTEN_WATER in interactions:
            options.append("poslouchat vodu" if cs else "listen to the water")
        if _FACE_STALKER in interactions:
            options.append("naslouchat stalkerovi" if cs else "listen for the waterway stalker")
        if _FOLLOW_TRAIL in interactions:
            options.append("sledovat stopu ke svatyni" if cs else "follow the stalker's trail to the shrine")
        if _FOLLOW_TRACKS in interactions:
            options.append("následovat mokré otisky ke svatyni" if cs else "follow the wet footprints to the shrine")
        if _FOLLOW_WATERWAY in interactions:
            options.append("jít po vodní cestě k řece" if cs else "follow the waterway to the river")
        if _FOLLOW_BRASS_MARK in interactions:
            options.append(
                "dojít na Gobliní trh přes Svatyni"
                if cs else "reach the Goblin Market via the Shrine"
            )
        if _PILGRIM_WATCH in interactions:
            options.append("projít poutnickou hlídku" if cs else "walk the pilgrim watch")
        if _MARA_PILGRIMS_FEAR in interactions:
            options.append(
                "zeptat se Mary, čeho se poutníci bojí" if cs else "ask Mara what pilgrims still fear"
            )
        if not options:
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                narrative_only=True,
                confidence=0.3,
            )
        question = (
            "Co přesně chceš v chodbě zkusit: " + ", nebo ".join(options) + "?"
            if cs
            else "What exactly do you want to try in the corridor: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
        )

    interaction_id = id_by_approach[approach]
    if approach == "stalker_light" and _FACE_STALKER_LIGHT not in interactions:
        return None
    if approach == "follow_trail":
        if not _mentions_stalker(text) and _FOLLOW_TRACKS in interactions:
            interaction_id = _FOLLOW_TRACKS
    row = interactions.get(interaction_id)
    if not row:
        labels = {
            "tracks": ("Stopy už jsi prozkoumal." if cs else "Those footprints are already studied."),
            "listen_water": (
                "Naslouchání vodě už tady není k dispozici — zkus Mara nebo stalkera."
                if cs
                else "Listening at the water is no longer available — try Mara or the stalker."
            ),
            "stalker": (
                "Stalkerova výzva už je vyřešená."
                if cs
                else "The waterway stalker challenge is already resolved."
            ),
            "follow_trail": (
                "Stopa pronásledovatele se ještě neukázala."
                if cs
                else "The stalker has not revealed a trail yet."
            ),
            "follow_tracks": (
                "Stopy zatím neukazují cestu — nejdřív je prohlédni."
                if cs
                else "The footprints do not reveal a route yet — study them first."
            ),
            "follow_waterway": (
                "Cesta k řece tu teď není nabízená — možná nejdřív varování od Mary."
                if cs
                else "The waterway travel option is not available — Mara's warning may be required first."
            ),
            "follow_brass_mark": (
                "Značka zlomeného měsíce tu teď nevede jako samostatná cesta — nejdřív prozkoumej mosazný žeton v bahně."
                if cs
                else "The broken-moon mark is not a travel option yet — study the brass token in the silt first."
            ),
            "pilgrim_watch": (
                "Poutnická hlídka tu teď není — nejdřív uzavři říční deník u Calduse."
                if cs
                else "The pilgrim watch is not offered here — close the river ledger with Caldus first."
            ),
            "mara_pilgrims_fear": (
                "Mara tu neřekne, čeho se poutníci bojí — nejdřív uzavři mosaznou cestu v trhu."
                if cs
                else "Mara won't name pilgrim fears here yet — finish the brass market beat first."
            ),
        }
        if approach == "follow_trail" and _mentions_stalker(text):
            if _FOLLOW_TRACKS in interactions:
                labels[approach] = (
                    "Stopa pronásledovatele ještě není odhalená. Mokré otisky vedou ke svatyni; chceš sledovat je, nebo nejdřív zjistit, co číhá ve vodě?"
                    if cs
                    else "The stalker's trail is not marked yet. Wet footprints lead to the shrine; do you want those, or to find what is moving in the water first?"
                )
            elif _FACE_STALKER in interactions:
                labels[approach] = (
                    "Stopa pronásledovatele se ještě neukázala. Nejdřív se můžeš připravit a zjistit, co se skrývá ve vodě."
                    if cs
                    else "The stalker has not revealed a trail yet. You can prepare and find what is moving in the water first."
                )
        elif approach in {"follow_trail", "follow_tracks"} and _INSPECT_TRACKS in interactions:
            labels[approach] = (
                "Mokré otisky zatím neukazují cestu — nejdřív je prohlédni."
                if cs
                else "The wet footprints do not reveal a route yet — study them first."
            )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=labels[approach],
            confidence=0.5,
        )

    intent_kind = (
        "travel"
        if approach in ("follow_trail", "follow_tracks", "follow_waterway", "follow_brass_mark")
        else "explore"
        if approach == "pilgrim_watch"
        else "talk"
        if approach == "mara_pilgrims_fear"
        else "inspect"
    )
    if approach in ("stalker", "stalker_light"):
        intent_kind = "skill"
    return StructuredActionProposal(
        interaction_id=interaction_id,
        normalized_action=row.get("suggested_action_text") or text.strip(),
        intent_kind=intent_kind,
        confidence=0.88,
        target_refs=(),
    )
