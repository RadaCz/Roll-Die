"""Underground River open-intent: natural language → existing ScenePackage handlers.

Maps free-text onto ferry-chain inspect / secure / balance, optional echo shard,
crypt-side travel after a crossing, and Green Hand brass scavenger payoff beats.
Never rolls dice or mutates world state — only proposes interaction IDs.
"""

from __future__ import annotations

import re
from typing import Any

from app.engine.waterway_silt_breach import post_brass_river_read_matches

from .models import StructuredActionProposal

RIVER = "The Underground River"

_INSPECT = "river.inspect_chain"
_SECURE = "river.secure_chain"
_SECURE_GUIDANCE = "river.secure_chain_guidance"
_BALANCE = "river.balance_chain"
_ECHO = "river.use_echo_shard"
_TRAVEL = "river.travel_crypt"
_BARGAIN_SCAV = "river.bargain_scavengers"
_PAY_SCAV = "river.pay_scavengers"
_RECOVER_SEALS = "river.recover_seals"
_FIGHT_SCAV = "river.fight_scavengers"
_LISTEN_SILT = "river.listen_silt_heart_echo"
_FIGHT_SILT = "river.fight_silt_heart_echo"
_SCOUT_BREACH = "river.scout_silt_breach"
_BREACH_BARGAIN = "river.bargain_silt_breach"
_BREACH_HUSH = "river.hush_silt_breach"
_BREACH_WARD = "river.ward_silt_breach"
_BREACH_PAY = "river.pay_silt_breach"
_BREACH_FIGHT = "river.fight_silt_breach"
_QUIET_FERRY = "river.quiet_ferry_watch"
_POST_BRASS_BUYER_READ = "river.post_brass_buyer_read"

_QUIET_FERRY_RE = re.compile(
    r"(?:stand|keep|hold|guard|watch|hlíd|hlid|střež|strez|post).{0,40}"
    r"(?:ferry|crossing|chain|přívoz|privoz|přechod\w*|prechod\w*|poutnick\w*|poutnik\w*|quiet|tich)|"
    r"(?:quiet|tich\w*).{0,32}(?:ferry|crossing|watch|hlíd|hlid|střež|strez|přívoz|privoz|"
    r"přechod\w*|prechod\w*|poutnick\w*|poutnik\w*)",
    re.I,
)

_FERRY_LANTERN_HANG_RE = re.compile(
    r"(?:hang|lash|repair|fix|light|zav[ěe]s\w*|oprav\w*).{0,48}"
    r"(?:lantern|lamp|hook|lucern\w*|h[áa]k)|"
    r"(?:lantern|lamp|hook|lucern\w*|h[áa]k).{0,48}"
    r"(?:hang|lash|repair|fix|light|zav[ěe]s\w*|oprav\w*)",
    re.I,
)
_FERRY_LANTERN_REFUSAL_RE = re.compile(
    r"(?:refus\w*|nechci|nebudu|odm[ií]t\w*|don't\s+(?:want|hang)|"
    r"do\s+not\s+(?:want|hang)|never|without\s+(?:a\s+)?lantern|"
    r"bez\s+lucern\w*).{0,48}"
    r"(?:hang|lash|repair|fix|light|zav[ěe]s\w*|oprav\w*|lantern|lamp|"
    r"hook|lucern\w*|h[áa]k)|"
    r"(?:hang|lash|repair|fix|light|zav[ěe]s\w*|oprav\w*|lantern|lamp|"
    r"hook|lucern\w*|h[áa]k).{0,48}"
    r"(?:refus\w*|nechci|nebudu|odm[ií]t\w*|don't\s+(?:want|hang)|"
    r"do\s+not\s+(?:want|hang)|never|without\s+(?:a\s+)?lantern|"
    r"bez\s+lucern\w*)",
    re.I,
)

_BREACH_NEGOTIATE_RE = re.compile(
    r"\b(negotiate|bargain|deal|persuade|přesvědč|presvedc|vyjedn\w*)\b.{0,64}"
    r"\b(kobold|breach|silt|tunnel|ferry|nest|crossing)\b",
    re.I,
)

_BARGAIN_SCAV_RE = re.compile(
    r"(?:bargain|negotiate|deal|domluv|vyjedn).{0,48}"
    r"(?:scavenger|vykrada\w*|reclaim|river\s+brass|brass\s+scrap|silt)|"
    r"(?:scavenger|vykrada\w*|reclaim).{0,32}(?:bargain|negotiate|deal)|"
    r"negotiate a deal about the river brass",
    re.I,
)
_PAY_SCAV_RE = re.compile(
    r"(?:pay|buy\s+off|bribe|slip|count\s+out|zaplat|podplat).{0,40}(?:scavenger|reclaim)|"
    r"pay the scavengers(?:\s+off)?",
    re.I,
)
_RECOVER_SEALS_RE = re.compile(
    r"(?:recover|retrieve|gather|collect|seber|získ|zisk|získám|ziskam).{0,40}"
    r"(?:seal|pečet|pecet|river|silt|brass)|"
    r"recover the river seals",
    re.I,
)
_FIGHT_SCAV_RE = re.compile(
    r"(?:attack|fight|strike|charge|zaútoč|zautoc|bojuj).{0,32}(?:scavenger|reclaim)",
    re.I,
)
_LISTEN_SILT_RE = re.compile(
    r"(?:listen|hear|answer|focus|commune|naslouch\w*|poslouch\w*).{0,48}"
    r"(?:silt[-\s]*heart|heart\s+pulse|pulse\s+in\s+the\s+silt|siltov\w+\s+srdc\w+|srdc\w+\s+siltu)|"
    r"(?:listen|hear)\s+to\s+the\s+silt[-\s]*heart",
    re.I,
)
_FIGHT_SILT_RE = re.compile(
    r"(?:attack|fight|strike|cut|steel|zaútoč\w*|zautoc\w*|boju\w*|udeř\w*|uder\w*).{0,64}"
    r"(?:silt[-\s]*heart|heart\s+surge|srdc\w+\s+siltu|siltov\w+\s+srdc\w+|"
    r"vlnu\s+siltov\w+\s+srdc\w+)|"
    r"(?:silt[-\s]*heart|siltov\w+\s+srdc\w+).{0,32}"
    r"(?:attack|fight|strike|cut|steel|zaútoč\w*|zautoc\w*|boju\w*|udeř\w*|uder\w*)|"
    r"attack\s+the\s+silt[-\s]*heart",
    re.I,
)

_INSPECT_RE = re.compile(
    r"(?:inspect|examine|study|prohléd|prohled|prozkoum|zkoum).{0,40}"
    r"(?:chain|řetěz|retez|ferry|přívoz|privoz|lan)|"
    r"(?:broken|zlomen|přetržen|pretrzen).{0,24}"
    r"(?:chain|řetěz|retez|ferry)|"
    r"(?:look|kouk).{0,24}(?:at|na|over).{0,24}"
    r"(?:chain|řetěz|retez|ferry|přívoz|privoz)",
    re.I,
)

_SECURE_RE = re.compile(
    r"(?:secure|lash|tie|knot|fix|zajisti|zajistím|zajistim|"
    r"přivaž|privaz|uváž|uvaz|uvážu|uvazu).{0,40}"
    r"(?:chain|řetěz|retez|ferry|přívoz|privoz)|"
    r"(?:chain|řetěz|retez).{0,32}"
    r"(?:secure|lash|tie|zajisti|přivaž|privaz)",
    re.I,
)

_BALANCE_RE = re.compile(
    r"(?:balance|carefully|acrobatic|přeléz|prelez|přeběž|prebez|"
    r"přejd|prejd|cross|opatrn|vyvaž|vyvaz).{0,40}"
    r"(?:chain|řetěz|retez|ferry|přívoz|privoz|crossing|přechod|prechod|"
    r"stone|stones|kamen|kluzk|slick|wet)|"
    r"(?:walk|creep|slip|přejd|prejd).{0,24}(?:along|across|po).{0,24}"
    r"(?:chain|ferry|stone|stones|kamen|kluzk|slick|wet)|"
    r"(?:carefully balance|balance along|balance across)",
    re.I,
)

# CS UI labels the item "střep ozvěny" — match that, not only English "shard".
_ECHO_RE = re.compile(
    r"(?:use|hold|press|part|přilož|priloz|použij|pouzij|použít|pouzit|rozestup).{0,40}"
    r"(?:echo\s+)?(?:shard|střep|strep).{0,40}(?:water|vod|řek|rek|ferry|crossing)|"
    r"(?:echo\s+shard|střep\s+ozvěny|strep\s+ozveny|útržek\s+echa|utrzek\s+echa|"
    r"echo\s+střep|echo\s+strep).{0,40}"
    r"(?:water|vod|part|rozestup|crossing)|"
    r"(?:shard|střep|strep|útrž|utrz).{0,24}(?:on|na|proti|to|k).{0,24}"
    r"(?:water|vod|řek|rek)",
    re.I,
)

_TRAVEL_RE = re.compile(
    r"(?:travel|cross|continue|jdi|půjdu|pujdu|přejd|prejd).{0,40}"
    r"(?:crypt|krypt)|"
    r"(?:take|use).{0,24}(?:river|crossing|přechod|prechod).{0,40}"
    r"(?:crypt|krypt)|"
    r"(?:toward|towards|ke|k).{0,24}(?:forgotten )?crypt|"
    r"travel to The Forgotten Crypt",
    re.I,
)

_AMBIGUOUS_RE = re.compile(
    r"(?:něco (?:s |se )?(?:řetěz|retez|řek|rek|přívoz|privoz|ferry)|"
    r"zkusím (?:tu |tady )?(?:něco|neco)|"
    r"what should i do.{0,24}(?:river|chain|ferry|crossing)|"
    r"co (?:mám|mam) (?:udělat|udelat).{0,24}(?:řek|rek|řetěz|retez|přívoz))",
    re.I,
)

_NEGATE_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:inspect|prohléd|secure|zajisti|balance|cross|use|použij|touch|sahat|"
    r"attack|fight|strike|cut|steel|zaútoč|zautoc|boju\w*|udeř|uder)",
    re.I,
)


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def _breach_quell_open_intent(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    """Post-scout ferry breach — route typed quell verbs before brass-scavenger heuristics."""
    from .aliases import match_interaction_ids
    from app.engine.waterway_silt_breach import breach_resolution_hint

    qc = package.get("quest_context") or {}
    if not qc.get("waterway_silt_breach_quell_active"):
        return None
    cs = language == "cs"
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    normalized = text.strip()

    def _propose(iid: str) -> StructuredActionProposal | None:
        row = interactions.get(iid)
        if not row:
            return None
        suggested = str(row.get("suggested_action_text") or normalized)
        return StructuredActionProposal(
            interaction_id=iid,
            normalized_action=suggested if suggested.casefold() in normalized.casefold() else normalized,
            intent_kind=str((row.get("resolution") or {}).get("intent_kind") or "explore"),
            confidence=0.9,
            target_refs=(),
        )

    def _clarify(message_en: str, message_cs: str) -> StructuredActionProposal:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=normalized,
            needs_clarification=True,
            clarification_question=message_cs if cs else message_en,
            confidence=0.55,
        )

    if match_interaction_ids(text, [_BREACH_WARD]) or match_interaction_ids(text, [_BREACH_HUSH]):
        for iid in (_BREACH_WARD, _BREACH_HUSH):
            if match_interaction_ids(text, [iid]):
                hit = _propose(iid)
                if hit:
                    return hit
                if iid == _BREACH_HUSH and not qc.get("waterway_silt_breach_hush_available"):
                    hint = breach_resolution_hint(
                        {
                            "waterway_silt_breach_scouted": True,
                            "echo_ward_fought": True,
                            "silt_heart_echo_steel": True,
                        }
                    )
                    return _clarify(
                        "Steel already woke this silt once — claws stay restless; stealth alone will not sleep them. "
                        + hint,
                        "Ocel už jednou probudila tento silt — drápy zůstávají neklidné; samotné plížení je neuhasí. "
                        + hint,
                    )

    if _BREACH_NEGOTIATE_RE.search(normalized) or match_interaction_ids(text, [_BREACH_BARGAIN]):
        hit = _propose(_BREACH_BARGAIN)
        if hit:
            return hit
        if not qc.get("waterway_silt_breach_bargain_available"):
            hint = breach_resolution_hint(
                {
                    "waterway_silt_breach_scouted": True,
                    "echo_ward_silenced": True,
                }
            )
            return _clarify(
                "The nest will not bargain — your crypt silence still rings in their chalk-scratched ears. "
                + hint,
                "Hnízdo nevyjednává — tvoje kryptové ticho ještě zní v jejich křídou popsaných uších. "
                + hint,
            )

    for iid in (_BREACH_PAY, _BREACH_FIGHT):
        if match_interaction_ids(text, [iid]):
            return _propose(iid)
    return None


def _scout_breach_open_intent(
    text: str,
    package: dict[str, Any],
) -> StructuredActionProposal | None:
    """Typed listen/scout at the ferry breach — no chip click required when the arc is active."""
    from .aliases import match_interaction_ids

    qc = package.get("quest_context") or {}
    if not (
        qc.get("waterway_silt_breach_scout_active")
        or qc.get("objective_label") == "Scout the ferry silt breach"
    ):
        return None
    if not match_interaction_ids(text, [_SCOUT_BREACH]):
        return None
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    row = interactions.get(_SCOUT_BREACH)
    normalized = text.strip()
    if row and row.get("suggested_action_text"):
        suggested = str(row["suggested_action_text"])
        class_shaped = re.search(
            r"\b(arcane|arcana|resonance|pull|wrench|brace|pry|hide|sneak|stealth|plíž|pliz)\b",
            normalized,
            re.I,
        )
        if class_shaped or re.search(
            r"\b(listen|hear|heartbeat|naslouch|poslouch|srdce)\b", normalized, re.I
        ):
            pass
        elif suggested.casefold() not in normalized.casefold():
            normalized = normalized or suggested
    return StructuredActionProposal(
        interaction_id=_SCOUT_BREACH,
        normalized_action=normalized,
        intent_kind="explore",
        confidence=0.9,
        target_refs=(),
    )


def classify_river_approach(text: str) -> str | None:
    """Return river approach slug or ambiguous|None (ferry, scavengers, silt-heart)."""
    folded = _fold(text)
    if not folded:
        return None
    if _NEGATE_RE.search(folded):
        return "ambiguous"

    hits: list[str] = []
    if _BARGAIN_SCAV_RE.search(folded):
        hits.append("bargain_scav")
    if _PAY_SCAV_RE.search(folded):
        hits.append("pay_scav")
    if _RECOVER_SEALS_RE.search(folded):
        hits.append("recover_seals")
    if _FIGHT_SCAV_RE.search(folded):
        hits.append("fight_scav")
    if _LISTEN_SILT_RE.search(folded):
        hits.append("listen_silt")
    if _FIGHT_SILT_RE.search(folded):
        hits.append("fight_silt")
    if _INSPECT_RE.search(folded):
        hits.append("inspect")
    if _SECURE_RE.search(folded):
        hits.append("secure")
    if _BALANCE_RE.search(folded):
        hits.append("balance")
    if _ECHO_RE.search(folded):
        hits.append("echo_shard")
    if _TRAVEL_RE.search(folded):
        hits.append("travel_crypt")

    # Prefer the skill/crossing verbs when "chain" also matches inspect.
    if "secure" in hits and "inspect" in hits:
        hits = [h for h in hits if h != "inspect"]
    if "balance" in hits and "inspect" in hits:
        hits = [h for h in hits if h != "inspect"]
    if "echo_shard" in hits and "inspect" in hits:
        hits = [h for h in hits if h != "inspect"]

    if len(hits) > 1:
        return "ambiguous"
    if len(hits) == 1:
        return hits[0]
    if _AMBIGUOUS_RE.search(folded):
        return "ambiguous"
    return None


def _quiet_ferry_open_intent(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != RIVER or not _QUIET_FERRY_RE.search(_fold(text)):
        return None
    cs = language == "cs"
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    row = interactions.get(_QUIET_FERRY)
    if not row:
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=(
                "Hlídka u tichého přívozu teď není — nejdřív řekni Caldusovi o utišeném breache."
                if cs
                else "Standing watch at the quiet ferry is not offered yet — report the quelled breach to Caldus first."
            ),
            confidence=0.45,
        )
    return StructuredActionProposal(
        interaction_id=_QUIET_FERRY,
        normalized_action=row.get("suggested_action_text") or text.strip(),
        intent_kind="explore",
        confidence=0.9,
        target_refs=(),
    )


def _ferry_lantern_open_intent(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != RIVER or not _FERRY_LANTERN_HANG_RE.search(_fold(text)):
        return None
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    row = interactions.get("river.hang_ferry_lantern")
    if not row or _FERRY_LANTERN_REFUSAL_RE.search(_fold(text)):
        return None
    resolution = row.get("resolution") or {}
    return StructuredActionProposal(
        interaction_id="river.hang_ferry_lantern",
        # Preserve an explicit "repair/fix with scrap" so the engine keeps its
        # Survival branch instead of rewriting it to the chip's generic wording.
        normalized_action=text.strip(),
        intent_kind=str(resolution.get("intent_kind") or "skill"),
        confidence=0.92,
        target_refs=(),
    )


def river_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
) -> StructuredActionProposal | None:
    if package.get("location_id") != RIVER:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    if _POST_BRASS_BUYER_READ in interactions and post_brass_river_read_matches(text):
        row = interactions[_POST_BRASS_BUYER_READ]
        return StructuredActionProposal(
            interaction_id=_POST_BRASS_BUYER_READ,
            normalized_action=row.get("suggested_action_text") or text.strip(),
            intent_kind="explore",
            confidence=0.88,
            target_refs=(),
        )

    quiet_ferry = _quiet_ferry_open_intent(text, package, language=language)
    if quiet_ferry:
        return quiet_ferry

    ferry_lantern = _ferry_lantern_open_intent(text, package, language=language)
    if ferry_lantern:
        return ferry_lantern

    scout_breach = _scout_breach_open_intent(text, package)
    if scout_breach:
        return scout_breach

    quell = _breach_quell_open_intent(text, package, language=language)
    if quell:
        return quell

    approach = classify_river_approach(text)
    if approach is None:
        return None

    cs = language == "cs"
    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    id_by_approach = {
        "inspect": _INSPECT,
        "secure": _SECURE,
        "balance": _BALANCE,
        "echo_shard": _ECHO,
        "travel_crypt": _TRAVEL,
        "bargain_scav": _BARGAIN_SCAV,
        "pay_scav": _PAY_SCAV,
        "recover_seals": _RECOVER_SEALS,
        "fight_scav": _FIGHT_SCAV,
        "listen_silt": _LISTEN_SILT,
        "fight_silt": _FIGHT_SILT,
    }

    if approach == "ambiguous":
        options: list[str] = []
        if _INSPECT in interactions:
            options.append("prohlédnout zlomený řetěz" if cs else "inspect the broken ferry chain")
        if _SECURE in interactions:
            options.append("zajistit řetěz" if cs else "secure the ferry chain")
        if _BALANCE in interactions:
            options.append("opatrně přejít po řetězu" if cs else "carefully balance along the chain")
        if _ECHO in interactions:
            options.append("použít útržek echa na vodu" if cs else "use the echo shard to part the water")
        if _TRAVEL in interactions:
            options.append("jít do Zapomenuté krypty" if cs else "travel to the Forgotten Crypt")
        if _BARGAIN_SCAV in interactions:
            options.append("vyjednat s vykradači mosazi" if cs else "bargain with the scavengers")
        if _PAY_SCAV in interactions:
            options.append("zaplatit vykradače" if cs else "pay the scavengers off")
        if _RECOVER_SEALS in interactions:
            options.append("sebrat pečetě pro Calduse" if cs else "recover the river seals")
        if _LISTEN_SILT in interactions:
            options.append("naslouchat pulzu siltového srdce" if cs else "listen to the silt-heart pulse")
        if _FIGHT_SILT in interactions:
            options.append("zaútočit na vlnu siltového srdce" if cs else "attack the silt-heart surge")
        if not options:
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                narrative_only=True,
                confidence=0.3,
            )
        question = (
            "Co přesně chceš u řeky zkusit: " + ", nebo ".join(options) + "?"
            if cs
            else "What exactly do you want to try at the river: " + ", or ".join(options) + "?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=question,
            confidence=0.45,
        )

    interaction_id = id_by_approach[approach]
    if approach in ("secure", "balance") and re.search(r"\bguidance\b|\bveden[ií]\b", _fold(text)):
        interaction_id += "_guidance"
        if interaction_id not in interactions:
            if approach == "secure" and _BALANCE in interactions and _SECURE not in interactions:
                shard = " nebo použij útržek echa" if cs and _ECHO in interactions else (
                    " or use an Echo shard" if _ECHO in interactions else ""
                )
                question = (
                    f"Vedení už řetěz nezajistí; Atletika je vyčerpaná. Přejdi přes řetěz s rizikem zranění{shard}."
                    if cs
                    else f"Guidance cannot secure the chain now; Athletics is spent. Balance across at 1d6 risk{shard}."
                )
            else:
                question = (
                    "Guidance teď při přechodu není dostupné."
                    if cs
                    else "Guidance is not available for this crossing right now."
                )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=question,
                confidence=0.5,
            )
    row = interactions.get(interaction_id)
    if not row:
        if approach == "secure" and _BALANCE in interactions and _SECURE not in interactions:
            shard = " nebo použij útržek echa" if cs and _ECHO in interactions else (
                " or use an Echo shard" if _ECHO in interactions else ""
            )
            if _SECURE_GUIDANCE in interactions:
                secure_not_available = (
                    f"První uzel povolil. Zkus jednou Vedení, nebo přejdi přes řetěz s rizikem zranění{shard}."
                    if cs
                    else f"The first knot slipped. Try once with Guidance or balance across at 1d6 risk{shard}."
                )
            else:
                secure_not_available = (
                    f"Atletika už další pokus nemá. Přejdi přes řetěz s rizikem zranění{shard}."
                    if cs
                    else f"The Athletics approach is spent. Balance across at 1d6 risk{shard}."
                )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                needs_clarification=True,
                clarification_question=secure_not_available,
                confidence=0.5,
            )
        labels = {
            "inspect": (
                "Řetěz už jsi prohlédl — teď ho zajisti, přejdi, nebo použij útržek echa."
                if cs
                else "You've already inspected the chain — secure it, balance across, or use the echo shard."
            ),
            "secure": (
                "Zajištění řetězu tu teď není nabízené — nejdřív prohlédni přívoz."
                if cs
                else "Securing the chain is not available — inspect the ferry first."
            ),
            "balance": (
                "Přechod po řetězu tu teď není nabízený — nejdřív prohlédni přívoz."
                if cs
                else "Balancing along the chain is not available — inspect the ferry first."
            ),
            "echo_shard": (
                "Útržek echa tu teď nelze použít — potřebuješ shard a prohlédnutý přívoz."
                if cs
                else "The echo shard cannot part the water here yet — you need the shard and an inspected ferry."
            ),
            "travel_crypt": (
                "Cesta do krypty tu teď není otevřená — nejdřív vyřeš přechod."
                if cs
                else "The crypt crossing is not open yet — finish a river approach first."
            ),
            "bargain_scav": (
                "S vykradači mosazi teď nevyjednáváš — zaplať, seber pečetě, nebo bojuj."
                if cs
                else "Bargaining with scavengers is not offered — pay, recover seals, or fight."
            ),
            "pay_scav": (
                "Výplata vykradačů teď není k dispozici."
                if cs
                else "Paying off the scavengers is not available here."
            ),
            "recover_seals": (
                "Pečetě už máš nebo ještě nejsou k sebrání."
                if cs
                else "The seals are not available to recover here."
            ),
            "fight_scav": (
                "Boj s vykradači tu teď nezačneš."
                if cs
                else "You cannot start a fight with the scavengers here."
            ),
            "listen_silt": (
                "Pulz siltového srdce teď neuslyšíš — nejdřív dokonči mosaz u řeky a Echo Ward."
                if cs
                else "The silt-heart pulse is not listening here yet — finish river brass and the Echo Ward first.",
            ),
            "fight_silt": (
                "Na siltové srdce teď nezaútočíš."
                if cs
                else "You cannot strike the silt-heart surge here yet.",
            ),
        }
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            needs_clarification=True,
            clarification_question=labels[approach],
            confidence=0.5,
        )

    intent_kind = {
        "inspect": "inspect",
        "secure": "skill",
        "balance": "skill",
        "echo_shard": "use_item",
        "travel_crypt": "travel",
        "bargain_scav": "talk",
        "pay_scav": "talk",
        "recover_seals": "explore",
        "fight_scav": "attack",
        "listen_silt": "explore",
        "fight_silt": "explore",
    }[approach]
    return StructuredActionProposal(
        interaction_id=interaction_id,
        normalized_action=row.get("suggested_action_text") or text.strip(),
        intent_kind=intent_kind,
        confidence=0.88,
        target_refs=(),
    )
