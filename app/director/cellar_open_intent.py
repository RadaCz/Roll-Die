"""Whispering Cellar open-intent: natural language → ScenePackage-bound proposal.

Maps player phrasing onto existing cellar interactions / engine actions.
Never rolls dice or mutates world state.
"""

from __future__ import annotations

import re
from typing import Any

from .models import StructuredActionProposal
from .open_intent_engine import propose_explore_survey
from .scene_interaction_match import player_text_spell_manipulates_panel

CELLAR = "The Whispering Cellar"
PANEL_OBJECT_ID = "cellar_stone_panel"

# Cellar has no authored wine furniture — searching the room, bottles, or racks
# is still a survey beat. Word-bound verbs/subjects keep substrings (surviving,
# tracker) and panel inspect from being stolen.
_CELLAR_SEARCH_VERB_RE = (
    r"(?:\bsearch\b|\binspect\b|\bexamine\b|"
    r"prohled\w*|prohlédn\w*|prohlíž\w*|"
    r"\blook\b|koukn\w*|zkoum\w*|\bbehind\b|\bza\b)"
)
_CELLAR_WINE_FURNITURE_RE = (
    r"(?:\bwine\b|\bvín\w*|\bvin\b|"
    r"\bbarrel\w*|\bsud\w*|"
    r"\brack\b|\bregál\w*|\bregal\w*|"
    r"\bbottle\w*|\bláhev\w*|\blahev\w*|"
    r"\bshelf\w*|\búlož\w*|\buloz\w*|"
    r"\bcellar\b|\bsklep\w*)"
)
_CELLAR_AMBIENT_SEARCH_RE = re.compile(
    rf"{_CELLAR_SEARCH_VERB_RE}.{{0,40}}{_CELLAR_WINE_FURNITURE_RE}|"
    rf"{_CELLAR_WINE_FURNITURE_RE}.{{0,32}}{_CELLAR_SEARCH_VERB_RE}",
    re.I,
)

_PANEL_RE = re.compile(
    r"(?:panel|desku|deska|desk(?:ou|ou|y)?|kamen|stone|"
    r"škráb\w*|škrab\w*|skrab\w*|scratch(?:es|ed)?|"
    r"škvír|skvir|crack|slit|gap|spár\w*|"
    r"passage|průchod|pruchod)",
    re.I,
)
_NEGATE_OPEN_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,40}"
    r"(?:otevř|otevr|otvír|otvir|open|force|vypáč|vypac|pry|lockpick|unlock|"
    r"pick.{0,12}(?:lock|latch)|"
    r"unlock.{0,12}(?:lock|latch|panel|door)|"
    r"odemk\w*.{0,12}(?:z(?:a|\u00e1)m(?:e)?k\w*|zamk\w*|desku|panel)|push|tlač|tlac)|"
    r"(?:only|jen|pouze).{0,24}(?:podív|podiv|look|inspect|safe|bezpeč|bezpec)",
    re.I,
)
_NEGATE_INSPECT_RE = re.compile(
    r"(?:nechci|nebudu|don't|dont|do not|never|not).{0,16}"
    r"(?:prohl[eé]d\w*|prohlíž\w*|prohliz\w*|inspect\w*|examine\w*|"
    r"study\w*|zkoum\w*|podí[ví]\w*|podiv\w*|look)",
    re.I,
)
# Hearing / listening — intent quality, not one regex per sentence.
_LISTEN_RE = re.compile(
    r"(?:poslouch|naslouch|zaposlouch|nastraž|nastraz|"
    r"přilož|priloz|ucho|uši|\busi\b|"
    r"listen|ear (?:to|against)|hear (?:through|behind)|"
    r"dripping|kapán|kapan|"
    r"ozýv|ozyv|"
    r"zjistit.{0,48}(?:ozýv|ozyv|sound|slyš|slys)|"
    r"(?:what|co).{0,32}(?:ozývá|ozyva|sounds?|dripping|kapán|kapan)|"
    r"zadrž.{0,24}dech.{0,32}poslouch|zadrz.{0,24}dech.{0,32}poslouch)",
    re.I,
)
_INSPECT_RE = re.compile(
    r"(?:prohléd|prohled|prohl[eé]dn|prozkoum|zkoum|inspect|examine|study|"
    r"podívat|podivat|podív|podiv|look (?:at|over)|scratches|škráb|škrab|skrab|"
    r"nahléd|nahled|peer|peek|"
    r"co (?:je|je to).{0,24}(?:panel|desku|za desk)|"
    r"zjistit.{0,24}(?:za desk|behind)|"
    r"(?:what|what's|whats).{0,24}behind|"
    r"figure out.{0,32}behind|"
    r"behind the (?:panel|stone|desk))",
    re.I,
)
# Observation / uncertainty about the crack — not an open attempt.
_OBSERVE_CRACK_RE = re.compile(
    r"(?:za .{0,24}(?:škvír|skvir|crack|slit).{0,48}(?:prostor|space|dut|hollow|nějak|nejak)|"
    r"(?:prostor|space|hollow|dutina).{0,32}(?:za|behind).{0,24}(?:škvír|skvir|crack|slit|panel|desku|kamen)|"
    r"(?:je|there's|there is|there'?s).{0,32}(?:prostor|space|hollow).{0,32}(?:za|behind)|"
    r"za (?:škvírou|skvirou|the crack))",
    re.I,
)
# Levering and lockpicking verbs — tool nouns are tracked separately. A player
# naturally names the lock/latch rather than repeating the scene's "panel" noun.
_PRY_VERB_RE = re.compile(
    r"(?:vypáč|vypac|páč|pacit|pry|wedge|lever|"
    r"lockpick|lock[- ]?pick|tumbler\w*)",
    re.I,
)
_LOCKPICK_RE = re.compile(
    r"(?:lockpick|lock[- ]?pick|pick(?:ing)?\s+(?:the\s+)?(?:lock|latch)|"
    r"unlock.{0,12}(?:lock|latch|panel|door)|"
    r"odemk\w*.{0,12}(?:z(?:a|\u00e1)m(?:e)?k\w*|zamk\w*|desku|panel)|tumbler\w*)",
    re.I,
)
_TOOL_MENTION_RE = re.compile(
    r"(?:dýk|dyk|dagger|knife|blade|thieves['’]?\s*tools|"
    r"zlodějsk\w*\s+(?:nářad\w*|narad\w*|náčin\w*|nacin\w*)|"
    r"paklíč|paklic|crowbar|páčidl|pacidl)",
    re.I,
)
_TOOL_USE_RE = re.compile(
    r"(?:\buse\b|\busing\b|\bwith\b|\bwield\w*|"
    r"použij|pouzij|použív|pouziv|pomocí|pomoci)",
    re.I,
)
_DEX_MECH_RE = re.compile(
    r"(?:mechanism|pojist|pin|jemn|release|uvoln|prsty|opatrn)",
    re.I,
)
# Strength / weight — not bare "open" (too broad for in-cellar pronoun binding).
_FORCE_STRONG_RE = re.compile(
    r"(?:zatlač|zatlac|tlač|tlac|vahou|váhou|silou|force|push|shoulder|break|"
    r"vynutit|rozraz|ram |might|weight|"
    r"zapř|zapr|opř|opr[uey]|ramen|"
    r"odsun|pohnout|pohnu|"
    r"vlastní vah|vlastni vah|"
    r"oběma ruk|obema ruk|"
    r"celou vah)",
    re.I,
)
_OPEN_RE = re.compile(r"(?:otevř|otevr|\bopen\b)", re.I)
_SUPPORT_RE = re.compile(
    r"(?:podepř|podepr|podpěr|podper|prop|"
    r"najdu|find (?:something|a tool|support)|"
    r"(?:find|search for|look for|hledám|hledam).{0,32}(?:crowbar|páčidl|pacidl|"
    r"dagger|dýk|dyk|knife|thieves|zlodějsk|zlodejsk|brace|support|prop|"
    r"nástroj|nastroj)|něčím.{0,24}podep)",
    re.I,
)
_SAFE_LOOK_RE = re.compile(
    r"(?:bezpečn|bezpecn|safe|whether.{0,12}safe|jestli.{0,16}bezpeč)",
    re.I,
)
# Ambient exploration listen — not the cellar panel crack.
_AMBIENT_LISTEN_RE = re.compile(
    r"(?:listen for|for movement|hear (?:for )?movement|"
    r"poslouch\w*\s+(?:po\s+)?(?:pohyb|hluk|zvuk\w*|movement)|"
    r"slyš\w*\s+pohyb)",
    re.I,
)
# Vague "do something with the stone" — ask, do not open.
_VAGUE_ACT_RE = re.compile(
    r"(?:něco (?:s |se )?(?:tím|ni|ní|ním|kamen)|"
    r"(?:do|try).{0,16}something.{0,24}(?:with|to).{0,16}(?:it|panel|stone)|"
    r"zkusím s .{0,24}něco)",
    re.I,
)

_PRY_TOOLS = (
    "dagger",
    "blade",
    "dýka",
    "dyka",
    "knife",
    "thieves' tools",
    "thieves’ tools",
    "thieves tools",
    "crowbar",
    "páčidlo",
    "pacidlo",
)

_PRY_TOOL_FAMILIES: dict[str, tuple[str, ...]] = {
    "blade": ("dagger", "dýk", "dyk", "knife", "blade", "nůž", "nuz"),
    "thieves_tools": (
        "thieves' tools",
        "thieves tools",
        "zlodějské nářadí",
        "zlodejske naradi",
        "zlodějské náčiní",
        "zlodejske nacini",
        "zlodějským nářadím",
        "zlodejskym naradim",
        "zlodějským náčiním",
        "zlodejskym nacinim",
        "paklíč",
        "paklic",
        # Lock-first phrasing is still the existing thieves-tools approach.
        "lockpick",
        "lock pick",
        "pick the lock",
        "picklock",
        "pick the latch",
        "tumbler",
    ),
    "crowbar": ("crowbar", "páčidl", "pacidl", "hevák", "hevak"),
}


def _fold(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold()).strip()


def _inventory_labels(package: dict[str, Any], character_inventory: list[str] | None) -> list[str]:
    # Prefer live inventory from caller; package does not carry inventory.
    return [str(item) for item in (character_inventory or [])]


def find_pry_tool(inventory: list[str]) -> str | None:
    for item in inventory:
        folded = item.casefold()
        for tool in _PRY_TOOLS:
            if tool in folded:
                return item
    return None


def _mentioned_pry_tool_families(text: str) -> set[str]:
    folded = _fold(text).replace("’", "'")
    return {
        family
        for family, aliases in _PRY_TOOL_FAMILIES.items()
        if any(alias.replace("’", "'") in folded for alias in aliases)
    }


def _inventory_tool_for_family(inventory: list[str], family: str) -> str | None:
    for item in inventory:
        if family in _mentioned_pry_tool_families(item):
            return item
    return None


def _tool_name_for_player(family: str, *, cs: bool) -> str:
    if cs:
        return {
            "blade": "dýku",
            "thieves_tools": "zlodějské nářadí",
            "crowbar": "páčidlo",
        }[family]
    return {
        "blade": "a dagger or knife",
        "thieves_tools": "thieves' tools",
        "crowbar": "a crowbar",
    }[family]


def classify_cellar_panel_approach(text: str, *, in_cellar: bool = False) -> str | None:
    """Return approach key or None when the utterance is not about the panel.

    When ``in_cellar`` is true, pronoun-only approaches ("pry it", "push it")
    still bind to the scene panel — the ScenePackage location is already the cellar.
    Bare "open the wall" does **not** bind — too ambiguous.
    """
    folded = _fold(text)
    # Dismantling a named piece is craft, not a panel pry. "pry … with my dagger" stays.
    if not _PANEL_RE.search(folded):
        from app.engine.item_crafting import mentions_dismantle

        if mentions_dismantle(text):
            return None
    about_panel = bool(_PANEL_RE.search(folded))
    about_crack = any(
        t in folded for t in ("škvír", "škvíř", "skvir", "crack", "slit", "gap", "spár", "spar")
    )
    listen_hit = bool(_LISTEN_RE.search(folded))
    # Do not treat bare open/otevř as actionable without panel nouns.
    actionable = bool(
        listen_hit
        or _SUPPORT_RE.search(folded)
        or _PRY_VERB_RE.search(folded)
        or _LOCKPICK_RE.search(folded)
        or _TOOL_MENTION_RE.search(folded)
        or _FORCE_STRONG_RE.search(folded)
        or _INSPECT_RE.search(folded)
        or _DEX_MECH_RE.search(folded)
        or _SAFE_LOOK_RE.search(folded)
        or _NEGATE_OPEN_RE.search(folded)
        or _OBSERVE_CRACK_RE.search(folded)
        or (_VAGUE_ACT_RE.search(folded) and about_panel)
    )
    if not about_panel and not (about_crack and listen_hit) and not _OBSERVE_CRACK_RE.search(folded):
        if not (in_cellar and actionable):
            return None

    if _NEGATE_INSPECT_RE.search(folded):
        # A direct refusal to inspect is not the same as "do not open it; inspect
        # it safely". Keep the action uncommitted and let the proposal ask what
        # the player actually wants to do next.
        return "refuse_open"

    if _NEGATE_OPEN_RE.search(folded):
        # "I don't want to open it, just check if safe" → inspect, not refuse-only.
        if _SAFE_LOOK_RE.search(folded) or _INSPECT_RE.search(folded) or listen_hit:
            if listen_hit:
                return "listen"
            return "inspect"
        return "refuse_open"

    # Listen before observe/inspect so "zjistit, co se ozývá…" stays hearing.
    # Do not steal ambient "listen for movement" into the panel crack path.
    if listen_hit and not _AMBIENT_LISTEN_RE.search(folded) and (
        about_panel
        or about_crack
        or "ucho" in folded
        or "uši" in folded
        or "ear" in folded
        or in_cellar
    ):
        return "listen"

    # Pure observation / uncertainty about the space behind the crack.
    if _OBSERVE_CRACK_RE.search(folded) and not (
        _FORCE_STRONG_RE.search(folded)
        or _PRY_VERB_RE.search(folded)
        or _OPEN_RE.search(folded)
        or _SUPPORT_RE.search(folded)
    ):
        # Peek/inspect verbs still inspect; bare description → clarify listen vs peek.
        if _INSPECT_RE.search(folded) and any(
            t in folded for t in ("nahléd", "nahled", "peer", "peek", "podív", "podiv", "look")
        ):
            return "inspect"
        return "observe"

    if _VAGUE_ACT_RE.search(folded) and about_panel and not (
        _FORCE_STRONG_RE.search(folded)
        or _PRY_VERB_RE.search(folded)
        or _INSPECT_RE.search(folded)
        or listen_hit
        or _SUPPORT_RE.search(folded)
    ):
        return "ambiguous"

    if _SUPPORT_RE.search(folded):
        return "find_support"
    if _LOCKPICK_RE.search(folded):
        return "pry"
    # A named tool used on the mechanism is an intentional Dexterity/tool
    # approach, not a request to search for a brace. Preserve it before the
    # broader careful-mechanism wording below.
    if (
        _TOOL_MENTION_RE.search(folded)
        and (
            _PRY_VERB_RE.search(folded)
            or _TOOL_USE_RE.search(folded)
            or _OPEN_RE.search(folded)
            or _DEX_MECH_RE.search(folded)
        )
        and not _FORCE_STRONG_RE.search(folded)
        and not _INSPECT_RE.search(folded)
    ):
        return "pry"
    if _DEX_MECH_RE.search(folded):
        return "dex"  # careful pins/mechanism → Dexterity path (no tool required)
    # Explicit tool-assisted pry stays on the dex/tool path.
    if _PRY_VERB_RE.search(folded) and _TOOL_MENTION_RE.search(folded):
        if not _FORCE_STRONG_RE.search(folded):
            return "pry"
    # Named Mage Hand on the panel beats generic open → strength (cellar.panel_mage_hand).
    if about_panel and player_text_spell_manipulates_panel(text, spell_en="Mage Hand"):
        return "mage_hand"

    # Tool alias in utterance (e.g. hevák) even when generic tool regex misses inflection.
    if _PRY_VERB_RE.search(folded) and _mentioned_pry_tool_families(text):
        return "pry"

    # General pry / lever without a named tool = strength attempt (historical panel_force).
    if _PRY_VERB_RE.search(folded) and not _FORCE_STRONG_RE.search(folded):
        return "force"
    if (
        _FORCE_STRONG_RE.search(folded) or (_OPEN_RE.search(folded) and about_panel)
    ) and not _INSPECT_RE.search(folded):
        return "force"
    # Inspect binds only with panel/scratch/crack cues — not bare "inspect the room".
    panel_inspect_cues = about_panel or about_crack or any(
        token in folded
        for token in (
            "škráb",
            "škrab",
            "skrab",
            "scratch",
            "behind",
            "za desk",
            "za kamen",
        )
    )
    if (_INSPECT_RE.search(folded) or _SAFE_LOOK_RE.search(folded)) and panel_inspect_cues:
        return "inspect"
    if about_panel or about_crack:
        return "ambiguous"
    return None


def cellar_open_intent_proposal(
    text: str,
    package: dict[str, Any],
    *,
    language: str = "en",
    inventory: list[str] | None = None,
) -> StructuredActionProposal | None:
    if package.get("location_id") != CELLAR:
        return None

    interactions = {row["interaction_id"]: row for row in (package.get("interactions") or [])}
    folded = re.sub(r"\s+", " ", text.casefold()).strip()

    approach = classify_cellar_panel_approach(text, in_cellar=True)

    cs = language == "cs"
    inv = _inventory_labels(package, inventory)
    tool = find_pry_tool(inv)
    known_objects = {
        str(row.get("object_id"))
        for row in (package.get("objects") or [])
        if row.get("object_id")
    }
    # Only bind refs that ScenePackage already exposes (no invented targets).
    target = (PANEL_OBJECT_ID,) if PANEL_OBJECT_ID in known_objects else ()

    if approach == "refuse_open":
        question = (
            "Dobře — desku neotevíráš. Chceš ji jen prohlédnout, poslechnout škvíru, nebo něco jiného?"
            if cs
            else "Understood — you are not opening the panel. Do you want to inspect it, listen at the crack, or do something else?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind="inspect",
            target_refs=target,
            approach="refuse_open",
            confidence=0.95,
            needs_clarification=True,
            clarification_question=question,
        )

    if approach == "observe":
        question = (
            "Chceš přiložit ucho a poslouchat, nebo se pokusit škvírou nahlédnout?"
            if cs
            else "Do you want to press an ear and listen, or try to peer through the crack?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            intent_kind="inspect",
            target_refs=target,
            approach="observe",
            confidence=0.7,
            needs_clarification=True,
            clarification_question=question,
        )

    if approach == "ambiguous":
        question = (
            "Jak k desce přistoupíš — prohlédnout, poslechnout, vypáčit, zatlačit, nebo hledat podpěru?"
            if cs
            else "How do you approach the panel — inspect, listen, pry, force it, or look for a brace?"
        )
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action=text.strip(),
            target_refs=target,
            approach="ambiguous",
            confidence=0.45,
            needs_clarification=True,
            clarification_question=question,
        )

    if approach == "inspect":
        row = interactions.get("cellar.inspect_panel")
        # After the panel is known, inspect may not be listed — still use focused inspect text.
        action = (row or {}).get("suggested_action_text") or "inspect the stone panel"
        return StructuredActionProposal(
            interaction_id="cellar.inspect_panel" if row else None,
            normalized_action=action if row else "inspect the stone panel",
            intent_kind="inspect",
            target_refs=target,
            approach="inspect",
            confidence=0.9,
        )

    if approach == "listen":
        # Engine resolves via focused inspect listen path (deterministic info).
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action="listen at the stone panel crack",
            intent_kind="inspect",
            target_refs=target,
            approach="listen",
            confidence=0.9,
        )

    if approach == "find_support":
        return StructuredActionProposal(
            interaction_id=None,
            # Avoid the verb "brace" — engine intent maps it to DEFEND.
            normalized_action="search for a prop for the stone panel",
            intent_kind="explore",
            target_refs=target,
            approach="find_support",
            item_reference=tool,
            confidence=0.88,
        )

    if approach in ("dex", "pry"):
        # A named tool must match the player's actual inventory. Never substitute
        # a different item just because it can also be used to pry.
        requested_families = _mentioned_pry_tool_families(text) if approach == "pry" else set()
        if len(requested_families) > 1:
            question = (
                "Který z uvedených nástrojů chceš použít?"
                if cs
                else "Which of those tools do you want to use?"
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                intent_kind="manipulate",
                target_refs=target,
                approach="pry",
                confidence=0.8,
                needs_clarification=True,
                clarification_question=question,
            )

        if requested_families:
            family = next(iter(requested_families))
            tool = _inventory_tool_for_family(inv, family)
            if not tool:
                other_tool = find_pry_tool(inv)
                requested_name = _tool_name_for_player(family, cs=cs)
                if other_tool:
                    question = (
                        f"Nemáš {requested_name}. Máš ale {other_tool}. Chceš to zkusit s ním, nebo zvolit jiný postup?"
                        if cs
                        else f"You don't carry {requested_name}. You do have {other_tool}. Would you like to try with it, or choose another approach?"
                    )
                    return StructuredActionProposal(
                        interaction_id=None,
                        normalized_action=text.strip(),
                        intent_kind="manipulate",
                        target_refs=target,
                        approach="pry",
                        confidence=0.9,
                        needs_clarification=True,
                        clarification_question=question,
                    )
                message = (
                    f"Nemáš {requested_name} v inventáři — chybí ti vhodný nástroj na páčení. Zvol jiný postup."
                    if cs
                    else f"You don't carry {requested_name}; you need a suitable prying tool. Choose another approach."
                )
                return StructuredActionProposal(
                    interaction_id=None,
                    normalized_action=text.strip(),
                    intent_kind="manipulate",
                    target_refs=target,
                    approach="pry",
                    confidence=0.92,
                    unsupported=True,
                    unsupported_message=message,
                )

        if approach == "pry" and not tool:
            msg = (
                "Nemáš vhodný nástroj na páčení — v inventáři chybí dýka, zlodějské náčiní nebo páčidlo."
                if cs
                else "You have no suitable prying tool — no dagger, thieves' tools, or crowbar in your pack."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                intent_kind="manipulate",
                target_refs=target,
                approach="pry",
                item_reference=None,
                confidence=0.92,
                unsupported=True,
                unsupported_message=msg,
            )
        # Bind only the matching scene action; a missing Dexterity row must
        # never borrow the Strength row. The existing engine resolver accepts
        # this exact player action when the scene has no matching interaction.
        requested_family = next(iter(requested_families), None)
        proposal_approach = (
            "thieves_tools"
            if requested_family == "thieves_tools"
            else "pry"
            if approach == "pry"
            else "dex"
        )
        row_id = (
            "cellar.panel_thieves_tools"
            if proposal_approach == "thieves_tools"
            else "cellar.panel_dex"
        )
        row = interactions.get(row_id)
        normalized_action = text.strip()
        if proposal_approach == "thieves_tools" and not _PANEL_RE.search(folded):
            # Keep the authored target explicit for the engine resolver while
            # retaining the player's lockpick intent and inventory validation.
            normalized_action = "pick the panel with thieves' tools"
        return StructuredActionProposal(
            interaction_id=row["interaction_id"] if row else None,
            normalized_action=(
                normalized_action
                if proposal_approach in ("pry", "thieves_tools")
                else (row or {}).get("suggested_action_text") or "work the panel mechanism"
            ),
            intent_kind="manipulate",
            target_refs=target,
            approach=proposal_approach,
            item_reference=tool if proposal_approach in ("pry", "thieves_tools") else None,
            ability="Sleight of Hand" if proposal_approach == "thieves_tools" else "Dexterity",
            confidence=0.9 if row else 0.85,
        )

    if approach == "mage_hand":
        caps = package.get("capabilities") or {}
        known = {
            str(s).casefold()
            for s in (
                *(caps.get("known_spells") or []),
                *(caps.get("prepared_spells") or []),
            )
        }
        if "mage hand" not in known:
            message = (
                "Mágovu ruku neznáš — bez toho kouzla desku takhle neotevřeš. Zkus jiný postup."
                if cs
                else "You do not know Mage Hand — you cannot open the panel that way. Choose another approach."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                intent_kind="cast",
                target_refs=target,
                approach="mage_hand",
                confidence=0.9,
                unsupported=True,
                unsupported_message=message,
            )
        row = interactions.get("cellar.panel_mage_hand")
        if not row:
            message = (
                "Mágovu ruku už jsi na desce zkusil(a) — zvol jiný postup."
                if cs
                else "You already spent the Mage Hand approach on this panel — choose another way."
            )
            return StructuredActionProposal(
                interaction_id=None,
                normalized_action=text.strip(),
                intent_kind="cast",
                target_refs=target,
                approach="mage_hand",
                confidence=0.88,
                unsupported=True,
                unsupported_message=message,
            )
        return StructuredActionProposal(
            interaction_id=row["interaction_id"],
            normalized_action=row.get("suggested_action_text") or "open the panel with Mage Hand",
            intent_kind="cast",
            target_refs=target,
            approach="mage_hand",
            ability="Dexterity",
            confidence=0.9,
        )

    if approach == "force":
        row = interactions.get("cellar.panel_force")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=row.get("suggested_action_text") or "force open the stone panel",
                intent_kind="manipulate",
                target_refs=target,
                approach="force",
                ability="Athletics",
                confidence=0.9,
            )
        # Panel not marked yet — still normalize to force phrasing; engine asks to inspect first.
        return StructuredActionProposal(
            interaction_id=None,
            normalized_action="force open the stone panel",
            intent_kind="manipulate",
            target_refs=target,
            approach="force",
            ability="Athletics",
            confidence=0.85,
        )

    if approach is None:
        survey = propose_explore_survey(text, interactions)
        if survey:
            return survey

    if approach is None and _CELLAR_AMBIENT_SEARCH_RE.search(folded):
        row = interactions.get("explore.survey")
        if row:
            return StructuredActionProposal(
                interaction_id=row["interaction_id"],
                normalized_action=row.get("suggested_action_text") or "search The Whispering Cellar",
                intent_kind="explore",
                confidence=0.85,
            )

    return None
