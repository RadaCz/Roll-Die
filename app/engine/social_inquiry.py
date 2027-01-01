"""Shared player phrasing for price quotes and pay consent (engine + director)."""

from __future__ import annotations

import re

from .skill_challenges import social_skill_from_intent, social_skills_from_intent

_PRICE_PHRASE_RE = re.compile(
    r"\b("
    r"how\s+(?:much|many)|"
    r"what\s+(?:is|are)\s+the\s+price|what\s+.*\bcost|"
    r"price\s+(?:of|for)|cost\s+of|"
    r"kolik|cena|"
    r"ask\s+(?:about\s+)?(?:the\s+)?(?:\w+\s+)*price"
    r")\b",
)

_PAY_VERB_RE = re.compile(
    r"\b(pay|bribe|buy\s+off|zapla[tťí]\w*|podplat\w*|hand\s+over|count\s+out|slip)\b",
    re.I,
)

_CONDITIONAL_INTENT_RE = re.compile(
    r"\b(if|unless|whether|only\s+if|provided|pokud|jestli|jestliže|jestlize|když|kdyz|až\s+když|az\s+kdyz)\b",
    re.I,
)
_STARTS_WITH_CONDITIONAL_RE = re.compile(
    r"^(?:if|unless|whether|only\s+if|provided|pokud|jestli|jestliže|jestlize|když|kdyz|až\s+když|az\s+kdyz)\b",
    re.I,
)
# Perception / inquiry verbs make "jestli/if/whether" an embedded question, not a delayed plan.
_INQUIRY_VERB_RE = re.compile(
    r"\b(?:"
    r"listen(?:ing|s|ed)?|hear(?:ing|s|d)?|look(?:ing|s|ed)?|"
    r"inspect(?:ing|s|ed)?|examin(?:e|es|ing|ed)|check(?:ing|s|ed)?|"
    r"see(?:ing|s)?|watch(?:ing|es|ed)?|peer(?:ing|s|ed)?|peek(?:ing|s|ed)?|"
    r"ask(?:ing|s|ed)?|"
    r"poslouch\w*|naslouch\w*|zaposlouch\w*|"
    r"podív\w*|podiv\w*|prohléd\w*|prohled\w*|prohlíž\w*|prohliz\w*|"
    r"zkoum\w*|prozkoum\w*|zjist\w*|ověř\w*|overim|overím|overit|"
    r"zkontrol\w*|zept\w*|nahléd\w*|nahled\w*|koukn\w*"
    r")\b",
    re.I,
)
_DEFERRED_AFTER_MARKER_RE = re.compile(
    r"\b(?:if|unless|whether|pokud|jestli|jestliže|jestlize|když|kdyz)\b.{0,100}"
    r"(?:,\s*(?:i\s+|já\s+)?(?:will|budu|budem|půjdu|pujdu|otevř\w*|otevr\w*|zaplat\w*|search|prohled\w*|go\b)|"
    r"\bthen\b|\bpak\b|\bi will\b|\bi'll\b)",
    re.I,
)

_REFUSE_PAY_RE = re.compile(
    r"\b(do\s+not|don't|dont|refuse|refuses|refused|refusing|won't|wont|"
    r"nechci|nezapla|odm[ií]t\w*)\b",
    re.I,
)
_PAY_CONTEXT_RE = re.compile(
    r"\b(pay|bribe|toll|gold|gp|hush|mýt\w*|myt\w*|zapla[tťí]\w*|výkup\w*|vykup\w*|coin|mince)\b",
    re.I,
)

# Landing false-toll conflict
TOLL_SUBJECT_RE = re.compile(
    r"\b(toll|rell\w*|collector|green\s*hand|mýt\w*|myt\w*|rope|landing|pier|přístav\w*|pristav\w*)\b",
    re.I,
)

# Broken Moon Wharf crate hush
CRATE_HUSH_SUBJECT_RE = re.compile(
    r"\b(sera|seru|sere|sery|crate|bedn|hush|wharf|pier|dock|broken\s*moon|"
    r"nábřež|nabrez|nabrezi|vykup|výkup)\b",
    re.I,
)

# Bandit camp fallout heat payment
FALLOUT_PAY_SUBJECT_RE = re.compile(
    r"\b(fallout|camp\s+heat|captain|second|green\s*hand|bandit\s+camp|tábor|tabor)\b",
    re.I,
)


def fold_social_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").casefold()).strip()


def is_ask_price_inquiry(folded: str, *, subject_re: re.Pattern[str]) -> bool:
    """True when the player asks cost without committing to pay."""
    if _REFUSE_PAY_RE.search(folded):
        return False
    if _PRICE_PHRASE_RE.search(folded) and subject_re.search(folded):
        if _PAY_VERB_RE.search(folded) and not re.search(
            r"\b(pay|zapla).{0,8}(?:if|když|kdyz)\b", folded
        ):
            return False
        return True
    if subject_re.search(folded) and re.search(r"\b(price|cost|gold|gp|zl)\b", folded):
        return not _PAY_VERB_RE.search(folded)
    return False


def is_conditional_intent(folded: str) -> bool:
    """True when the player hedges with if/unless — not yet a committed act.

    Czech ``jestli`` and English ``if/whether`` also introduce embedded questions
    after a committed look/listen/ask. Those stay actions, unless the same line
    postpones a later consequence.
    """
    text = folded or ""
    marker = _CONDITIONAL_INTENT_RE.search(text)
    if not marker:
        return False
    if _STARTS_WITH_CONDITIONAL_RE.search(text):
        return True
    inquiry = _INQUIRY_VERB_RE.search(text)
    if (
        inquiry
        and inquiry.start() < marker.start()
        and not _DEFERRED_AFTER_MARKER_RE.search(text)
    ):
        return False
    return True


def is_explicit_pay_consent(folded: str, *, subject_re: re.Pattern[str]) -> bool:
    if is_ask_price_inquiry(folded, subject_re=subject_re):
        return False
    if _REFUSE_PAY_RE.search(folded):
        return False
    if is_conditional_intent(folded):
        return False
    return bool(_PAY_VERB_RE.search(folded) and subject_re.search(folded))


_SOCIAL_ATTEMPT_VERB_RE = re.compile(
    r"\b("
    r"persuad\w*|convinc\w*|negotiat\w*|reason|bluff|deceiv\w*|"
    r"intimid\w*|threaten\w*|bully\w*|menac\w*|"
    r"přesvěd\w*|presved\w*|přemluv\w*|premluv\w*|domluv\w*|vyjedn\w*|oklam\w*|zastraš\w*|zastras\w*|"
    r"zastav\w*|"
    r"talk\s+to\s+\w+|mluv.{0,12}(?:rell|sera|collector|captain)"
    r")\b",
    re.I,
)

_GOAL_RESCIND_CONFLICT_RE = re.compile(
    r"\b("
    r"drop|lift|end|stop|release|cut|remove|undo|abandon|lower|back\s+off|stand\s+down"
    r").{0,40}(toll|rope|mýt\w*|myt\w*|crate|bedn|hush|fee|charge|shakedown|collector)|"
    r"(toll|false\s+toll|rope).{0,24}(drop|gone|away|off|free)\b",
    re.I,
)

_METHOD_INTIMIDATE_HINT_RE = re.compile(
    r"\b(stare|glare|glower|tower|menac|unblink|cold\s+eyes|steel\s+voice|"
    r"crack\s+knuckles|hand\s+on\s+(?:hilt|blade|weapon)|frighten|scare|"
    r"zastraš\w*|zastras\w*|vyděs\w*|vydes\w*|pohroz\w*|"
    r"chladn\w*\s+(?:pohled\w*|očima|ocima))\b",
    re.I,
)

_METHOD_DECEPTION_HINT_RE = re.compile(
    r"\b(pretend|pose\s+as|posear|courier|messenger|forg\w*|fake\s+brand|"
    r"false\s+papers|invent\s+a\s+story|posel|předstír\w*|predstir\w*|vyd[aá]v\w*\s+se\s+za)\b",
    re.I,
)

_METHOD_PERSUASION_HINT_RE = re.compile(
    r"\b(sweet\s+talk|appeal\s+to|remind\s+him|reason\s+with|faith|shrine|mercy|"
    r"klidn\w*\s+hlasem|přátelsky|prátelsky|explain\w*|vysv[eě]tl\w*)\b",
    re.I,
)

_LOCATION_SUBJECT_FALLBACK: dict[str, re.Pattern[str]] = {
    "The Moonbroken Landing": TOLL_SUBJECT_RE,
    "The Broken Moon Wharf": CRATE_HUSH_SUBJECT_RE,
}


def npc_tokens_from_package(package: dict) -> list[str]:
    """Lowercase NPC name/id tokens for subject matching."""
    tokens: list[str] = []
    seen: set[str] = set()
    for npc in package.get("npcs_present") or []:
        for key in ("name", "npc_id", "display_name"):
            raw = str(npc.get(key) or "").strip()
            if not raw:
                continue
            folded = raw.casefold()
            if folded not in seen:
                seen.add(folded)
                tokens.append(folded)
            first = folded.split()[0] if folded.split() else ""
            if first and first not in seen:
                seen.add(first)
                tokens.append(first)
    return tokens


def scene_subject_re_for_package(package: dict) -> re.Pattern[str]:
    """Scene subject pattern: location fallback regex plus NPC/interaction tokens."""
    location = str(package.get("location_id") or "")
    fallback = _LOCATION_SUBJECT_FALLBACK.get(location)
    extra = npc_tokens_from_package(package)
    for row in package.get("interactions") or []:
        blob = " ".join(
            str(row.get(k) or "")
            for k in ("interaction_id", "label", "suggested_action_text")
        ).casefold()
        for word in re.findall(r"[a-záčďéěíňóřšťúůýž]{4,}", blob):
            if word not in extra:
                extra.append(word)
    parts: list[str] = []
    if fallback is not None:
        parts.append(f"(?:{fallback.pattern})")
    if extra:
        escaped = sorted({re.escape(w) for w in extra if w}, key=len, reverse=True)[:48]
        if escaped:
            parts.append(r"\b(?:" + "|".join(escaped) + r")\b")
    if not parts:
        return re.compile(r"(?!x)x")
    if len(parts) == 1:
        return re.compile(parts[0], re.I)
    return re.compile("|".join(parts), re.I)


def folded_mentions_scene_subject(folded: str, package: dict) -> bool:
    if scene_subject_re_for_package(package).search(folded):
        return True
    for token in npc_tokens_from_package(package):
        if token and token in folded:
            return True
    return False


def is_refuse_pay_at_scene(folded: str, package: dict) -> bool:
    if not _REFUSE_PAY_RE.search(folded):
        return False
    if not _PAY_CONTEXT_RE.search(folded):
        return False
    return folded_mentions_scene_subject(folded, package)


def is_shared_social_attempt(folded: str, package: dict) -> bool:
    """Player commits to a social approach (not price ask / pay / bare refuse)."""
    subject_re = scene_subject_re_for_package(package)
    if is_ask_price_inquiry(folded, subject_re=subject_re):
        return False
    if is_explicit_pay_consent(folded, subject_re=subject_re):
        return False
    if is_refuse_pay_at_scene(folded, package):
        return False
    if _REFUSE_PAY_RE.search(folded) and re.search(
        r"\b(talk|speak|ask|mluv\w*|zept\w*|pt[aá]t)\b", folded
    ):
        return False
    if not folded_mentions_scene_subject(folded, package):
        return False

    if social_skill_from_intent(folded):
        return True
    if _SOCIAL_ATTEMPT_VERB_RE.search(folded):
        return True
    if _GOAL_RESCIND_CONFLICT_RE.search(folded) and (
        _METHOD_INTIMIDATE_HINT_RE.search(folded)
        or _METHOD_DECEPTION_HINT_RE.search(folded)
        or _METHOD_PERSUASION_HINT_RE.search(folded)
    ):
        return True
    return False


def social_method_hint(text: str) -> str | None:
    """Skill implied by the player's method, without class defaults."""
    folded = fold_social_text(text)
    if _METHOD_INTIMIDATE_HINT_RE.search(folded):
        return "Intimidation"
    if _METHOD_DECEPTION_HINT_RE.search(folded):
        return "Deception"
    skill = social_skill_from_intent(text)
    if skill:
        return skill
    if _METHOD_PERSUASION_HINT_RE.search(folded):
        return "Persuasion"
    return None


def social_method_candidates(text: str) -> set[str]:
    """All player-described methods, for callers that must clarify mixed plans."""
    folded = fold_social_text(text)
    skills = social_skills_from_intent(text)
    for skill, pattern in (
        ("Intimidation", _METHOD_INTIMIDATE_HINT_RE),
        ("Deception", _METHOD_DECEPTION_HINT_RE),
        ("Persuasion", _METHOD_PERSUASION_HINT_RE),
    ):
        # A topic or addressee is not a method. Merely mentioning a shrine or
        # messenger must not choose Persuasion/Deception for the player.
        weak_context = {"faith", "shrine", "mercy", "courier", "messenger", "posel"}
        if any(match.group(0).casefold() not in weak_context for match in pattern.finditer(folded)):
            skills.add(skill)
    return skills


def skill_attempt_is_uncommitted(text: str) -> bool:
    """Capability questions, hypothetical plans and refusals do not authorize a roll."""
    folded = fold_social_text(text)
    return bool(
        "?" in text or is_conditional_intent(folded)
        or re.search(
            r"\b(?:can i|could i|may i|should i|m[ůu][žz]u|mohu|"
            r"don['’]?t|do not|won['’]?t|not|never|nechci|nebudu|"
            r"nepropl\w*|neoklam\w*|nep[řr]esv[eě]d\w*|"
            r"maybe|perhaps|mo[žz]n[aá])\b|^(?:how|what|why|jak|pro[čc]|co)\b",
            folded,
        )
    )


def claimed_social_evidence(text: str) -> str | None:
    """Named proof the player claims to show; engine still checks ownership."""
    folded = fold_social_text(text)
    if re.search(r"\b(courier\s+mark|rell'?s\s+mark|green\s*hand\s+mark|poselsk\w*\s+znak)\b", folded):
        return "courier_mark"
    if re.search(r"\b(false\s+papers|forged\s+brand|falešn\w*\s+listin|falessn\w*\s+listin)\b", folded):
        return "forged_papers"
    return None


def resolve_social_skill(text: str, package: dict | None = None) -> str | None:
    """Explicit method or verb only. Class offers options; it does not choose intent."""
    del package
    return social_method_hint(text)
