"""Infer narration scene type from player action and resolved engine facts."""

from __future__ import annotations

import re

_TRAVEL = re.compile(
    r"\b(travel|go|head|move|cestuj\w*|cestov\w*|jdi|vydej se)\b",
    re.IGNORECASE,
)
_TALK = re.compile(
    r"\b(talk|speak|ask|tell|greet|persuade|mluv|mluvit|zeptej|promluv|rikaj)\b",
    re.IGNORECASE,
)
_REST = re.compile(r"\b(rest|sleep|odpocin|odpocinej|spat)\b", re.IGNORECASE)
_EXPLORE = re.compile(
    r"\b(inspect|examine|listen|search|look|watch|prohl[eé]d\w*|poslouch\w*|prozkoum\w*|hledej|pod[ií]v\w*)\b",
    re.IGNORECASE,
)
_QUEST_STORY_MOMENT = re.compile(
    r"\b(?:quest\b|recover the stolen shrine bell|shrine bell|return the shrine bell)\b",
    re.IGNORECASE,
)


def _quest_story_moment_events(events: tuple[str, ...]) -> bool:
    return any(_QUEST_STORY_MOMENT.search(event) for event in events)


def infer_scene_kind(
    action: str,
    events: tuple[str, ...],
    *,
    in_combat: bool,
    resolved_talk: bool = False,
) -> str:
    joined = " ".join(events).casefold()
    if in_combat or "attack roll" in joined or "defeated in combat" in joined:
        return "combat"
    if any("level" in event.casefold() and "up" in event.casefold() for event in events):
        return "story_moment"
    if resolved_talk:
        return "talk"
    if (
        _REST.search(action)
        or "short rest" in joined
        or "long rest" in joined
        or "you rest and recover" in joined
        or "take a long rest" in joined
    ):
        return "rest"
    if "searching again so soon" in joined or "pause to watch and listen" in joined:
        return "explore"
    if _TRAVEL.search(action) or "you arrive" in joined or "you travel" in joined:
        return "travel"
    if _quest_story_moment_events(events):
        if _TALK.search(action):
            return "talk"
        return "story_moment"
    if _TALK.search(action):
        return "talk"
    if (
        "exploration roll" in joined
        or "look around" in action.casefold()
        or "new discovery" in joined
        or _EXPLORE.search(action)
    ):
        return "explore"
    return "general"
